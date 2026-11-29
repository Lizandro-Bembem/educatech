// Telas que só existem no site sem servidor: conta, "Meu espaço" e favoritos/anotações.
import { paginaPublica } from '../src/views/layout.js';

export const blocoMaterial = (id) => `
  <section class="meu-material nao-imprimir" data-material="${id}">
    <h2>Meu espaço neste material</h2>
    <p class="convite" hidden><a href="conta.html">Entre ou crie sua conta</a> para guardar favoritos e anotações.</p>
    <div class="ferramentas" hidden>
      <p><button type="button" class="botao claro" data-favorito aria-pressed="false">☆ Guardar nos favoritos</button></p>
      <label for="anotacao">Minhas anotações ou preenchimento do modelo</label>
      <textarea id="anotacao" rows="6" maxlength="20000"></textarea>
      <p class="meta">Fica salvo só neste aparelho. Faça backup em <a href="meu-espaco.html">Meu espaço</a>.</p>
    </div>
  </section>`;

export const paginaConta = (ajustes) => paginaPublica({ titulo: 'Entrar ou criar conta', ajustes, conteudo: `
  <div class="area leitura" id="conta">
    <h1>Entrar ou criar conta</h1>
    <p class="lead">A consulta ao site é livre. A conta serve para guardar favoritos e anotações e fazer seu backup.</p>
    <p class="alerta aviso" id="sem-supabase" hidden>O cadastro ainda não foi configurado. Enquanto isso, use
      <a href="meu-espaco.html">Meu espaço</a> sem conta.</p>
    <p class="alerta" id="mensagem" role="status" hidden></p>
    <noscript><p class="alerta erro">A conta precisa de JavaScript ativado.</p></noscript>

    <form class="formulario" id="form-entrar" hidden>
      <h2>Já tenho conta</h2>
      <label>E-mail <input type="email" name="email" autocomplete="email" required></label>
      <label>Senha <input type="password" name="senha" autocomplete="current-password" required></label>
      <p class="botoes"><button class="botao">Entrar</button>
        <button type="button" class="botao claro" id="esqueci">Esqueci a senha</button></p>
    </form>

    <form class="formulario" id="form-criar" hidden>
      <h2>Primeiro cadastro</h2>
      <label>Nome <input name="nome" autocomplete="name" required maxlength="100"></label>
      <label>E-mail <input type="email" name="email" autocomplete="email" required></label>
      <label>Senha (mínimo de 8 caracteres) <input type="password" name="senha" autocomplete="new-password" required minlength="8"></label>
      <label class="opcao"><input type="checkbox" required> Concordo que meu nome e e-mail sejam guardados no serviço Supabase,
        somente para o acesso ao EducaTech.</label>
      <p><button class="botao">Criar conta</button></p>
    </form>

    <form class="formulario" id="form-senha" hidden>
      <h2>Criar nova senha</h2>
      <label>Nova senha <input type="password" name="senha" autocomplete="new-password" required minlength="8"></label>
      <p><button class="botao">Salvar nova senha</button></p>
    </form>
  </div>` });

export const paginaMeuEspaco = (ajustes) => paginaPublica({ titulo: 'Meu espaço', ajustes, conteudo: `
  <div class="area leitura" id="meu-espaco">
    <h1>Meu espaço</h1>
    <noscript><p class="alerta erro">Esta página precisa de JavaScript ativado.</p></noscript>
    <p class="convite alerta" hidden><a href="conta.html">Entre ou crie sua conta</a> para usar o seu espaço.</p>
    <div class="ferramentas" hidden>
      <p class="lead" id="saudacao"></p>
      <div class="alerta aviso" id="pergunta-backup" hidden>
        <p><strong>Restaurar backup do seu usuário?</strong></p>
        <p>Não há nada salvo neste aparelho. Se você já tem um arquivo de backup, pode restaurá-lo agora.</p>
        <p class="botoes"><button type="button" class="botao" data-restaurar>Sim, escolher o arquivo</button>
          <button type="button" class="botao claro" id="agora-nao">Agora não</button></p>
      </div>
      <p class="alerta" id="resultado" role="status" hidden></p>

      <h2>Backup</h2>
      <p>Seus favoritos e anotações ficam somente neste aparelho. Salve um arquivo para não perder e para levar a outro aparelho.</p>
      <p class="botoes">
        <button type="button" class="botao" id="salvar-backup">⬇ Salvar backup</button>
        <button type="button" class="botao claro" data-restaurar>⬆ Restaurar backup</button>
      </p>
      <input type="file" id="arquivo-backup" accept=".json,application/json" hidden>

      <h2>Favoritos</h2>
      <ul id="favoritos"></ul>
      <h2>Minhas anotações</h2>
      <ul id="anotacoes"></ul>

      <h2>Este aparelho</h2>
      <p class="botoes">
        <button type="button" class="botao claro" id="ver-tutorial">Ver o tutorial</button>
        <button type="button" class="botao claro" id="sair" hidden>Sair da conta</button>
        <button type="button" class="botao vermelho" id="apagar">Apagar meus dados deste aparelho</button>
      </p>
      <p class="meta">Em computador compartilhado: salve o backup, apague os dados e saia da conta.</p>
    </div>
  </div>` });
