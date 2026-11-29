import fs from 'node:fs';
import { gzipSync } from 'node:zlib';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { CONFIAR_PROXY } from './config.js';

export class ErroHttp extends Error {
  constructor(status, mensagem) {
    super(mensagem);
    this.status = status;
  }
}

export function cabecalhosSeguranca(res) {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Content-Security-Policy', [
    "default-src 'self'",
    "img-src 'self' data:",
    "frame-src 'self' https://www.youtube-nocookie.com https://player.vimeo.com https://drive.google.com",
    "frame-ancestors 'self'",
    "form-action 'self'",
    "base-uri 'none'",
  ].join('; '));
}

export function enviarHtml(res, html, status = 200) {
  const cabecalhos = { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', Vary: 'Accept-Encoding' };
  // Páginas compactadas carregam mais rápido em conexões limitadas.
  if (/\bgzip\b/.test(res.req.headers['accept-encoding'] || '')) {
    cabecalhos['Content-Encoding'] = 'gzip';
    html = gzipSync(html);
  }
  res.writeHead(status, cabecalhos);
  res.end(html);
}

export function redirecionar(res, destino) {
  res.writeHead(303, { Location: destino });
  res.end();
}

export function cookies(req) {
  return Object.fromEntries((req.headers.cookie || '').split(';')
    .map((p) => p.trim().split('='))
    .filter((p) => p.length === 2));
}

const https = (req) => req.socket.encrypted || (CONFIAR_PROXY && req.headers['x-forwarded-proto'] === 'https');

export function definirCookie(req, res, nome, valor, maxAge) {
  res.setHeader('Set-Cookie',
    `${nome}=${valor}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${https(req) ? '; Secure' : ''}`);
}

export function ipDe(req) {
  const encaminhado = CONFIAR_PROXY && req.headers['x-forwarded-for'];
  return encaminhado ? encaminhado.split(',').at(-1).trim() : req.socket.remoteAddress;
}

export async function lerFormulario(req, limite = 1024 * 1024) {
  const grande = new ErroHttp(413, `O envio ultrapassa o limite de ${Math.round(limite / 1024 / 1024)} MB.`);
  if (Number(req.headers['content-length']) > limite) throw grande;
  const partes = [];
  let total = 0;
  for await (const parte of req) {
    total += parte.length;
    if (total > limite) throw grande;
    partes.push(parte);
  }
  try {
    return await new Response(Buffer.concat(partes), {
      headers: { 'Content-Type': req.headers['content-type'] || '' },
    }).formData();
  } catch {
    throw new ErroHttp(400, 'Não foi possível ler o formulário.');
  }
}

// Envia um arquivo do disco, com suporte a "Range" (necessário para avançar vídeos).
export async function enviarArquivo(req, res, caminho, cabecalhos) {
  let info;
  try {
    info = await fs.promises.stat(caminho);
  } catch {
    throw new ErroHttp(404, 'Arquivo não encontrado.');
  }
  if (!info.isFile()) throw new ErroHttp(404, 'Arquivo não encontrado.');

  // Se o navegador já tem a mesma versão, não baixa de novo.
  const etag = `"${info.size}-${Math.round(info.mtimeMs)}"`;
  res.setHeader('ETag', etag);
  if (req.headers['if-none-match'] === etag) {
    res.writeHead(304, { 'Cache-Control': cabecalhos['Cache-Control'] });
    return res.end();
  }

  let inicio = 0;
  let fim = info.size - 1;
  let status = 200;
  const faixa = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range || '');
  if (faixa && (faixa[1] || faixa[2])) {
    if (faixa[1]) {
      inicio = Number(faixa[1]);
      if (faixa[2]) fim = Math.min(Number(faixa[2]), fim);
    } else {
      inicio = Math.max(0, info.size - Number(faixa[2]));
    }
    if (inicio > fim) {
      res.writeHead(416, { 'Content-Range': `bytes */${info.size}` });
      return res.end();
    }
    status = 206;
    res.setHeader('Content-Range', `bytes ${inicio}-${fim}/${info.size}`);
  }
  res.writeHead(status, { ...cabecalhos, 'Accept-Ranges': 'bytes', 'Content-Length': fim - inicio + 1 });
  if (req.method === 'HEAD' || info.size === 0) return res.end();
  await transmitir(fs.createReadStream(caminho, { start: inicio, end: fim }), res);
}

export async function transmitir(origem, res) {
  try {
    await pipeline(origem instanceof Readable ? origem : Readable.from(origem), res);
  } catch (e) {
    // O navegador cancelar o download não é um erro do servidor.
    if (e.code !== 'ERR_STREAM_PREMATURE_CLOSE') throw e;
  }
}
