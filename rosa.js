// A rosa que abre o site do primeiro ano. Precisa do THREE (museu/three.min.js).
// Devolve { desenhar(abertura 0..1, perto 0..1, tremor, tempo), fechar() }
window.criarRosa = function (caixa, calmo) {
  const canvas = document.createElement('canvas');
  const r = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  r.setPixelRatio(Math.min(devicePixelRatio, 2));
  r.outputEncoding = THREE.sRGBEncoding;
  caixa.append(canvas);
  const cena = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(32, 1, .1, 50);
  cena.add(new THREE.HemisphereLight(0xffe9dc, 0x3a1020, .75));
  const chave = new THREE.DirectionalLight(0xfff0e0, 1.25); chave.position.set(2.5, 4, 3); cena.add(chave);
  const contra = new THREE.DirectionalLight(0xff8fa8, .7); contra.position.set(-3, 1.5, -2.5); cena.add(contra);

  // Uma única espiral de pétalas
  const NX = 22, NT = 560, T0 = -2 * Math.PI, T1 = 15 * Math.PI;
  const pos = new Float32Array((NX + 1) * (NT + 1) * 3), cor = new Float32Array(pos.length), idx = [];
  for (let j = 0; j <= NT; j++) for (let i = 0; i <= NX; i++) {
    const k = (j * (NX + 1) + i) * 3, c = .3 + .7 * Math.pow(i / NX, 1.4);
    cor[k] = .42 * c; cor[k + 1] = .006 * c; cor[k + 2] = .022 * c;
    if (i < NX && j < NT) { const a = j * (NX + 1) + i, b = a + NX + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(cor, 3));
  geo.setIndex(idx);
  function forma(ab) {
    let k = 0;
    for (let j = 0; j <= NT; j++) {
      const t = T0 + (T1 - T0) * j / NT;
      const phi = (Math.PI / 2) * Math.exp(-t / (8 * Math.PI)) * ab;
      const m = ((3.6 * t) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) / Math.PI;
      const X = 1 - .5 * Math.pow(1.25 * Math.pow(1 - m, 2) - .25, 2);
      const sp = Math.sin(phi), cp = Math.cos(phi), st = Math.sin(t), ct = Math.cos(t);
      for (let i = 0; i <= NX; i++) {
        const x = i / NX, y = 1.95653 * x * x * Math.pow(1.27689 * x - 1, 2) * sp, raio = X * (x * sp + y * cp);
        pos[k++] = raio * st; pos[k++] = X * (x * cp - y * sp); pos[k++] = raio * ct;
      }
    }
    geo.attributes.position.needsUpdate = true;
    geo.computeVertexNormals();
  }
  const flor = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: .5, metalness: 0 }));
  flor.frustumCulled = false;
  const verde = new THREE.MeshStandardMaterial({ color: 0x123a1c, roughness: .7, side: THREE.DoubleSide });
  const curva = new THREE.CatmullRomCurve3([[0, .03, 0], [.02, -.7, .02], [-.08, -1.7, 0], [.05, -4.6, 0]].map((p) => new THREE.Vector3(...p)));
  const grupo = new THREE.Group();
  grupo.add(flor, new THREE.Mesh(new THREE.TubeGeometry(curva, 40, .035, 8), verde));
  function folha(comp, larg, curv) {
    const g = new THREE.PlaneGeometry(1, 1, 8, 14), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const u = p.getX(i) * 2, v = p.getY(i) + .5;
      p.setXYZ(i, u * larg * Math.pow(Math.sin(Math.PI * Math.pow(v, .8)), .9), v * comp, Math.abs(u) * larg * .35 - curv * v * v);
    }
    g.computeVertexNormals();
    return new THREE.Mesh(g, verde);
  }
  for (let i = 0; i < 5; i++) { // sépalas
    const f = folha(.5, .08, .12), b = new THREE.Group();
    f.rotation.x = 1.75; b.rotation.y = i * Math.PI * .4; b.add(f); grupo.add(b);
  }
  [[-.75, .5, .75], [-1.05, 3.5, .85], [-1.55, 2, .7]].forEach(([y, a, c]) => {
    const f = folha(c, .2, .22), b = new THREE.Group();
    f.rotation.x = 1.05; b.rotation.y = a; b.position.y = y; b.add(f); grupo.add(b);
  });
  cena.add(grupo);

  function medir() {
    const w = caixa.clientWidth || innerWidth, h = caixa.clientHeight || innerHeight;
    r.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix();
  }
  addEventListener('resize', medir); medir();
  let ultima = -1;
  return {
    desenhar(ab, perto, tremor, t) {
      const a = .2 + ab * .75;
      if (Math.abs(a - ultima) > .0015) { forma(a); ultima = a; }
      // ao abrir, a câmara sobe e entra na flor
      cam.position.set(0, 1.9 + ab * 1.5 - perto * 1, (cam.aspect < 1 ? 6.6 : 5.6) - ab * 1 - perto * 4.4);
      cam.lookAt(0, .1 + perto * .3, 0);
      grupo.position.y = -.35 + ab * .35;
      grupo.rotation.set(.1, ab * 1.5 + perto * .5 + (calmo ? 0 : Math.sin(t / 3000) * .12), calmo ? 0 : Math.sin(t / 2300) * .025 + tremor);
      r.render(cena, cam);
    },
    fechar() { removeEventListener('resize', medir); r.dispose(); r.forceContextLoss(); canvas.remove(); }
  };
};
