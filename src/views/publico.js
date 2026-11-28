import { SECOES, secaoPorSlug } from '../config.js';
import { esc, formatarTexto, formatarData, formatarTamanho, enderecoIncorporado, linkSeguro } from '../util.js';
import { paginaPublica } from './layout.js';

const IMAGENS = ['jpg', 'jpeg', 'png', 'gif', 'webp'];

function cartao(c) {
  const secao = secaoPorSlug(c.secao);
  return `<article class="cartao">
    ${c.capa_id
    ? `<img src="/arquivo/${c.capa_id}" alt="" loading="lazy">`
    : `<div class="sem-capa" aria-hidden="true">${secao.icone}</div>`}
    <div class="cartao-corpo">
      <p class="etiquetas"><span>${esc(secao.nome)}</span>${c.categoria ? `<span class="cat">${esc(c.categoria)}</span>` : ''}</p>
      <h3><a href="/conteudo/${c.id}">${esc(c.titulo)}</a></h3>
      ${c.resumo ? `<p>${esc(c.resumo)}</p>` : ''}
      <p class="meta">Atualizado em ${formatarData(c.atualizado_em)}</p>
    </div>
  </article>`;
}

const grade = (itens, vazio) => itens.length
  ? `<div class="grade">${itens.map(cartao).join('')}</div>`
  : `<p class="vazio">${esc(vazio)}</p>`;

export function inicio({ ajustes, destaques, recentes, totais }) {
  return paginaPublica({ titulo: 'Início', ativa: 'inicio', ajustes, conteudo: `
    <section class="destaque-principal"><div class="area">
      <p class="sobretitulo">Plataforma digital de apoio ao professor</p>
      <h1>${esc(ajustes.chamada)}</h1>
      <p>${esc(ajustes.boas_vindas)}</p>
    </div></section>
    <div class="area">
      ${ajustes.aviso ? `<div class="alerta aviso"><strong>Aviso:</strong> ${formatarTexto(ajustes.aviso)}</div>` : ''}
      <h2>O que você encontra aqui</h2>
      <ul class="secoes">${SECOES.map((s) => `
        <li><a href="/secao/${s.slug}">
          <span class="icone" aria-hidden="true">${s.icone}</span>
          <strong>${esc(s.nome)}</strong>
          <span>${esc(s.desc)}</span>
          <small>${totais[s.slug] || 0} ${totais[s.slug] === 1 ? 'publicação' : 'publicações'}</small>
        </a></li>`).join('')}
      </ul>
      ${destaques.length ? `<h2>Em destaque</h2>${grade(destaques, '')}` : ''}
      <h2>Publicações recentes</h2>
      ${grade(recentes, 'Ainda não há publicações. Em breve novos materiais estarão disponíveis.')}
    </div>` });
}

export function lista({ ajustes, secao, categorias, itens, categoria, busca, pagina, temMais }) {
  const acao = secao ? `/secao/${secao.slug}` : '/busca';
  const endereco = (p) => `${acao}?${new URLSearchParams({ q: busca, categoria, pagina: p })}`;
  const titulo = secao ? secao.nome : 'Busca';
  return paginaPublica({ titulo, ativa: secao?.slug, ajustes, conteudo: `
    <div class="area">
      <h1>${secao ? `<span aria-hidden="true">${secao.icone}</span> ` : ''}${esc(titulo)}</h1>
      ${secao ? `<p class="lead">${esc(secao.desc)}</p>` : ''}
      <form class="filtros" action="${acao}">
        <label>Palavra-chave <input type="search" name="q" value="${esc(busca)}"></label>
        <label>Categoria <select name="categoria">
          <option value="">Todas</option>
          ${categorias.map((k) => `<option value="${k.id}"${String(k.id) === categoria ? ' selected' : ''}>${esc(k.nome)}</option>`).join('')}
        </select></label>
        <button class="botao">Filtrar</button>
        ${busca || categoria ? `<a href="${acao}">Limpar filtros</a>` : ''}
      </form>
      ${grade(itens, busca || categoria ? 'Nenhum material encontrado com esses filtros.' : 'Ainda não há materiais nesta seção.')}
      <p class="paginacao">
        ${pagina > 1 ? `<a class="botao claro" href="${esc(endereco(pagina - 1))}">← Anteriores</a>` : ''}
        ${temMais ? `<a class="botao claro" href="${esc(endereco(pagina + 1))}">Próximos →</a>` : ''}
      </p>
    </div>` });
}

function anexo(a) {
  const url = `/arquivo/${a.id}`;
  let previa = '';
  if (a.extensao === 'pdf') {
    previa = `<details><summary>Visualizar nesta página</summary>
      <iframe src="${url}" title="${esc(a.nome_original)}" loading="lazy"></iframe></details>`;
  } else if (a.extensao === 'mp4' || a.extensao === 'webm') {
    previa = `<video controls preload="metadata" src="${url}"></video>`;
  } else if (a.extensao === 'mp3') {
    previa = `<audio controls preload="none" src="${url}"></audio>`;
  }
  return `<li class="anexo">
    <div class="anexo-linha">
      <span class="tipo">${esc(a.extensao.toUpperCase())}</span>
      <span class="nome">${esc(a.nome_original)} <small>${formatarTamanho(a.tamanho)}</small></span>
      ${a.extensao === 'pdf' ? `<a class="botao claro" href="${url}" target="_blank">Abrir</a>` : ''}
      <a class="botao" href="${url}?baixar=1">Baixar</a>
    </div>
    ${previa}
  </li>`;
}

export function detalhe({ ajustes, c, arquivos, rascunho }) {
  const secao = secaoPorSlug(c.secao);
  const video = enderecoIncorporado(c.video_url);
  const imagens = arquivos.filter((a) => IMAGENS.includes(a.extensao));
  const outros = arquivos.filter((a) => !IMAGENS.includes(a.extensao));
  return paginaPublica({ titulo: c.titulo, ativa: c.secao, ajustes, conteudo: `
    <article class="area leitura">
      <p class="trilha"><a href="/">Início</a> › <a href="/secao/${secao.slug}">${esc(secao.nome)}</a></p>
      ${rascunho ? '<p class="alerta aviso">Rascunho: somente o administrador vê esta página.</p>' : ''}
      <h1>${esc(c.titulo)}</h1>
      <p class="meta">${c.autoria ? `Por ${esc(c.autoria)} · ` : ''}${c.categoria ? `${esc(c.categoria)} · ` : ''}Atualizado em ${formatarData(c.atualizado_em)}</p>
      ${c.resumo ? `<p class="lead">${esc(c.resumo)}</p>` : ''}
      ${video ? `<div class="video"><iframe src="${esc(video)}" title="Vídeo: ${esc(c.titulo)}" allow="fullscreen; picture-in-picture; encrypted-media" allowfullscreen loading="lazy"></iframe></div>` : ''}
      <div class="texto">${formatarTexto(c.texto)}</div>
      ${c.link_url ? `<p><a class="botao claro" href="${esc(linkSeguro(c.link_url))}" target="_blank" rel="noopener noreferrer">Acessar link relacionado ↗</a></p>` : ''}
      ${imagens.length ? `<h2>Imagens</h2><div class="galeria">${imagens.map((a) =>
    `<a href="/arquivo/${a.id}" target="_blank"><img src="/arquivo/${a.id}" alt="${esc(a.nome_original)}" loading="lazy"></a>`).join('')}</div>` : ''}
      ${outros.length ? `<h2>Arquivos para consulta e download</h2><ul class="anexos">${outros.map(anexo).join('')}</ul>` : ''}
    </article>` });
}

export const sobre = ({ ajustes }) => paginaPublica({ titulo: 'Sobre', ativa: 'sobre', ajustes, conteudo: `
  <article class="area leitura">
    <h1>Sobre o EducaTech</h1>
    <div class="texto">${formatarTexto(ajustes.sobre)}</div>
  </article>` });

export const erro = ({ ajustes, mensagem }) => paginaPublica({ titulo: 'Ops', ajustes, conteudo: `
  <div class="area leitura">
    <h1>Ops!</h1>
    <p class="lead">${esc(mensagem)}</p>
    <p><a class="botao" href="/">Voltar ao início</a></p>
  </div>` });
