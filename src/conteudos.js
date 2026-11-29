import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { db, transacao } from './db.js';
import { PASTA_ARQUIVOS, TIPOS, secaoPorSlug } from './config.js';
import { normalizar, linkSeguro, enderecoIncorporado } from './util.js';
import { ErroHttp } from './http.js';
import { PUBLICOS, areaPorSlug } from './areas.js';

const SELECIONAR = `SELECT c.*, k.nome AS categoria,
  (SELECT a.id FROM arquivos a WHERE a.conteudo_id = c.id AND a.extensao IN ('jpg','jpeg','png','gif','webp')
     ORDER BY a.id LIMIT 1) AS capa_id
  FROM conteudos c LEFT JOIN categorias k ON k.id = c.categoria_id`;

// Índice de busca sem acentos.
export const textoDeBusca = (c, categoria = '') => normalizar(
  [c.titulo, c.resumo, c.texto, c.autoria, categoria, c.finalidade, c.publico, c.orientacoes_uso].join(' '));

export function listar({ secao, categoria, area, publico, busca, somentePublicados = true, destaque, limite = 500, deslocamento = 0 } = {}) {
  const onde = [];
  const valores = [];
  if (somentePublicados) onde.push('c.publicado = 1');
  if (destaque) onde.push('c.destaque = 1');
  if (secao) { onde.push('c.secao = ?'); valores.push(secao); }
  if (categoria) { onde.push('c.categoria_id = ?'); valores.push(Number(categoria) || 0); }
  if (area) { onde.push('c.area = ?'); valores.push(area); }
  if (publico) { onde.push("c.publico IN (?, 'Todos os profissionais')"); valores.push(publico); }
  for (const termo of normalizar(busca || '').split(/\s+/).filter(Boolean)) {
    onde.push('instr(c.busca, ?) > 0');
    valores.push(termo);
  }
  const filtro = onde.length ? `WHERE ${onde.join(' AND ')}` : '';
  return db.prepare(`${SELECIONAR} ${filtro} ORDER BY c.atualizado_em DESC, c.id DESC LIMIT ? OFFSET ?`)
    .all(...valores, limite, deslocamento);
}

export const obter = (id) => db.prepare(`${SELECIONAR} WHERE c.id = ?`).get(Number(id) || 0);

export const arquivosDe = (id) => db.prepare('SELECT * FROM arquivos WHERE conteudo_id = ? ORDER BY id').all(id);

export const categorias = () => db.prepare(`SELECT k.id, k.nome, COUNT(c.id) AS total
  FROM categorias k LEFT JOIN conteudos c ON c.categoria_id = k.id
  GROUP BY k.id ORDER BY k.nome COLLATE NOCASE`).all();

function lerCampos(form) {
  const texto = (n, max) => String(form.get(n) || '').trim().slice(0, max);
  const categoriaId = Number(form.get('categoria_id')) || null;
  return {
    secao: texto('secao', 40),
    titulo: texto('titulo', 200),
    resumo: texto('resumo', 500),
    texto: texto('texto', 100_000),
    categoria_id: categoriaId && db.prepare('SELECT 1 FROM categorias WHERE id = ?').get(categoriaId) ? categoriaId : null,
    autoria: texto('autoria', 200),
    video_url: texto('video_url', 500),
    link_url: texto('link_url', 500),
    publicado: form.get('publicado') ? 1 : 0,
    destaque: form.get('destaque') ? 1 : 0,
    area: areaPorSlug(texto('area', 40))?.slug || '',
    finalidade: texto('finalidade', 500),
    publico: PUBLICOS.includes(texto('publico', 60)) ? texto('publico', 60) : '',
    orientacoes_uso: texto('orientacoes_uso', 1000),
    acesso: texto('acesso', 500),
    autorizado: form.get('autorizado') ? 1 : 0,
  };
}

function validar(c, enviados) {
  const erros = [];
  if (!secaoPorSlug(c.secao)) erros.push('Escolha a seção.');
  if (!c.titulo) erros.push('Informe o título.');
  if (c.secao === 'praticas' && c.publicado && !c.autorizado) {
    erros.push('Relatos de experiência só podem ser publicados após confirmar a análise e a autorização dos envolvidos.');
  }
  if (c.video_url && !enderecoIncorporado(c.video_url)) erros.push('O link do vídeo deve ser do YouTube, Vimeo ou Google Drive.');
  if (c.link_url && !linkSeguro(c.link_url)) erros.push('O link externo deve começar com http:// ou https://.');
  for (const f of enviados) {
    if (!Object.hasOwn(TIPOS, extensaoDe(f.name))) erros.push(`O tipo do arquivo "${f.name}" não é permitido.`);
  }
  return erros;
}

const extensaoDe = (nome) => path.extname(nome).slice(1).toLowerCase();

const apagarDoDisco = (arquivos) => {
  for (const a of arquivos) fs.rmSync(path.join(PASTA_ARQUIVOS, a.nome_disco), { force: true });
};

// Cria (id nulo) ou atualiza um conteúdo a partir do formulário do painel.
export async function salvar(id, form) {
  const c = lerCampos(form);
  const enviados = form.getAll('arquivos').filter((f) => typeof f !== 'string' && f.name && f.size > 0);
  const erros = validar(c, enviados);
  if (erros.length) return { erros, dados: c };

  const remover = new Set(form.getAll('remover').map(Number));
  const removidos = id ? arquivosDe(id).filter((a) => remover.has(a.id)) : [];
  const gravados = [];
  try {
    for (const f of enviados) {
      const extensao = extensaoDe(f.name);
      const nomeDisco = `${crypto.randomUUID()}.${extensao}`;
      gravados.push({ nome_disco: nomeDisco, nome_original: f.name.slice(0, 200), extensao, tamanho: f.size });
      await fs.promises.writeFile(path.join(PASTA_ARQUIVOS, nomeDisco), Buffer.from(await f.arrayBuffer()));
    }
    const categoria = c.categoria_id
      ? db.prepare('SELECT nome FROM categorias WHERE id = ?').get(c.categoria_id).nome : '';
    // As chaves de "campos" são os nomes das colunas (definidos em lerCampos).
    const campos = { ...c, busca: textoDeBusca(c, categoria) };
    const nomes = Object.keys(campos);
    const valores = Object.values(campos);

    const novoId = transacao(() => {
      let alvo = id;
      if (alvo) {
        db.prepare(`UPDATE conteudos SET ${nomes.map((n) => `${n}=?`).join(', ')}, atualizado_em=datetime('now') WHERE id=?`)
          .run(...valores, alvo);
      } else {
        alvo = Number(db.prepare(`INSERT INTO conteudos (${nomes.join(', ')}) VALUES (${nomes.map(() => '?').join(', ')})`)
          .run(...valores).lastInsertRowid);
      }
      for (const a of removidos) db.prepare('DELETE FROM arquivos WHERE id = ?').run(a.id);
      for (const a of gravados) {
        db.prepare('INSERT INTO arquivos (conteudo_id, nome_disco, nome_original, extensao, tamanho) VALUES (?,?,?,?,?)')
          .run(alvo, a.nome_disco, a.nome_original, a.extensao, a.tamanho);
      }
      return alvo;
    });
    apagarDoDisco(removidos);
    return { id: novoId };
  } catch (e) {
    apagarDoDisco(gravados);
    throw e;
  }
}

export function excluir(id) {
  if (!obter(id)) throw new ErroHttp(404, 'Conteúdo não encontrado.');
  const arquivos = arquivosDe(id);
  db.prepare('DELETE FROM conteudos WHERE id = ?').run(id);
  apagarDoDisco(arquivos);
}
