// Confere o site sem servidor: links válidos, nada privado e chave secreta recusada.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { DatabaseSync } from 'node:sqlite';

const raiz = path.resolve(import.meta.dirname, '..');

test('Site sem servidor', (t) => {
  const pasta = fs.mkdtempSync(path.join(os.tmpdir(), 'educatech-estatico-'));
  t.after(() => fs.rmSync(pasta, { recursive: true, force: true }));
  const dados = path.join(pasta, 'dados');
  const site = path.join(pasta, 'site');
  const gerar = (extra = {}) => spawnSync(process.execPath, ['estatico/gerar.js'],
    { cwd: raiz, encoding: 'utf8', env: { ...process.env, PASTA_DADOS: dados, PASTA_SITE: site, ...extra } });

  assert.equal(gerar().status, 0);
  const db = new DatabaseSync(path.join(dados, 'educatech.db'));
  db.prepare("INSERT INTO usuarios (usuario, senha, email) VALUES ('secreto', 'hash', 'secreto@exemplo.com')").run();
  db.prepare("INSERT INTO conteudos (secao, titulo, publicado) VALUES ('documentos', 'RASCUNHO PRIVADO', 0)").run();
  db.close();
  const segunda = gerar();
  assert.equal(segunda.status, 0, segunda.stderr);

  const paginas = fs.readdirSync(site).filter((n) => n.endsWith('.html'));
  for (const nome of ['index.html', 'gestao.html', 'formacao.html', 'inclusao.html', 'biblioteca.html', 'conta.html', 'meu-espaco.html']) {
    assert.ok(paginas.includes(nome), nome);
  }
  for (const nome of paginas) {
    const html = fs.readFileSync(path.join(site, nome), 'utf8');
    assert.ok(!/(href|src|action)="\//.test(html), `${nome}: endereço que depende do servidor`);
    for (const [, destino] of html.matchAll(/(?:href|src|action)="([^"#?]+)/g)) {
      if (/^(https?|mailto):/.test(destino)) continue;
      assert.ok(fs.existsSync(path.join(site, destino)), `${nome} → ${destino}`);
    }
  }
  const tudo = fs.readdirSync(site, { recursive: true })
    .filter((n) => /\.(html|js)$/.test(n)).map((n) => fs.readFileSync(path.join(site, n), 'utf8')).join('');
  assert.ok(!tudo.includes('RASCUNHO PRIVADO') && !tudo.includes('secreto@exemplo.com'));

  const configuracao = path.join(pasta, 'config.js');
  const chave = `x.${Buffer.from('{"role":"service_role"}').toString('base64url')}.y`;
  for (const secreta of [chave, 'sb_secret_abc']) {
    fs.writeFileSync(configuracao, `window.EDUCATECH = { supabaseUrl: 'https://a.supabase.co', supabaseChave: '${secreta}', linkAvaliacao: '' };`);
    assert.equal(gerar({ CONFIG_SITE: configuracao }).status, 1);
  }
  // Não apaga uma pasta com arquivos de outra origem
  const alheia = path.join(pasta, 'alheia');
  fs.mkdirSync(alheia);
  fs.writeFileSync(path.join(alheia, 'importante.txt'), 'x');
  assert.equal(gerar({ PASTA_SITE: alheia }).status, 1);
  assert.ok(fs.existsSync(path.join(alheia, 'importante.txt')));
});
