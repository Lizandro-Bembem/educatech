import { AREAS } from '../areas.js';
import { esc } from '../util.js';

const documento = (titulo, corpo, classe = '') => `<!doctype html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no">
  <title>${esc(titulo)} · EducaTech</title>
  <meta name="description" content="EducaTech: ambiente digital de apoio à integração das tecnologias na Educação de Jovens e Adultos, para professores e gestão escolar.">
  <link rel="icon" href="/static/logo.svg" type="image/svg+xml">
  <link rel="stylesheet" href="/static/estilo.css">
  <script src="/static/app.js" defer></script>
</head>
<body class="${classe}">
  <a class="pular" href="#conteudo">Pular para o conteúdo</a>
${corpo}
</body>
</html>`;

const marca = `<a class="marca" href="/"><img src="/static/logo.svg" alt="" width="40" height="40">
  <span><strong>Educa<em>Tech</em></strong><small>C. E. Edvaldo Brandão Correia</small></span></a>`;

export function paginaPublica({ titulo, conteudo, ativa = '', ajustes }) {
  const link = (href, chave, nome) =>
    `<a href="${href}"${ativa === chave ? ' aria-current="page"' : ''}>${esc(nome)}</a>`;
  return documento(titulo, `
  <header class="topo">
    <div class="faixa-acessibilidade"><div class="area">
      ${ajustes.usuario ? `<span class="usuario-logado">👤 ${esc(ajustes.usuario)}</span>` : ''}
      <span>Acessibilidade:</span>
      <button type="button" data-acao="fonte-menor" aria-label="Diminuir o tamanho da letra">A−</button>
      <button type="button" data-acao="fonte-maior" aria-label="Aumentar o tamanho da letra">A+</button>
      <button type="button" data-acao="contraste">Alto contraste</button>
    </div></div>
    <div class="area topo-linha">
      ${marca}
      <form class="busca" action="/busca" role="search">
        <input type="search" name="q" placeholder="O que você procura?" aria-label="Buscar no site" required>
        <button>Buscar</button>
      </form>
    </div>
    <nav class="menu" aria-label="Áreas do site"><div class="area">
      ${link('/', 'inicio', 'Início')}
      ${AREAS.slice(0, 2).map((a) => link(a.caminho, a.slug, a.curto)).join('')}
      ${link('/biblioteca', 'biblioteca', 'Biblioteca')}
      ${link(AREAS[2].caminho, AREAS[2].slug, AREAS[2].curto)}
      ${link('/secao/praticas', 'praticas', 'Experiências')}
      ${link('/avaliacao', 'avaliacao', 'Avaliação')}
      ${link('/sobre', 'sobre', 'Sobre')}
    </div></nav>
  </header>
  <main id="conteudo">${conteudo}</main>
  <footer class="rodape"><div class="area">
    <p><strong>EducaTech</strong> · Educação, tecnologia, inovação e colaboração docente.</p>
    <p>Colégio Estadual Edvaldo Brandão Correia · Produto educacional de Mestrado – Universidade do Estado da Bahia (UNEB),
      Tecnologia e Educação de Jovens e Adultos (EJA).</p>
    ${ajustes.contato ? `<p>Contato: ${esc(ajustes.contato)}</p>` : ''}
    <p><a href="/admin">Área do administrador</a></p>
  </div></footer>`);
}

export function paginaAdmin({ titulo, conteudo, sessao, mensagem = '' }) {
  return documento(titulo, `
  <header class="topo-admin"><div class="area usuario-logado">👤 ${esc(sessao.usuario)}</div><div class="area">
    ${marca}
    <nav aria-label="Painel">
      <a href="/admin">Painel</a>
      <a href="/admin/conteudos">Conteúdos</a>
      <a href="/admin/categorias">Categorias</a>
      <a href="/admin/textos">Textos do site</a>
      <a href="/admin/avaliacao">Avaliação</a>
      <a href="/admin/conta">Conta e cópia de segurança</a>
      <a href="/" target="_blank">Ver site ↗</a>
      <form method="post" action="/admin/sair">
        <input type="hidden" name="csrf" value="${esc(sessao.csrf)}">
        <button class="botao claro">Sair</button>
      </form>
    </nav>
  </div></header>
  <main id="conteudo" class="area">
    ${mensagem ? `<p class="alerta sucesso" role="status">${esc(mensagem)}</p>` : ''}
    ${conteudo}
  </main>`, 'admin');
}

export const paginaSimples = (titulo, conteudo) => documento(titulo, `
  <main id="conteudo" class="cartao-central">
    ${marca}
    ${conteudo}
  </main>`, 'simples');
