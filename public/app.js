// Recursos opcionais: o site funciona mesmo sem JavaScript.
const raiz = document.documentElement;
const ler = (c) => { try { return localStorage.getItem(c); } catch { return null; } };
const gravar = (c, v) => { try { localStorage.setItem(c, v); } catch { /* sem armazenamento */ } };

let fonte = Number(ler('fonte')) || 100;
const aplicarFonte = () => { raiz.style.fontSize = `${fonte}%`; };
aplicarFonte();
raiz.classList.toggle('contraste', ler('contraste') === '1');

document.addEventListener('click', (e) => {
  const acao = e.target.closest('[data-acao]')?.dataset.acao;
  if (!acao) return;
  if (acao === 'imprimir') {
    window.print();
  } else if (acao === 'contraste') {
    gravar('contraste', raiz.classList.toggle('contraste') ? '1' : '0');
  } else {
    fonte = Math.min(150, Math.max(90, fonte + (acao === 'fonte-maior' ? 10 : -10)));
    gravar('fonte', fonte);
    aplicarFonte();
  }
});

// Botão "Mostrar senha" ao lado de cada campo de senha.
for (const campo of document.querySelectorAll('input[type=password]')) {
  const caixa = document.createElement('span');
  caixa.className = 'campo-senha';
  campo.replaceWith(caixa);
  const botao = document.createElement('button');
  botao.type = 'button';
  botao.className = 'mostrar-senha';
  const mostrar = (visivel) => {
    campo.type = visivel ? 'text' : 'password';
    botao.textContent = visivel ? '🙈 Ocultar' : '👁 Mostrar';
    botao.setAttribute('aria-label', visivel ? 'Ocultar a senha' : 'Mostrar a senha');
    botao.setAttribute('aria-pressed', String(visivel));
  };
  botao.addEventListener('click', () => mostrar(campo.type === 'password'));
  // Ao enviar, a senha volta a ficar oculta (evita que o navegador a guarde como texto comum).
  campo.form?.addEventListener('submit', () => mostrar(false));
  mostrar(false);
  caixa.append(campo, botao);
}

// Impede o zoom com dois dedos (o iPhone ignora a configuração da página, por isso é preciso isto também).
const semZoom = (e) => { if (e.type !== 'touchmove' || e.touches.length > 1) e.preventDefault(); };
for (const tipo of ['gesturestart', 'gesturechange', 'touchmove']) {
  document.addEventListener(tipo, semZoom, { passive: false });
}

// Na impressão, abre os tópicos recolhidos.
window.addEventListener('beforeprint', () => {
  for (const d of document.querySelectorAll('details.topico:not(.nao-imprimir)')) d.open = true;
});

// Avisa sobre arquivos grandes demais antes de começar o envio.
const envio = document.querySelector('form[data-limite-mb]');
envio?.addEventListener('submit', (e) => {
  const total = [...envio.querySelector('input[type=file]').files].reduce((s, f) => s + f.size, 0);
  if (total > Number(envio.dataset.limiteMb) * 1024 * 1024) {
    e.preventDefault();
    alert(`Os arquivos somam mais de ${envio.dataset.limiteMb} MB. Envie em partes ou use um link (Google Drive, YouTube).`);
    return;
  }
  const botao = envio.querySelector('button');
  botao.textContent = 'Salvando…';
  botao.disabled = true;
});

// Mostra a seção atual no menu em telas pequenas.
document.querySelector('.menu [aria-current]')?.scrollIntoView({ block: 'nearest', inline: 'center' });
