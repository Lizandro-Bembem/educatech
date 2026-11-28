import path from 'node:path';
import { db, lerAjustes } from '../db.js';
import { PASTA_ARQUIVOS, TIPOS, RAIZ, secaoPorSlug } from '../config.js';
import { listar, obter, arquivosDe, categorias } from '../conteudos.js';
import { ErroHttp, enviarHtml, enviarArquivo } from '../http.js';
import * as telas from '../views/publico.js';

const POR_PAGINA = 24;
const NA_PAGINA = ['pdf', 'jpg', 'jpeg', 'png', 'gif', 'webp', 'mp4', 'webm', 'mp3'];
const ESTATICOS = {
  'estilo.css': 'text/css; charset=utf-8',
  'app.js': 'text/javascript; charset=utf-8',
  'logo.svg': 'image/svg+xml',
};

export function contarPorSecao(somentePublicados) {
  const linhas = db.prepare(`SELECT secao, COUNT(*) AS n FROM conteudos
    ${somentePublicados ? 'WHERE publicado = 1' : ''} GROUP BY secao`).all();
  return Object.fromEntries(linhas.map((l) => [l.secao, l.n]));
}

export async function rotaPublica(req, res, url, sessao) {
  if (req.method !== 'GET' && req.method !== 'HEAD') throw new ErroHttp(405, 'Método não permitido.');
  const caminho = url.pathname;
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

  const ajustes = lerAjustes();

  if (caminho === '/') {
    return enviarHtml(res, telas.inicio({
      ajustes,
      destaques: listar({ destaque: true, limite: 6 }),
      recentes: listar({ limite: 6 }),
      totais: contarPorSecao(true),
    }));
  }

  if (caminho === '/busca' || (m = caminho.match(/^\/secao\/([\w-]+)$/))) {
    const secao = caminho === '/busca' ? null : secaoPorSlug(m[1]);
    if (secao === undefined) throw new ErroHttp(404, 'Seção não encontrada.');
    const busca = (url.searchParams.get('q') || '').slice(0, 100);
    const categoria = url.searchParams.get('categoria') || '';
    const pagina = Math.max(1, Math.floor(Number(url.searchParams.get('pagina'))) || 1);
    const itens = listar({
      secao: secao?.slug, busca, categoria, limite: POR_PAGINA + 1, deslocamento: (pagina - 1) * POR_PAGINA,
    });
    return enviarHtml(res, telas.lista({
      ajustes, secao, busca, categoria, pagina, categorias: categorias(),
      itens: itens.slice(0, POR_PAGINA), temMais: itens.length > POR_PAGINA,
    }));
  }

  if ((m = caminho.match(/^\/conteudo\/(\d+)$/))) {
    const c = obter(m[1]);
    if (!c || (!c.publicado && !sessao)) throw new ErroHttp(404, 'Conteúdo não encontrado.');
    return enviarHtml(res, telas.detalhe({ ajustes, c, arquivos: arquivosDe(c.id), rascunho: !c.publicado }));
  }

  if (caminho === '/sobre') return enviarHtml(res, telas.sobre({ ajustes }));

  throw new ErroHttp(404, 'Página não encontrada.');
}
