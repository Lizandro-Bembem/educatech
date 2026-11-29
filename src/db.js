import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';
import { PASTA_DADOS, PASTA_ARQUIVOS } from './config.js';
import { TEXTOS_AREAS } from './areas.js';

fs.mkdirSync(PASTA_ARQUIVOS, { recursive: true });

export const CAMINHO_BANCO = path.join(PASTA_DADOS, 'educatech.db');
export const db = new DatabaseSync(CAMINHO_BANCO);

db.exec(`
  PRAGMA journal_mode = WAL;
  PRAGMA foreign_keys = ON;
  PRAGMA busy_timeout = 5000;

  CREATE TABLE IF NOT EXISTS usuarios (
    id INTEGER PRIMARY KEY,
    usuario TEXT NOT NULL UNIQUE,
    senha TEXT NOT NULL,
    email TEXT NOT NULL DEFAULT ''
  );
  CREATE TABLE IF NOT EXISTS sessoes (
    token_hash TEXT PRIMARY KEY,
    usuario_id INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
    csrf TEXT NOT NULL,
    expira INTEGER NOT NULL
  );
  CREATE TABLE IF NOT EXISTS categorias (
    id INTEGER PRIMARY KEY,
    nome TEXT NOT NULL UNIQUE COLLATE NOCASE
  );
  CREATE TABLE IF NOT EXISTS conteudos (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    secao TEXT NOT NULL,
    titulo TEXT NOT NULL,
    resumo TEXT NOT NULL DEFAULT '',
    texto TEXT NOT NULL DEFAULT '',
    categoria_id INTEGER REFERENCES categorias(id) ON DELETE SET NULL,
    autoria TEXT NOT NULL DEFAULT '',
    video_url TEXT NOT NULL DEFAULT '',
    link_url TEXT NOT NULL DEFAULT '',
    publicado INTEGER NOT NULL DEFAULT 1,
    destaque INTEGER NOT NULL DEFAULT 0,
    busca TEXT NOT NULL DEFAULT '',
    criado_em TEXT NOT NULL DEFAULT (datetime('now')),
    atualizado_em TEXT NOT NULL DEFAULT (datetime('now'))
  );
  CREATE TABLE IF NOT EXISTS arquivos (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    conteudo_id INTEGER NOT NULL REFERENCES conteudos(id) ON DELETE CASCADE,
    nome_disco TEXT NOT NULL,
    nome_original TEXT NOT NULL,
    extensao TEXT NOT NULL,
    tamanho INTEGER NOT NULL
  );
  CREATE TABLE IF NOT EXISTS ajustes (
    chave TEXT PRIMARY KEY,
    valor TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS avaliacoes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    perfil TEXT NOT NULL,
    respostas TEXT NOT NULL,
    criado_em TEXT NOT NULL DEFAULT (date('now'))
  );
`);

// Bancos criados antes do campo de e-mail.
if (!db.prepare('PRAGMA table_info(usuarios)').all().some((c) => c.name === 'email')) {
  db.exec("ALTER TABLE usuarios ADD COLUMN email TEXT NOT NULL DEFAULT ''");
}

// Campos pedagógicos dos materiais (acrescentados a bancos já existentes sem apagar nada).
const colunas = new Set(db.prepare('PRAGMA table_info(conteudos)').all().map((c) => c.name));
for (const nome of ['area', 'finalidade', 'publico', 'orientacoes_uso', 'acesso']) {
  if (!colunas.has(nome)) db.exec(`ALTER TABLE conteudos ADD COLUMN ${nome} TEXT NOT NULL DEFAULT ''`);
}
if (!colunas.has('autorizado')) db.exec('ALTER TABLE conteudos ADD COLUMN autorizado INTEGER NOT NULL DEFAULT 0');

export const AJUSTES_PADRAO = {
  chamada: 'Educação, tecnologia, inovação e colaboração docente',
  boas_vindas: 'Um espaço de apoio, formação e orientação para professores da EJA, gestão escolar e coordenação pedagógica do Colégio Estadual Edvaldo Brandão Correia.',
  objetivo: 'Reunir orientações, materiais, tutoriais, documentos e possibilidades pedagógicas que ajudem os profissionais a integrar as tecnologias ao ensino e à aprendizagem, de forma crítica, ética, inclusiva e pedagogicamente fundamentada.',
  importancia: 'Na Educação de Jovens e Adultos, as tecnologias podem ampliar o acesso à informação, a participação social e as formas de aprender. Isso depende de o uso partir de objetivos claros e respeitar as trajetórias, os saberes e as condições de acesso de cada estudante.',
  aviso: '',
  sobre: `O EducaTech é um ambiente digital de caráter formativo, informativo e orientador, destinado a professores da EJA, direção e vice-direção, coordenação pedagógica e demais profissionais do Colégio Estadual Edvaldo Brandão Correia que organizam o trabalho educativo.

Aqui estão reunidos documentos institucionais, orientações de gestão e de prática docente, materiais pedagógicos, tutoriais, orientações sobre inteligência artificial, projetos escolares e experiências autorizadas. As propostas são referências para análise e adaptação, não soluções únicas.

## Produto educacional

O EducaTech é um produto educacional de Mestrado da Universidade do Estado da Bahia (UNEB), na área de Tecnologia e Educação de Jovens e Adultos (EJA).

## Objetivos

- Facilitar o acesso à informação.
- Apoiar a formação continuada, unindo conhecimento técnico e pedagógico.
- Apoiar o planejamento institucional do uso das tecnologias.
- Promover o compartilhamento de experiências pedagógicas.`,
  contato: '',
  ...TEXTOS_AREAS,
  avaliacao_aberta: '',
  avaliacao_termo: '',
};

const CATEGORIAS_INICIAIS = [
  'Gestão escolar', 'Planejamento', 'Avaliação', 'EJA', 'Tecnologias digitais', 'Linguagens',
  'Matemática', 'Ciências da Natureza', 'Ciências Humanas', 'Interdisciplinar',
];

// As categorias iniciais só são criadas na primeira execução (o administrador pode excluí-las).
if (!db.prepare("SELECT 1 FROM ajustes WHERE chave = 'iniciado'").get()) {
  const inserir = db.prepare('INSERT OR IGNORE INTO categorias (nome) VALUES (?)');
  for (const nome of CATEGORIAS_INICIAIS) inserir.run(nome);
  db.prepare("INSERT INTO ajustes (chave, valor) VALUES ('iniciado', '1')").run();
}

export function lerAjustes() {
  const salvos = db.prepare('SELECT chave, valor FROM ajustes').all();
  return { ...AJUSTES_PADRAO, ...Object.fromEntries(salvos.map((a) => [a.chave, a.valor])) };
}

export function salvarAjuste(chave, valor) {
  db.prepare('INSERT INTO ajustes (chave, valor) VALUES (?, ?) ON CONFLICT(chave) DO UPDATE SET valor = excluded.valor')
    .run(chave, valor);
}

export function transacao(fn) {
  db.exec('BEGIN');
  try {
    const r = fn();
    db.exec('COMMIT');
    return r;
  } catch (e) {
    db.exec('ROLLBACK');
    throw e;
  }
}
