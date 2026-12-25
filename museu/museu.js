(function () {
  const $ = (s) => document.querySelector(s);
  const q = new URLSearchParams(location.search);
  const CODIGO = 'LACO2612';            // o que está no QR do museu impresso
  const PASSE = 'NAOSEI2612';           // o que se escreve à mão
  const ensaio = q.has('ensaio');
  const abertoHoje = ensaio || new Date() >= new Date(2026, 11, 26);
  const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const guarda = { ler() { try { return localStorage.getItem('museuBilhete'); } catch (_) { return null; } }, por() { if (!ensaio) try { localStorage.setItem('museuBilhete', '1'); } catch (_) {} } };
  if (ensaio) document.querySelectorAll('a[href="um-ano.html"]').forEach((a) => { a.href += '?ensaio'; });

  // ---------- cena ----------
  const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
  const mesDe = (d) => { const [a, m] = d.split('-'); const n = MESES[m - 1]; return n[0].toUpperCase() + n.slice(1) + ' de ' + a; };
  const diaDe = (d) => { const [a, m, dd] = d.split('-'); return `${+dd} de ${MESES[m - 1]} de ${a}`; };
  const CORES = ['#7d1229', '#174f3b', '#23345f', '#6a2a5c', '#8a4a1c', '#1f5560'];
  const L = 2.7, A = 4.3, PASSO = 3.6, VAO = 2.4;  // meia largura, altura, distâncias

  const paragens = []; // { z, lado, sala, titulo, texto }
  const salas = [];
  let z = -4.5, salaAtual = null;
  QUADROS.forEach((o, i) => {
    const nome = mesDe(o.data);
    if (nome !== salaAtual) {
      if (salas.length) { z -= VAO; salas[salas.length - 1].fim = z + (PASSO + VAO) / 2; }
      salas.push({ nome, ini: salas.length ? z + (PASSO + VAO) / 2 : 3, cor: CORES[salas.length % CORES.length] });
      salaAtual = nome;
    }
    paragens.push({ ...o, z, lado: o.sim ? 0 : i % 2 ? 1 : -1, sala: salas.length - 1, dia: diaDe(o.data) });
    z -= PASSO;
  });
  z -= VAO;
  salas[salas.length - 1].fim = z + (PASSO + VAO) / 2;
  salas.push({ nome: VAZIO.titulo, ini: salas[salas.length - 1].fim, cor: '#c4102f' });
  paragens.push({ vazio: true, z: z - 3.2, lado: 0, sala: salas.length - 1, titulo: VAZIO.titulo, texto: VAZIO.texto });
  salas[salas.length - 1].fim = z - 3.3;

  const r = new THREE.WebGLRenderer({ canvas: $('#cena'), antialias: true, powerPreference: 'high-performance' });
  r.setPixelRatio(Math.min(devicePixelRatio, 2));
  const cena = new THREE.Scene();
  cena.background = new THREE.Color('#1a0409');
  cena.fog = new THREE.Fog('#1a0409', 9, 24);
  const cam = new THREE.PerspectiveCamera(60, 1, .05, 40);
  const basico = (o) => new THREE.MeshBasicMaterial(o);
  function tela(w, h, f) { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.anisotropy = 4; return t; }

  // luz pintada: paredes mais escuras em baixo e em cima, com lambrim
  function texParede(cor) {
    return tela(8, 512, (g, w, h) => {
      g.fillStyle = cor; g.fillRect(0, 0, w, h);
      const s = g.createLinearGradient(0, 0, 0, h);
      s.addColorStop(0, 'rgba(0,0,0,.62)'); s.addColorStop(.3, 'rgba(0,0,0,.18)'); s.addColorStop(.72, 'rgba(0,0,0,.3)'); s.addColorStop(1, 'rgba(0,0,0,.6)');
      g.fillStyle = s; g.fillRect(0, 0, w, h);
      g.fillStyle = '#d8ab55'; g.fillRect(0, 34, w, 6); g.fillStyle = '#7d5418'; g.fillRect(0, 40, w, 3);
      g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(0, h - 104, w, 104);
      g.fillStyle = '#caa052'; g.fillRect(0, h - 108, w, 5);
      g.fillStyle = '#20060c'; g.fillRect(0, h - 26, w, 26);
    });
  }
  const chao = tela(256, 256, (g) => {
    g.fillStyle = '#6b4022'; g.fillRect(0, 0, 256, 256);
    const s = 64; // espinha de madeira
    for (let y = -1; y < 9; y++) for (let x = -1; x < 5; x++) {
      const v = ((x * 7 + y * 13) % 5 + 5) % 5;
      for (const m of [1, -1]) { g.save(); g.translate(x * s + (m < 0 ? 32 : 0), y * 32); g.transform(1, m, 0, 1, 0, 0); g.fillStyle = `hsl(${22 + v},${48}%,${20 + v * 2 + (m < 0 ? 3 : 0)}%)`; g.fillRect(0, 0, 32, 31); g.restore(); }
    }
  });
  chao.wrapS = chao.wrapT = THREE.RepeatWrapping;
  const comp = 3 - salas[salas.length - 1].fim, meio = (3 + salas[salas.length - 1].fim) / 2;
  chao.repeat.set(4, comp / 1.35);
  const pChao = new THREE.Mesh(new THREE.PlaneGeometry(L * 2, comp), basico({ map: chao })); pChao.rotation.x = -Math.PI / 2; pChao.position.set(0, 0, meio); cena.add(pChao);
  const passadeira = tela(128, 8, (g, w, h) => { g.fillStyle = '#b20d29'; g.fillRect(0, 0, w, h); g.fillStyle = '#d8ab55'; g.fillRect(7, 0, 4, h); g.fillRect(w - 11, 0, 4, h); const s = g.createLinearGradient(0, 0, w, 0); s.addColorStop(0, 'rgba(0,0,0,.4)'); s.addColorStop(.5, 'rgba(0,0,0,.05)'); s.addColorStop(1, 'rgba(0,0,0,.4)'); g.fillStyle = s; g.fillRect(0, 0, w, h); });
  const pPass = new THREE.Mesh(new THREE.PlaneGeometry(1.7, comp), basico({ map: passadeira })); pPass.rotation.x = -Math.PI / 2; pPass.position.set(0, .012, meio); cena.add(pPass);
  const pTeto = new THREE.Mesh(new THREE.PlaneGeometry(L * 2, comp), basico({ color: '#3a1219' })); pTeto.rotation.x = Math.PI / 2; pTeto.position.set(0, A, meio); cena.add(pTeto);

  // salas: paredes e arcos com o nome do mês
  salas.forEach((s, i) => {
    const c = s.ini - s.fim, m = (s.ini + s.fim) / 2, mat = basico({ map: texParede(s.cor) });
    [-1, 1].forEach((l) => { const p = new THREE.Mesh(new THREE.PlaneGeometry(c, A), mat); p.position.set(l * L, A / 2, m); p.rotation.y = -l * Math.PI / 2; cena.add(p); });
    if (i === salas.length - 1) { const p = new THREE.Mesh(new THREE.PlaneGeometry(L * 2, A), mat); p.position.set(0, A / 2, s.fim); cena.add(p); }
    if (!i) return;
    const f = new THREE.Shape(); f.moveTo(-L, 0); f.lineTo(-L, A); f.lineTo(L, A); f.lineTo(L, 0); f.lineTo(-L, 0);
    const vao = new THREE.Path(); vao.moveTo(-1.65, 0); vao.lineTo(-1.65, 2.35); vao.quadraticCurveTo(-1.65, 3.15, 0, 3.15); vao.quadraticCurveTo(1.65, 3.15, 1.65, 2.35); vao.lineTo(1.65, 0); f.holes.push(vao);
    const arco = new THREE.Mesh(new THREE.ExtrudeGeometry(f, { depth: .34, bevelEnabled: false, curveSegments: 20 }), [basico({ color: '#4d101d' }), basico({ color: '#c4974a' })]);
    arco.position.set(0, 0, s.ini - .17); cena.add(arco);
    const nome = tela(1024, 160, (g, w, h) => { g.fillStyle = '#f3d583'; g.font = '92px Caprasimo, Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s.nome, w / 2, h / 2, w - 20); });
    s.letra = nome;
    const letra = new THREE.Mesh(new THREE.PlaneGeometry(3.3, .515), basico({ map: nome, transparent: true })); letra.position.set(0, 3.66, s.ini + .18); cena.add(letra);
  });

  // quadros
  const foco = tela(256, 256, (g) => { const s = g.createRadialGradient(128, 104, 8, 128, 128, 128); s.addColorStop(0, 'rgba(255,226,170,.55)'); s.addColorStop(.5, 'rgba(255,206,130,.2)'); s.addColorStop(1, 'rgba(255,200,120,0)'); g.fillStyle = s; g.fillRect(0, 0, 256, 256); });
  const sombra = tela(128, 128, (g) => { g.filter = 'blur(9px)'; g.fillStyle = 'rgba(0,0,0,.75)'; g.fillRect(20, 20, 88, 88); });
  const carregador = new THREE.TextureLoader();
  const moldura = new Image();
  function texMoldura(w, h) { // 9 fatias, em unidades de 1 m = 260 px
    const px = 260, b = Math.round(.17 * px), W = Math.round((w + .34) * px), H = Math.round((h + .34) * px);
    return tela(W, H, (g) => {
      const n = (t) => Math.max(1, Math.round(t / b)), nx = n(W - 2 * b), ny = n(H - 2 * b), dx = (W - 2 * b) / nx, dy = (H - 2 * b) / ny, s = moldura.naturalWidth / 3;
      for (let i = 0; i < nx; i++) { g.drawImage(moldura, s, 0, s, s, b + i * dx, 0, dx + 1, b); g.drawImage(moldura, s, 2 * s, s, s, b + i * dx, H - b, dx + 1, b); }
      for (let i = 0; i < ny; i++) { g.drawImage(moldura, 0, s, s, s, 0, b + i * dy, b, dy + 1); g.drawImage(moldura, 2 * s, s, s, s, W - b, b + i * dy, b, dy + 1); }
      [[0, 0], [2, 0], [0, 2], [2, 2]].forEach(([x, y]) => g.drawImage(moldura, x * s, y * s, s, s, x ? W - b : 0, y ? H - b : 0, b, b));
    });
  }
  function plano(w, h, mat, zz, pai, y = 0) { const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat); p.position.set(0, y, zz); pai.add(p); return p; }
  const molduras = {};
  function pendurar(p, razao, mapa) {
    const alt = razao > 1 ? 1.75 / razao : 1.7, lar = alt * razao;
    p.lar = lar + .34; p.alt = alt + .34;
    const g = new THREE.Group();
    plano(p.lar * 2.5, p.alt * 2.4, p.luz = basico({ map: foco, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }), .01, g);
    plano(p.lar * 1.42, p.alt * 1.42, basico({ map: sombra, transparent: true, depthWrite: false }), .02, g, -.07);
    const caixa = new THREE.Mesh(new THREE.BoxGeometry(p.lar, p.alt, .08), basico({ color: '#7d5418' })); caixa.position.z = .06; g.add(caixa);
    plano(p.lar, p.alt, basico({ map: molduras[razao.toFixed(2)] || (molduras[razao.toFixed(2)] = texMoldura(lar, alt)), transparent: true }), .112, g);
    p.imagem = plano(lar, alt, basico(mapa ? { map: mapa, color: '#777' } : { color: '#2a1218' }), .108, g);
    g.position.set(p.lado * (L - .01), 1.95, p.vazio ? p.z : p.z);
    if (p.lado) g.rotation.y = -p.lado * Math.PI / 2; else g.position.z = salas[p.sala].fim + .01;
    cena.add(g);
  }
  const papelVazio = tela(300, 400, (g, w, h) => { g.fillStyle = '#fde8ed'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(245,170,187,.5)'; for (let i = 0; i < w; i += 50) g.fillRect(i, 0, 25, h); for (let i = 0; i < h; i += 50) g.fillRect(0, i, w, 25); });
  function perto() {
    paragens.forEach((p, i) => {
      if (!p.foto || !p.imagem) return;
      const longe = Math.abs(i - alvo), m = p.imagem.material;
      if (longe <= 4 && !p.pedida) {
        p.pedida = true;
        carregador.load(`museu/fotos/${p.foto}`, (t) => { if (!p.pedida) { t.dispose(); return; } t.anisotropy = 4; m.map = t; m.needsUpdate = true; }, undefined, () => { p.pedida = false; });
      } else if (longe > 7 && p.pedida) {
        p.pedida = false;
        if (m.map) { m.map.dispose(); m.map = null; m.needsUpdate = true; }
      }
    });
  }
  // o "sim": letras grandes a meio do corredor
  function texSim(p) {
    return tela(1024, 1024, (g, w) => {
      g.textAlign = 'center';
      g.fillStyle = '#fff'; g.font = '196px Caprasimo, Georgia, serif'; ['E tu', 'disseste', 'que sim.'].forEach((t, i) => g.fillText(t, w / 2, 430 + i * 205, w - 30));
    });
  }

  // ---------- passeio ----------
  let alvo = -1, pos = new THREE.Vector3(0, 1.7, 2.4), olhar = new THREE.Vector3(0, 1.75, -4), de = null, t0 = 0, dur = 1;
  function lugar(i) {
    if (i < 0) return { p: new THREE.Vector3(0, 1.7, 2.4), o: new THREE.Vector3(0, 1.8, -4) };
    const p = paragens[i], tan = Math.tan(cam.fov * Math.PI / 360);
    if (p.sim) return { p: new THREE.Vector3(0, 1.75, p.z + 2.6 + (cam.aspect < 1 ? 1 : 0)), o: new THREE.Vector3(0, 1.75, p.z) };
    // recua o preciso para o quadro caber acima da placa
    const d = Math.max((p.lar || 1.7) * 1.16 / (2 * tan * cam.aspect), (p.alt || 2) * 1.95 / (2 * tan));
    const baixo = d * tan * .27;
    if (!p.lado) return { p: new THREE.Vector3(0, 1.95 - baixo, salas[p.sala].fim + d), o: new THREE.Vector3(0, 1.95 - baixo, salas[p.sala].fim) };
    const max = L * 2 - .25, dd = Math.min(d, max);
    return { p: new THREE.Vector3(p.lado * (L - dd), 1.95 - baixo * dd / d, p.z), o: new THREE.Vector3(p.lado * L, 1.95 - baixo * dd / d, p.z) };
  }
  const suave = (t) => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  function ir(i, ja) {
    i = Math.max(0, Math.min(paragens.length - 1, i));
    const l = lugar(i), longe = l.p.distanceTo(pos), p = paragens[i];
    de = { p: pos.clone(), o: olhar.clone(), ap: l.p, ao: l.o, corredor: longe > 1.5 };
    dur = ja || calmo ? 1 : Math.min(3400, 1500 + longe * 190); t0 = performance.now(); alvo = i; perto();
    const leg = $('.legenda'); leg.classList.add('troca');
    setTimeout(() => {
      $('#leg-titulo').textContent = p.titulo; $('#leg-texto').textContent = p.texto; $('#leg-dia').textContent = p.dia || ''; $('#sala').textContent = salas[p.sala].nome;
      leg.classList.remove('troca');
      $('#antes').disabled = i === 0;
      $('#depois').textContent = i === paragens.length - 1 ? 'Só falta uma pergunta' : 'Avançar';
    }, calmo ? 0 : dur * .55);
  }
  function medir() {
    const w = innerWidth, h = innerHeight;
    r.setSize(w, h, false); cam.aspect = w / h; cam.fov = w < h ? 68 : 55; cam.updateProjectionMatrix();
    if (alvo >= 0) { const l = lugar(alvo); pos.copy(l.p); olhar.copy(l.o); de = null; }
  }
  addEventListener('resize', medir);
  function quadro(t) {
    if (de) {
      const k = Math.min(1, (t - t0) / dur), e = suave(k);
      pos.lerpVectors(de.p, de.ap, e);
      // vira-se para o corredor enquanto anda e para o quadro ao chegar
      if (de.corredor) pos.x *= 1 - Math.sin(Math.PI * k) * .55;
      const frente = new THREE.Vector3(0, 1.75, pos.z + (de.ap.z < de.p.z ? -5 : 5));
      const mistura = de.corredor ? Math.sin(Math.PI * k) : 0;
      olhar.lerpVectors(de.o, de.ao, suave(Math.min(1, k * 1.05))).lerp(frente, mistura * .9);
      if (!calmo) pos.y += Math.sin(t / 130) * .012 * mistura;
      if (k >= 1) de = null;
    }
    paragens.forEach((p, i) => {
      if (!p.luz) return;
      const v = i === alvo ? 1 : .22; p.luz.opacity += (v - p.luz.opacity) * .05;
      if (!p.imagem.material.map) return;
      const c = .42 + .58 * Math.max(0, (p.luz.opacity - .22) / .78); p.imagem.material.color.setScalar(c);
    });
    cam.position.copy(pos); cam.lookAt(olhar);
    r.render(cena, cam);
    if (!parado) requestAnimationFrame(quadro);
  }
  let parado = false;
  document.addEventListener('visibilitychange', () => { const p = document.hidden; if (parado && !p) { parado = false; requestAnimationFrame(quadro); } else parado = p; });

  const paraARenovacao = () => { location.href = 'um-ano.html' + (ensaio ? '?ensaio' : '') + '#renovar'; };
  $('#depois').onclick = () => (alvo === paragens.length - 1 ? paraARenovacao() : ir(alvo + 1));
  $('#antes').onclick = () => ir(alvo - 1);
  addEventListener('keydown', (e) => { if ($('#guia').hidden) return; if (e.key === 'ArrowRight' || e.key === 'ArrowUp') ir(alvo + 1); if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') ir(alvo - 1); });
  let x0 = null;
  $('#cena').addEventListener('pointerdown', (e) => { x0 = [e.clientX, e.clientY]; });
  addEventListener('pointerup', (e) => {
    if (!x0 || $('#guia').hidden) return;
    const dx = e.clientX - x0[0], dy = e.clientY - x0[1]; x0 = null;
    const d = Math.abs(dx) > Math.abs(dy) ? dx : dy;
    if (Math.abs(d) < 12) ir(alvo + 1); else if (Math.abs(d) > 40) ir(alvo + (d < 0 ? 1 : -1));
  });


  // ---------- bilheteira ----------
  function entrar() {
    guarda.por();
    history.replaceState(null, '', location.pathname + (ensaio ? '?ensaio' : ''));
    if (document.activeElement) document.activeElement.blur();
    $('#porta').classList.add('aberta');
    // as portas abrem, atravessa-se o arco e só depois se vai ao primeiro quadro
    const anda = () => { de = { p: pos.clone(), o: olhar.clone(), ap: new THREE.Vector3(0, 1.7, .4), ao: new THREE.Vector3(0, 1.75, -6), corredor: false }; dur = 2000; t0 = performance.now(); };
    if (!calmo) setTimeout(anda, 1500);
    setTimeout(() => { $('#guia').hidden = false; $('#sair').hidden = false; ir(0); }, calmo ? 0 : 3300);
    setTimeout(() => { $('#porta').hidden = true; }, calmo ? 0 : 3450);
  }
  // recorta o arco da porta na parede
  function recortar() {
    const v = document.querySelector('.vao'); if (!v || !v.offsetWidth) return;
    const w = v.offsetWidth, h = v.offsetHeight, x = v.offsetLeft, y = v.offsetTop, m = 3, W = innerWidth, H = innerHeight, q = (w - 2 * m) / 2;
    const p = `path(evenodd, "M0 0H${W}V${H}H0Z M${x + m} ${y + h}V${y + m + q}A${q} ${q} 0 0 1 ${x + w - m} ${y + m + q}V${y + h}Z")`;
    const s = document.querySelector('.parede').style; s.webkitClipPath = p; s.clipPath = p;
  }
  addEventListener('resize', recortar); recortar();
  const limpa = (s) => (s || '').normalize('NFD').toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (!abertoHoje) {
    $('#bilhete-txt').textContent = 'Ainda está fechado. Abre a 26 de dezembro.';
    $('#codigo').hidden = true; document.querySelectorAll('#bilheteira button').forEach((b) => { b.hidden = true; });
    document.querySelector('.bilheteira a').href = './';
  }
  function tentar() {
    if (!abertoHoje || $('#porta').classList.contains('aberta')) return;
    if ([CODIGO, PASSE].includes(limpa($('#codigo').value))) entrar();
    else $('#bilhete-erro').textContent = $('#codigo').value.trim() ? 'Este código não abre a porta. Experimenta ler o bilhete.' : 'Escreve primeiro o código.';
  }
  // sem depender do envio do formulário, que alguns navegadores embutidos bloqueiam
  $('#bilheteira').onsubmit = (e) => { e.preventDefault(); tentar(); };
  document.querySelector('.segundo').onclick = tentar;
  $('#codigo').onkeydown = (e) => { if (e.key === 'Enter') { e.preventDefault(); tentar(); } };
  // com código escrito, é o botão de entrar que fica a vermelho
  $('#codigo').oninput = () => { $('#bilheteira').classList.toggle('com-codigo', !!$('#codigo').value.trim()); $('#bilhete-erro').textContent = ''; };

  // ---------- ler o bilhete com a câmara, sem sair do site ----------
  let fluxo = null;
  const bom = (t) => { try { return limpa(new URL(t).searchParams.get('c')) === CODIGO; } catch (_) { return limpa(t) === CODIGO; } };
  const comLeitor = () => new Promise((ok, erro) => {
    if (window.jsQR) return ok();
    const s = document.createElement('script'); s.src = 'museu/jsqr.min.js'; s.onload = ok; s.onerror = erro; document.head.append(s);
  });
  function fecharLeitor() {
    if (fluxo) fluxo.getTracks().forEach((f) => f.stop());
    fluxo = null; $('#leitor-video').srcObject = null; $('#leitor').hidden = true;
  }
  $('#leitor-fechar').onclick = () => { fecharLeitor(); $('#ler').focus(); };
  addEventListener('pagehide', fecharLeitor);
  $('#ler').onclick = async () => {
    $('#bilhete-erro').textContent = '';
    const v = $('#leitor-video');
    try {
      fluxo = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment', width: { ideal: 1280 } }, audio: false });
      await comLeitor();
      $('#leitor-txt').textContent = 'Aponta ao código do bilhete';
      $('#leitor').hidden = false; v.srcObject = fluxo; await v.play();
    } catch (e) {
      fecharLeitor();
      $('#bilhete-erro').textContent = e && e.name === 'NotAllowedError' ? 'Preciso que deixes usar a câmara. Também podes escrever o código.' : 'Não consegui abrir a câmara. Escreve o código.';
      return;
    }
    const tela = document.createElement('canvas'), g = tela.getContext('2d', { willReadFrequently: true });
    (function procura() {
      if (!fluxo) return;
      if (v.readyState >= 2 && v.videoWidth) {
        const k = Math.min(1, 640 / Math.max(v.videoWidth, v.videoHeight));
        tela.width = v.videoWidth * k; tela.height = v.videoHeight * k;
        g.drawImage(v, 0, 0, tela.width, tela.height);
        const lido = window.jsQR(g.getImageData(0, 0, tela.width, tela.height).data, tela.width, tela.height);
        if (lido && lido.data) {
          if (bom(lido.data)) { try { navigator.vibrate && navigator.vibrate(40); } catch (_) {} fecharLeitor(); entrar(); return; }
          $('#leitor-txt').textContent = 'Esse código não é o do bilhete';
        }
      }
      setTimeout(procura, 160);
    })();
  };

  medir();
  Promise.all([document.fonts ? document.fonts.load('92px Caprasimo', 'Olá') : 0, new Promise((ok) => { moldura.onload = moldura.onerror = ok; moldura.src = 'museu/moldura.png'; })]).then(() => {
    salas.forEach((s) => { if (!s.letra) return; const c = s.letra.image, g = c.getContext('2d'); g.clearRect(0, 0, c.width, c.height); g.fillStyle = '#f3d583'; g.font = '92px Caprasimo, Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s.nome, c.width / 2, c.height / 2, c.width - 20); s.letra.needsUpdate = true; });
    paragens.forEach((p) => {
      if (p.sim) { const m = new THREE.Mesh(new THREE.PlaneGeometry(2.7, 2.7), basico({ map: texSim(p), transparent: true, side: THREE.DoubleSide, depthWrite: false })); m.position.set(0, 1.8, p.z); cena.add(m); return; }
      if (p.vazio) { pendurar(p, .75, papelVazio); return; }
      pendurar(p, p.razao, null);
    });
    requestAnimationFrame(quadro);
    if (abertoHoje && (limpa(q.get('c')) === CODIGO || guarda.ler())) setTimeout(entrar, 900);
  });
})();
