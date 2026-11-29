import fs from 'node:fs';
import { crc32 } from 'node:zlib';

// Gerador de ZIP mínimo (sem compressão), usado na cópia de segurança e nos arquivos Word.
// Limite do formato: 4 GB no total.
export async function* gerarZip(entradas) {
  const indice = [];
  let posicao = 0;
  for (const { nome, caminho, dados: prontos } of entradas) {
    const dados = prontos ?? await fs.promises.readFile(caminho);
    const nomeBytes = Buffer.from(nome, 'utf8');
    const crc = crc32(dados);

    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4);
    local.writeUInt16LE(0x0800, 6); // nomes em UTF-8
    local.writeUInt16LE(0x21, 12); // data mínima válida (01/01/1980)
    local.writeUInt32LE(crc, 14);
    local.writeUInt32LE(dados.length, 18);
    local.writeUInt32LE(dados.length, 22);
    local.writeUInt16LE(nomeBytes.length, 26);
    yield local;
    yield nomeBytes;
    yield dados;

    const central = Buffer.alloc(46);
    central.writeUInt32LE(0x02014b50, 0);
    central.writeUInt16LE(20, 4);
    local.copy(central, 6, 4, 30);
    central.writeUInt32LE(posicao, 42);
    indice.push(central, nomeBytes);
    posicao += 30 + nomeBytes.length + dados.length;
  }
  const diretorio = Buffer.concat(indice);
  const final = Buffer.alloc(22);
  final.writeUInt32LE(0x06054b50, 0);
  final.writeUInt16LE(indice.length / 2, 8);
  final.writeUInt16LE(indice.length / 2, 10);
  final.writeUInt32LE(diretorio.length, 12);
  final.writeUInt32LE(posicao, 16);
  yield diretorio;
  yield final;
}
