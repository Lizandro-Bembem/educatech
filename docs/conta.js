// Site sem servidor: o Supabase cuida apenas dos usuários; favoritos e anotações ficam no
// aparelho e o backup é um arquivo. Textos vindos de arquivos são exibidos só como texto.
(() => {
  const config = window.EDUCATECH || {};
  const indice = window.EDUCATECH_INDICE || { materiais: {}, areas: [] };
  const configurado = Boolean(config.supabaseUrl && config.supabaseChave);
  const $ = (s, onde = document) => onde.querySelector(s);
  const ler = (c) => { try { return JSON.parse(localStorage.getItem(c)); } catch { return null; } };
  const gravar = (c, v) => {
    try { localStorage.setItem(c, JSON.stringify(v)); return true; } catch { return false; }
  };
  const apagar = (c) => { try { localStorage.removeItem(c); } catch { /* sem armazenamento */ } };
  const normalizar = (t) => String(t).normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

  // ---------- Usuário e dados pessoais ----------
  const sessao = () => ler('educatech-sessao');
  // Sem Supabase configurado, o espaço funciona sem conta.
  const podeUsar = () => !configurado || Boolean(sessao());
  const chaveDados = () => `educatech-dados:${sessao()?.id || 'visitante'}`;
  const dados = () => ({ favoritos: [], anotacoes: {}, ...ler(chaveDados()) });
  const guardar = (d) => {
    if (!gravar(chaveDados(), d)) alert('Este navegador não permitiu salvar. Verifique o modo anônimo ou o espaço livre.');
  };
  const vazio = (d) => !d.favoritos.length && !Object.keys(d.anotacoes).length;

  // ---------- Supabase (somente usuários) ----------
  async function supabase(rota, corpo, { token, metodo = 'POST' } = {}) {
    let r;
    try {
      r = await fetch(`${config.supabaseUrl.replace(/\/+$/, '')}/auth/v1/${rota}`, {
        method: metodo,
        headers: {
          apikey: config.supabaseChave, 'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: corpo ? JSON.stringify(corpo) : undefined,
      });
    } catch {
      throw new Error('Sem conexão com o serviço de contas. Tente novamente.');
    }
    const resposta = await r.json().catch(() => ({}));
    if (r.ok) return resposta;
    const codigo = resposta.error_code || resposta.code || resposta.error;
    const mensagens = {
      invalid_credentials: 'E-mail ou senha incorretos.',
      invalid_grant: 'E-mail ou senha incorretos.',
      email_not_confirmed: 'Confirme o seu e-mail antes de entrar.',
      user_already_exists: 'Já existe uma conta com esse e-mail.',
      weak_password: 'Senha fraca. Use uma senha maior.',
      over_email_send_rate_limit: 'Limite de e-mails atingido. Tente mais tarde.',
      email_address_not_authorized: 'O envio de e-mail não está liberado para este endereço. Avise o responsável pelo site.',
    };
    throw new Error(mensagens[codigo] || 'Não foi possível concluir. Tente novamente.');
  }

  const iniciarSessao = (r) => {
    gravar('educatech-sessao', {
      id: r.user.id, email: r.user.email, nome: r.user.user_metadata?.nome || '', token: r.access_token,
    });
    location.href = 'meu-espaco.html';
  };

  const pendente = (email) => `educatech-tutorial:${String(email).toLowerCase()}`;

  // ---------- Tutorial (desce na tela no primeiro acesso) ----------
  const PASSOS = [
    ['Escolha a sua área', 'No menu: Gestão escolar, Formação docente ou Inclusão e segurança.'],
    ['Encontre materiais', 'Abra a Biblioteca e use a busca e os filtros.'],
    ['Use o material', 'Leia na tela, baixe em Word ou imprima em PDF.'],
    ['Guarde o que é seu', 'Marque favoritos e escreva anotações no fim de cada material.'],
    ['Faça backup', 'Em Meu espaço, toque em "Salvar backup" e guarde o arquivo.'],
    ['Em outro aparelho', 'Entre na sua conta e restaure o arquivo de backup.'],
  ];
  function mostrarTutorial() {
    if ($('.tutorial')) return;
    const caixa = document.createElement('section');
    caixa.className = 'tutorial area';
    caixa.setAttribute('aria-label', 'Tutorial');
    const titulo = document.createElement('h2');
    titulo.textContent = 'Tutorial: como usar o EducaTech';
    const lista = document.createElement('ol');
    for (const [nome, texto] of PASSOS) {
      const item = document.createElement('li');
      const forte = document.createElement('strong');
      forte.textContent = `${nome}: `;
      item.append(forte, texto);
      lista.append(item);
    }
    const fechar = document.createElement('button');
    fechar.type = 'button';
    fechar.className = 'botao';
    fechar.textContent = 'Entendi';
    fechar.addEventListener('click', () => {
      if (sessao()) apagar(pendente(sessao().email));
      caixa.remove();
    });
    caixa.append(titulo, lista, fechar);
    $('#conteudo').prepend(caixa);
    caixa.scrollIntoView({ block: 'nearest' });
  }

  // ---------- Cabeçalho ----------
  const faixa = $('.faixa-acessibilidade .area');
  if (faixa) {
    const link = document.createElement('a');
    link.className = 'usuario-logado';
    link.href = sessao() ? 'meu-espaco.html' : 'conta.html';
    link.textContent = sessao() ? `👤 ${sessao().nome || sessao().email}` : 'Entrar / Criar conta';
    faixa.prepend(link);
  }
  if (sessao() && ler(pendente(sessao().email))) mostrarTutorial();

  // ---------- Página da conta ----------
  if ($('#conta')) {
    const aviso = (texto, tipo = '') => {
      const m = $('#mensagem');
      m.className = `alerta ${tipo}`;
      m.textContent = texto;
      m.hidden = false;
      m.scrollIntoView({ block: 'nearest' });
    };
    const aoEnviar = (id, fazer) => $(id).addEventListener('submit', async (e) => {
      e.preventDefault();
      const botao = $('button', e.target);
      botao.disabled = true;
      try { await fazer(e.target.elements); } catch (erro) { aviso(erro.message, 'erro'); }
      botao.disabled = false;
    });
    const voltar = () => encodeURIComponent(location.href.split(/[?#]/)[0]);
    const retorno = new URLSearchParams(location.hash.slice(1));
    // O link do e-mail pode abrir nesta mesma aba, mudando só o "#": recarrega para tratá-lo.
    window.addEventListener('hashchange', () => {
      if (/access_token|error/.test(location.hash)) location.reload();
    });

    if (!configurado) $('#sem-supabase').hidden = false;
    else if (retorno.get('type') === 'recovery' && retorno.get('access_token')) $('#form-senha').hidden = false;
    else {
      if (sessao()) location.replace('meu-espaco.html');
      $('#form-entrar').hidden = false;
      $('#form-criar').hidden = false;
      if (retorno.get('type') === 'signup') aviso('E-mail confirmado. Agora é só entrar.', 'sucesso');
      if (retorno.get('error_description')) aviso('O link expirou ou já foi usado.', 'erro');
    }

    aoEnviar('#form-entrar', async (campos) => {
      iniciarSessao(await supabase('token?grant_type=password', { email: campos.email.value, password: campos.senha.value }));
    });
    aoEnviar('#form-criar', async (campos) => {
      const email = campos.email.value.trim();
      const r = await supabase(`signup?redirect_to=${voltar()}`,
        { email, password: campos.senha.value, data: { nome: campos.nome.value.trim() } });
      gravar(pendente(email), true);
      if (r.access_token) iniciarSessao(r);
      else aviso('Cadastro recebido. Abra o e-mail de confirmação e depois entre aqui.', 'sucesso');
    });
    aoEnviar('#form-senha', async (campos) => {
      await supabase('user', { password: campos.senha.value }, { token: retorno.get('access_token'), metodo: 'PUT' });
      history.replaceState(null, '', location.pathname);
      $('#form-senha').hidden = true;
      $('#form-entrar').hidden = false;
      aviso('Senha alterada. Entre com a nova senha.', 'sucesso');
    });
    $('#esqueci').addEventListener('click', async () => {
      const email = $('#form-entrar').elements.email;
      if (!email.value || !email.checkValidity()) return aviso('Escreva o seu e-mail e toque de novo em "Esqueci a senha".');
      try {
        await supabase(`recover?redirect_to=${voltar()}`, { email: email.value });
        aviso('Se houver conta com esse e-mail, chegará uma mensagem para criar nova senha.', 'sucesso');
      } catch (erro) { aviso(erro.message, 'erro'); }
    });
  }

  // ---------- Página de um material ----------
  const material = $('.meu-material');
  if (material) {
    const id = material.dataset.material;
    $(podeUsar() ? '.ferramentas' : '.convite', material).hidden = false;
    const estrela = $('[data-favorito]', material);
    const pintar = () => {
      const marcado = dados().favoritos.includes(id);
      estrela.textContent = marcado ? '★ Nos favoritos' : '☆ Guardar nos favoritos';
      estrela.setAttribute('aria-pressed', marcado);
    };
    pintar();
    estrela.addEventListener('click', () => {
      const d = dados();
      d.favoritos = d.favoritos.includes(id) ? d.favoritos.filter((x) => x !== id) : [...d.favoritos, id];
      guardar(d);
      pintar();
    });
    const campo = $('textarea', material);
    campo.value = dados().anotacoes[id] || '';
    campo.addEventListener('input', () => {
      const d = dados();
      if (campo.value) d.anotacoes[id] = campo.value;
      else delete d.anotacoes[id];
      guardar(d);
    });
  }

  // ---------- Meu espaço e backup ----------
  function lerBackup(texto) {
    let b;
    try { b = JSON.parse(texto); } catch { b = null; }
    if (!b || b.app !== 'educatech' || !Array.isArray(b.favoritos) || typeof b.anotacoes !== 'object' || !b.anotacoes) {
      throw new Error('Este arquivo não é um backup do EducaTech.');
    }
    const id = (v) => /^\d{1,9}$/.test(v);
    return {
      usuario: String(b.usuario || ''),
      favoritos: b.favoritos.map(String).filter(id),
      anotacoes: Object.fromEntries(Object.entries(b.anotacoes)
        .filter(([k, v]) => id(k) && typeof v === 'string').map(([k, v]) => [k, v.slice(0, 20000)])),
      preferencias: b.preferencias || {},
    };
  }

  if ($('#meu-espaco')) {
    const raiz = $('#meu-espaco');
    $(podeUsar() ? '.ferramentas' : '.convite', raiz).hidden = false;
    const dizer = (texto, tipo = 'sucesso') => {
      const r = $('#resultado');
      r.className = `alerta ${tipo}`;
      r.textContent = texto;
      r.hidden = false;
    };
    const itemDe = (id, extra) => {
      const li = document.createElement('li');
      const nome = indice.materiais[id];
      const titulo = document.createElement(nome ? 'a' : 'span');
      titulo.textContent = nome ? nome.titulo : `Material não disponível (nº ${id})`;
      if (nome) titulo.href = `material-${id}.html`;
      li.append(titulo);
      if (extra) {
        const trecho = document.createElement('p');
        trecho.className = 'meta';
        trecho.textContent = extra.length > 200 ? `${extra.slice(0, 200)}…` : extra;
        li.append(trecho);
      }
      return li;
    };
    const nada = (texto) => Object.assign(document.createElement('li'), { textContent: texto });
    const desenhar = () => {
      const d = dados();
      $('#favoritos').replaceChildren(...(d.favoritos.length
        ? d.favoritos.map((id) => itemDe(id)) : [nada('Nenhum favorito ainda.')]));
      const notas = Object.entries(d.anotacoes);
      $('#anotacoes').replaceChildren(...(notas.length
        ? notas.map(([id, t]) => itemDe(id, t)) : [nada('Nenhuma anotação ainda.')]));
    };

    if (podeUsar()) {
      const u = sessao();
      $('#saudacao').textContent = u ? `Olá, ${u.nome || u.email}!` : 'Uso sem conta neste aparelho.';
      $('#sair').hidden = !u;
      desenhar();
      $('#pergunta-backup').hidden = !(u && vazio(dados()) && !ler(`educatech-sem-restaurar:${u.id}`));
    }

    const campo = $('#arquivo-backup');
    for (const botao of raiz.querySelectorAll('[data-restaurar]')) botao.addEventListener('click', () => campo.click());
    $('#agora-nao').addEventListener('click', () => {
      gravar(`educatech-sem-restaurar:${sessao().id}`, true);
      $('#pergunta-backup').hidden = true;
    });

    campo.addEventListener('change', async () => {
      const arquivo = campo.files[0];
      campo.value = '';
      if (!arquivo) return;
      try {
        if (arquivo.size > 2 * 1024 * 1024) throw new Error('Arquivo grande demais para ser um backup do EducaTech.');
        const b = lerBackup(await arquivo.text());
        const email = sessao()?.email || '';
        if (b.usuario && b.usuario !== email && !confirm(`Este backup é de ${b.usuario}. Restaurar mesmo assim?`)) return;
        const d = dados();
        const conflitos = Object.keys(b.anotacoes).filter((k) => d.anotacoes[k] && d.anotacoes[k] !== b.anotacoes[k]);
        const substituir = !conflitos.length || confirm(
          `${conflitos.length} anotação(ões) deste aparelho são diferentes das do arquivo. OK usa as do arquivo; Cancelar mantém as atuais.`);
        d.favoritos = [...new Set([...d.favoritos, ...b.favoritos])];
        d.anotacoes = substituir ? { ...d.anotacoes, ...b.anotacoes } : { ...b.anotacoes, ...d.anotacoes };
        guardar(d);
        const { fonte, contraste } = b.preferencias;
        try {
          if (Number(fonte) >= 90 && Number(fonte) <= 150) localStorage.setItem('fonte', Number(fonte));
          if (contraste === '1' || contraste === '0') localStorage.setItem('contraste', contraste);
        } catch { /* sem armazenamento */ }
        $('#pergunta-backup').hidden = true;
        desenhar();
        dizer('Backup restaurado.');
      } catch (erro) { dizer(erro.message, 'erro'); }
    });

    $('#salvar-backup').addEventListener('click', () => {
      const d = dados();
      const preferencias = {};
      try {
        preferencias.fonte = localStorage.getItem('fonte');
        preferencias.contraste = localStorage.getItem('contraste');
      } catch { /* sem armazenamento */ }
      const conteudo = {
        app: 'educatech', versao: 1, usuario: sessao()?.email || '', criadoEm: new Date().toISOString(),
        favoritos: d.favoritos, anotacoes: d.anotacoes, preferencias,
      };
      const link = document.createElement('a');
      link.href = URL.createObjectURL(new Blob([JSON.stringify(conteudo, null, 2)], { type: 'application/json' }));
      link.download = `educatech-meu-backup-${new Date().toISOString().slice(0, 10)}.json`;
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 1000);
      dizer('Backup salvo. Guarde o arquivo em local seguro.');
    });

    $('#apagar').addEventListener('click', () => {
      if (!confirm('Apagar favoritos e anotações deste aparelho? Sem backup, não há como recuperar.')) return;
      apagar(chaveDados());
      desenhar();
      dizer('Dados apagados deste aparelho.');
    });
    $('#ver-tutorial').addEventListener('click', mostrarTutorial);
    $('#sair').addEventListener('click', async () => {
      await supabase('logout', null, { token: sessao().token }).catch(() => {});
      apagar('educatech-sessao');
      location.href = 'conta.html';
    });
  }

  // ---------- Busca e filtros (feitos no próprio navegador) ----------
  const filtros = $('form.filtros');
  if (filtros) {
    const parametros = new URLSearchParams(location.search);
    for (const campo of filtros.elements) if (campo.name && parametros.has(campo.name)) campo.value = parametros.get(campo.name);
    const semResultado = Object.assign(document.createElement('p'),
      { className: 'vazio', textContent: 'Nenhum material encontrado com esses filtros.', hidden: true });
    const relacionadas = Object.assign(document.createElement('p'), { className: 'alerta', hidden: true });
    filtros.after(relacionadas, semResultado);
    const limpar = Object.assign(document.createElement('button'),
      { type: 'button', className: 'botao claro', textContent: 'Limpar filtros', hidden: true });
    filtros.append(limpar);
    limpar.addEventListener('click', () => {
      for (const campo of filtros.elements) if (campo.name) campo.value = '';
      filtrar();
    });
    const filtrar = () => {
      const valor = (n) => filtros.elements[n]?.value || '';
      limpar.hidden = ![...filtros.elements].some((campo) => campo.name && campo.value);
      const termos = normalizar(valor('q')).split(/\s+/).filter(Boolean);
      let visiveis = 0;
      const cartoes = document.querySelectorAll('.grade .cartao');
      for (const cartao of cartoes) {
        const m = indice.materiais[$('h3 a', cartao).getAttribute('href').match(/material-(\d+)/)?.[1]];
        const mostrar = Boolean(m) && termos.every((t) => m.busca.includes(t))
          && (!valor('secao') || m.secao === valor('secao'))
          && (!valor('categoria') || m.categoria === valor('categoria'))
          && (!valor('publico') || m.publico === valor('publico') || m.publico === 'Todos os profissionais');
        cartao.hidden = !mostrar;
        if (mostrar) visiveis += 1;
      }
      semResultado.hidden = !cartoes.length || visiveis > 0;
      const areas = termos.length ? indice.areas.filter((a) => termos.every((t) => a.busca.includes(t))) : [];
      relacionadas.hidden = !areas.length;
      relacionadas.replaceChildren('Orientações relacionadas: ', ...areas.flatMap((a) =>
        [Object.assign(document.createElement('a'), { href: a.href, textContent: a.nome }), ' ']));
    };
    filtros.addEventListener('submit', (e) => { e.preventDefault(); filtrar(); });
    filtros.addEventListener('input', filtrar);
    filtrar();
  }
})();
