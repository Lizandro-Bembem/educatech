const ENTIDADES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

export const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ENTIDADES[c]);

// Para busca sem diferenciar acentos e maiúsculas.
export const normalizar = (t) => String(t).normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

const comLinks = (t) => esc(t).replace(/https?:\/\/[^\s<]*[^\s<.,;:!?)]/g,
  (u) => `<a href="${u}" target="_blank" rel="noopener noreferrer">${u}</a>`);

// Formatação simples: "## " vira subtítulo, "- " vira lista, "1. " lista numerada.
export function formatarTexto(texto) {
  const saida = [];
  let paragrafo = [];
  let lista = null;
  const fechar = () => {
    if (paragrafo.length) saida.push(`<p>${paragrafo.join('<br>')}</p>`);
    if (lista) saida.push(`<${lista.tipo}>${lista.itens.join('')}</${lista.tipo}>`);
    paragrafo = [];
    lista = null;
  };
  for (const bruta of String(texto).split(/\r?\n/)) {
    const linha = bruta.trim();
    const item = linha.match(/^(?:([-*•])|\d+[.)])\s+(.*)$/);
    if (!linha) fechar();
    else if (linha.startsWith('## ')) {
      fechar();
      saida.push(`<h2>${esc(linha.slice(3))}</h2>`);
    } else if (item) {
      const tipo = item[1] ? 'ul' : 'ol';
      if (paragrafo.length || (lista && lista.tipo !== tipo)) fechar();
      lista ??= { tipo, itens: [] };
      lista.itens.push(`<li>${comLinks(item[2])}</li>`);
    } else {
      if (lista) fechar();
      paragrafo.push(comLinks(linha));
    }
  }
  fechar();
  return saida.join('\n');
}

// Nome de arquivo seguro a partir de um título.
export const nomeDeArquivo = (titulo) => String(titulo).replace(/[\\/:*?"<>|\x00-\x1F]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 100) || 'material';

export function linkSeguro(valor) {
  try {
    const u = new URL(String(valor).trim());
    return u.protocol === 'http:' || u.protocol === 'https:' ? u.href : '';
  } catch {
    return '';
  }
}

// Endereço de incorporação para YouTube, Vimeo e Google Drive.
export function enderecoIncorporado(valor) {
  const link = linkSeguro(valor);
  if (!link) return null;
  const u = new URL(link);
  const host = u.hostname.replace(/^(www|m)\./, '');
  let id;
  if (host === 'youtu.be') id = u.pathname.slice(1);
  else if (host === 'youtube.com') id = u.searchParams.get('v') || u.pathname.match(/^\/(?:shorts|embed|live)\/([^/]+)/)?.[1];
  if (id && /^[\w-]{6,20}$/.test(id)) return `https://www.youtube-nocookie.com/embed/${id}`;
  if (host === 'vimeo.com' && /^\/\d+$/.test(u.pathname)) return `https://player.vimeo.com/video${u.pathname}`;
  const drive = host === 'drive.google.com' && u.pathname.match(/^\/file\/d\/([\w-]+)/);
  if (drive) return `https://drive.google.com/file/d/${drive[1]}/preview`;
  return null;
}

export function formatarData(sqlite) {
  return new Date(`${sqlite.replace(' ', 'T')}Z`).toLocaleDateString('pt-BR', { timeZone: 'America/Bahia' });
}

export function formatarTamanho(bytes) {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / 1024 / 1024).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} MB`;
}
