import http from 'node:http';
import { lerAjustes } from './db.js';
import { lerSessao } from './auth.js';
import { ErroHttp, cabecalhosSeguranca, cookies, enviarHtml } from './http.js';
import { rotaPublica } from './rotas/publico.js';
import { rotaAdmin } from './rotas/admin.js';
import { erro as telaErro } from './views/publico.js';
import { inserirModelos } from './modelos.js';

async function atender(req, res) {
  cabecalhosSeguranca(res);
  try {
    const url = new URL(`http://local${req.url}`);
    const sessao = lerSessao(cookies(req).sessao);
    const admin = url.pathname === '/admin' || url.pathname.startsWith('/admin/');
    await (admin ? rotaAdmin : rotaPublica)(req, res, url, sessao);
  } catch (e) {
    const conhecido = e instanceof ErroHttp;
    if (!conhecido) console.error(e);
    if (res.headersSent) return res.destroy();
    const mensagem = conhecido ? e.message : 'Algo deu errado. Tente novamente em instantes.';
    // Descarta o restante de envios grandes para o navegador conseguir mostrar o aviso.
    req.resume();
    enviarHtml(res, telaErro({ ajustes: lerAjustes(), mensagem }), conhecido ? e.status : 500);
  }
}

export function criarServidor() {
  inserirModelos();
  const servidor = http.createServer(atender);
  servidor.requestTimeout = 15 * 60 * 1000; // envios grandes em conexões lentas
  return servidor;
}
