// Separadores, a rosa da entrada e a secção do primeiro ano.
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

  // ---------- a porta ----------
  // No dia 26, a seguir à rosa só há a porta: o site abre depois de ela entrar no museu com o bilhete.
  // O Ivan não fica trancado e, a partir de dia 27, a porta deixa de trancar.
  const raiz = document.documentElement;
  let temBilhete = !!guarda.ler('museuBilhete') || (window.ENSAIO && vemDoMuseu);
  function trancar() {
    const deve = !temBilhete && new Date() < new Date(2026, 11, 27) && (window.ENSAIO || guarda.ler('loveSiteUser:v1') !== 'ivan');
    raiz.classList.toggle('trancado', deve);
    if (deve) scrollTo(0, 0);
    return deve;
  }
  function comBilhete() {
    temBilhete = true;
    raiz.classList.remove('trancado');
    $('#porta-titulo').textContent = 'O nosso museu';
    $('#porta-txt').textContent = 'Já tens bilhete. Volta quando quiseres.';
    $('#porta-link').textContent = 'Entrar no museu';
  }
  if (temBilhete) comBilhete();
  // se ela já renovou noutro telemóvel ou navegador, aqui também abre
  window.addEventListener('love:renovado', comBilhete);
  window.addEventListener('love:auth-ready', () => { if (raiz.classList.contains('trancado')) trancar(); });
  window.addEventListener('pageshow', () => { if (!temBilhete && guarda.ler('museuBilhete')) { comBilhete(); irARenovacao(); } });

  // ---------- rosa ----------
  const caixa = $('#abertura'), botao = $('#segurar'), texto = $('#segurar span');
  const DURA = calmo ? 700 : 2600;
  let rosa = null, ligada = false, inicio = 0, valor = 0, perto = 0, saida = 0, tentativas = 0, antes = 0;
  function comThree(ok) {
    if (window.THREE) return ok();
    const s = document.createElement('script');
    s.src = 'museu/three.min.js'; s.onload = ok;
    document.head.append(s);
  }
  function mostrarRosa() {
    valor = perto = saida = inicio = tentativas = 0;
    caixa.className = 'abertura-rosa'; caixa.style.setProperty('--p', 0);
    texto.textContent = 'Mantém o dedo aqui';
    caixa.hidden = false; ligada = true;
    document.documentElement.classList.add('preso');
    comThree(() => {
      if (!ligada || rosa) return;
      try { rosa = window.criarRosa($('#rosa-caixa'), calmo); $('#rosa-caixa').classList.add('pronta'); }
      catch (e) { console.warn('Sem WebGL, o site abre sem a rosa.', e); }
    });
    antes = performance.now();
    requestAnimationFrame(ciclo);
  }
  function ciclo(t) {
    if (!ligada) return;
    const dt = Math.min(60, Math.max(0, t - antes)); antes = t;
    if (saida) perto = Math.min(1, (t - saida) / (calmo ? 1 : 1700));
    else if (inicio) { valor = Math.min(1, valor + dt / DURA); if (valor >= 1) florir(); }
    else valor = Math.max(0, valor - dt / 900); // largou cedo: volta a fechar devagar
    caixa.style.setProperty('--p', valor);
    const suave = valor * valor * (3 - 2 * valor);
    if (rosa) rosa.desenhar(suave, perto * perto, inicio && !saida && !calmo ? Math.sin(t / 28) * .012 * valor : 0, t);
    requestAnimationFrame(ciclo);
  }
  function florir() {
    if (saida || !ligada) return;
    valor = 1; inicio = 0; saida = performance.now();
    guarda.por('rosaAberta');
    caixa.classList.add('florida');
    try { navigator.vibrate && navigator.vibrate(30); } catch (_) {}
    if (!trancar()) { if (vemDoMuseu) irARenovacao(); else scrollTo(0, 0); }
    chuva(26);
    setTimeout(() => caixa.classList.add('a-sair'), calmo ? 0 : 900);
    setTimeout(() => {
      ligada = false; caixa.hidden = true;
      document.documentElement.classList.remove('preso');
      if (rosa) { rosa.fechar(); rosa = null; $('#rosa-caixa').classList.remove('pronta'); }
    }, calmo ? 250 : 1950);
  }
  function chuva(q) {
    if (calmo) return;
    for (let i = 0; i < q; i++) {
      const el = document.createElement('i');
      el.style.cssText = `left:${Math.random() * 100}%;--t:${3.5 + Math.random() * 3.5}s;--d:${Math.random() * 1.6}s;--x:${Math.random() * 160 - 80}px;--r:${Math.random() * 720 - 360}deg`;
      el.onanimationend = () => el.remove();
      $('#petalas').append(el);
    }
  }
  // pode segurar em qualquer sítio do ecrã, não só no botão
  caixa.addEventListener('pointerdown', (e) => {
    if (saida) return;
    e.preventDefault();
    try { caixa.setPointerCapture(e.pointerId); } catch (_) {}
    inicio = 1; texto.textContent = 'Não largues';
  });
  function larga() {
    if (!inicio || saida) return;
    inicio = 0;
    if (++tentativas >= 4) return florir(); // quem não conseguir segurar também entra
    texto.textContent = 'Mais um bocadinho, sem largar';
  }
  caixa.addEventListener('pointerup', larga);
  caixa.addEventListener('pointercancel', larga);
  caixa.addEventListener('contextmenu', (e) => e.preventDefault());
  botao.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); florir(); } });
  $('#rever-rosa').onclick = mostrarRosa;
  if (!guarda.ler('rosaAberta')) { abrir('nos', true); mostrarRosa(); }
  else if (trancar()) { /* só a porta */ }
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
