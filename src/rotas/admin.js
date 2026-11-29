import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import { db, lerAjustes, salvarAjuste, AJUSTES_PADRAO } from '../db.js';
import { PASTA_DADOS, PASTA_ARQUIVOS, LIMITE_ENVIO_MB, secaoPorSlug } from '../config.js';
import * as auth from '../auth.js';
import { listar, obter, arquivosDe, categorias, salvar, excluir } from '../conteudos.js';
import { textoDeBusca } from '../conteudos.js';
import { TEXTOS_AREAS } from '../areas.js';
import { respostasRecebidas, emCsv } from '../avaliacao.js';
import { gerarZip } from '../zip.js';
import { ErroHttp, enviarHtml, redirecionar, cookies, definirCookie, ipDe, lerFormulario, transmitir } from '../http.js';
import * as telas from '../views/admin.js';
import { contarPorSecao } from './publico.js';

const MENSAGENS = {
  salvo: 'Alterações salvas.',
  excluido: 'Excluído com sucesso.',
};

const entrar = (req, res, usuarioId) => {
  definirCookie(req, res, 'sessao', auth.criarSessao(usuarioId), 8 * 60 * 60);
  redirecionar(res, '/admin');
};

async function instalar(req, res) {
  if (auth.existeAdmin()) return redirecionar(res, '/admin');
  if (req.method !== 'POST') return enviarHtml(res, telas.instalar());
  const form = await lerFormulario(req);
  const email = String(form.get('email') || '').trim();
  const usuario = String(form.get('usuario') || '').trim();
  const senha = String(form.get('senha') || '');
  let erro;
  if (!auth.emailValido(email)) erro = 'Informe um e-mail válido.';
  else if (usuario.length < 3 || senha.length < auth.SENHA_MINIMA) erro = 'Usuário ou senha curtos demais.';
  if (erro) return enviarHtml(res, telas.instalar({ erro, email, usuario }), 400);
  if (auth.existeAdmin()) return redirecionar(res, '/admin');
  const { lastInsertRowid } = db.prepare('INSERT INTO usuarios (usuario, senha, email) VALUES (?, ?, ?)')
    .run(usuario, auth.gerarHash(senha), email);
  entrar(req, res, lastInsertRowid);
}

async function login(req, res) {
  if (req.method !== 'POST') return enviarHtml(res, telas.login());
  const ip = ipDe(req);
  if (auth.bloqueado(ip)) {
    return enviarHtml(res, telas.login({ erro: 'Muitas tentativas. Aguarde 15 minutos.' }), 429);
  }
  const form = await lerFormulario(req);
  const u = db.prepare('SELECT * FROM usuarios WHERE usuario = ?').get(String(form.get('usuario') || '').trim());
  if (!u || !auth.conferirSenha(String(form.get('senha') || ''), u.senha)) {
    auth.registrarFalha(ip);
    return enviarHtml(res, telas.login({ erro: 'Usuário ou senha incorretos.' }), 401);
  }
  auth.limparFalhas(ip);
  entrar(req, res, u.id);
}

async function backup(res) {
  const copia = path.join(PASTA_DADOS, `copia-${crypto.randomUUID()}.db`);
  db.prepare('VACUUM INTO ?').run(copia);
  try {
    // A cópia baixada não leva sessões ativas.
    const bancoCopia = new DatabaseSync(copia);
    bancoCopia.exec('DELETE FROM sessoes; VACUUM;');
    bancoCopia.close();
    const nomes = db.prepare('SELECT nome_disco FROM arquivos').all().map((a) => a.nome_disco);
    const entradas = [
      { nome: 'educatech.db', caminho: copia },
      ...nomes.map((n) => ({ nome: `arquivos/${n}`, caminho: path.join(PASTA_ARQUIVOS, n) }))
        .filter((e) => fs.existsSync(e.caminho)),
    ];
    const data = new Date().toISOString().slice(0, 10);
    res.writeHead(200, {
      'Content-Type': 'application/zip',
      'Content-Disposition': `attachment; filename="educatech-backup-${data}.zip"`,
      'Cache-Control': 'no-store',
    });
    await transmitir(gerarZip(entradas), res);
  } finally {
    fs.rmSync(copia, { force: true });
  }
}

function salvarCategoria(sessao, res, id, form) {
  const nome = String(form.get('nome') || '').trim().slice(0, 80);
  const repetida = db.prepare('SELECT id FROM categorias WHERE nome = ?').get(nome);
  if (!nome || (repetida && repetida.id !== id)) {
    const erro = nome ? 'Já existe uma categoria com esse nome.' : 'Informe o nome da categoria.';
    return enviarHtml(res, telas.categorias({ sessao, lista: categorias(), erro }), 400);
  }
  if (id) {
    db.prepare('UPDATE categorias SET nome = ? WHERE id = ?').run(nome, id);
    // Atualiza o índice de busca dos conteúdos desta categoria.
    const atualizar = db.prepare('UPDATE conteudos SET busca = ? WHERE id = ?');
    for (const c of db.prepare('SELECT * FROM conteudos WHERE categoria_id = ?').all(id)) {
      atualizar.run(textoDeBusca(c, nome), c.id);
    }
  } else {
    db.prepare('INSERT INTO categorias (nome) VALUES (?)').run(nome);
  }
  redirecionar(res, '/admin/categorias?ok=salvo');
}

function mudarConta(sessao, res, form) {
  const usuario = String(form.get('usuario') || '').trim();
  const nova = String(form.get('nova') || '');
  const email = String(form.get('email') || '').trim();
  let erro;
  if (!auth.conferirSenha(String(form.get('atual') || ''), sessao.senha)) erro = 'A senha atual está incorreta.';
  else if (!auth.emailValido(email)) erro = 'Informe um e-mail válido.';
  else if (usuario.length < 3) erro = 'O usuário deve ter pelo menos 3 caracteres.';
  else if (nova && nova.length < auth.SENHA_MINIMA) erro = `A nova senha deve ter pelo menos ${auth.SENHA_MINIMA} caracteres.`;
  else if (nova !== String(form.get('repetir') || '')) erro = 'A repetição não confere com a nova senha.';
  if (erro) return enviarHtml(res, telas.conta({ sessao, erro }), 400);
  db.prepare('UPDATE usuarios SET usuario = ?, senha = ?, email = ? WHERE id = ?')
    .run(usuario, nova ? auth.gerarHash(nova) : sessao.senha, email, sessao.usuario_id);
  // Trocar a senha desconecta os outros aparelhos.
  if (nova) {
    db.prepare('DELETE FROM sessoes WHERE usuario_id = ? AND token_hash <> ?').run(sessao.usuario_id, sessao.token_hash);
  }
  redirecionar(res, '/admin/conta?ok=salvo');
}

export async function rotaAdmin(req, res, url, sessao) {
  const caminho = url.pathname.replace(/\/$/, '');
  const post = req.method === 'POST';

  if (caminho === '/admin/instalar') return instalar(req, res);
  if (!auth.existeAdmin()) return redirecionar(res, '/admin/instalar');
  if (caminho === '/admin/entrar') return sessao ? redirecionar(res, '/admin') : login(req, res);
  if (!sessao) return redirecionar(res, '/admin/entrar');

  // Todo envio de formulário precisa do código CSRF da sessão.
  let form;
  if (post) {
    const comArquivos = caminho.startsWith('/admin/conteudos');
    form = await lerFormulario(req, (comArquivos ? LIMITE_ENVIO_MB + 1 : 1) * 1024 * 1024);
    if (!auth.iguais(form.get('csrf') || '', sessao.csrf)) {
      throw new ErroHttp(403, 'A página expirou. Volte, atualize e tente novamente.');
    }
  }
  const mensagem = MENSAGENS[url.searchParams.get('ok')] || '';
  let m;

  if (caminho === '/admin/sair' && post) {
    auth.encerrarSessao(cookies(req).sessao);
    definirCookie(req, res, 'sessao', '', 0);
    return redirecionar(res, '/admin/entrar');
  }

  if (caminho === '/admin') {
    return enviarHtml(res, telas.painel({
      sessao, totais: contarPorSecao(false), recentes: listar({ somentePublicados: false, limite: 8 }),
    }));
  }

  if (caminho === '/admin/conteudos') {
    const secao = secaoPorSlug(url.searchParams.get('secao'))?.slug || '';
    const busca = url.searchParams.get('q') || '';
    return enviarHtml(res, telas.listaConteudos({
      sessao, secao, busca, mensagem, itens: listar({ secao, busca, somentePublicados: false, limite: 5000 }),
    }));
  }

  if ((m = caminho.match(/^\/admin\/conteudos\/(novo|\d+)$/))) {
    const id = m[1] === 'novo' ? null : Number(m[1]);
    const atual = id ? obter(id) : { secao: url.searchParams.get('secao'), publicado: 1 };
    if (!atual) throw new ErroHttp(404, 'Conteúdo não encontrado.');
    let erro;
    let dados = atual;
    if (post) {
      const r = await salvar(id, form);
      if (!r.erros) return redirecionar(res, `/admin/conteudos/${r.id}?ok=salvo`);
      erro = r.erros;
      dados = { ...r.dados, id };
    }
    return enviarHtml(res, telas.formulario({
      sessao, c: dados, erro, mensagem, categorias: categorias(), arquivos: id ? arquivosDe(id) : [],
    }), erro ? 400 : 200);
  }

  if ((m = caminho.match(/^\/admin\/conteudos\/(\d+)\/excluir$/))) {
    const c = obter(m[1]);
    if (!c) throw new ErroHttp(404, 'Conteúdo não encontrado.');
    if (post) {
      excluir(c.id);
      return redirecionar(res, '/admin/conteudos?ok=excluido');
    }
    return enviarHtml(res, telas.confirmarExclusao({
      sessao, titulo: c.titulo, acao: `/admin/conteudos/${c.id}/excluir`, voltar: '/admin/conteudos',
      aviso: 'O conteúdo e todos os seus arquivos serão apagados. Não é possível desfazer.',
    }));
  }

  if (caminho === '/admin/categorias') {
    if (post) return salvarCategoria(sessao, res, null, form);
    return enviarHtml(res, telas.categorias({ sessao, lista: categorias(), mensagem }));
  }

  if ((m = caminho.match(/^\/admin\/categorias\/(\d+)(\/excluir)?$/))) {
    const k = categorias().find((x) => x.id === Number(m[1]));
    if (!k) throw new ErroHttp(404, 'Categoria não encontrada.');
    if (!m[2] && post) return salvarCategoria(sessao, res, k.id, form);
    if (m[2] && post) {
      db.prepare('DELETE FROM categorias WHERE id = ?').run(k.id);
      return redirecionar(res, '/admin/categorias?ok=excluido');
    }
    if (m[2]) {
      return enviarHtml(res, telas.confirmarExclusao({
        sessao, titulo: k.nome, acao: `/admin/categorias/${k.id}/excluir`, voltar: '/admin/categorias',
        aviso: `Os ${k.total} conteúdo(s) desta categoria NÃO serão apagados; ficarão sem categoria.`,
      }));
    }
  }

  if (caminho === '/admin/textos') {
    if (post) {
      for (const chave of Object.keys(AJUSTES_PADRAO)) {
        if (!form.has(chave)) continue;
        const valor = String(form.get(chave)).replaceAll('\r\n', '\n').trim().slice(0, 50_000);
        // Texto de área vazio ou igual ao original: volta a usar o padrão do sistema.
        if (Object.hasOwn(TEXTOS_AREAS, chave) && (!valor || valor === TEXTOS_AREAS[chave])) {
          db.prepare('DELETE FROM ajustes WHERE chave = ?').run(chave);
        } else salvarAjuste(chave, valor);
      }
      return redirecionar(res, '/admin/textos?ok=salvo');
    }
    return enviarHtml(res, telas.textos({ sessao, ajustes: lerAjustes(), mensagem }));
  }

  if (caminho === '/admin/avaliacao') {
    let erro;
    let ajustes = lerAjustes();
    if (post) {
      const termo = String(form.get('avaliacao_termo') || '').replaceAll('\r\n', '\n').trim().slice(0, 10_000);
      const abrir = Boolean(form.get('aberta'));
      if (abrir && !termo) erro = 'Para abrir o formulário, escreva o termo de participação.';
      else if (abrir && !form.get('autorizado')) erro = 'Para abrir o formulário, confirme as autorizações éticas e institucionais.';
      if (!erro) {
        salvarAjuste('avaliacao_termo', termo);
        salvarAjuste('avaliacao_aberta', abrir ? '1' : '');
        return redirecionar(res, '/admin/avaliacao?ok=salvo');
      }
      ajustes = { ...ajustes, avaliacao_termo: termo };
    }
    return enviarHtml(res, telas.avaliacao({
      sessao, ajustes, erro, mensagem, respostas: respostasRecebidas(),
    }), erro ? 400 : 200);
  }

  if (caminho === '/admin/avaliacao/exportar') {
    res.writeHead(200, {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': 'attachment; filename="educatech-avaliacoes.csv"',
      'Cache-Control': 'no-store',
    });
    return res.end(emCsv());
  }

  if ((m = caminho.match(/^\/admin\/avaliacao\/(\d+)\/excluir$/))) {
    const id = Number(m[1]);
    if (!db.prepare('SELECT 1 FROM avaliacoes WHERE id = ?').get(id)) throw new ErroHttp(404, 'Resposta não encontrada.');
    if (post) {
      db.prepare('DELETE FROM avaliacoes WHERE id = ?').run(id);
      return redirecionar(res, '/admin/avaliacao?ok=excluido');
    }
    return enviarHtml(res, telas.confirmarExclusao({
      sessao, titulo: `resposta nº ${id}`, acao: `/admin/avaliacao/${id}/excluir`, voltar: '/admin/avaliacao',
      aviso: 'A resposta será apagada. Não é possível desfazer.',
    }));
  }

  if (caminho === '/admin/conta') {
    if (post) return mudarConta(sessao, res, form);
    return enviarHtml(res, telas.conta({ sessao, mensagem }));
  }

  if (caminho === '/admin/backup' && post) return backup(res);

  throw new ErroHttp(404, 'Página não encontrada.');
}
