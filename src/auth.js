import crypto from 'node:crypto';
import { db } from './db.js';

const DURACAO_SESSAO = 8 * 60 * 60 * 1000;
export const SENHA_MINIMA = 10;

const sha256 = (t) => crypto.createHash('sha256').update(t).digest('hex');
const aleatorio = () => crypto.randomBytes(32).toString('base64url');

export function gerarHash(senha) {
  const sal = crypto.randomBytes(16);
  return `${sal.toString('hex')}:${crypto.scryptSync(senha, sal, 64).toString('hex')}`;
}

export function conferirSenha(senha, armazenado) {
  const [sal, hash] = armazenado.split(':');
  const calculado = crypto.scryptSync(senha, Buffer.from(sal, 'hex'), 64);
  return crypto.timingSafeEqual(calculado, Buffer.from(hash, 'hex'));
}

export function iguais(a, b) {
  return crypto.timingSafeEqual(Buffer.from(sha256(String(a))), Buffer.from(sha256(String(b))));
}

export const emailValido = (e) => e.length <= 200 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e);

export const existeAdmin = () => Boolean(db.prepare('SELECT 1 FROM usuarios').get());

export function criarSessao(usuarioId) {
  db.prepare('DELETE FROM sessoes WHERE expira < ?').run(Date.now());
  const token = aleatorio();
  db.prepare('INSERT INTO sessoes (token_hash, usuario_id, csrf, expira) VALUES (?, ?, ?, ?)')
    .run(sha256(token), usuarioId, aleatorio(), Date.now() + DURACAO_SESSAO);
  return token;
}

export function lerSessao(token) {
  if (!token) return null;
  return db.prepare(`SELECT s.token_hash, s.csrf, u.id AS usuario_id, u.usuario, u.senha, u.email
    FROM sessoes s JOIN usuarios u ON u.id = s.usuario_id
    WHERE s.token_hash = ? AND s.expira > ?`).get(sha256(token), Date.now()) || null;
}

export function encerrarSessao(token) {
  if (token) db.prepare('DELETE FROM sessoes WHERE token_hash = ?').run(sha256(token));
}

// Bloqueio temporário após várias tentativas de login erradas.
const tentativas = new Map();
const JANELA = 15 * 60 * 1000;
const MAXIMO = 8;

export function bloqueado(ip) {
  const t = tentativas.get(ip);
  if (t && Date.now() - t.inicio > JANELA) tentativas.delete(ip);
  return (tentativas.get(ip)?.n || 0) >= MAXIMO;
}
export function registrarFalha(ip) {
  const t = tentativas.get(ip) || { n: 0, inicio: Date.now() };
  t.n += 1;
  tentativas.set(ip, t);
}
export const limparFalhas = (ip) => tentativas.delete(ip);
