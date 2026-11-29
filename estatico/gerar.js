// Gera o site SEM SERVIDOR (pasta docs/) a partir do conteúdo publicado no painel do seu computador.
// Usuários, sessões, rascunhos e avaliações nunca são copiados.
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { RAIZ, PASTA_ARQUIVOS, SECOES } from '../src/config.js';
import { lerAjustes } from '../src/db.js';
import { inserirModelos } from '../src/modelos.js';
import { listar, arquivosDe, categorias } from '../src/conteudos.js';
import { AREAS, topicos } from '../src/areas.js';
import { contarPorSecao, wordDe } from '../src/rotas/publico.js';
import * as telas from '../src/views/publico.js';
import { esc, normalizar, linkSeguro } from '../src/util.js';
import { paginaConta, paginaMeuEspaco, blocoMaterial } from './paginas.js';

const ORIGEM = path.join(RAIZ, 'estatico');
const SAIDA = path.resolve(process.env.PASTA_SITE || path.join(RAIZ, 'docs'));
const MARCA = '.gerado-pelo-educatech';

const janela = {};
vm.runInNewContext(fs.readFileSync(process.env.CONFIG_SITE || path.join(ORIGEM, 'config.js'), 'utf8'), { window: janela });
const config = janela.EDUCATECH;

// Impede publicar por engano a chave secreta do Supabase.
function chaveSecreta(chave) {
  if (chave.startsWith('sb_secret_')) return true;
  try {
    return JSON.parse(Buffer.from(chave.split('.')[1], 'base64url')).role === 'service_role';
  } catch {
    return false;
  }
}
if (chaveSecreta(String(config.supabaseChave))) {
  console.error('ERRO: a chave em estatico/config.js é SECRETA. Use a chave pública (anon/publishable).');
  process.exit(1);
}

// Só apaga uma pasta que este gerador criou.
if (fs.existsSync(SAIDA) && fs.readdirSync(SAIDA).length && !fs.existsSync(path.join(SAIDA, MARCA))) {
  console.error(`ERRO: ${SAIDA} já tem arquivos que não foram gerados por este programa.`);
  process.exit(1);
}

inserirModelos();
const ajustes = lerAjustes();
const itens = listar({ limite: 100_000 });
const anexos = new Map(itens.flatMap((c) => arquivosDe(c.id)).map((a) => [String(a.id), a]));

fs.rmSync(SAIDA, { recursive: true, force: true });
for (const pasta of ['arquivos', 'word']) fs.mkdirSync(path.join(SAIDA, pasta), { recursive: true });
const gravar = (nome, conteudo) => fs.writeFileSync(path.join(SAIDA, nome), conteudo);
gravar(MARCA, '');
gravar('.nojekyll', '');

// Troca os endereços do servidor por arquivos relativos (funciona em qualquer pasta de hospedagem).
function endereco(url) {
  const [caminho, consulta = ''] = url.split('?');
  let m;
  if (caminho === '/') return 'index.html';
  if ((m = caminho.match(/^\/static\/([\w.-]+)$/))) return m[1];
  if ((m = caminho.match(/^\/conteudo\/(\d+)\/baixar$/))) return `word/material-${m[1]}.docx`;
  if ((m = caminho.match(/^\/conteudo\/(\d+)$/))) return `material-${m[1]}.html`;
  if ((m = caminho.match(/^\/secao\/([\w-]+)$/))) return `secao-${m[1]}.html`;
  if (caminho === '/busca' || caminho === '/biblioteca') return `biblioteca.html${consulta ? `?${consulta}` : ''}`;
  return `${caminho.slice(1)}.html`;
}

const supabase = linkSeguro(config.supabaseUrl);
const politica = [
  "default-src 'self'", "img-src 'self' data:",
  "frame-src 'self' https://www.youtube-nocookie.com https://player.vimeo.com https://drive.google.com",
  `connect-src 'self'${supabase ? ` ${new URL(supabase).origin}` : ''}`,
  "base-uri 'none'", "object-src 'none'",
].join('; ');

function pagina(nome, html) {
  html = html
    .replace(/(href|src|action)="\/arquivo\/(\d+)(\?baixar=1)?"/g, (tudo, atributo, id, baixar) => {
      const a = anexos.get(id);
      if (!a) return `${atributo}="#"`;
      return `${atributo}="arquivos/${a.nome_disco}"${baixar ? ` download="${esc(a.nome_original)}"` : ''}`;
    })
    .replace(/\s*<p><a href="\/admin">Área do administrador<\/a><\/p>/, '')
    .replace(/(href|src|action)="(\/[^"]*)"/g, (tudo, atributo, url) => `${atributo}="${endereco(url)}"`)
    .replace(/(<nav class="menu"[\s\S]*?)(\s*<\/div><\/nav>)/, (tudo, menu, fim) =>
      `${menu}\n      <a href="meu-espaco.html"${nome === 'meu-espaco.html' ? ' aria-current="page"' : ''}>Meu espaço</a>${fim}`)
    .replace('<meta charset="utf-8">', `<meta charset="utf-8">\n  <meta http-equiv="Content-Security-Policy" content="${esc(politica)}">`)
    .replace('</head>', `  <script src="config.js" defer></script>
  <script src="materiais.js" defer></script>
  <script src="conta.js" defer></script>
</head>`);
  gravar(nome, html);
}

const totais = contarPorSecao(true);
const comuns = { ajustes, categorias: categorias(), categoria: '', publico: '', tipo: '', busca: '', pagina: 1, temMais: false, totais, areas: [] };

pagina('index.html', telas.inicio({ ajustes, totais, destaques: itens.filter((c) => c.destaque).slice(0, 6), recentes: itens.slice(0, 6) }));
pagina('biblioteca.html', telas.lista({ ...comuns, secao: null, caminho: '/biblioteca', itens }));
for (const secao of SECOES) {
  pagina(`secao-${secao.slug}.html`, telas.lista({ ...comuns, secao, itens: itens.filter((c) => c.secao === secao.slug) }));
}
for (const area of AREAS) {
  pagina(`${area.slug}.html`, telas.area({
    ajustes, area, topicos: topicos(ajustes[`area_${area.slug}`]), itens: itens.filter((c) => c.area === area.slug),
  }));
}
for (const c of itens) {
  const html = telas.detalhe({ ajustes, c, arquivos: arquivosDe(c.id), rascunho: false });
  pagina(`material-${c.id}.html`, html.replace('</article>', `${blocoMaterial(c.id)}</article>`));
  if (c.texto) gravar(`word/material-${c.id}.docx`, await wordDe(c));
}
pagina('sobre.html', telas.sobre({ ajustes }));

const formulario = linkSeguro(config.linkAvaliacao);
const avaliacao = telas.avaliacao({ ajustes, aberta: false });
pagina('avaliacao.html', formulario ? avaliacao.replace(/<p class="alerta aviso">O formulário ainda[^<]*<\/p>/,
  `<p><a class="botao" href="${esc(formulario)}" target="_blank" rel="noopener noreferrer">Responder à avaliação ↗</a></p>`) : avaliacao);

pagina('conta.html', paginaConta(ajustes));
pagina('meu-espaco.html', paginaMeuEspaco(ajustes));

for (const a of anexos.values()) {
  fs.copyFileSync(path.join(PASTA_ARQUIVOS, a.nome_disco), path.join(SAIDA, 'arquivos', a.nome_disco));
}

const indice = {
  materiais: Object.fromEntries(itens.map((c) => [c.id, {
    titulo: c.titulo, secao: c.secao, categoria: String(c.categoria_id || ''), publico: c.publico, busca: c.busca,
  }])),
  areas: AREAS.map((a) => ({
    href: `${a.slug}.html`, nome: a.nome, busca: normalizar(`${a.nome} ${a.desc} ${ajustes[`area_${a.slug}`]}`),
  })),
};
gravar('materiais.js', `window.EDUCATECH_INDICE = ${JSON.stringify(indice)};\n`);

const publico = (nome) => fs.readFileSync(path.join(RAIZ, 'public', nome), 'utf8');
gravar('estilo.css', publico('estilo.css') + fs.readFileSync(path.join(ORIGEM, 'extra.css'), 'utf8'));
for (const nome of ['app.js', 'logo.svg', 'inicio.svg', 'gestao.svg', 'formacao.svg', 'inclusao.svg']) gravar(nome, publico(nome));
gravar('conta.js', fs.readFileSync(path.join(ORIGEM, 'conta.js'), 'utf8'));
gravar('config.js', `window.EDUCATECH = ${JSON.stringify(config, null, 2)};\n`);

console.log(`Site gerado em ${SAIDA}: ${itens.length} materiais.`);
if (!supabase || !config.supabaseChave) console.log('Aviso: Supabase ainda não configurado em estatico/config.js.');
