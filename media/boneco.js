/* Spinner360: a convidada 3D da página. Cabeleira cacheada, vestido de babados com paetês, tênis que brilha e uma dança de 9,5 s.
   Uso: const b = criarBoneco(THREE); cena.add(b.grupo); a cada quadro: b.animar(segundos).
   Braços e pernas são uma malha só, que dobra sem junta aparente: a pose diz onde estão as mãos e os pés, e o código acha cotovelos e joelhos. */
window.criarBoneco = function (T) {
  const {sin, cos, PI, max, min, abs, sqrt, exp} = Math;
  const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
  const mat = (cor, o) => new T.MeshStandardMaterial(Object.assign({color: cor, roughness: .55, metalness: 0}, o));
  let semente = 7;
  const acaso = () => (semente = (semente * 16807) % 2147483647) / 2147483647; // sempre o mesmo cabelo

  // paetês: um mapa de relevo em que cada lantejoula aponta para um lado
  const N = 128, C = 8, dados = new Uint8Array(N * N * 4);
  for (let cy = 0; cy < N / C; cy++) for (let cx = 0; cx < N / C; cx++) {
    const ax = (acaso() - .5) * 1.1, ay = (acaso() - .5) * 1.1;
    for (let y = 0; y < C; y++) for (let x = 0; x < C; x++) {
      const dx = (x + .5) / C * 2 - 1, dy = (y + .5) / C * 2 - 1, dentro = dx * dx + dy * dy < .95, i = ((cy * C + y) * N + cx * C + x) * 4;
      const nx = dentro ? ax : dx * .8, ny = dentro ? ay : dy * .8, n = 1 / sqrt(nx * nx + ny * ny + 1);
      dados.set([(nx * n * .5 + .5) * 255, (ny * n * .5 + .5) * 255, (n * .5 + .5) * 255, 255], i);
    }
  }
  const paetes = new T.DataTexture(dados, N, N, T.RGBAFormat);
  paetes.wrapS = paetes.wrapT = T.RepeatWrapping; paetes.repeat.set(1.5, 2.2); paetes.magFilter = T.LinearFilter; paetes.minFilter = T.LinearMipmapLinearFilter; paetes.generateMipmaps = true; paetes.needsUpdate = true;

  const M = {
    pele: mat(0xc4835a, {roughness: .7, emissive: 0x3c1a0c, emissiveIntensity: .5}),
    vestido: mat(0xffb51f, {metalness: .55, roughness: .3, normalMap: paetes, emissive: 0x7a3a00, emissiveIntensity: .45}),
    babados: [[0xe8961a, 0x4a2000], [0xe45a26, 0x4a1400], [0xdc2f62, 0x4a0820]].map(([c, e]) => mat(c, {side: T.DoubleSide, roughness: .5, emissive: e, emissiveIntensity: .2})),
    cabelo: mat(0xffffff, {vertexColors: true, roughness: .6}),
    ouro: mat(0xffd34d, {metalness: .7, roughness: .22, emissive: 0x7a5200, emissiveIntensity: .5}),
    tenis: mat(0xffffff, {roughness: .4, emissive: 0x5a4a66, emissiveIntensity: .4}),
    sola: mat(0xc6f24e, {roughness: .4, emissive: 0xa6dc1e, emissiveIntensity: .9}),
    neon: [0x2ee6d6, 0xc6f24e].map(c => mat(c, {emissive: c, emissiveIntensity: 1})),
    // rosto: cor chapada, para continuar legível de longe e contra a luz
    cor: c => new T.MeshBasicMaterial({color: c, side: T.DoubleSide})
  };
  const raiz = new T.Group();
  const por = (pai, geo, m, x = 0, y = 0, z = 0) => { const o = new T.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = true; pai.add(o); return o; };
  const grupo = pai => { const g = new T.Group(); pai.add(g); return g; };

  // junta várias geometrias numa só, com cor por vértice quando houver
  function juntar(partes) {
    const p = [], n = [], c = [], idx = [];
    for (const {geo, m, cor} of partes) {
      const g = geo.clone(); if (m) g.applyMatrix4(m);
      const base = p.length / 3, a = g.attributes.position, b = g.attributes.normal;
      for (let i = 0; i < a.count; i++) { p.push(a.getX(i), a.getY(i), a.getZ(i)); n.push(b.getX(i), b.getY(i), b.getZ(i)); if (cor) { const k = cor(a.getX(i), a.getY(i), a.getZ(i)); c.push(k.r, k.g, k.b); } }
      if (g.index) for (let i = 0; i < g.index.count; i++) idx.push(base + g.index.getX(i)); else for (let i = 0; i < a.count; i++) idx.push(base + i);
    }
    const r = new T.BufferGeometry(), f = (nome, v) => r.setAttribute(nome, new T.Float32BufferAttribute(v, 3));
    f('position', p); f('normal', n); if (c.length) f('color', c); r.setIndex(idx); return r;
  }
  const lugar = (x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) => new T.Matrix4().compose(V(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz)), V(sx, sy, sz));

  // malha de anéis: a cada quadro os vértices mudam de lugar (corpo, saia, braços e pernas)
  function aneis(linhas, colunas, material) {
    const g = new T.BufferGeometry(), larg = colunas + 1, pos = new Float32Array(linhas * larg * 3), nor = new Float32Array(linhas * larg * 3), uv = [], idx = [];
    for (let i = 0; i < linhas; i++) for (let j = 0; j <= colunas; j++) {
      uv.push(j / colunas * 2, i / (linhas - 1));
      if (i && j) { const a = (i - 1) * larg + j - 1, b = i * larg + j - 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
    }
    g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('normal', new T.BufferAttribute(nor, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
    const malha = new T.Mesh(g, material); malha.castShadow = true; malha.frustumCulled = false; raiz.add(malha);
    return {
      por(i, j, v) { const k = (i * larg + j) * 3; pos[k] = v.x; pos[k + 1] = v.y; pos[k + 2] = v.z; },
      pronto() {
        // direção da luz em cada ponto, pelos vizinhos; o anel é fechado, então a emenda não aparece
        for (let i = 0; i < linhas; i++) for (let j = 0; j <= colunas; j++) {
          const l = i * larg, e = (l + (j + colunas - 1) % colunas) * 3, d = (l + (j + 1) % colunas) * 3, c = (max(0, i - 1) * larg + j) * 3, b = (min(linhas - 1, i + 1) * larg + j) * 3, k = (l + j) * 3;
          const ax = pos[d] - pos[e], ay = pos[d + 1] - pos[e + 1], az = pos[d + 2] - pos[e + 2], bx = pos[b] - pos[c], by = pos[b + 1] - pos[c + 1], bz = pos[b + 2] - pos[c + 2];
          const x = ay * bz - az * by, y = az * bx - ax * bz, z = ax * by - ay * bx, m = 1 / (sqrt(x * x + y * y + z * z) || 1);
          nor[k] = x * m; nor[k + 1] = y * m; nor[k + 2] = z * m;
        }
        g.attributes.position.needsUpdate = g.attributes.normal.needsUpdate = true;
      }
    };
  }

  /* ===== cabeça ===== */
  const cabeca = grupo(raiz); cabeca.scale.setScalar(.83);
  const naCabeca = (x, y, z, fora = 0) => { // ponto da superfície na direção (x, y, z): bochecha cheia e queixo pequeno
    const l = sqrt(x * x + y * y + z * z) || 1; x /= l; y /= l; z /= l;
    const boch = 1 + .07 * exp(-(((y + .28) / .3) ** 2)), q = max(0, min(1, (-y - .45) / .55)), k = 1 + fora;
    return V(x * .19 * boch * (1 - .22 * q) * k, y * .2 * k, z * .178 * boch * (1 - .1 * q) * k);
  };
  const cranio = new T.SphereGeometry(1, 40, 30);
  { const a = cranio.attributes.position; for (let i = 0; i < a.count; i++) { const v = naCabeca(a.getX(i), a.getY(i), a.getZ(i)); a.setXYZ(i, v.x, v.y, v.z); } cranio.computeVertexNormals(); }
  por(cabeca, cranio, M.pele);
  // desenhos colados no rosto: u para a direita, v para cima, em raios da cabeça
  const noRosto = (u, v, camada) => naCabeca(u, v, sqrt(max(.05, 1 - u * u - v * v)), .004 + camada * .0035);
  function mancha(cu, cv, borda, camada, material, pai = cabeca) { // qualquer forma com um centro
    const p = [], idx = [], A = 5, S = 36;
    for (let i = 0; i <= A; i++) for (let j = 0; j <= S; j++) { const [du, dv] = borda(j / S * PI * 2), k = i / A, q = noRosto(cu + du * k, cv + dv * k, camada); p.push(q.x, q.y, q.z); if (i && j) { const a = (i - 1) * (S + 1) + j - 1, b = a + S + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); } }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setIndex(idx);
    const o = new T.Mesh(g, material); pai.add(o); return o;
  }
  const oval = (a, b) => t => [cos(t) * a, sin(t) * b];
  function traco(ponto, grossura, camada, material, pai = cabeca) { // linha que afina nas pontas
    const p = [], idx = [], S = 20;
    for (let i = 0; i <= S; i++) { const t = i / S, [u, v] = ponto(t), [a, b] = ponto(min(1, t + .01)), [c, d] = ponto(max(0, t - .01)), l = sqrt((a - c) ** 2 + (b - d) ** 2) || 1, w = grossura(t); for (const s of [-1, 1]) { const q = noRosto(u - (b - d) / l * w * s, v + (a - c) / l * w * s, camada); p.push(q.x, q.y, q.z); } if (i) { const k = i * 2; idx.push(k - 2, k - 1, k, k - 1, k + 1, k); } }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setIndex(idx);
    const o = new T.Mesh(g, material); pai.add(o); return o;
  }
  const escuro = M.cor(0x1c0b10), branco = M.cor(0xfffaf5), abertos = [grupo(cabeca), grupo(cabeca)], fechados = [grupo(cabeca), grupo(cabeca)];
  [-1, 1].forEach((s, i) => {
    const eu = s * .4, ev = .02, o = abertos[i];
    mancha(eu, ev, oval(.185, .235), 1, branco, o);
    mancha(eu - s * .012, ev - .015, oval(.15, .195), 2, M.cor(0x6b3010), o);
    mancha(eu - s * .012, ev - .075, oval(.105, .11), 3, M.cor(0xb8662a), o);
    mancha(eu - s * .012, ev - .005, oval(.095, .125), 4, escuro, o);
    mancha(eu - s * .012 + .055, ev + .075, oval(.05, .06), 5, branco, o);
    mancha(eu - s * .012 - .05, ev - .1, oval(.024, .028), 5, branco, o);
    const cilio = t => { const a = PI * (.06 + t * .84); return [eu + s * cos(a) * .2, ev + sin(a) * .245]; };
    traco(cilio, t => .036 * (1 - t * .6), 5, escuro, o);
    traco(t => [eu + s * (.185 + t * .1), ev + .06 + t * .075], t => .026 * (1 - t), 5, escuro, o);
    traco(t => [eu + s * (.165 + t * .1), ev + .13 + t * .085], t => .022 * (1 - t), 5, escuro, o);
    traco(t => [eu + s * (-.18 + t * .37), ev - .06 + sin(t * PI) * .14], t => .034 * sin(PI * (.12 + t * .76)), 4, escuro, fechados[i]);
    traco(t => [eu + s * (-.15 + t * .33), .37 + sin(t * PI * .8) * .06], t => .03 * sin(PI * (.2 + t * .7)), 1, M.cor(0x2c1110));
    mancha(s * .56, -.3, oval(.12, .08), 1, new T.MeshBasicMaterial({color: 0xff5a6e, transparent: true, opacity: .38, depthWrite: false}));
    const orelha = por(cabeca, new T.SphereGeometry(.036, 14, 10), M.pele, s * .186, -.01, -.005); orelha.scale.set(.6, 1.1, .8);
    const argola = por(cabeca, new T.TorusGeometry(.04, .0075, 8, 26), M.ouro, s * .203, -.085, .01); argola.rotation.y = .5 * s;
  });
  const nariz = por(cabeca, new T.SphereGeometry(.021, 14, 10), M.pele); nariz.position.copy(noRosto(0, -.17, 1)); nariz.scale.set(1.15, .8, .8);
  // sorriso aberto, com dentes e língua
  const boca = grupo(cabeca), sorriso = (l, h) => t => { const c = cos(t), s = sin(t); return [c * l, s > 0 ? s * h * .16 + c * c * .03 : s * h + c * c * .03]; };
  mancha(0, -.4, t => { const [a, b] = sorriso(.25, .24)(t); return [a * 1.13, b * 1.16 + (sin(t) > 0 ? .012 : 0)]; }, 1, M.cor(0xd93a55), boca); // batom
  mancha(0, -.4, sorriso(.25, .24), 2, M.cor(0x5a0f1e), boca);
  mancha(0, -.555, t => [cos(t) * .125, sin(t) * .06], 3, M.cor(0xff6b7f), boca);
  mancha(0, -.397, t => { const c = cos(t), s = sin(t); return [c * .215, (s > 0 ? s * .028 : s * .062) + c * c * .02]; }, 3, branco, boca);

  /* ===== cabelo cacheado ===== */
  // cada cacho é uma mola: nasce na cabeça, abre para fora, cai e termina numa ponta rosada
  const cabelo = grupo(cabeca), partes = [];
  const c0 = new T.Color(0x2b130d), c1 = new T.Color(0x5a2414), c2 = new T.Color(0xe0508f), cx = new T.Color();
  const corCacho = k => k < .55 ? cx.copy(c0).lerp(c1, k / .55) : cx.copy(c1).lerp(c2, ((k - .55) / .45) ** 1.6);
  function cachinho(x, y, z, comp, gross, solto) {
    const L = 21, S = 6, p = [], n = [], c = [], idx = [], raizC = V(x * .185, y * .195 + .02, z * .18 - .02), fora = V(x, y * .8 + .12, z).normalize();
    const eixo = u => V().copy(raizC).addScaledVector(fora, solto * sin(min(1, u * 1.25) * PI / 2)).add(V(0, -comp * u * u * (1.15 - .35 * y), 0));
    const fase = acaso() * 6.28, voltas = comp * 22 + 2, lado = V(), E = [], O = [];
    for (let i = -1; i <= L + 1; i++) E.push(eixo(max(0, min(1, i / L)))); // eixo do cacho, e em volta dele a mola
    for (let i = 0; i <= L; i++) {
      const u = i / L, d = E[i + 2].clone().sub(E[i]).normalize(), l1 = V(d.y, -d.x, .3).cross(d).normalize(), l2 = V().crossVectors(d, l1), R = gross * (.55 + .45 * sin(min(1, u * 1.6) * PI / 2)) * (1 - .35 * u), a = fase + u * voltas * 2.4;
      O.push(E[i + 1].clone().addScaledVector(l1, cos(a) * R).addScaledVector(l2, sin(a) * R));
    }
    for (let i = 0; i <= L; i++) {
      const u = i / L, o = O[i], d = O[min(L, i + 1)].clone().sub(O[max(0, i - 1)]).normalize(), l1 = (i ? lado.addScaledVector(d, -lado.dot(d)) : lado.set(d.y, -d.x, .3).cross(d)).normalize(), l2 = V().crossVectors(d, l1), r = gross * .92 * sqrt(max(0, 1 - max(0, (u - .82) / .18) ** 2)) + .0005;
      const k = corCacho(u);
      for (let j = 0; j <= S; j++) { const a = j / S * PI * 2, ca = cos(a), sa = sin(a), qx = l1.x * ca + l2.x * sa, qy = l1.y * ca + l2.y * sa, qz = l1.z * ca + l2.z * sa; p.push(o.x + qx * r, o.y + qy * r, o.z + qz * r); n.push(qx, qy, qz); c.push(k.r, k.g, k.b); if (i && j) { const m = (i - 1) * (S + 1) + j - 1, w = m + S + 1; idx.push(m, m + 1, w, w, m + 1, w + 1); } }
    }
    partes.push({p, n, c, idx});
  }
  for (let i = 0; i < 150; i++) { // espiral que cobre a cabeça por igual, menos o rosto
    const y = 1 - (i + .5) / 150 * 1.45, r = sqrt(max(0, 1 - y * y)), a = i * 2.39996, x = cos(a) * r, z = sin(a) * r;
    if (z > .12 && y < .5 && abs(x) < .9) continue;
    if (z > .3 && y < .72) continue;
    cachinho(x, y, z, .1 + (1 - y) * .055 + acaso() * .04, .0185 + acaso() * .006, .062 + acaso() * .03);
  }
  // franja, para um lado só
  for (const [x, y, z, l] of [[-.55, .72, .5, .09], [-.35, .8, .55, .085], [-.12, .84, .56, .075], [.12, .84, .55, .07], [.34, .8, .52, .08], [.56, .72, .45, .1], [.74, .52, .38, .13], [-.74, .52, .38, .13]]) cachinho(x, y, z, l, .022, .05);
  const casco = new T.SphereGeometry(1, 26, 18); casco.applyMatrix4(lugar(0, .028, -.03, 0, 0, 0, .197, .198, .185));
  partes.push({p: [...casco.attributes.position.array], n: [...casco.attributes.normal.array], c: [...casco.attributes.position.array].map((_, i) => [c0.r, c0.g, c0.b][i % 3]), idx: [...casco.index.array]});
  { const g = new T.BufferGeometry(), p = [], n = [], c = [], idx = []; for (const m of partes) { const b = p.length / 3; for (const q of m.p) p.push(q); for (const q of m.n) n.push(q); for (const q of m.c) c.push(q); for (const q of m.idx) idx.push(b + q); } g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); g.setIndex(idx); por(cabelo, g, M.cabelo); }
  // estrela de festa no cabelo
  const est = new T.Shape(); for (let i = 0; i < 10; i++) { const a = PI / 2 + i * PI / 5, r = i % 2 ? .026 : .058; est[i ? 'lineTo' : 'moveTo'](cos(a) * r, sin(a) * r); }
  const estrela = por(cabelo, new T.ExtrudeGeometry(est, {depth: .012, bevelEnabled: true, bevelSize: .006, bevelThickness: .006, bevelSegments: 2}), M.ouro, .158, .165, .118); estrela.rotation.set(-.6, .75, -.25); estrela.scale.setScalar(1.2);

  /* ===== mãos, tênis e pulseiras ===== */
  const bola = new T.SphereGeometry(1, 12, 9);
  function mao(lado, v) { // v: dois dedos em V; senão, mão aberta. O pulso fica em y = 0 e os dedos descem
    const p = [{geo: bola, m: lugar(0, -.045, 0, 0, 0, 0, .042, .048, .026)}, {geo: bola, m: lugar(lado * -.038, -.04, .012, 0, 0, lado * -.7, .0155, .038, .0155)}];
    [-.03, -.0105, .0105, .03].forEach((x, i) => { const fica = !v || i === (lado > 0 ? 0 : 3) || i === (lado > 0 ? 1 : 2), abre = v ? (fica ? 1.5 : 0) : .75, c = fica ? .036 - abs(x) * .22 : .016; p.push({geo: bola, m: lugar(x * (1 + abre * .35), -.084 - (fica ? .012 : -.006), fica ? 0 : .016, 0, 0, x * 9 * abre, .0135, c, .0135)}); });
    return juntar(p);
  }
  const maos = [-1, 1].map((l, i) => { const g = grupo(raiz), aberta = por(g, mao(l, false), M.pele), vitoria = por(g, mao(l, true), M.pele); por(g, new T.TorusGeometry(.036, .0095, 8, 22), M.neon[i], 0, .018, 0).rotation.x = PI / 2; por(g, new T.TorusGeometry(.038, .006, 8, 22), M.ouro, 0, .042, 0).rotation.x = PI / 2; return {g, aberta, vitoria}; });
  function forma(rx, ry, rz, chao) { const g = new T.SphereGeometry(1, 26, 18), a = g.attributes.position; for (let i = 0; i < a.count; i++) { const x = a.getX(i), y = a.getY(i), z = a.getZ(i), bico = 1 + .14 * z; a.setXYZ(i, x * rx * bico, max(chao, y * ry * (z > 0 ? 1 - .35 * z : 1)), z * rz); } g.computeVertexNormals(); return g; }
  const geoTenis = forma(.062, .075, .112, -.03), geoSola = forma(.069, .06, .121, -.022);
  { const a = geoSola.attributes.position; for (let i = 0; i < a.count; i++) a.setY(i, min(.014, a.getY(i))); geoSola.computeVertexNormals(); }
  const pes = [0, 1].map(() => { const g = grupo(raiz); por(g, geoTenis, M.tenis, 0, .005, .03); por(g, geoSola, M.sola, 0, -.034, .03); por(g, new T.TorusGeometry(.044, .014, 10, 22), M.babados[2], 0, .066, -.012).rotation.x = PI / 2; const c = por(g, new T.BoxGeometry(.052, .008, .05), M.babados[2], 0, .056, .068); c.rotation.x = .62; return g; });

  /* ===== corpo ===== */
  const CORPO = [[-.1, .02, .02], [-.09, .075, .07], [-.05, .112, .095], [0, .112, .092], [.07, .088, .074], [.14, .086, .072], [.21, .106, .086], [.27, .126, .09], [.315, .128, .076], [.345, .1, .062], [.362, .05, .046]];
  { const curva = new T.CatmullRomCurve3(CORPO.map(c => V(...c))), n = 26; CORPO.length = 0; for (let i = 0; i < n; i++) { const c = curva.getPoint(i / (n - 1)); CORPO.push([c.x, c.y, c.z]); } }
  const corpo = aneis(CORPO.length, 32, M.vestido), pescoco = aneis(3, 14, M.pele);
  const SAIA = [[[.1, .02], [.138, -.02], [.17, -.065], [.192, -.115]], [[.15, -.065], [.184, -.11], [.216, -.16], [.238, -.21]], [[.198, -.155], [.232, -.2], [.26, -.25], [.278, -.305]]];
  const saias = SAIA.map((p, i) => aneis(p.length, 64, M.babados[i]));
  const mangas = [-1, 1].map(() => { const m = por(raiz, new T.SphereGeometry(.058, 20, 14), M.babados[2]); m.scale.set(1.05, .8, 1); return m; });
  const bracos = [0, 1].map(() => aneis(17, 14, M.pele)), pernas = [0, 1].map(() => aneis(17, 16, M.pele));

  /* ===== dança =====
     q: quadril [x, y, z, giro, tomba]; c: tronco [inclina, torce, tomba]; k: cabeça [sim, não, tomba]
     mE, mD: mãos, a partir do meio dos ombros; pE, pD: pés [x, z, altura, bico]; riso: olhos fechados de alegria; paz: mão em V */
  const BPM = 1.9, bat = t => sin(t * PI * BPM), pulo = t => abs(cos(t * PI * BPM));
  const parada = {q: [0, 0, 0, 0, 0], c: [0, 0, 0], k: [0, 0, 0], mE: [-.3, -.2, .1], mD: [.3, -.2, .1], pE: [-.095, .02, 0, 0], pD: [.095, .02, 0, 0], riso: 0, paz: 0, boca: 1};
  const P = o => Object.assign({}, parada, o);
  const passinho = t => { // de um lado para o outro, com os braços balançando
    const b = bat(t), g = pulo(t);
    return P({q: [b * .06, -.035 * g, 0, b * .22, b * .1], c: [.05, b * .2, -b * .16], k: [.04 - .05 * g, -b * .12, b * .14], mE: [-.34 - .04 * b, .02 + .16 * b, .13], mD: [.34 - .04 * b, .02 - .16 * b, .13], pE: [-.13, .02 - max(0, b) * .05, max(0, b) * .05, max(0, b) * .5], pD: [.13, .02 - max(0, -b) * .05, max(0, -b) * .05, max(0, -b) * .5]});
  };
  const POSES = [
    [0, passinho],
    // acena
    [1.1, t => P({q: [-.04, -.012 * pulo(t), 0, -.1, -.07], c: [0, -.05, .1], k: [0, .08, .12 + bat(t) * .03], mD: [.36 + sin(t * 11) * .055, .26, .08], mE: [-.21, -.2, .06], pD: [.15, .06, 0, 0], paz: 0})],
    [2.9, passinho],
    // rodopio: o vestido abre
    [4.6, t => P({q: [0, .02, 0, 0, 0], c: [-.04, 0, 0], k: [-.05, 0, .05], mE: [-.4, .06, .03], mD: [.4, .06, .03], pE: [-.05, .02, .01, .25], pD: [.05, .02, .01, .25], riso: 1})],
    // sinal de paz do lado do rosto
    [5.9, t => P({q: [.05, -.012 * pulo(t), 0, .16, .08], c: [.02, .06, -.12], k: [.02, -.1, -.16], mD: [.31, .2, .13], mE: [-.2, -.17, .1], pE: [-.15, .05, 0, 0], paz: 1})],
    // braços para o alto, pulando
    [7.2, t => { const h = max(0, sin(t * PI * BPM * 2)) * .075; return P({q: [0, h - .02, 0, 0, 0], c: [-.08, 0, bat(t) * .05], k: [-.12, 0, bat(t) * .08], mE: [-.42, .33 + h * .4, .03], mD: [.42, .33 + h * .4, .03], pE: [-.12, .02, h, h * 3], pD: [.12, .02, h, h * 3], riso: 1}); }],
    [9.1, passinho]
  ];
  const CICLO = 9.5, suave = x => { x = max(0, min(1, x)); return x * x * (3 - 2 * x); };
  const mistura = (a, b, k) => { const r = {}; for (const c in a) r[c] = Array.isArray(a[c]) ? a[c].map((v, i) => v + (b[c][i] - v) * k) : a[c] + (b[c] - a[c]) * k; return r; };
  function pose(t) {
    let i = POSES.length - 1; while (POSES[i][0] > t) i--;
    const fim = i + 1 < POSES.length ? POSES[i + 1][0] : CICLO, dur = .42, atual = POSES[i][1](t);
    // no fim do ciclo a batida recomeça: a última pose já caminha para a primeira
    return fim - t > dur ? atual : mistura(atual, POSES[(i + 1) % POSES.length][1](i + 1 < POSES.length ? t : t - CICLO), suave(1 - (fim - t) / dur));
  }
  const rodopio = t => suave((t - 4.65) / 1.25) * PI * 2;

  /* ===== a cada quadro ===== */
  const mQ = new T.Matrix4(), mT = new T.Matrix4(), eul = new T.Euler(), qQ = new T.Quaternion(), qT = new T.Quaternion(), qA = new T.Quaternion(), qB = new T.Quaternion(), um = V(1, 1, 1), Y = V(0, 1, 0);
  const v = V(), pQ = V(), pT = V(), A = V(), B = V(), D = V(), E1 = V(), E2 = V(), tg = V(), ant = V();
  // membro de duas partes: acha o cotovelo ou joelho e passa um tubo macio pelos três pontos
  function membro(tubo, linhas, colunas, ini, alvo, comp, polo, raio) {
    D.copy(alvo).sub(ini); let d = D.length(); const maximo = comp * 1.985; if (d > maximo) { alvo.copy(ini).addScaledVector(D, maximo / d); d = maximo; }
    D.normalize(); E1.copy(polo).addScaledVector(D, -polo.dot(D)).normalize();
    const meio = V().copy(ini).add(alvo).multiplyScalar(.5).addScaledVector(E1, sqrt(max(0, comp * comp - d * d / 4)));
    const ctrl = meio.clone().multiplyScalar(2).addScaledVector(ini, -.5).addScaledVector(alvo, -.5);
    E2.crossVectors(D, E1).normalize(); ant.copy(E2);
    for (let i = 0; i < linhas; i++) {
      const u = i / (linhas - 1), w = 1 - u;
      A.set(0, 0, 0).addScaledVector(ini, w * w).addScaledVector(ctrl, 2 * w * u).addScaledVector(alvo, u * u);
      tg.set(0, 0, 0).addScaledVector(ini, -2 * w).addScaledVector(ctrl, 2 * w - 2 * u).addScaledVector(alvo, 2 * u).normalize();
      E2.copy(ant).addScaledVector(tg, -ant.dot(tg)).normalize(); ant.copy(E2); E1.crossVectors(E2, tg);
      const r = raio(u);
      for (let j = 0; j <= colunas; j++) { const a = j / colunas * PI * 2; tubo.por(i, j, v.copy(A).addScaledVector(E1, cos(a) * r).addScaledVector(E2, sin(a) * r)); }
    }
    tubo.pronto(); return tg; // direção na ponta: orienta a mão
  }
  let ultimo = null, olhar = 0, gSaia = 0, vSaia = 0, abre = 0, molaX = 0, molaZ = 0, velX = 0, velZ = 0, xAnt = 0, yAnt = 0, molaY = 0, velY = 0;
  function animar(seg, alvoOlhar) {
    const t = ((seg % CICLO) + CICLO) % CICLO, p = pose(t), dt = ultimo === null ? 0 : min(.05, max(0, seg - ultimo)), saltou = ultimo === null || abs(seg - ultimo) > .3; ultimo = seg;
    const giro = p.q[3] + rodopio(t);
    // quadril e tronco
    qQ.setFromEuler(eul.set(0, giro, p.q[4], 'YXZ')); pQ.set(p.q[0], .82 + p.q[1], p.q[2]); mQ.compose(pQ, qQ, um);
    qA.setFromEuler(eul.set(p.c[0], p.c[1], p.c[2], 'YXZ')); qT.copy(qQ).multiply(qA);
    pT.set(0, .3 + sin(seg * 2.4) * .003, 0).applyQuaternion(qB.copy(qQ).slerp(qT, .5)).add(pQ); mT.compose(pT, qT, um);
    CORPO.forEach(([y, rx, rz], i) => { const k = suave((y - .02) / .2); for (let j = 0; j <= 32; j++) { const a = j / 32 * PI * 2 + PI / 2 + PI; A.set(cos(a) * rx, y, sin(a) * rz).applyMatrix4(mQ); B.set(cos(a) * rx, y - .3, sin(a) * rz).applyMatrix4(mT); corpo.por(i, j, A.lerp(B, k)); } }); corpo.pronto();
    // cabeça olha para a câmera, com limite
    if (alvoOlhar !== undefined) olhar += (max(-.75, min(.75, alvoOlhar)) * (1 - suave(abs(t - 5.25) < .8 ? 1 : 0)) - olhar) * .1;
    B.set(0, .215, .012).applyMatrix4(mT); cabeca.position.copy(B); cabeca.quaternion.copy(qT).multiply(qA.setFromEuler(eul.set(p.k[0] - p.c[0] * .6, p.k[1] - p.c[1] * .7 + olhar, p.k[2] - p.c[2] * .6, 'YXZ')));
    for (let i = 0; i < 3; i++) for (let j = 0; j <= 14; j++) { const a = j / 14 * PI * 2, r = [.047, .041, .043][i]; pescoco.por(i, j, v.set(cos(a) * r, .035 + i * .04, sin(a) * r).applyMatrix4(mT)); } pescoco.pronto();
    // rosto: pisca, e fecha os olhos quando ri
    const pisca = (seg % 3.1) < .13 || p.riso > .5; abertos.forEach(o => { o.visible = !pisca; }); fechados.forEach(o => { o.visible = pisca; });
    // cabelo e saia têm peso: chegam atrasados
    const vx = dt ? (p.q[0] - xAnt) / dt : 0, vy = dt ? (p.q[1] - yAnt) / dt : 0; xAnt = p.q[0]; yAnt = p.q[1];
    if (saltou) { gSaia = giro; vSaia = abre = molaX = molaZ = molaY = velX = velZ = velY = 0; }
    let falta = giro - gSaia; if (falta > PI) { gSaia += PI * 2; falta -= PI * 2; } else if (falta < -PI) { gSaia -= PI * 2; falta += PI * 2; }
    const passo = min(1, dt * 11); gSaia += falta * passo; vSaia = dt ? falta * 11 : 0;
    abre += (min(1, abs(vSaia) / 6) + max(-.3, min(.5, -vy * .5)) - abre) * min(1, dt * 8);
    velZ += (-molaZ * 130 - velZ * 9 + vx * 9) * dt; molaZ += velZ * dt; velX += (-molaX * 130 - velX * 9 + vSaia * .9) * dt; molaX += velX * dt; velY += (-molaY * 160 - velY * 9 - vy * 7) * dt; molaY += velY * dt;
    cabelo.rotation.set(0, -max(-.22, min(.22, molaX * 1.4)), max(-.14, min(.14, molaZ))); cabelo.scale.set(1 - molaY * .1, 1 + max(-.05, min(.05, molaY * .3)), 1 - molaY * .1);
    // saia: três babados
    qA.setFromAxisAngle(Y, gSaia - giro);
    SAIA.forEach((perfil, n) => { perfil.forEach(([r, y], i) => { const k = i / 3; for (let j = 0; j <= 64; j++) { const a = j / 64 * PI * 2, onda = sin(a * (9 + n * 2) + n * 2 + seg * .6) * .08 * k + sin(a * 2 + seg * 5 + n) * .025 * k, R = r * (1 + onda + abre * .3 * (k * .6 + n * .25)) + (.3 + .7 * k) * ((.012 + .95 * p.pE[2]) * exp(-((a - 2.05) ** 2) * 2) + (.012 + .95 * p.pD[2]) * exp(-((a - 1.1) ** 2) * 2)) * (1 - .6 * p.riso); v.set(cos(a) * R, y + abre * .075 * (k * .5 + n * .45) + sin(a * (9 + n * 2) + n * 2 + 1.2) * .006 * k + cos(a) * p.q[4] * R * .6 - cos(a) * vx * .02 * k, sin(a) * R * (a < PI ? 1.06 : .95)).applyQuaternion(qA).applyMatrix4(mQ); saias[n].por(i, j, v); } }); saias[n].pronto(); });
    // braços
    [p.mE, p.mD].forEach((m, i) => {
      const s = i ? 1 : -1; A.set(s * .126, .008, 0).applyMatrix4(mT); const ini = A.clone(); mangas[i].position.copy(ini).addScaledVector(v.set(s, .75, 0).applyQuaternion(qT), .016); mangas[i].quaternion.copy(qT);
      const alvo = V(m[0], m[1], m[2]).applyMatrix4(mT), polo = V(s * .8, -.75, -.35).applyQuaternion(qT);
      const dir = membro(bracos[i], 17, 14, ini, alvo, .235, polo, u => .041 - .012 * u + .004 * sin(u * PI));
      const h = maos[i]; h.g.position.copy(alvo).addScaledVector(dir, -.012);
      // dedos para fora do braço, palma para a frente
      B.copy(dir).negate(); D.set(0, 0, 1).applyQuaternion(qT); D.addScaledVector(B, -D.dot(B)); if (D.lengthSq() < .02) D.set(0, 1, 0).applyQuaternion(qT).addScaledVector(B, -B.dot(v.set(0, 1, 0).applyQuaternion(qT))); D.normalize(); E1.crossVectors(B, D);
      h.g.quaternion.setFromRotationMatrix(mTmp.makeBasis(E1, B, D)); h.vitoria.visible = i === 1 && p.paz > .5; h.aberta.visible = !h.vitoria.visible;
    });
    // pernas: os pés mandam
    [p.pE, p.pD].forEach((f, i) => {
      const s = i ? 1 : -1; qA.setFromAxisAngle(Y, giro - p.q[3] * .6); const ini = V(s * .055, -.045, -.01).applyMatrix4(mQ);
      const pe = V(f[0], .062 + f[2], f[1]).applyQuaternion(qA); pes[i].position.copy(pe); pes[i].quaternion.copy(qA).multiply(qB.setFromEuler(eul.set(f[3], s * .28, 0, 'YXZ')));
      const alvo = V(0, .058, -.012).applyQuaternion(pes[i].quaternion).add(pe); membro(pernas[i], 17, 16, ini, alvo, .338, V(s * .3, 0, 1).applyQuaternion(qA), u => .064 - .025 * u + .007 * sin(u * PI * 2 + .4));
    });
  }
  const mTmp = new T.Matrix4();
  animar(0);
  const externo = new T.Group(); raiz.scale.setScalar(1.12); externo.add(raiz); // quem usa escala e posiciona o grupo de fora
  return {grupo: externo, animar, ciclo: CICLO};
};
