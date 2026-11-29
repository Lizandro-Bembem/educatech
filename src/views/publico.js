import { SECOES, secaoPorSlug } from '../config.js';
import { esc, formatarTexto, formatarData, formatarTamanho, enderecoIncorporado, linkSeguro, nomeDeArquivo } from '../util.js';
import { paginaPublica } from './layout.js';
import { AREAS, PUBLICOS, PRINCIPIOS, areaPorSlug } from '../areas.js';
import { CRITERIOS, ESCALA, PERFIS, ABERTAS } from '../avaliacao.js';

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
      ${c.publico ? `<p class="meta">Público: ${esc(c.publico)}</p>` : ''}
      <p class="meta">Atualizado em ${formatarData(c.atualizado_em)}</p>
    </div>
  </article>`;
}

const grade = (itens, vazio) => itens.length
  ? `<div class="grade">${itens.map(cartao).join('')}</div>`
  : `<p class="vazio">${esc(vazio)}</p>`;

export function inicio({ ajustes, destaques, recentes, totais }) {
  return paginaPublica({ titulo: 'Início', ativa: 'inicio', ajustes, conteudo: `
    <section class="destaque-principal"><div class="area com-imagem">
      <div>
        <p class="sobretitulo">EducaTech · Ambiente digital pedagógico para a EJA</p>
        <h1>${esc(ajustes.chamada)}</h1>
        <p>${esc(ajustes.boas_vindas)}</p>
        <p class="botoes"><a class="botao destaque" href="/formacao">Sou professor(a)</a>
          <a class="botao destaque" href="/gestao">Sou da gestão</a></p>
      </div>
      <img src="/static/inicio.svg" width="360" height="260" alt="Ilustração de três adultos estudando com notebook e celular diante de uma tela.">
    </div></section>
    <div class="area">
      ${ajustes.aviso ? `<div class="alerta aviso"><strong>Aviso:</strong> ${formatarTexto(ajustes.aviso)}</div>` : ''}
      <div class="blocos">
        <section><h2>Objetivo</h2><p>${esc(ajustes.objetivo)}</p></section>
        <section><h2>Tecnologias na EJA</h2><p>${esc(ajustes.importancia)}</p></section>
        <section><h2>Para quem é</h2><ul>
          <li>Professores e professoras da EJA</li>
          <li>Direção e vice-direção</li>
          <li>Coordenação pedagógica</li>
          <li>Profissionais da gestão e da organização do trabalho educativo</li>
        </ul></section>
      </div>
      <h2>Acesso rápido</h2>
      <ul class="secoes">${[
    ...AREAS.map((a) => [a.caminho, a.icone, a.curto, a.desc]),
    ['/biblioteca', '🗂️', 'Biblioteca digital', 'Todos os materiais, com busca e filtros.'],
    ['/secao/praticas', '🌟', 'Experiências', 'Relatos autorizados de práticas na EJA.'],
    ['/avaliacao', '📝', 'Avaliação', 'Ajude a aprimorar o EducaTech.'],
  ].map(([href, icone, nome, desc]) => `
        <li><a href="${href}"><span class="icone" aria-hidden="true">${icone}</span>
          <strong>${esc(nome)}</strong><span>${esc(desc)}</span></a></li>`).join('')}
      </ul>
      <h2>Materiais por tipo</h2>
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

const opcoes = (lista, atual) => lista.map(([valor, nome]) =>
  `<option value="${esc(valor)}"${String(valor) === atual ? ' selected' : ''}>${esc(nome)}</option>`).join('');

// "Práticas exitosas" tem item próprio no menu; as demais seções ficam dentro da Biblioteca.
const itemDoMenu = (slug) => (slug === 'praticas' ? 'praticas' : 'biblioteca');

const avisoExperiencias = (contato) => `<div class="alerta">
  <p><strong>Como uma experiência chega aqui:</strong> não há publicação aberta ou automática. O relato é entregue à equipe
    responsável, passa por análise, autorização por escrito e moderação, e só então é publicado.</p>
  <p><a href="/busca?q=relato+de+experiencia">Ver o roteiro para relato</a>${contato ? ` · Contato: ${esc(contato)}` : ''}</p>
</div>`;

export function lista({ ajustes, secao, categorias, itens, categoria, publico, tipo, busca, pagina, temMais, caminho, totais, areas }) {
  const acao = secao ? `/secao/${secao.slug}` : caminho;
  const filtros = { q: busca, categoria, publico, ...(secao ? {} : { secao: tipo }) };
  const endereco = (p) => `${acao}?${new URLSearchParams({ ...filtros, pagina: p })}`;
  const filtrado = Object.values(filtros).some(Boolean);
  const titulo = secao ? secao.nome : caminho === '/busca' && busca ? 'Resultados da busca' : 'Biblioteca digital';
  return paginaPublica({ titulo, ativa: itemDoMenu(secao?.slug), ajustes, conteudo: `
    <div class="area">
      <h1>${secao ? `<span aria-hidden="true">${secao.icone}</span> ` : ''}${esc(titulo)}</h1>
      <p class="lead">${esc(secao ? secao.desc : 'Tutoriais, documentos, modelos, roteiros e recursos para o trabalho na EJA.')}</p>
      ${secao?.slug === 'praticas' ? avisoExperiencias(ajustes.contato) : ''}
      ${secao ? '' : `<nav class="atalhos" aria-label="Tipos de material">${SECOES.map((s) =>
    `<a href="/secao/${s.slug}"><span aria-hidden="true">${s.icone}</span> ${esc(s.nome)} (${totais[s.slug] || 0})</a>`).join('')}</nav>`}
      <form class="filtros" action="${acao}">
        <label>Palavra-chave <input type="search" name="q" value="${esc(busca)}"></label>
        ${secao ? '' : `<label>Tipo <select name="secao"><option value="">Todos</option>
          ${opcoes(SECOES.map((s) => [s.slug, s.nome]), tipo)}</select></label>`}
        <label>Categoria <select name="categoria"><option value="">Todas</option>
          ${opcoes(categorias.map((k) => [k.id, k.nome]), categoria)}</select></label>
        <label>Público <select name="publico"><option value="">Todos</option>
          ${opcoes(PUBLICOS.map((p) => [p, p]), publico)}</select></label>
        <button class="botao">Filtrar</button>
        ${filtrado ? `<a href="${acao}">Limpar filtros</a>` : ''}
      </form>
      ${areas.length ? `<p class="alerta">Orientações relacionadas: ${areas.map((a) =>
    `<a href="${a.caminho}">${esc(a.nome)}</a>`).join(' · ')}</p>` : ''}
      ${grade(itens, filtrado ? 'Nenhum material encontrado com esses filtros.'
    : secao?.slug === 'praticas' ? 'Ainda não há experiências autorizadas para apresentação.' : 'Ainda não há materiais nesta seção.')}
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
  const area = areaPorSlug(c.area);
  const ficha = [
    ['Finalidade pedagógica', c.finalidade], ['Público indicado', c.publico],
    ['Orientações de utilização', c.orientacoes_uso], ['Condições de acesso', c.acesso],
  ].filter(([, valor]) => valor);
  return paginaPublica({ titulo: c.titulo, ativa: itemDoMenu(c.secao), ajustes, conteudo: `
    <article class="area leitura">
      <p class="trilha"><a href="/">Início</a> › <a href="/secao/${secao.slug}">${esc(secao.nome)}</a>
        ${area ? ` · Área: <a href="${area.caminho}">${esc(area.curto)}</a>` : ''}</p>
      ${rascunho ? '<p class="alerta aviso">Rascunho: somente o administrador vê esta página.</p>' : ''}
      <h1>${esc(c.titulo)}</h1>
      <p class="meta">${c.autoria ? `Por ${esc(c.autoria)} · ` : ''}${c.categoria ? `${esc(c.categoria)} · ` : ''}Atualizado em ${formatarData(c.atualizado_em)}</p>
      ${c.resumo ? `<p class="lead">${esc(c.resumo)}</p>` : ''}
      ${ficha.length ? `<dl class="ficha">${ficha.map(([nome, valor]) => `<dt>${nome}</dt><dd>${esc(valor)}</dd>`).join('')}</dl>` : ''}
      ${c.texto ? `<p class="botoes nao-imprimir">
        <a class="botao" href="/conteudo/${c.id}/baixar" download="${esc(nomeDeArquivo(c.titulo))}.docx">⬇ Baixar em Word</a>
        <button type="button" class="botao claro" data-acao="imprimir">🖨 Imprimir ou salvar em PDF</button></p>
      <p class="dica nao-imprimir">O arquivo Word abre no Microsoft Word, no LibreOffice (gratuito) ou no Google Docs.
        Se o computador não tiver nenhum deles, use “Imprimir ou salvar em PDF”.</p>` : ''}
      ${video ? `<details class="topico nao-imprimir"><summary>▶ Carregar vídeo (consome dados de internet)</summary>
        <div class="video"><iframe src="${esc(video)}" title="Vídeo: ${esc(c.titulo)}" allow="fullscreen; picture-in-picture; encrypted-media" allowfullscreen loading="lazy"></iframe></div>
        <p><a href="${esc(linkSeguro(c.video_url))}" target="_blank" rel="noopener noreferrer">Abrir o vídeo no site de origem ↗</a></p></details>` : ''}
      <div class="texto">${formatarTexto(c.texto)}</div>
      ${c.link_url ? `<p><a class="botao claro" href="${esc(linkSeguro(c.link_url))}" target="_blank" rel="noopener noreferrer">Acessar link relacionado ↗</a></p>` : ''}
      ${imagens.length ? `<h2>Imagens</h2><div class="galeria">${imagens.map((a) =>
    `<a href="/arquivo/${a.id}" target="_blank"><img src="/arquivo/${a.id}" alt="${esc(a.nome_original)}" loading="lazy"></a>`).join('')}</div>` : ''}
      ${outros.length ? `<h2>Arquivos para consulta e download</h2><ul class="anexos">${outros.map(anexo).join('')}</ul>` : ''}
    </article>` });
}

export function area({ ajustes, area: a, topicos, itens }) {
  return paginaPublica({ titulo: a.curto, ativa: a.slug, ajustes, conteudo: `
    <section class="destaque-principal compacto"><div class="area com-imagem">
      <div>
        <h1>${esc(a.nome)}</h1>
        <p>${esc(a.desc)}</p>
        <p class="sobretitulo">Para: ${esc(a.publico)}</p>
      </div>
      <img src="${a.imagem}" width="240" height="170" alt="${esc(a.alt)}">
    </div></section>
    <div class="area leitura">
      <h2>Orientações</h2>
      <p class="meta">Toque em um tema para abrir. São sugestões para análise e adaptação à realidade da escola.</p>
      ${topicos.map((t, i) => `<details class="topico"${i === 0 ? ' open' : ''}><summary>${esc(t.titulo)}</summary>
        <div class="texto">${formatarTexto(t.corpo)}</div></details>`).join('')}
    </div>
    <div class="area">
      <h2>Materiais desta área</h2>
      ${grade(itens, 'Ainda não há materiais nesta área.')}
      <p><a class="botao claro" href="/biblioteca">Ver toda a biblioteca</a></p>
    </div>` });
}

export function avaliacao({ ajustes, aberta, enviado, erros, dados = {} }) {
  const formulario = () => `
    <h2>Termo de participação</h2>
    <div class="alerta texto">${formatarTexto(ajustes.avaliacao_termo)}</div>
    ${erros ? `<div class="alerta erro" role="alert">${erros.map((e) => `<p>${esc(e)}</p>`).join('')}</div>` : ''}
    <form method="post" action="/avaliacao" class="formulario largo">
      <label class="opcao"><input type="checkbox" name="consentimento" required> Li o termo e concordo em participar.</label>
      <label>Seu perfil <select name="perfil" required><option value="">Escolha…</option>
        ${opcoes(PERFIS.map((p) => [p, p]), dados.perfil)}</select></label>
      ${CRITERIOS.map(([chave, nome]) => `<fieldset class="escala"><legend>${esc(nome)}</legend>
        ${ESCALA.map((nivel) => `<label class="opcao"><input type="radio" name="${chave}" value="${nivel}" required${dados[chave] === nivel ? ' checked' : ''}> ${nivel}</label>`).join('')}
      </fieldset>`).join('')}
      ${ABERTAS.map(([chave, nome]) => `<label>${esc(nome)} <small>opcional; não escreva nomes ou dados pessoais</small>
        <textarea name="${chave}" rows="4" maxlength="2000">${esc(dados[chave])}</textarea></label>`).join('')}
      <p><button class="botao">Enviar avaliação</button></p>
    </form>`;
  let corpo = '<p class="alerta aviso">O formulário ainda não está aberto. Ele será disponibilizado quando houver as autorizações éticas e institucionais necessárias.</p>';
  if (enviado) corpo = '<p class="alerta sucesso" role="status">Avaliação recebida. Obrigado pela contribuição!</p>';
  else if (aberta) corpo = formulario();
  return paginaPublica({ titulo: 'Avaliação', ativa: 'avaliacao', ajustes, conteudo: `
    <div class="area leitura">
      <h1>Avaliação do EducaTech</h1>
      <p class="lead">Esta é a versão inicial do produto educacional. O formulário é um instrumento de apoio para que professores e gestão indiquem o que aprimorar.</p>
      <p>Aspectos considerados:</p>
      <ul>${CRITERIOS.map(([, nome]) => `<li>${esc(nome)}</li>`).join('')}</ul>
      ${corpo}
    </div>` });
}

export const sobre = ({ ajustes }) => paginaPublica({ titulo: 'Sobre', ativa: 'sobre', ajustes, conteudo: `
  <article class="area leitura">
    <h1>Sobre o EducaTech</h1>
    <div class="texto">${formatarTexto(ajustes.sobre)}</div>
    <h2>Princípios pedagógicos</h2>
    <ul class="principios">${PRINCIPIOS.map(([icone, nome, desc]) =>
    `<li><span aria-hidden="true">${icone}</span> <strong>${nome}:</strong> ${desc}</li>`).join('')}</ul>
  </article>` });

export const erro = ({ ajustes, mensagem }) => paginaPublica({ titulo: 'Ops', ajustes, conteudo: `
  <div class="area leitura">
    <h1>Ops!</h1>
    <p class="lead">${esc(mensagem)}</p>
    <p><a class="botao" href="/">Voltar ao início</a></p>
  </div>` });
