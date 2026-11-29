// Gera um documento Word (.docx) simples a partir do texto de um material.
import { gerarZip } from './zip.js';
import { esc } from './util.js';

const XML = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';

// Remove caracteres de controle, que invalidariam o XML.
const limpar = (t) => String(t).replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g, '');

const paragrafo = (texto, { tamanho = 22, negrito = false, recuo = 0 } = {}) =>
  `<w:p><w:pPr><w:spacing w:after="120"/>${recuo ? `<w:ind w:left="${recuo}"/>` : ''}</w:pPr>`
  + `<w:r><w:rPr>${negrito ? '<w:b/>' : ''}<w:sz w:val="${tamanho}"/></w:rPr>`
  + `<w:t xml:space="preserve">${esc(limpar(texto))}</w:t></w:r></w:p>`;

function corpoDe(texto) {
  return String(texto).split(/\r?\n/).map((bruta) => {
    const linha = bruta.trim();
    if (!linha) return '';
    if (linha.startsWith('## ')) return paragrafo(linha.slice(3), { tamanho: 26, negrito: true });
    const item = linha.match(/^[-*•]\s+(.*)$/);
    if (item) return paragrafo(`• ${item[1]}`, { recuo: 360 });
    return paragrafo(linha);
  }).join('');
}

export async function gerarDocx({ titulo, resumo, ficha, texto, rodape }) {
  const documento = `${XML}<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>`
    + paragrafo(titulo, { tamanho: 32, negrito: true })
    + (resumo ? paragrafo(resumo) : '')
    + ficha.map(([nome, valor]) => paragrafo(`${nome}: ${valor}`, { tamanho: 20 })).join('')
    + corpoDe(texto)
    + paragrafo(rodape, { tamanho: 18 })
    + '<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1134" w:right="1134" w:bottom="1134" w:left="1134"/></w:sectPr>'
    + '</w:body></w:document>';

  const partes = {
    '[Content_Types].xml': `${XML}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">`
      + '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>'
      + '<Default Extension="xml" ContentType="application/xml"/>'
      + '<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>'
      + '</Types>',
    '_rels/.rels': `${XML}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">`
      + '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>'
      + '</Relationships>',
    'word/document.xml': documento,
  };
  const pedacos = [];
  const entradas = Object.entries(partes).map(([nome, dados]) => ({ nome, dados: Buffer.from(dados) }));
  for await (const p of gerarZip(entradas)) pedacos.push(p);
  return Buffer.concat(pedacos);
}
