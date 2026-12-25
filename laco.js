// Separadores, embrulho de presente e a secção do primeiro ano.
(function () {
  const $ = (s) => document.querySelector(s);
  const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const eAno = document.documentElement.classList.contains('um-ano');
  const guarda = {
    ler(k) { try { return localStorage.getItem(k); } catch (_) { return null; } },
    por(k) { if (!window.ENSAIO) try { localStorage.setItem(k, '1'); } catch (_) {} }
  };

  // ---------- separadores ----------
  const tabs = [...document.querySelectorAll('.barra [role="tab"]')];
  const altura = {};
  let atual = null;
  function abrir(nome, topo) {
    if (!tabs.some((t) => t.dataset.painel === nome)) nome = 'nos';
    if (atual) altura[atual] = scrollY;
    atual = nome;
    tabs.forEach((t) => {
      const on = t.dataset.painel === nome;
      t.setAttribute('aria-selected', on);
      t.tabIndex = on ? 0 : -1;
      document.getElementById(t.dataset.painel).hidden = !on;
    });
    document.body.dataset.painel = nome;
    scrollTo(0, topo ? 0 : altura[nome] || 0);
    try { history.replaceState(null, '', location.pathname + location.search + (nome === 'nos' ? '' : '#' + nome)); } catch (_) {}
  }
  tabs.forEach((t, i) => {
    // tocar no separador onde já se está volta ao topo
    t.addEventListener('click', () => abrir(t.dataset.painel, atual === t.dataset.painel));
    t.addEventListener('keydown', (e) => {
      const passo = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
      if (!passo) return;
      e.stopPropagation();
      const alvo = tabs[(i + passo + tabs.length) % tabs.length];
      alvo.focus(); abrir(alvo.dataset.painel);
    });
  });
  const vemDoMuseu = eAno && location.hash === '#renovar';
  abrir(location.hash.slice(1) || 'nos', true);
  const irARenovacao = () => $('.renovacao').scrollIntoView({ block: 'center' });
  window.addEventListener('love:gift-revealed', () => abrir('hoje', true));

  if (!eAno) return;

  // ---------- primeiro ano ----------
  const diasSim = Math.round((new Date().setHours(0, 0, 0, 0) - new Date(2025, 11, 26)) / 864e5);
  $('#desde-sim').textContent = `${diasSim} dias desde que disseste que sim`;

  if (window.ENSAIO) $('#porta-link').href += '?ensaio';

  let nao = 0;
  function aceitar(focar) {
    $('#renovar-pergunta').hidden = true;
    $('#renovar-feito').hidden = false;
    if (focar) {
      $('#renovar-feito h2').focus({ preventScroll: true });
      guarda.por('anoRenovado');
      if (!window.ENSAIO || window.ENSAIO_MURAL) try { if (!localStorage.getItem('renovadoEm')) localStorage.setItem('renovadoEm', new Date().toISOString()); } catch (_) {}
      window.dispatchEvent(new CustomEvent('love:renovou'));
    }
  }
  $('#renovar-sim').onclick = () => aceitar(true);
  $('#renovar-nao').onclick = () => {
    if (nao >= NAO.length) return aceitar(true);
    $('#renovar-nao').textContent = NAO[nao++];
    if (nao === NAO.length) $('#renovar-nao').classList.remove('btn-claro');
  };
  if (guarda.ler('anoRenovado')) aceitar(false);

  // ---------- embrulho ----------
  const caixa = $('#embrulho'), laco = $('#puxar');
  let y0 = null, p = 0, aAbrir = false;
  const por = (v) => { p = v; caixa.style.setProperty('--p', v); };
  function embrulhar() {
    aAbrir = false; por(0);
    caixa.className = 'embrulho';
    caixa.hidden = false;
    document.documentElement.classList.add('preso');
  }
  function desembrulhar() {
    if (aAbrir) return;
    aAbrir = true;
    caixa.classList.remove('a-puxar');
    por(1);
    caixa.classList.add('solto');
    guarda.por('lacoAberto');
    if (vemDoMuseu) irARenovacao(); else scrollTo(0, 0);
    setTimeout(() => caixa.classList.add('aberto'), calmo ? 0 : 520);
    setTimeout(() => { caixa.hidden = true; document.documentElement.classList.remove('preso'); }, calmo ? 250 : 1750);
  }
  laco.addEventListener('pointerdown', (e) => {
    if (aAbrir) return;
    y0 = [e.clientX, e.clientY];
    caixa.classList.add('a-puxar');
    try { laco.setPointerCapture(e.pointerId); } catch (_) {}
  });
  laco.addEventListener('pointermove', (e) => {
    if (!y0 || aAbrir) return;
    por(Math.min(1, Math.hypot(e.clientX - y0[0], e.clientY - y0[1]) / 170));
    if (p >= 1) { y0 = null; desembrulhar(); }
  });
  function larga() {
    if (!y0 || aAbrir) return;
    y0 = null;
    caixa.classList.remove('a-puxar');
    // um toque simples também abre; um puxão a meio volta a apertar
    if (p < .06 || p > .5) desembrulhar(); else por(0);
  }
  laco.addEventListener('pointerup', larga);
  laco.addEventListener('pointercancel', () => { y0 = null; if (!aAbrir) { caixa.classList.remove('a-puxar'); por(0); } });
  laco.addEventListener('contextmenu', (e) => e.preventDefault());
  laco.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); desembrulhar(); } });
  $('#embrulhar').onclick = embrulhar;
  if (!guarda.ler('lacoAberto')) { abrir('nos', true); embrulhar(); }
  else if (vemDoMuseu) { irARenovacao(); window.addEventListener('load', irARenovacao, { once: true }); }

  // ---------- envelope de 14 de fevereiro ----------
  const faltam = Math.round((new Date(2027, 1, 14) - new Date().setHours(0, 0, 0, 0)) / 864e5);
  if (faltam <= 0) $('.envelope-sec').hidden = true;
  $('#envelope-dias').textContent = faltam === 1 ? 'Falta 1 dia. Vai juntando pontos.' : `Faltam ${faltam} dias. Vai juntando pontos.`;
  let espreita = 0;
  $('#envelope').onclick = () => {
    $('#envelope-nao').textContent = ESPREITAR[espreita++ % ESPREITAR.length];
    $('#envelope').classList.remove('abana'); void $('#envelope').offsetWidth; $('#envelope').classList.add('abana');
  };
})();
