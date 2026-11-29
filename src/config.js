import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const PASTA_DADOS = path.resolve(process.env.PASTA_DADOS || path.join(RAIZ, 'data'));
export const PASTA_ARQUIVOS = path.join(PASTA_DADOS, 'arquivos');
export const PORTA = Number(process.env.PORT || 3000);
export const ENDERECO = process.env.HOST || '0.0.0.0';
// Ative (CONFIAR_PROXY=1) somente quando houver um proxy/hospedagem na frente do servidor.
export const CONFIAR_PROXY = process.env.CONFIAR_PROXY === '1';
export const LIMITE_ENVIO_MB = Number(process.env.LIMITE_ENVIO_MB || 100);

export const SECOES = [
  { slug: 'documentos', nome: 'Documentos institucionais', icone: '📄', desc: 'PPP, regimento, calendário, planos e outros documentos oficiais.' },
  { slug: 'orientacoes', nome: 'Orientações e informes', icone: '📌', desc: 'Avisos, orientações pedagógicas e informações atualizadas.' },
  { slug: 'tutoriais', nome: 'Tutoriais', icone: '🧭', desc: 'Passo a passo para usar ferramentas e recursos digitais.' },
  { slug: 'inteligencia-artificial', nome: 'Inteligência artificial', icone: '🤖', desc: 'Orientações para o uso crítico, ético e pedagógico da IA.' },
  { slug: 'atividades', nome: 'Atividades pedagógicas', icone: '✏️', desc: 'Atividades e materiais para usar em sala de aula.' },
  { slug: 'projetos', nome: 'Projetos da escola', icone: '🚀', desc: 'Projetos desenvolvidos no colégio.' },
  { slug: 'praticas', nome: 'Práticas exitosas', icone: '🌟', desc: 'Relatos de experiências na EJA, previamente selecionados e autorizados.' },
];

export const secaoPorSlug = (slug) => SECOES.find((s) => s.slug === slug);

// Somente estas extensões podem ser enviadas. HTML e SVG ficam de fora por segurança.
export const TIPOS = {
  pdf: 'application/pdf',
  jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', gif: 'image/gif', webp: 'image/webp',
  mp4: 'video/mp4', webm: 'video/webm',
  mp3: 'audio/mpeg',
  ppt: 'application/vnd.ms-powerpoint',
  pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  odp: 'application/vnd.oasis.opendocument.presentation',
  doc: 'application/msword',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  odt: 'application/vnd.oasis.opendocument.text',
  xls: 'application/vnd.ms-excel',
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  ods: 'application/vnd.oasis.opendocument.spreadsheet',
  txt: 'text/plain; charset=utf-8',
  zip: 'application/zip',
};
