// Testa as áreas pedagógicas, a biblioteca, os links, a moderação e a avaliação. Usa pasta temporária.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const pasta = fs.mkdtempSync(path.join(os.tmpdir(), 'educatech-produto-'));
process.env.PASTA_DADOS = pasta;

const { criarServidor } = await import('../src/app.js');
const { db } = await import('../src/db.js');
const { CRITERIOS } = await import('../src/avaliacao.js');

test('Produto educacional: áreas, biblioteca, moderação e avaliação', async (t) => {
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
  const ir = (url, opcoes = {}) => fetch(base + url, { redirect: 'manual', ...opcoes, headers: { cookie, ...opcoes.headers } });
  const texto = async (url) => {
    const r = await ir(url);
    assert.equal(r.status, 200, url);
    return r.text();
  };
  const enviar = (url, campos) => ir(url, { method: 'POST', body: new URLSearchParams({ csrf, ...campos }) });

  // Todos os links, imagens, estilos e scripts internos do site público respondem.
  const visitados = new Set();
  const fila = ['/'];
  while (fila.length) {
    const url = fila.pop();
    if (visitados.has(url)) continue;
    visitados.add(url);
    const r = await fetch(base + url, { redirect: 'manual' });
    assert.ok(r.status === 200 || (url === '/admin' && r.status === 303), `${url}: ${r.status}`);
    if (!r.headers.get('content-type')?.startsWith('text/html')) continue;
    const html = await r.text();
    for (const [, destino] of html.matchAll(/(?:href|src|action)="(\/[^"#]*)/g)) {
      fila.push(destino.replaceAll('&amp;', '&'));
    }
  }
  for (const url of ['/gestao', '/formacao', '/inclusao', '/biblioteca', '/secao/praticas', '/avaliacao', '/sobre']) {
    assert.ok(visitados.has(url), `${url} deve ser alcançável pela navegação`);
  }

  // Modelos iniciais: ficha pedagógica, Word e filtros
  const total = db.prepare('SELECT COUNT(*) n FROM conteudos').get().n;
  assert.ok(total >= 10);
  const { id } = db.prepare("SELECT id FROM conteudos WHERE titulo LIKE 'Modelo de plano de aula%'").get();
  const detalhe = await texto(`/conteudo/${id}`);
  for (const campo of ['Finalidade pedagógica', 'Público indicado', 'Orientações de utilização', 'Condições de acesso']) {
    assert.ok(detalhe.includes(campo), campo);
  }
  const word = await ir(`/conteudo/${id}/baixar`);
  assert.match(word.headers.get('content-disposition'), /attachment.*\.docx/);
  const bytes = Buffer.from(await word.arrayBuffer());
  assert.equal(bytes.readUInt32LE(0), 0x04034b50);
  assert.ok(bytes.includes('word/document.xml') && bytes.includes('Objetivo de aprendizagem'));
  const filtrada = await texto(`/biblioteca?publico=${encodeURIComponent('Gestão escolar')}&secao=documentos`);
  assert.ok(filtrada.includes('Roteiro de diagnóstico'));
  assert.ok(!filtrada.includes('Modelo de plano de aula'));
  assert.match(await texto('/busca?q=conectividade'), /href="\/inclusao"/);

  // Páginas compactadas e arquivos estáticos reaproveitados pelo navegador
  assert.equal((await fetch(`${base}/`)).headers.get('content-encoding'), 'gzip');
  const css = await ir('/static/estilo.css');
  assert.equal((await ir('/static/estilo.css', { headers: { 'if-none-match': css.headers.get('etag') } })).status, 304);

  // O público não publica nada
  assert.equal((await ir('/secao/praticas', { method: 'POST' })).status, 405);
  assert.equal((await ir('/admin/avaliacao/exportar')).status, 303);

  // Avaliação fechada por padrão
  const resposta = {
    consentimento: 'on', perfil: 'Coordenação pedagógica', sugestoes: '=1+1',
    ...Object.fromEntries(CRITERIOS.map(([c]) => [c, 'Bom'])),
  };
  assert.equal((await enviar('/avaliacao', resposta)).status, 403);

  const criado = await enviar('/admin/instalar', { email: 'a@exemplo.com', usuario: 'admin', senha: 'senha-muito-boa' });
  cookie = criado.headers.get('set-cookie').split(';')[0];
  csrf = (await texto('/admin')).match(/name="csrf" value="([^"]+)"/)[1];

  // Relato só é publicado com autorização confirmada
  const relato = { secao: 'praticas', titulo: 'Relato de teste', publicado: 'on' };
  assert.equal((await enviar('/admin/conteudos/novo', relato)).status, 400);
  assert.equal((await enviar('/admin/conteudos/novo', { ...relato, autorizado: 'on' })).status, 303);

  // Campos novos são gravados e editáveis
  const novo = await enviar('/admin/conteudos/novo', {
    secao: 'tutoriais', titulo: 'Material', publicado: 'on', area: 'gestao', publico: 'Gestão escolar',
    finalidade: 'Finalidade XYZ', orientacoes_uso: 'Uso XYZ', acesso: 'Acesso XYZ',
  });
  assert.equal(novo.status, 303);
  assert.match(await texto(novo.headers.get('location')), /Finalidade XYZ/);
  assert.match(await texto('/gestao'), />Material</);

  // Abrir a avaliação exige termo e confirmação
  assert.equal((await enviar('/admin/avaliacao', { aberta: 'on', autorizado: 'on' })).status, 400);
  assert.equal((await enviar('/admin/avaliacao', { aberta: 'on', avaliacao_termo: 'Termo' })).status, 400);
  assert.equal((await enviar('/admin/avaliacao', { aberta: 'on', autorizado: 'on', avaliacao_termo: 'Termo' })).status, 303);
  assert.match(await texto('/avaliacao'), /name="consentimento"/);
  const { consentimento, ...semConsentimento } = resposta;
  assert.equal((await enviar('/avaliacao', semConsentimento)).status, 400);
  assert.equal((await enviar('/avaliacao', resposta)).status, 303);
  assert.match(await texto('/admin/avaliacao'), /Respostas recebidas: 1/);
  const csv = await texto('/admin/avaliacao/exportar');
  assert.ok(csv.includes('"Coordenação pedagógica"'));
  assert.ok(csv.includes(`"'=1+1"`), 'fórmulas são neutralizadas');
  assert.equal((await enviar('/admin/avaliacao/1/excluir', {})).status, 303);
  assert.match(await texto('/admin/avaliacao'), /Respostas recebidas: 0/);

  // Textos das áreas: editar e voltar ao original
  await enviar('/admin/textos', { chamada: 'C', area_gestao: '## Tópico novo\r\nconteúdo' });
  assert.match(await texto('/gestao'), /Tópico novo/);
  await enviar('/admin/textos', { chamada: 'C', area_gestao: '' });
  assert.match(await texto('/gestao'), /Diagnóstico das condições/);

  // Os modelos não voltam depois de excluídos
  await enviar(`/admin/conteudos/${id}/excluir`, {});
  criarServidor();
  assert.equal(db.prepare('SELECT COUNT(*) n FROM conteudos WHERE id = ?').get(id).n, 0);
});
