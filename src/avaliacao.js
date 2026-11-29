// Instrumento de apoio à avaliação do produto educacional. As respostas são anônimas:
// não se grava nome, e-mail nem endereço de internet. Só recebe respostas quando o
// administrador confirma que há autorização ética e institucional.
import { db, lerAjustes } from './db.js';

export const PERFIS = [
  'Professor(a) da EJA', 'Direção ou vice-direção', 'Coordenação pedagógica', 'Outro profissional da escola',
];

export const ESCALA = ['Insuficiente', 'Regular', 'Bom', 'Muito bom', 'Não sei avaliar'];

export const CRITERIOS = [
  ['clareza', 'Clareza da linguagem'],
  ['pertinencia', 'Pertinência dos conteúdos para a EJA'],
  ['organizacao', 'Organização'],
  ['navegacao', 'Navegabilidade'],
  ['acessibilidade', 'Acessibilidade'],
  ['aplicabilidade', 'Aplicabilidade pedagógica'],
  ['teoria_pratica', 'Relação entre teoria e prática'],
  ['coerencia', 'Coerência com as necessidades do trabalho na escola'],
];

export const ABERTAS = [
  ['positivos', 'O que mais contribui para o seu trabalho?'],
  ['sugestoes', 'O que precisa melhorar ou está faltando?'],
];

export const avaliacaoAberta = (ajustes = lerAjustes()) =>
  ajustes.avaliacao_aberta === '1' && Boolean(ajustes.avaliacao_termo.trim());

export function registrar(form) {
  const texto = (n) => String(form.get(n) || '').trim();
  const erros = [];
  const perfil = texto('perfil');
  if (!form.get('consentimento')) erros.push('Para enviar, é preciso concordar com o termo de participação.');
  if (!PERFIS.includes(perfil)) erros.push('Escolha o seu perfil.');
  const respostas = {};
  for (const [chave, nome] of CRITERIOS) {
    respostas[chave] = texto(chave);
    if (!ESCALA.includes(respostas[chave])) erros.push(`Responda: ${nome}.`);
  }
  for (const [chave] of ABERTAS) respostas[chave] = texto(chave).slice(0, 2000);
  if (erros.length) return { erros, dados: { perfil, ...respostas } };
  db.prepare('INSERT INTO avaliacoes (perfil, respostas) VALUES (?, ?)').run(perfil, JSON.stringify(respostas));
  return {};
}

export const respostasRecebidas = () => db.prepare('SELECT * FROM avaliacoes ORDER BY id DESC').all()
  .map((a) => ({ ...a, respostas: JSON.parse(a.respostas) }));

// Planilha para análise. Textos que começam como fórmula são neutralizados.
export function emCsv() {
  const celula = (v) => {
    const t = String(v ?? '');
    return `"${(/^[=+\-@\t\r]/.test(t) ? `'${t}` : t).replaceAll('"', '""')}"`;
  };
  const colunas = [...CRITERIOS, ...ABERTAS];
  const linhas = [
    ['Número', 'Data', 'Perfil', ...colunas.map(([, nome]) => nome)],
    ...respostasRecebidas().reverse().map((a) => [a.id, a.criado_em, a.perfil, ...colunas.map(([c]) => a.respostas[c])]),
  ];
  return `﻿${linhas.map((l) => l.map(celula).join(';')).join('\r\n')}\r\n`;
}
