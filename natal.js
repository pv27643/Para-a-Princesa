// Surpresa de Natal: a 25 dez 2026 o site aparece embrulhado.
// Para ensaiar noutro dia: ?natal
(function () {
  // ===== TEXTO DO CARTÃO: muda à vontade =====
  const TITULO = 'Feliz Natal, Princesa';
  const FOTO = { src: 'assets/images/natal-2025.jpg', titulo: 'Nós, Natal de 2025', legenda: 'Coleção privada' };
  const TEXTO = [
    'Olá, princesa.',
    'Se estás a ver isto, possivelmente já está na hora de abrir os presentes. Espero que tenhas gostado do teu, porque senão...',
    'Mas bem, eu não estou aí presente contigo e não queria deixar passar em branco. Fiz esta surpresinha para estar presente e para estar ao teu lado.',
    'Eu sei que gostava de estar aí presencialmente e que tu gostarias de estar comigo, mas podes crer que eu estou presente no teu coração.',
    'Com cumprimentos do melhor namorado do mundo, abraços, beijinhos, beijinhos, beijinhos e um Feliz Natal.'
  ];
  const ASSINATURA = 'Ivan';
  const PISTA = 'Amanhã há mais.';

  const ensaio = new URLSearchParams(location.search).has('natal');
  const h = new Date();
  if (!ensaio && !(h.getFullYear() === 2026 && h.getMonth() === 11 && h.getDate() === 25)) return;

  const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const ler = (k) => { try { return localStorage.getItem(k); } catch (_) { return null; } };
  let caixa, laco, y0 = null, p = 0, aberto = false;

  function montar() {
    document.body.insertAdjacentHTML('beforeend', `
  <svg width="0" height="0" style="position:absolute" aria-hidden="true">
    <defs>
      <linearGradient id="cetim" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="#e8304c"/><stop offset=".35" stop-color="#c4102f"/><stop offset=".6" stop-color="#dd2744"/><stop offset="1" stop-color="#8e0a21"/>
      </linearGradient>
      <linearGradient id="cetim-ponta" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#8e0a21"/><stop offset=".3" stop-color="#d11a38"/><stop offset="1" stop-color="#b20d29"/>
      </linearGradient>
      <linearGradient id="cetim-no" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stop-color="#9d0c25"/><stop offset=".45" stop-color="#ec3f59"/><stop offset="1" stop-color="#9d0c25"/>
      </linearGradient>
    </defs>
    <symbol id="laco-ponta" viewBox="0 0 240 190" overflow="visible">
      <path d="M108 70C102 104 84 138 54 172l24-3 13 19c25-34 38-74 40-116Z" fill="url(#cetim-ponta)"/>
      <path d="M113 78c-6 34-20 66-41 92" fill="none" stroke="#7d081c" stroke-width="1.5" opacity=".5"/>
    </symbol>
    <symbol id="laco-asa" viewBox="0 0 240 190" overflow="visible">
      <path d="M116 58C96 26 58 2 28 8 4 13 2 44 6 72c4 30 24 38 50 30 26-8 46-20 60-32Z" fill="url(#cetim)"/>
      <path d="M112 61C88 42 58 32 40 36 26 39 24 56 28 70c3 12 14 13 28 9 20-5 40-11 56-16Z" fill="#7d081c"/>
      <path d="M112 61C92 47 66 38 48 40c-9 1-10 12-8 20 16-6 44-4 72 1Z" fill="#a80f29"/>
      <path d="M110 55C92 34 66 18 42 17M108 74c-16 11-34 19-52 22" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".28"/>
    </symbol>
    <symbol id="laco-no" viewBox="0 0 240 190" overflow="visible">
      <path d="M104 46c8-5 24-5 32 0 5 12 5 26 0 38-8 5-24 5-32 0-5-12-5-26 0-38Z" fill="url(#cetim-no)"/>
      <path d="M111 49c-3 11-3 21 0 32M128 48c4 11 4 23 1 34" fill="none" stroke="#7d081c" stroke-width="1.6" stroke-linecap="round" opacity=".55"/>
    </symbol>
    <symbol id="laco" viewBox="0 0 240 190" overflow="visible">
      <use href="#laco-ponta" width="240" height="190"/><use href="#laco-ponta" width="240" height="190" transform="matrix(-1 0 0 1 240 0)"/>
      <use href="#laco-asa" width="240" height="190"/><use href="#laco-asa" width="240" height="190" transform="matrix(-1 0 0 1 240 0)"/>
      <use href="#laco-no" width="240" height="190"/>
    </symbol>
  </svg>
  <div id="natal" class="natal" role="dialog" aria-modal="true" aria-label="Presente de Natal" hidden>
    <div class="natal-cartao">
      <div class="natal-foto"><div class="natal-moldura"><img alt="Fotografia dos dois no Natal"></div><div class="natal-placa"><strong></strong><span></span></div></div>
      <h2></h2>
      <div class="natal-texto"></div>
      <div class="natal-pista"><strong></strong><span>Abre daqui a <b></b></span></div>
      <button type="button" class="natal-entrar">Entrar no site</button>
    </div>
    <div class="natal-neve" aria-hidden="true"></div>
    <div class="natal-papel natal-e"></div><div class="natal-papel natal-d"></div>
    <div class="natal-fita natal-v"></div><div class="natal-fita natal-h"></div>
    <button type="button" class="natal-laco" aria-label="Puxar o laço e abrir">
      <svg viewBox="0 0 240 190" aria-hidden="true">
        <g class="n-ponta"><use href="#laco-ponta" width="240" height="190"/></g>
        <g class="n-ponta"><use href="#laco-ponta" width="240" height="190" transform="matrix(-1 0 0 1 240 0)"/></g>
        <g class="n-asa"><use href="#laco-asa" width="240" height="190"/></g>
        <g class="n-asa"><use href="#laco-asa" width="240" height="190" transform="matrix(-1 0 0 1 240 0)"/></g>
        <g><use href="#laco-no" width="240" height="190"/></g>
      </svg>
    </button>
    <div class="natal-etiqueta"><strong>Para a Princesa</strong><span>Puxa o laço</span></div>
  </div>
  <button type="button" id="natal-rever" class="natal-rever" aria-label="Rever o presente de Natal" hidden><svg viewBox="0 0 240 190" aria-hidden="true"><use href="#laco"/></svg></button>`);
    caixa = document.getElementById('natal');
    laco = caixa.querySelector('.natal-laco');
    caixa.querySelector('img').src = FOTO.src;
    caixa.querySelector('.natal-placa strong').textContent = FOTO.titulo;
    caixa.querySelector('.natal-placa span').textContent = FOTO.legenda;
    caixa.querySelector('h2').textContent = TITULO;
    [...TEXTO, ASSINATURA].forEach((t) => {
      const el = document.createElement('p');
      el.textContent = t;
      caixa.querySelector('.natal-texto').append(el);
    });
    caixa.querySelector('.natal-pista strong').textContent = PISTA;
    const relogio = caixa.querySelector('.natal-pista b'), alvo = new Date(2026, 11, 26);
    const dois = (n) => String(n).padStart(2, '0');
    (function conta() {
      const s = Math.ceil((alvo - new Date()) / 1000);
      if (s <= 0) { location.reload(); return; }
      relogio.textContent = `${dois(Math.floor(s / 3600))}:${dois(Math.floor(s / 60) % 60)}:${dois(s % 60)}`;
      setTimeout(conta, 1000);
    })();
    if (!calmo) {
      const neve = caixa.querySelector('.natal-neve');
      for (let i = 0; i < 34; i++) {
        const f = document.createElement('i'), t = 4 + Math.random() * 9;
        f.style.cssText = `left:${Math.random() * 100}%;--g:${t}px;--t:${9 + Math.random() * 9}s;--d:${-Math.random() * 18}s;--x:${Math.random() * 90 - 45}px`;
        neve.append(f);
      }
    }
    laco.addEventListener('pointerdown', (e) => {
      if (aberto) return;
      y0 = [e.clientX, e.clientY];
      caixa.classList.add('a-puxar');
      try { laco.setPointerCapture(e.pointerId); } catch (_) {}
    });
    laco.addEventListener('pointermove', (e) => {
      if (!y0 || aberto) return;
      por(Math.min(1, Math.hypot(e.clientX - y0[0], e.clientY - y0[1]) / 170));
      if (p >= 1) abrir();
    });
    laco.addEventListener('pointerup', () => {
      if (!y0 || aberto) return;
      y0 = null; caixa.classList.remove('a-puxar');
      if (p < .06 || p > .5) abrir(); else por(0);
    });
    laco.addEventListener('pointercancel', () => { if (!aberto) { y0 = null; caixa.classList.remove('a-puxar'); por(0); } });
    laco.addEventListener('contextmenu', (e) => e.preventDefault());
    laco.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); abrir(); } });
    caixa.querySelector('.natal-entrar').onclick = fechar;
    document.getElementById('natal-rever').onclick = mostrar;
  }
  function por(v) { p = v; caixa.style.setProperty('--p', v); }
  function mostrar() {
    aberto = false; y0 = null; por(0);
    caixa.className = 'natal'; caixa.hidden = false; caixa.scrollTop = 0;
    document.getElementById('natal-rever').hidden = true;
    document.documentElement.style.overflow = 'hidden';
  }
  function abrir() {
    if (aberto) return;
    aberto = true; y0 = null;
    caixa.classList.remove('a-puxar'); por(1); caixa.classList.add('solto');
    if (!ensaio) try { localStorage.setItem('natalAberto', '1'); } catch (_) {}
    setTimeout(() => caixa.classList.add('aberto'), calmo ? 0 : 520);
    setTimeout(() => { caixa.classList.add('fim'); caixa.querySelector('.natal-entrar').focus({ preventScroll: true }); }, calmo ? 100 : 1700);
  }
  function fechar() {
    caixa.hidden = true;
    document.documentElement.style.overflow = '';
    document.getElementById('natal-rever').hidden = false;
  }

  let feito = false;
  function comecar() {
    if (feito) return;
    feito = true;
    montar();
    if (ler('natalAberto') && !ensaio) document.getElementById('natal-rever').hidden = false;
    else mostrar();
  }
  // Com sessão guardada aparece logo; senão, espera pelo PIN.
  if (ler('loveSiteUser:v1') || ensaio) comecar();
  else window.addEventListener('love:auth-ready', comecar);
})();
