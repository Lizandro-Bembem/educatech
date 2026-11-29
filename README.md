# EducaTech

**Educação, tecnologia, inovação e colaboração docente.**

Ambiente digital de apoio à integração das tecnologias na EJA, para professores e gestão escolar do
Colégio Estadual Edvaldo Brandão Correia.
Produto educacional de Mestrado – Universidade do Estado da Bahia (UNEB), Tecnologia e Educação de
Jovens e Adultos (EJA).

## Duas formas de usar

- **Sem servidor (para os professores):** a pasta `docs/` é o site pronto, para GitHub Pages ou outra hospedagem de arquivos.
  O Supabase cuida só dos usuários; favoritos e anotações ficam no aparelho, com backup em arquivo.
- **Painel no seu computador (para atualizar):** publique no painel como abaixo e depois rode `gerar-site.bat`.

### Publicar sem servidor

1. No Supabase, crie o projeto e copie o endereço e a chave **pública** para `estatico/config.js`. Nunca a `service_role`.
2. Em *Authentication*: o e-mail padrão só entrega para membros da equipe. Configure um SMTP próprio, ou desligue
   *Confirm email* (sem SMTP, "Esqueci a senha" não funciona para os professores).
3. Em *Authentication → URL Configuration*, informe o endereço do site e o de `conta.html`.
4. Rode `gerar-site.bat`, envie ao GitHub e ative *Settings → Pages → main /docs*.

Cada mudança de conteúdo exige repetir o passo 4. Usuários, rascunhos e avaliações não vão para `docs/`.
A avaliação usa um formulário externo (`linkAvaliacao` em `estatico/config.js`).

## Como ligar o site no seu computador

1. Instale o [Node.js](https://nodejs.org) versão 24 ou mais nova.
2. Dê dois cliques em `iniciar.bat` (ou rode `npm start` nesta pasta). Não é preciso `npm install`.
3. Abra <http://localhost:3000>.
4. **Primeiro acesso:** abra <http://localhost:3000/admin> e informe e-mail, usuário e senha (mínimo de 10
   caracteres). Quem acessar essa tela primeiro vira o administrador: crie a conta assim que ligar o site.

O site fica no ar enquanto a janela estiver aberta.

## Manual do administrador

| Quero... | Onde |
|---|---|
| Publicar um material | **Painel** → **+ Adicionar** na seção desejada |
| Editar ou excluir | **Conteúdos** → **Editar** / **Excluir** |
| Esconder sem apagar | Editar → desmarcar **Publicado** |
| Colocar na página inicial | Editar → marcar **Destacar** |
| Criar, renomear ou excluir categorias | **Categorias** |
| Mudar textos, aviso e contato | **Textos do site** |
| Trocar usuário ou senha | **Conta e cópia de segurança** |
| Mudar as orientações das áreas | **Textos do site** (cada linha com "## " abre um tópico) |
| Colocar um material em uma área | Editar → **Mostrar também na área** |
| Abrir a avaliação e ver respostas | **Avaliação** |

**Áreas:** Gestão escolar, Formação docente, Biblioteca, Inclusão e segurança, Experiências, Avaliação e Sobre.

**Seções da Biblioteca:** Documentos institucionais, Orientações e informes, Tutoriais, Inteligência artificial,
Atividades pedagógicas, Projetos da escola e Práticas exitosas.

**Materiais-modelo:** na primeira execução o site cria materiais sugeridos (autoria "EducaTech (modelo
sugerido, versão inicial)"). Revise-os antes de divulgar; podem ser editados ou excluídos e não voltam.
Todo material com texto pode ser baixado em Word ou impresso/salvo em PDF.

**Experiências:** não há envio pelo público. Para publicar em *Práticas exitosas*, é preciso marcar que o relato
foi analisado e autorizado por escrito.

**Avaliação:** o formulário vem **fechado**. Abra somente depois das autorizações éticas e institucionais
(por exemplo, do Comitê de Ética em Pesquisa), colando o termo aprovado. Não se grava nome, e-mail nem IP.
As respostas ficam no banco (e, portanto, na cópia de segurança) e podem ser exportadas em CSV.

**Arquivos aceitos:** PDF, imagens (JPG, PNG, GIF, WEBP), vídeos (MP4, WEBM), áudio (MP3), apresentações,
textos e planilhas (Office e LibreOffice), TXT e ZIP. Até 100 MB por envio. Para vídeos longos, prefira
publicar no YouTube ou Google Drive e colar o link (no Drive, o compartilhamento deve permitir
"qualquer pessoa com o link").

**Atenção (LGPD e direito de imagem):** tudo o que estiver *publicado* pode ser visto por qualquer pessoa
com o link. Não publique dados pessoais, notas ou listas de estudantes, nem fotos sem autorização
(no caso de menores, dos responsáveis).

**Esqueci a senha:** no computador/servidor onde o site roda, execute `npm run redefinir-senha`.

## Cópia de segurança

No painel: **Conta e cópia de segurança** → **Baixar cópia de segurança**. Faça ao menos uma vez por mês.
Guarde o ZIP em local reservado: ele contém os rascunhos e a senha (protegida por criptografia) do
administrador.

**Para restaurar:**

1. Desligue o site.
2. Renomeie a pasta `data` atual (não apague ainda) e crie uma pasta `data` vazia.
3. Extraia o ZIP dentro dela (devem ficar `data/educatech.db` e `data/arquivos/`).
4. Ligue o site e confira.

## Como colocar na internet (link público permanente)

No seu computador o site só é acessível nele e na mesma rede. Para os professores acessarem de qualquer
lugar, ele precisa ficar em um servidor. Requisitos:

- Node.js 24+;
- **disco persistente** (essencial: hospedagens que apagam o disco a cada reinício perderiam os conteúdos);
- HTTPS (cadeado), para proteger a senha.

Opções: um servidor cedido pela universidade ou pela rede estadual; um servidor virtual (VPS); ou uma
hospedagem de aplicações Node com disco persistente.

Variáveis de configuração:

| Variável | Função | Padrão |
|---|---|---|
| `PORT` | porta | `3000` |
| `HOST` | `127.0.0.1` restringe ao próprio servidor (use atrás de um proxy) | `0.0.0.0` |
| `PASTA_DADOS` | onde ficam banco e arquivos | `./data` |
| `CONFIAR_PROXY` | `1` quando houver proxy HTTPS na frente | desligado |
| `LIMITE_ENVIO_MB` | tamanho máximo por envio (o envio passa pela memória) | `100` |
Crie a conta de administrador **assim que publicar**. Configure o servidor para religar o site
automaticamente após reinicializações.

## Continuidade após a defesa

Para o EducaTech continuar funcionando na instituição, registre por escrito:

- [ ] quem é o administrador responsável e quem o substitui;
- [ ] onde o site está hospedado e quem paga (hospedagem e domínio, se houver);
- [ ] em nome de quem estão essas contas (de preferência, da escola, e não pessoal);
- [ ] onde ficam guardadas as cópias de segurança;
- [ ] quem dá suporte técnico (atualizar o Node.js quando a versão sair de suporte).

## Informações técnicas

Node.js puro, sem bibliotecas externas; banco SQLite (`data/educatech.db`); páginas geradas no servidor.

```
servidor.js      inicia o site
src/             código (rotas, telas, autenticação, banco)
public/          estilo, script e logotipo
data/            CONTEÚDO DO SITE (não apagar)
test/            teste automático: npm test
```

As seções são definidas em `src/config.js`; as áreas e seus textos originais, em `src/areas.js`; os
materiais-modelo, em `src/modelos.js`; os critérios de avaliação, em `src/avaliacao.js`.
