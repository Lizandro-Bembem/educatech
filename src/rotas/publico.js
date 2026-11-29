import path from 'node:path';
import { db, lerAjustes } from '../db.js';
import { PASTA_ARQUIVOS, TIPOS, RAIZ, secaoPorSlug } from '../config.js';
import { listar, obter, arquivosDe, categorias } from '../conteudos.js';
import { ErroHttp, enviarHtml, enviarArquivo, redirecionar, lerFormulario, ipDe } from '../http.js';
import { AREAS, PUBLICOS, areaPorSlug, topicos } from '../areas.js';
import { avaliacaoAberta, registrar } from '../avaliacao.js';
import { gerarDocx } from '../docx.js';
import { normalizar } from '../util.js';
import * as telas from '../views/publico.js';

const POR_PAGINA = 24;
const NA_PAGINA = ['pdf', 'jpg', 'jpeg', 'png', 'gif', 'webp', 'mp4', 'webm', 'mp3'];
const ESTATICOS = {
  'estilo.css': 'text/css; charset=utf-8',
  'app.js': 'text/javascript; charset=utf-8',
  'logo.svg': 'image/svg+xml',
  'inicio.svg': 'image/svg+xml',
  'gestao.svg': 'image/svg+xml',
  'formacao.svg': 'image/svg+xml',
  'inclusao.svg': 'image/svg+xml',
};

// Limite de envios do formulário de avaliação (só em memória; o endereço não é gravado).
const envios = new Map();
function limitarEnvios(req) {
  const ip = ipDe(req);
  const agora = Date.now();
  let e = envios.get(ip);
  if (!e || agora - e.inicio > 60 * 60 * 1000) envios.set(ip, e = { n: 0, inicio: agora });
  if (++e.n > 40) throw new ErroHttp(429, 'Muitos envios deste local. Tente novamente mais tarde.');
}

async function avaliacao(req, res, url, ajustes) {
  const aberta = avaliacaoAberta(ajustes);
  if (req.method !== 'POST') {
    return enviarHtml(res, telas.avaliacao({ ajustes, aberta, enviado: url.searchParams.has('enviado') }));
  }
  if (!aberta) throw new ErroHttp(403, 'O formulário de avaliação não está aberto.');
  limitarEnvios(req);
  const { erros, dados } = registrar(await lerFormulario(req, 64 * 1024));
  if (erros) return enviarHtml(res, telas.avaliacao({ ajustes, aberta, erros, dados }), 400);
  return redirecionar(res, '/avaliacao?enviado=1');
}

// Áreas cujas orientações contêm todas as palavras buscadas.
function areasEncontradas(busca, ajustes) {
  const termos = normalizar(busca).split(/\s+/).filter(Boolean);
  if (!termos.length) return [];
  return AREAS.filter((a) => {
    const texto = normalizar(`${a.nome} ${a.desc} ${ajustes[`area_${a.slug}`]}`);
    return termos.every((t) => texto.includes(t));
  });
}

export function wordDe(c) {
  const ficha = [
    ['Finalidade pedagógica', c.finalidade], ['Público indicado', c.publico],
    ['Orientações de utilização', c.orientacoes_uso], ['Autoria', c.autoria],
  ].filter(([, valor]) => valor);
  return gerarDocx({
    titulo: c.titulo, resumo: c.resumo, ficha, texto: c.texto,
    rodape: 'EducaTech · Colégio Estadual Edvaldo Brandão Correia. Adapte à realidade da sua turma e escola.',
  });
}

async function baixarWord(res, c) {
  const dados = await wordDe(c);
  const nome = c.titulo.replace(/[\\/:*?"<>|]+/g, ' ').slice(0, 100).trim();
  res.writeHead(200, {
    'Content-Type': TIPOS.docx,
    'Content-Disposition': `attachment; filename*=UTF-8''${encodeURIComponent(`${nome}.docx`)}`,
    'Content-Length': dados.length,
    'Cache-Control': 'private, no-cache',
  });
  res.end(dados);
}

export function contarPorSecao(somentePublicados) {
  const linhas = db.prepare(`SELECT secao, COUNT(*) AS n FROM conteudos
    ${somentePublicados ? 'WHERE publicado = 1' : ''} GROUP BY secao`).all();
  return Object.fromEntries(linhas.map((l) => [l.secao, l.n]));
}

export async function rotaPublica(req, res, url, sessao) {
  const caminho = url.pathname;
  // O único envio aceito do público é o formulário de avaliação.
  const permitido = req.method === 'GET' || req.method === 'HEAD' || (req.method === 'POST' && caminho === '/avaliacao');
  if (!permitido) throw new ErroHttp(405, 'Método não permitido.');
  let m;

  if ((m = caminho.match(/^\/static\/([\w.-]+)$/)) && Object.hasOwn(ESTATICOS, m[1])) {
    return enviarArquivo(req, res, path.join(RAIZ, 'public', m[1]),
      { 'Content-Type': ESTATICOS[m[1]], 'Cache-Control': 'no-cache' });
  }

  if ((m = caminho.match(/^\/arquivo\/(\d+)$/))) {
    const a = db.prepare(`SELECT a.*, c.publicado FROM arquivos a JOIN conteudos c ON c.id = a.conteudo_id
      WHERE a.id = ?`).get(Number(m[1]));
    if (!a || (!a.publicado && !sessao)) throw new ErroHttp(404, 'Arquivo não encontrado.');
    const baixar = url.searchParams.has('baixar') || !NA_PAGINA.includes(a.extensao);
    return enviarArquivo(req, res, path.join(PASTA_ARQUIVOS, a.nome_disco), {
      'Content-Type': TIPOS[a.extensao],
      'Content-Disposition': `${baixar ? 'attachment' : 'inline'}; filename*=UTF-8''${encodeURIComponent(a.nome_original)}`,
      'Cache-Control': 'private, no-cache',
    });
  }

  const ajustes = { ...lerAjustes(), usuario: sessao?.usuario };

  if (caminho === '/') {
    return enviarHtml(res, telas.inicio({
      ajustes,
      destaques: listar({ destaque: true, limite: 6 }),
      recentes: listar({ limite: 6 }),
      totais: contarPorSecao(true),
    }));
  }

  if (caminho === '/avaliacao') return avaliacao(req, res, url, ajustes);

  const area = areaPorSlug(caminho.slice(1));
  if (area) {
    return enviarHtml(res, telas.area({
      ajustes, area, topicos: topicos(ajustes[`area_${area.slug}`]), itens: listar({ area: area.slug }),
    }));
  }

  const geral = caminho === '/busca' || caminho === '/biblioteca';
  if (geral || (m = caminho.match(/^\/secao\/([\w-]+)$/))) {
    const secao = geral ? null : secaoPorSlug(m[1]);
    if (secao === undefined) throw new ErroHttp(404, 'Seção não encontrada.');
    const tipo = geral ? secaoPorSlug(url.searchParams.get('secao'))?.slug || '' : '';
    const publico = PUBLICOS.includes(url.searchParams.get('publico')) ? url.searchParams.get('publico') : '';
    const busca = (url.searchParams.get('q') || '').slice(0, 100);
    const categoria = url.searchParams.get('categoria') || '';
    const pagina = Math.max(1, Math.floor(Number(url.searchParams.get('pagina'))) || 1);
    const itens = listar({
      secao: secao?.slug || tipo, busca, categoria, publico, limite: POR_PAGINA + 1, deslocamento: (pagina - 1) * POR_PAGINA,
    });
    return enviarHtml(res, telas.lista({
      ajustes, secao, busca, categoria, publico, tipo, pagina, caminho, categorias: categorias(),
      totais: contarPorSecao(true), areas: geral ? areasEncontradas(busca, ajustes) : [],
      itens: itens.slice(0, POR_PAGINA), temMais: itens.length > POR_PAGINA,
    }));
  }

  if ((m = caminho.match(/^\/conteudo\/(\d+)(\/baixar)?$/))) {
    const c = obter(m[1]);
    if (!c || (!c.publicado && !sessao)) throw new ErroHttp(404, 'Conteúdo não encontrado.');
    if (m[2]) return baixarWord(res, c);
    return enviarHtml(res, telas.detalhe({ ajustes, c, arquivos: arquivosDe(c.id), rascunho: !c.publicado }));
  }

  if (caminho === '/sobre') return enviarHtml(res, telas.sobre({ ajustes }));

  throw new ErroHttp(404, 'Página não encontrada.');
}
