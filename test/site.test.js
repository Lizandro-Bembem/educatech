// Teste de ponta a ponta. Usa uma pasta temporária: não toca nos dados reais.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { crc32 } from 'node:zlib';

const pasta = fs.mkdtempSync(path.join(os.tmpdir(), 'educatech-teste-'));
process.env.PASTA_DADOS = pasta;
process.env.LIMITE_ENVIO_MB = '2';

const { criarServidor } = await import('../src/app.js');
const { db } = await import('../src/db.js');

test('EducaTech de ponta a ponta', async (t) => {
  const servidor = criarServidor();
  await new Promise((r) => servidor.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${servidor.address().port}`;
  t.after(() => {
    servidor.closeAllConnections();
    servidor.close();
    db.close();
    fs.rmSync(pasta, { recursive: true, force: true });
  });

  let cookie = '';
  let csrf = '';
  const ir = (url, opcoes = {}) => fetch(base + url, {
    redirect: 'manual', ...opcoes, headers: { cookie, ...opcoes.headers },
  });
  const formulario = (campos) => {
    const f = new FormData();
    for (const [k, v] of Object.entries(campos)) {
      if (v instanceof File) f.append(k, v);
      else f.append(k, String(v));
    }
    return f;
  };
  const enviar = (url, campos) => ir(url, { method: 'POST', body: formulario({ csrf, ...campos }) });
  const anonimo = (url) => fetch(base + url, { redirect: 'manual' });

  // Primeiro acesso
  assert.equal((await ir('/admin')).headers.get('location'), '/admin/instalar');
  const errado = await enviar('/admin/instalar', { email: 'invalido', usuario: 'admin', senha: 'senha-muito-boa' });
  assert.equal(errado.status, 400);
  const criado = await enviar('/admin/instalar', { email: 'admin@exemplo.com', usuario: 'admin', senha: 'senha-muito-boa' });
  assert.equal(criado.status, 303);
  assert.match(criado.headers.get('set-cookie'), /HttpOnly; SameSite=Lax/);
  cookie = criado.headers.get('set-cookie').split(';')[0];
  csrf = (await (await ir('/admin')).text()).match(/name="csrf" value="([^"]+)"/)[1];

  // Sem login não se acessa o painel; sem CSRF não se grava
  assert.equal((await anonimo('/admin/conteudos')).headers.get('location'), '/admin/entrar');
  assert.equal((await enviar('/admin/categorias', { csrf: 'falso', nome: 'Invasão' })).status, 403);

  // Nome no topo só para quem está logado
  assert.match(await (await ir('/')).text(), /usuario-logado">👤 admin</);
  assert.doesNotMatch(await (await anonimo('/')).text(), /usuario-logado/);

  // Publicar com arquivo
  const pdf = new File(['%PDF-1.4 conteudo de teste'], 'Regimento da direção.pdf', { type: 'application/pdf' });
  const novo = await enviar('/admin/conteudos/novo', {
    secao: 'documentos', titulo: 'Regimento <script>alert(1)</script>', resumo: 'Versão atualizada',
    texto: '## Orientação\n- item um\n- item dois', video_url: 'https://youtu.be/abcdefghijk',
    publicado: 'on', arquivos: pdf,
  });
  assert.equal(novo.status, 303);
  const id = novo.headers.get('location').match(/conteudos\/(\d+)/)[1];

  const pagina = await (await anonimo(`/conteudo/${id}`)).text();
  assert.ok(!pagina.includes('<script>alert'), 'o texto deve ser escapado');
  assert.match(pagina, /<li>item um<\/li>/);
  assert.match(pagina, /youtube-nocookie\.com\/embed\/abcdefghijk/);
  const arquivo = pagina.match(/\/arquivo\/(\d+)/)[0];

  const baixado = await anonimo(`${arquivo}?baixar=1`);
  assert.match(baixado.headers.get('content-disposition'), /^attachment.*Regimento%20da%20dire%C3%A7%C3%A3o.pdf/);
  assert.equal(await baixado.text(), '%PDF-1.4 conteudo de teste');
  const parcial = await fetch(base + arquivo, { headers: { range: 'bytes=0-3' } });
  assert.equal(parcial.status, 206);
  assert.equal(await parcial.text(), '%PDF');

  // Busca sem acentos e seção
  assert.match(await (await anonimo('/busca?q=orientacao')).text(), new RegExp(`/conteudo/${id}"`));
  assert.match(await (await anonimo('/secao/documentos')).text(), /Versão atualizada/);
  assert.doesNotMatch(await (await anonimo('/secao/projetos')).text(), /Versão atualizada/);

  // Rascunho fica escondido do público, inclusive os arquivos
  assert.equal((await enviar(`/admin/conteudos/${id}`, { secao: 'documentos', titulo: 'Regimento' })).status, 303);
  assert.equal((await anonimo(`/conteudo/${id}`)).status, 404);
  assert.equal((await anonimo(arquivo)).status, 404);
  assert.equal((await ir(`/conteudo/${id}`)).status, 200);

  // Tipos perigosos e envios grandes são recusados
  const html = new File(['<script></script>'], 'x.html');
  assert.equal((await enviar('/admin/conteudos/novo', { secao: 'documentos', titulo: 'x', arquivos: html })).status, 400);
  const grande = new File([new Uint8Array(4 * 1024 * 1024)], 'g.pdf');
  assert.equal((await enviar('/admin/conteudos/novo', { secao: 'documentos', titulo: 'g', arquivos: grande })).status, 413);

  // Categorias e textos
  assert.equal((await enviar('/admin/categorias', { nome: 'Nova categoria' })).status, 303);
  assert.equal((await enviar('/admin/categorias', { nome: 'nova categoria' })).status, 400);
  assert.equal((await enviar('/admin/textos', { chamada: 'Frase nova', sobre: 'Texto' })).status, 303);
  assert.match(await (await anonimo('/')).text(), /Frase nova/);

  // Cópia de segurança: confere o primeiro registro do ZIP
  const zip = Buffer.from(await (await enviar('/admin/backup', {})).arrayBuffer());
  assert.equal(zip.readUInt32LE(0), 0x04034b50);
  const tamanho = zip.readUInt32LE(18);
  const inicio = 30 + zip.readUInt16LE(26);
  assert.equal(zip.subarray(30, inicio).toString(), 'educatech.db');
  assert.equal(crc32(zip.subarray(inicio, inicio + tamanho)), zip.readUInt32LE(14));
  assert.equal(zip.readUInt32LE(zip.length - 22), 0x06054b50);

  // Excluir apaga também os arquivos do disco
  assert.equal((await enviar(`/admin/conteudos/${id}/excluir`, {})).status, 303);
  assert.equal((await ir(`/conteudo/${id}`)).status, 404);
  assert.deepEqual(fs.readdirSync(path.join(pasta, 'arquivos')), []);

  // Sair e bloqueio por tentativas
  assert.equal((await enviar('/admin/sair', {})).status, 303);
  assert.equal((await ir('/admin')).headers.get('location'), '/admin/entrar');
  cookie = '';
  let status;
  for (let i = 0; i < 12; i++) status = (await enviar('/admin/entrar', { usuario: 'admin', senha: 'errada' })).status;
  assert.equal(status, 429);
});
