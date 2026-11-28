import os from 'node:os';
import { PORTA, ENDERECO, PASTA_DADOS } from './src/config.js';
import { criarServidor } from './src/app.js';
import { existeAdmin } from './src/auth.js';
import { CODIGO_INSTALACAO } from './src/rotas/admin.js';

criarServidor().listen(PORTA, ENDERECO, () => {
  console.log(`\nEducaTech no ar: http://localhost:${PORTA}`);
  if (ENDERECO === '0.0.0.0') {
    for (const rede of Object.values(os.networkInterfaces()).flat()) {
      if (rede.family === 'IPv4' && !rede.internal) console.log(`Na rede local:   http://${rede.address}:${PORTA}`);
    }
  }
  console.log(`Dados guardados em: ${PASTA_DADOS}`);
  if (!existeAdmin()) {
    console.log(`\nPRIMEIRO ACESSO: abra http://localhost:${PORTA}/admin`);
    console.log(`Código de instalação: ${CODIGO_INSTALACAO}\n`);
  }
});
