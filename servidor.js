import os from 'node:os';
import { PORTA, ENDERECO, PASTA_DADOS } from './src/config.js';
import { criarServidor } from './src/app.js';
import { existeAdmin } from './src/auth.js';

criarServidor().listen(PORTA, ENDERECO, () => {
  console.log(`\nEducaTech no ar: http://localhost:${PORTA}`);
  if (ENDERECO === '0.0.0.0') {
    for (const rede of Object.values(os.networkInterfaces()).flat()) {
      if (rede.family === 'IPv4' && !rede.internal) console.log(`Na rede local:   http://${rede.address}:${PORTA}`);
    }
  }
  console.log(`Dados guardados em: ${PASTA_DADOS}`);
  if (!existeAdmin()) {
    console.log(`\nPRIMEIRO ACESSO: crie a conta do administrador em http://localhost:${PORTA}/admin\n`);
  }
});
