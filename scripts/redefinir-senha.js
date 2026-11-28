// Uso (no computador/servidor onde o site roda): npm run redefinir-senha
import readline from 'node:readline/promises';
import { db } from '../src/db.js';
import { gerarHash, SENHA_MINIMA } from '../src/auth.js';

const usuario = db.prepare('SELECT * FROM usuarios').get();
if (!usuario) {
  console.log('Ainda não há administrador. Inicie o site e acesse /admin.');
  process.exit(0);
}
const terminal = readline.createInterface({ input: process.stdin, output: process.stdout });
console.log(`Usuário: ${usuario.usuario}`);
const senha = await terminal.question(`Nova senha (mínimo ${SENHA_MINIMA} caracteres, ficará visível): `);
terminal.close();
if (senha.length < SENHA_MINIMA) {
  console.log('Senha curta demais. Nada foi alterado.');
  process.exit(1);
}
db.prepare('UPDATE usuarios SET senha = ? WHERE id = ?').run(gerarHash(senha), usuario.id);
db.prepare('DELETE FROM sessoes').run();
console.log('Senha alterada.');
