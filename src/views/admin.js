import { SECOES, TIPOS, LIMITE_ENVIO_MB, secaoPorSlug } from '../config.js';
import { esc, formatarData, formatarTamanho } from '../util.js';
import { SENHA_MINIMA } from '../auth.js';
import { paginaAdmin, paginaSimples } from './layout.js';
import { AREAS, PUBLICOS } from '../areas.js';
import { CRITERIOS, ABERTAS, avaliacaoAberta } from '../avaliacao.js';

const csrf = (sessao) => `<input type="hidden" name="csrf" value="${esc(sessao.csrf)}">`;
const erros = (lista) => lista?.length
  ? `<div class="alerta erro" role="alert">${lista.map((e) => `<p>${esc(e)}</p>`).join('')}</div>` : '';

const mostrarSenha = '<label class="opcao"><input type="checkbox" data-mostrar-senha> Mostrar senha</label>';

export const login =({ erro } = {}) => paginaSimples('Entrar', `
  <h1>Área do administrador</h1>
  ${erros(erro && [erro])}
  <form method="post" action="/admin/entrar" class="formulario">
    <label>Usuário <input name="usuario" autocomplete="username" required autofocus></label>
    <label>Senha <input type="password" name="senha" autocomplete="current-password" required></label>
    ${mostrarSenha}
    <button class="botao">Entrar</button>
  </form>
  <p><a href="/">← Voltar ao site</a></p>`);

export const instalar = ({ erro, email = '', usuario = '' } = {}) => paginaSimples('Primeiro acesso', `
  <h1>Primeiro acesso</h1>
  <p>Crie a conta do administrador.</p>
  ${erros(erro && [erro])}
  <form method="post" action="/admin/instalar" class="formulario">
    <label>E-mail <input type="email" name="email" value="${esc(email)}" autocomplete="email" required autofocus maxlength="200"></label>
    <label>Usuário <input name="usuario" value="${esc(usuario)}" autocomplete="username" required minlength="3"></label>
    <label>Senha (mínimo de ${SENHA_MINIMA} caracteres)
      <input type="password" name="senha" autocomplete="new-password" required minlength="${SENHA_MINIMA}"></label>
    ${mostrarSenha}
    <button class="botao">Criar conta</button>
  </form>`);

export const painel = ({ sessao, totais, recentes }) => paginaAdmin({ titulo: 'Painel', sessao, conteudo: `
  <h1>Painel administrativo</h1>
  <p>Escolha uma seção para publicar. Tudo o que for salvo como <strong>publicado</strong> aparece imediatamente no site.</p>
  <ul class="secoes">${SECOES.map((s) => `
    <li><div>
      <span class="icone" aria-hidden="true">${s.icone}</span>
      <strong>${esc(s.nome)}</strong>
      <small>${totais[s.slug] || 0} item(ns)</small>
      <a class="botao" href="/admin/conteudos/novo?secao=${s.slug}" aria-label="Adicionar em ${esc(s.nome)}">+ Adicionar</a>
      <a href="/admin/conteudos?secao=${s.slug}" aria-label="Gerenciar ${esc(s.nome)}">Gerenciar</a>
    </div></li>`).join('')}
  </ul>
  <h2>Últimas alterações</h2>
  ${tabela(recentes)}` });

const tabela = (itens) => itens.length ? `<div class="rolagem"><table>
  <thead><tr><th>Título</th><th>Seção</th><th>Categoria</th><th>Situação</th><th>Atualizado</th><th>Ações</th></tr></thead>
  <tbody>${itens.map((c) => `<tr>
    <td><a href="/admin/conteudos/${c.id}">${esc(c.titulo)}</a>${c.destaque ? ' ⭐' : ''}</td>
    <td data-rotulo="Seção">${esc(secaoPorSlug(c.secao).nome)}</td>
    <td data-rotulo="Categoria">${esc(c.categoria || '—')}</td>
    <td data-rotulo="Situação"><span class="situacao ${c.publicado ? 'on' : 'off'}">${c.publicado ? 'Publicado' : 'Rascunho'}</span></td>
    <td data-rotulo="Atualizado">${formatarData(c.atualizado_em)}</td>
    <td class="acoes">
      <a href="/admin/conteudos/${c.id}">Editar</a>
      <a href="/conteudo/${c.id}" target="_blank">Ver</a>
      <a class="perigo" href="/admin/conteudos/${c.id}/excluir">Excluir</a>
    </td></tr>`).join('')}
  </tbody></table></div>` : '<p class="vazio">Nenhum conteúdo encontrado.</p>';

export const listaConteudos = ({ sessao, itens, secao, busca, mensagem }) => paginaAdmin({ titulo: 'Conteúdos', sessao, mensagem, conteudo: `
  <h1>Conteúdos</h1>
  <p><a class="botao" href="/admin/conteudos/novo${secao ? `?secao=${esc(secao)}` : ''}">+ Novo conteúdo</a></p>
  <form class="filtros" action="/admin/conteudos">
    <label>Seção <select name="secao"><option value="">Todas</option>
      ${SECOES.map((s) => `<option value="${s.slug}"${s.slug === secao ? ' selected' : ''}>${esc(s.nome)}</option>`).join('')}
    </select></label>
    <label>Palavra-chave <input type="search" name="q" value="${esc(busca)}"></label>
    <button class="botao claro">Filtrar</button>
  </form>
  ${tabela(itens)}` });

export function formulario({ sessao, c, arquivos = [], categorias, erro, mensagem }) {
  const marcado = (v) => (v ? ' checked' : '');
  const acao = c.id ? `/admin/conteudos/${c.id}` : '/admin/conteudos/novo';
  const aceitos = Object.keys(TIPOS).map((e) => `.${e}`).join(',');
  return paginaAdmin({ titulo: c.id ? 'Editar conteúdo' : 'Novo conteúdo', sessao, mensagem, conteudo: `
    <h1>${c.id ? 'Editar conteúdo' : 'Novo conteúdo'}</h1>
    ${erros(erro)}
    ${erro?.length ? '<p>Se havia arquivos selecionados, escolha-os novamente antes de salvar.</p>' : ''}
    <form method="post" action="${acao}" enctype="multipart/form-data" class="formulario largo" data-limite-mb="${LIMITE_ENVIO_MB}">
      ${csrf(sessao)}
      <label>Seção
        <select name="secao" required>
          <option value="">Escolha…</option>
          ${SECOES.map((s) => `<option value="${s.slug}"${s.slug === c.secao ? ' selected' : ''}>${esc(s.nome)}</option>`).join('')}
        </select></label>
      <label>Título <input name="titulo" value="${esc(c.titulo)}" required maxlength="200"></label>
      <label>Resumo <small>uma ou duas frases que aparecem na listagem</small>
        <textarea name="resumo" rows="2" maxlength="500">${esc(c.resumo)}</textarea></label>
      <label>Texto completo <small>linha em branco separa parágrafos; "## " cria subtítulo; "- " cria lista; links ficam clicáveis</small>
        <textarea name="texto" rows="12">${esc(c.texto)}</textarea></label>
      <label>Categoria
        <select name="categoria_id"><option value="">Sem categoria</option>
          ${categorias.map((k) => `<option value="${k.id}"${k.id === c.categoria_id ? ' selected' : ''}>${esc(k.nome)}</option>`).join('')}
        </select></label>
      <label>Autoria <small>professor(a) ou equipe responsável</small>
        <input name="autoria" value="${esc(c.autoria)}" maxlength="200"></label>
      <label>Mostrar também na área
        <select name="area"><option value="">Nenhuma</option>
          ${AREAS.map((a) => `<option value="${a.slug}"${a.slug === c.area ? ' selected' : ''}>${esc(a.nome)}</option>`).join('')}
        </select></label>
      <label>Público indicado
        <select name="publico"><option value="">Não informado</option>
          ${PUBLICOS.map((p) => `<option${p === c.publico ? ' selected' : ''}>${esc(p)}</option>`).join('')}
        </select></label>
      <label>Finalidade pedagógica <small>para que serve, ligada a um objetivo</small>
        <textarea name="finalidade" rows="2" maxlength="500">${esc(c.finalidade)}</textarea></label>
      <label>Orientações de utilização
        <textarea name="orientacoes_uso" rows="3" maxlength="1000">${esc(c.orientacoes_uso)}</textarea></label>
      <label>Condições de acesso <small>internet, cadastro, custo, equipamento, licença</small>
        <input name="acesso" value="${esc(c.acesso)}" maxlength="500"></label>
      <label>Link de vídeo <small>YouTube, Vimeo ou Google Drive</small>
        <input type="url" name="video_url" value="${esc(c.video_url)}"></label>
      <label>Link externo <small>site, formulário, apresentação online etc.</small>
        <input type="url" name="link_url" value="${esc(c.link_url)}"></label>
      ${arquivos.length ? `<fieldset><legend>Arquivos já enviados (marque para remover)</legend>
        ${arquivos.map((a) => `<label class="opcao"><input type="checkbox" name="remover" value="${a.id}">
          <a href="/arquivo/${a.id}" target="_blank">${esc(a.nome_original)}</a> <small>${formatarTamanho(a.tamanho)}</small></label>`).join('')}
      </fieldset>` : ''}
      <label>Adicionar arquivos <small>PDF, imagens, vídeos, apresentações e documentos; até ${LIMITE_ENVIO_MB} MB por envio. A primeira imagem vira a capa.</small>
        <input type="file" name="arquivos" multiple accept="${aceitos}"></label>
      <label class="opcao"><input type="checkbox" name="autorizado"${marcado(c.autorizado)}>
        Analisado e autorizado por escrito pelos envolvidos (obrigatório para publicar em Práticas exitosas)</label>
      <label class="opcao"><input type="checkbox" name="publicado"${marcado(c.publicado)}> Publicado (visível no site)</label>
      <label class="opcao"><input type="checkbox" name="destaque"${marcado(c.destaque)}> Destacar na página inicial</label>
      <p class="botoes">
        <button class="botao">Salvar</button>
        <a class="botao claro" href="/admin/conteudos">Voltar</a>
        ${c.id ? `<a href="/conteudo/${c.id}" target="_blank">Ver no site</a>
          <a class="perigo" href="/admin/conteudos/${c.id}/excluir">Excluir</a>` : ''}
      </p>
    </form>` });
}

export const confirmarExclusao = ({ sessao, titulo, aviso, acao, voltar }) => paginaAdmin({ titulo: 'Excluir', sessao, conteudo: `
  <h1>Excluir “${esc(titulo)}”?</h1>
  <p class="alerta erro">${esc(aviso)}</p>
  <form method="post" action="${acao}" class="botoes">
    ${csrf(sessao)}
    <button class="botao vermelho">Sim, excluir</button>
    <a class="botao claro" href="${voltar}">Cancelar</a>
  </form>` });

export const categorias = ({ sessao, lista, mensagem, erro }) => paginaAdmin({ titulo: 'Categorias', sessao, mensagem, conteudo: `
  <h1>Categorias</h1>
  ${erros(erro && [erro])}
  <form method="post" action="/admin/categorias" class="filtros">
    ${csrf(sessao)}
    <label>Nova categoria <input name="nome" required maxlength="80"></label>
    <button class="botao">Adicionar</button>
  </form>
  <ul class="lista-categorias">${lista.map((k) => `<li>
    <form method="post" action="/admin/categorias/${k.id}">
      ${csrf(sessao)}
      <input name="nome" value="${esc(k.nome)}" required maxlength="80" aria-label="Nome da categoria">
      <button class="botao claro">Renomear</button>
    </form>
    <small>${k.total} conteúdo(s)</small>
    <a class="perigo" href="/admin/categorias/${k.id}/excluir">Excluir</a>
  </li>`).join('')}</ul>` });

export const textos = ({ sessao, ajustes, mensagem }) => paginaAdmin({ titulo: 'Textos do site', sessao, mensagem, conteudo: `
  <h1>Textos do site</h1>
  <form method="post" action="/admin/textos" class="formulario largo">
    ${csrf(sessao)}
    <label>Frase principal da página inicial <input name="chamada" value="${esc(ajustes.chamada)}" required maxlength="200"></label>
    <label>Texto de boas-vindas <textarea name="boas_vindas" rows="3">${esc(ajustes.boas_vindas)}</textarea></label>
    <label>Aviso na página inicial <small>deixe vazio para não mostrar</small>
      <textarea name="aviso" rows="3">${esc(ajustes.aviso)}</textarea></label>
    <label>Página “Sobre” <textarea name="sobre" rows="14">${esc(ajustes.sobre)}</textarea></label>
    <label>Contato (rodapé) <input name="contato" value="${esc(ajustes.contato)}" maxlength="200"></label>
    <label>Objetivo do projeto (página inicial) <textarea name="objetivo" rows="4">${esc(ajustes.objetivo)}</textarea></label>
    <label>Tecnologias na EJA (página inicial) <textarea name="importancia" rows="4">${esc(ajustes.importancia)}</textarea></label>
    ${AREAS.map((a) => `<label>Orientações: ${esc(a.nome)} <small>cada linha iniciada por "## " abre um tópico; apague tudo para voltar ao texto original</small>
      <textarea name="area_${a.slug}" rows="14">${esc(ajustes[`area_${a.slug}`])}</textarea></label>`).join('')}
    <p><button class="botao">Salvar textos</button></p>
  </form>` });

export function avaliacao({ sessao, ajustes, erro, mensagem, respostas }) {
  const aberta = avaliacaoAberta(ajustes);
  return paginaAdmin({ titulo: 'Avaliação', sessao, mensagem, conteudo: `
    <h1>Avaliação do produto educacional</h1>
    <p>Situação: <span class="situacao ${aberta ? 'on' : 'off'}">${aberta ? 'Recebendo respostas' : 'Formulário fechado'}</span>
      · <a href="/avaliacao" target="_blank">Ver a página pública</a></p>
    ${erros(erro && [erro])}
    <form method="post" action="/admin/avaliacao" class="formulario largo">
      ${csrf(sessao)}
      <label>Termo de participação <small>use o texto aprovado (finalidade, participação voluntária, anonimato, riscos, uso dos dados, contatos)</small>
        <textarea name="avaliacao_termo" rows="10">${esc(ajustes.avaliacao_termo)}</textarea></label>
      <label class="opcao"><input type="checkbox" name="aberta"${aberta ? ' checked' : ''}> Abrir o formulário ao público</label>
      <label class="opcao"><input type="checkbox" name="autorizado"${aberta ? ' checked' : ''}> Confirmo que há as autorizações éticas e institucionais necessárias</label>
      <p><button class="botao">Salvar</button></p>
    </form>
    <h2>Respostas recebidas: ${respostas.length}</h2>
    ${respostas.length ? `<p><a class="botao claro" href="/admin/avaliacao/exportar">⬇ Exportar planilha (CSV)</a></p>
      ${respostas.map((r) => `<details class="topico"><summary>Resposta nº ${r.id} · ${esc(r.perfil)} · ${esc(r.criado_em)}</summary>
        <dl class="ficha">${[...CRITERIOS, ...ABERTAS].map(([chave, nome]) =>
    `<dt>${esc(nome)}</dt><dd>${esc(r.respostas[chave] || '—')}</dd>`).join('')}</dl>
        <p><a class="perigo" href="/admin/avaliacao/${r.id}/excluir">Excluir esta resposta</a></p>
      </details>`).join('')}` : '<p class="vazio">Nenhuma resposta até agora.</p>'}` });
}

export const conta = ({ sessao, mensagem, erro }) => paginaAdmin({ titulo: 'Conta', sessao, mensagem, conteudo: `
  <h1>Conta do administrador</h1>
  ${erros(erro && [erro])}
  <form method="post" action="/admin/conta" class="formulario">
    ${csrf(sessao)}
    <label>Usuário <input name="usuario" value="${esc(sessao.usuario)}" required minlength="3" autocomplete="username"></label>
    <label>E-mail <input type="email" name="email" value="${esc(sessao.email)}" required maxlength="200" autocomplete="email"></label>
    <label>Senha atual <input type="password" name="atual" required autocomplete="current-password"></label>
    <label>Nova senha <small>deixe vazio para manter; mínimo de ${SENHA_MINIMA} caracteres</small>
      <input type="password" name="nova" minlength="${SENHA_MINIMA}" autocomplete="new-password"></label>
    <label>Repita a nova senha <input type="password" name="repetir" autocomplete="new-password"></label>
    <p><button class="botao">Salvar conta</button></p>
  </form>
  <h2>Cópia de segurança</h2>
  <p>Baixe um arquivo ZIP com todos os conteúdos e arquivos. Faça isso pelo menos uma vez por mês e guarde em outro lugar.</p>
  <form method="post" action="/admin/backup">
    ${csrf(sessao)}
    <button class="botao">⬇ Baixar cópia de segurança</button>
  </form>` });
