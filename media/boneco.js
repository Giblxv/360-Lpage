/* Spinner360: a convidada 3D da página. Cabeleira cacheada, vestido de babados com paetês, tênis que brilha e uma dança de 9,5 s.
   Uso: const b = criarBoneco(THREE); cena.add(b.grupo); a cada quadro: b.animar(segundos).
   Braços e pernas são uma malha só, que dobra sem junta aparente: a pose diz onde estão as mãos e os pés, e o código acha cotovelos e joelhos. */
window.criarBoneco = function (T) {
  const {sin, cos, PI, max, min, abs, sqrt, exp} = Math;
  const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
  const mat = (cor, o) => new T.MeshStandardMaterial(Object.assign({color: cor, roughness: .55, metalness: 0}, o));
  let semente = 7;
  const acaso = () => (semente = (semente * 16807) % 2147483647) / 2147483647; // sempre o mesmo cabelo

  // paetês: discos em fileiras desencontradas, como escamas; cada um aponta para um lado e tem o seu tom
  const N = 128, relevo = new Uint8Array(N * N * 4), tons = new Uint8Array(N * N * 4), disco = [];
  for (let i = 0; i < 128; i++) disco.push([(acaso() - .5) * .9, (acaso() - .5) * .9, .74 + acaso() * .26, acaso()]);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    let nx = 0, ny = 0, tom = .35, quente = 0;
    for (let l = Math.floor(y / 8) + 1; l > y / 8 - 2.2; l--) { // a fileira de cima cobre a de baixo
      const desl = l & 1 ? 8 : 0, c = Math.floor((x - desl) / 16), dx = (x + .5 - desl - c * 16 - 8) / 8, dy = (y + .5 - l * 8 - 4) / 8.6, d = dx * dx + dy * dy;
      if (d > 1) continue;
      const [ax, ay, br, qt] = disco[((l + 16) % 16) * 8 + (c + 8) % 8]; nx = ax + dx * .25; ny = ay + dy * .25; tom = br * (d > .8 ? .72 : 1); quente = qt; break;
    }
    const n = 1 / sqrt(nx * nx + ny * ny + 1), i = (y * N + x) * 4;
    relevo.set([(nx * n * .5 + .5) * 255, (ny * n * .5 + .5) * 255, (n * .5 + .5) * 255, 255], i);
    tons.set([255 * tom, 255 * tom * (1 - quente * .22), 255 * tom * (1 - quente * .3), 255], i);
  }
  const textura = d => { const x = new T.DataTexture(d, N, N, T.RGBAFormat); x.wrapS = x.wrapT = T.RepeatWrapping; x.repeat.set(2, 1.9); x.magFilter = T.LinearFilter; x.minFilter = T.LinearMipmapLinearFilter; x.generateMipmaps = true; x.needsUpdate = true; return x; };

  // a luz colorida da festa tinge menos a pele, o cabelo e o vestido, e um contorno suave tira o ar de plástico
  const fiel = (m, quanto, contorno, tinta, base = 0) => {
    const c = new T.Color(tinta), v3 = `vec3(${c.r.toFixed(3)},${c.g.toFixed(3)},${c.b.toFixed(3)})`;
    m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <tonemapping_fragment>', `{
      vec3 peso = vec3(.3, .55, .15); float luz = dot(gl_FragColor.rgb, peso), base = max(.02, dot(diffuseColor.rgb, peso)), k = luz / base; k = ${base.toFixed(2)} + k / (1. + .3 * k) * ${(1.24 - base * .75).toFixed(2)};
      gl_FragColor.rgb = mix(gl_FragColor.rgb, diffuseColor.rgb * k * mix(vec3(1.06, .86, .8), vec3(1.), min(1., k)), ${quanto.toFixed(2)});
      float borda = 1. - abs(dot(normalize(vViewPosition), normal)); gl_FragColor.rgb += ${v3} * borda * borda * borda * ${contorno.toFixed(2)} * min(1., .35 + k * .6);
    }
    #include <tonemapping_fragment>`); };
    m.customProgramCacheKey = () => 'fiel' + [quanto, contorno, tinta, base]; return m;
  };
  const M = {
    pele: fiel(mat(0xc07f57, {roughness: .92, emissive: 0x4a1e10, emissiveIntensity: .55}), .74, .34, 0xff9a78, .3),
    vestido: fiel(mat(0xffc02e, {metalness: .32, roughness: .3, map: textura(tons), normalMap: textura(relevo), emissive: 0xa85800, emissiveIntensity: .55}), .4, .2, 0xffd9a0),
    babados: [[0xf0a01c, 0x4a2000], [0xe8622a, 0x4a1400], [0xdc2f62, 0x4a0820]].map(([c, e]) => fiel(mat(c, {side: T.DoubleSide, roughness: .62, vertexColors: true, emissive: e, emissiveIntensity: .2}), .45, .22, 0xffc0d0)),
    cetim: fiel(mat(0xdc2f62, {roughness: .42, side: T.DoubleSide, emissive: 0x4a0820, emissiveIntensity: .3}), .45, .25, 0xffb0c8),
    cabelo: fiel(mat(0xffffff, {vertexColors: true, roughness: .5}), .6, .16, 0xd07a50),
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
  function aneis(linhas, colunas, material, cor) {
    const g = new T.BufferGeometry(), larg = colunas + 1, pos = new Float32Array(linhas * larg * 3), nor = new Float32Array(linhas * larg * 3), uv = [], idx = [], tinta = [];
    for (let i = 0; i < linhas; i++) for (let j = 0; j <= colunas; j++) {
      uv.push(j / colunas * 2, i / (linhas - 1)); if (cor) tinta.push(...cor(i / (linhas - 1), j / colunas * PI * 2));
      if (i && j) { const a = (i - 1) * larg + j - 1, b = i * larg + j - 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
    }
    g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('normal', new T.BufferAttribute(nor, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx); if (cor) g.setAttribute('color', new T.Float32BufferAttribute(tinta, 3));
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
  function mancha(cu, cv, borda, camada, material, pai = cabeca, cores = null) { // qualquer forma com um centro
    const p = [], idx = [], tinta = [], A = 5, S = 36;
    for (let i = 0; i <= A; i++) for (let j = 0; j <= S; j++) { const [du, dv] = borda(j / S * PI * 2), k = i / A, q = noRosto(cu + du * k, cv + dv * k, camada); p.push(q.x, q.y, q.z); if (cores) tinta.push(...cores(k, j / S * PI * 2)); if (i && j) { const a = (i - 1) * (S + 1) + j - 1, b = a + S + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); } }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); if (cores) g.setAttribute('color', new T.Float32BufferAttribute(tinta, tinta.length / p.length * 3)); g.setIndex(idx);
    const o = new T.Mesh(g, material); pai.add(o); return o;
  }
  const oval = (a, b) => t => [cos(t) * a, sin(t) * b];
  function traco(ponto, grossura, camada, material, pai = cabeca) { // linha que afina nas pontas
    const p = [], idx = [], S = 20;
    for (let i = 0; i <= S; i++) { const t = i / S, [u, v] = ponto(t), [a, b] = ponto(min(1, t + .01)), [c, d] = ponto(max(0, t - .01)), l = sqrt((a - c) ** 2 + (b - d) ** 2) || 1, w = grossura(t); for (const s of [-1, 1]) { const q = noRosto(u - (b - d) / l * w * s, v + (a - c) / l * w * s, camada); p.push(q.x, q.y, q.z); } if (i) { const k = i * 2; idx.push(k - 2, k - 1, k, k - 1, k + 1, k); } }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setIndex(idx);
    const o = new T.Mesh(g, material); pai.add(o); return o;
  }
  const escuro = M.cor(0x1c0b10), branco = M.cor(0xfffaf5), branca = new T.MeshBasicMaterial({vertexColors: true}), blush = new T.MeshBasicMaterial({vertexColors: true, transparent: true, depthWrite: false}), abertos = [grupo(cabeca), grupo(cabeca)], fechados = [grupo(cabeca), grupo(cabeca)];
  [-1, 1].forEach((s, i) => {
    const eu = s * .4, ev = .02, o = abertos[i];
    mancha(eu, ev, oval(.185, .235), 1, branca, o, (k, a) => { const e = 1 - .3 * k * max(0, sin(a)) ** 2; return [e, e * .97, e * .97]; }); // a pálpebra faz sombra no branco do olho
    mancha(eu - s * .014, ev - .012, oval(.152, .198), 2, escuro, o);
    mancha(eu - s * .014, ev - .014, oval(.138, .182), 3, branca, o, (k, a) => { const e = .5 - .5 * sin(a) * k; return [.3 + .52 * e, .11 + .36 * e, .035 + .13 * e]; }); // íris mais clara embaixo
    mancha(eu - s * .014, ev - .005, oval(.08, .108), 4, escuro, o);
    mancha(eu - s * .012 + .055, ev + .08, oval(.05, .058), 5, branco, o);
    mancha(eu - s * .012 - .05, ev - .1, oval(.024, .028), 5, branco, o);
    const cilio = t => { const a = PI * (.06 + t * .84); return [eu + s * cos(a) * .2, ev + sin(a) * .245]; };
    traco(cilio, t => .036 * (1 - t * .6), 5, escuro, o);
    traco(t => [eu + s * (.185 + t * .1), ev + .06 + t * .075], t => .026 * (1 - t), 5, escuro, o);
    traco(t => [eu + s * (.165 + t * .1), ev + .13 + t * .085], t => .022 * (1 - t), 5, escuro, o);
    traco(t => [eu + s * (-.18 + t * .37), ev - .06 + sin(t * PI) * .14], t => .034 * sin(PI * (.12 + t * .76)), 4, escuro, fechados[i]);
    traco(t => [eu + s * (-.15 + t * .33), .37 + sin(t * PI * .8) * .06], t => .03 * sin(PI * (.2 + t * .7)), 1, M.cor(0x2c1110));
    mancha(s * .56, -.27, oval(.2, .15), 1, blush, cabeca, k => [1, .3, .36, .5 * (1 - k * k) ** 1.5]);
    const orelha = por(cabeca, new T.SphereGeometry(.036, 14, 10), M.pele, s * .186, -.01, -.005); orelha.scale.set(.6, 1.1, .8);
    const argola = por(cabeca, new T.TorusGeometry(.04, .0075, 8, 26), M.ouro, s * .203, -.085, .01); argola.rotation.y = .5 * s;
  });
  const geoNariz = new T.SphereGeometry(1, 18, 14); geoNariz.scale(.024, .0175, .0145); // a luz do nariz segue a do rosto, para ele não parecer uma bolinha colada
  { const a = geoNariz.attributes.normal, q = V(); for (let i = 0; i < a.count; i++) { q.fromBufferAttribute(a, i).multiplyScalar(.42).add(V(0, -.12, .75)).normalize(); a.setXYZ(i, q.x, q.y, q.z); } }
  por(cabeca, geoNariz, M.pele).position.copy(noRosto(0, -.165, 0));
  // sorriso aberto, com dentes e língua
  const boca = grupo(cabeca), sorriso = (l, h) => t => { const c = cos(t), s = sin(t); return [c * l, s > 0 ? s * h * .16 + c * c * .03 : s * h + c * c * .03]; };
  mancha(0, -.4, t => { const [a, b] = sorriso(.25, .24)(t); return [a * 1.13, b * 1.16 + (sin(t) > 0 ? .012 : 0)]; }, 1, M.cor(0xd93a55), boca); // batom
  mancha(0, -.4, sorriso(.25, .24), 2, M.cor(0x5a0f1e), boca);
  mancha(0, -.555, t => [cos(t) * .125, sin(t) * .06], 3, M.cor(0xff6b7f), boca);
  mancha(0, -.397, t => { const c = cos(t), s = sin(t); return [c * .215, (s > 0 ? s * .028 : s * .062) + c * c * .02]; }, 3, branco, boca);

  /* ===== cabelo cacheado ===== */
  const suave01 = x => { x = max(0, min(1, x)); return x * x * (3 - 2 * x); };
  // cada cacho é uma mola: nasce na cabeça, abre para fora, cai e alguns dos compridos terminam em rosa
  const cabelo = grupo(cabeca), partes = [];
  const c0 = new T.Color(0x24100b), c2 = new T.Color(0xd23f86), castanhos = [0x5a2515, 0x6e3219, 0x482014, 0x803c1c].map(c => new T.Color(c)), cx = new T.Color();
  function cachinho(x, y, z, comp, gross, solto, rosa = 0) {
    const L = 24, S = 6, p = [], n = [], c = [], idx = [], raizC = V(x * .185, y * .195 + .02, z * .18 - .02), fora = V(x, y * .8 + .12, z).normalize(), c1 = castanhos[Math.floor(acaso() * 4)];
    const eixo = u => V().copy(raizC).addScaledVector(fora, solto * sin(min(1, u * 1.25) * PI / 2)).add(V(0, -comp * u * u * (1.15 - .35 * y), 0));
    const fase = acaso() * 6.28, voltas = comp * 24 + 2, lado = V(), E = [], O = [], F = [];
    for (let i = -1; i <= L + 1; i++) E.push(eixo(max(0, min(1, i / L)))); // eixo do cacho, e em volta dele a mola
    for (let i = 0; i <= L; i++) {
      const u = i / L, d = E[i + 2].clone().sub(E[i]).normalize(), l1 = V(d.y, -d.x, .3).cross(d).normalize(), l2 = V().crossVectors(d, l1), R = gross * (.6 + .62 * sin(min(1, u * 1.6) * PI / 2)) * (1 - .45 * u * u), a = fase + u * voltas * 2.4;
      F.push(l1.multiplyScalar(cos(a)).addScaledVector(l2, sin(a))); O.push(E[i + 1].clone().addScaledVector(F[i], R));
    }
    for (let i = 0; i <= L; i++) {
      const u = i / L, o = O[i], d = O[min(L, i + 1)].clone().sub(O[max(0, i - 1)]).normalize(), l1 = (i ? lado.addScaledVector(d, -lado.dot(d)) : lado.set(d.y, -d.x, .3).cross(d)).normalize(), l2 = V().crossVectors(d, l1), r = gross * .86 * sqrt(max(0, 1 - max(0, (u - .5) / .5) ** 2.6)) + .0004;
      cx.copy(c0).lerp(c1, min(1, u * 2.2)); if (rosa) cx.lerp(c2, rosa * suave01((u - .42) / .5));
      for (let j = 0; j <= S; j++) {
        const a = j / S * PI * 2, ca = cos(a), sa = sin(a), qx = l1.x * ca + l2.x * sa, qy = l1.y * ca + l2.y * sa, qz = l1.z * ca + l2.z * sa;
        const luz = (.62 + .38 * (qx * F[i].x + qy * F[i].y + qz * F[i].z)) * (.72 + .34 * (qx * fora.x + qy * fora.y + qz * fora.z)) * 1.25; // o lado de dentro da mola fica na sombra
        p.push(o.x + qx * r, o.y + qy * r, o.z + qz * r); n.push(qx, qy, qz); c.push(cx.r * luz, cx.g * luz, cx.b * luz);
        if (i && j) { const m = (i - 1) * (S + 1) + j - 1, w = m + S + 1; idx.push(m, m + 1, w, w, m + 1, w + 1); }
      }
    }
    partes.push({p, n, c, idx});
  }
  const QTD = 205;
  for (let i = 0; i < QTD; i++) { // espiral que cobre a cabeça por igual, menos o rosto
    const y = 1 - (i + .5) / QTD * 1.45, r = sqrt(max(0, 1 - y * y)), a = i * 2.39996, x = cos(a) * r, z = sin(a) * r;
    if (z > .12 && y < .5 && abs(x) < .9) continue;
    if (z > .3 && y < .72) continue;
    // mechas rosa: só nos cachos compridos, e só em alguns
    cachinho(x, y, z, .1 + (1 - y) * .062 + acaso() * .05, .0135 + acaso() * .006, .058 + acaso() * .042, y < .35 && acaso() < .5 ? .85 : 0);
  }
  // franja, para um lado só
  for (const [x, y, z, l] of [[-.62, .66, .5, .115], [-.48, .76, .52, .1], [-.32, .82, .55, .09], [-.16, .85, .56, .08], [0, .86, .56, .074], [.15, .85, .55, .07], [.3, .82, .53, .078], [.45, .77, .5, .092], [.6, .68, .46, .112], [.76, .5, .38, .15], [-.76, .5, .38, .15]]) cachinho(x, y, z, l, .0165, .052);
  const casco = new T.SphereGeometry(1, 26, 18); casco.applyMatrix4(lugar(0, .028, -.03, 0, 0, 0, .197, .198, .185));
  partes.push({p: [...casco.attributes.position.array], n: [...casco.attributes.normal.array], c: [...casco.attributes.position.array].map((_, i) => [c0.r, c0.g, c0.b][i % 3]), idx: [...casco.index.array]});
  { const g = new T.BufferGeometry(), p = [], n = [], c = [], idx = []; for (const m of partes) { const b = p.length / 3; for (const q of m.p) p.push(q); for (const q of m.n) n.push(q); for (const q of m.c) c.push(q); for (const q of m.idx) idx.push(b + q); } g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); g.setIndex(idx); por(cabelo, g, M.cabelo); }
  // estrela de festa no cabelo
  const est = new T.Shape(); for (let i = 0; i < 10; i++) { const a = PI / 2 + i * PI / 5, r = i % 2 ? .026 : .058; est[i ? 'lineTo' : 'moveTo'](cos(a) * r, sin(a) * r); }
  const estrela = por(cabelo, new T.ExtrudeGeometry(est, {depth: .012, bevelEnabled: true, bevelSize: .006, bevelThickness: .006, bevelSegments: 2}), M.ouro, .158, .165, .118); estrela.rotation.set(-.6, .75, -.25); estrela.scale.setScalar(1.2);

  /* ===== mãos, tênis e pulseiras ===== */
  const bola = new T.SphereGeometry(1, 14, 10);
  // dedo: cápsula que afina, com a base em y = 0 e a ponta para baixo
  const dedo = (comp, r) => { const q = []; for (let i = 0; i <= 5; i++) { const a = i / 5 * PI / 2; q.push(new T.Vector2(sin(a) * r * .82 + 1e-5, -comp - cos(a) * r * .82)); } q.push(new T.Vector2(r, -comp * .45), new T.Vector2(r * 1.02, .004)); return new T.LatheGeometry(q, 9); };
  function mao(lado, v) { // v: dois dedos em V; senão, mão aberta. O pulso fica em y = 0 e os dedos descem
    const p = [{geo: bola, m: lugar(0, -.043, 0, 0, 0, 0, .037, .045, .021)}, {geo: bola, m: lugar(lado * -.02, -.028, .007, 0, 0, lado * -.4, .02, .028, .017)}];
    p.push({geo: dedo(.034, .0125), m: lugar(lado * -.028, -.032, .008, v ? -.9 : -.25, 0, lado * (v ? .3 : -.85))});
    [-.0275, -.0092, .0092, .0275].forEach((x, i) => { const longe = lado > 0 ? i : 3 - i, fica = !v || longe < 2; // o primeiro é o indicador, do lado do polegar
      p.push({geo: dedo(fica ? [.043, .049, .045, .034][longe] : .02, longe === 3 ? .0098 : .0112), m: lugar(x, -.072 - (longe === 1 || longe === 2 ? .005 : 0), fica ? 0 : .008, fica ? -.1 - longe * .05 : -2.2, 0, x * (v ? 11 : 7.5))}); });
    return juntar(p);
  }
  const maos = [-1, 1].map((l, i) => { const g = grupo(raiz), aberta = por(g, mao(l, false), M.pele), vitoria = por(g, mao(l, true), M.pele); por(g, new T.TorusGeometry(.036, .0095, 8, 22), M.neon[i], 0, .018, 0).rotation.x = PI / 2; por(g, new T.TorusGeometry(.038, .006, 8, 22), M.ouro, 0, .042, 0).rotation.x = PI / 2; return {g, aberta, vitoria}; });
  function forma(rx, ry, rz, chao) { const g = new T.SphereGeometry(1, 26, 18), a = g.attributes.position; for (let i = 0; i < a.count; i++) { const x = a.getX(i), y = a.getY(i), z = a.getZ(i), bico = 1 + .14 * z; a.setXYZ(i, x * rx * bico, max(chao, y * ry * (z > 0 ? 1 - .35 * z : 1)), z * rz); } g.computeVertexNormals(); return g; }
  const geoTenis = forma(.062, .075, .112, -.03), geoSola = forma(.069, .06, .121, -.022);
  { const a = geoSola.attributes.position; for (let i = 0; i < a.count; i++) a.setY(i, min(.014, a.getY(i))); geoSola.computeVertexNormals(); }
  const pes = [0, 1].map(() => { const g = grupo(raiz); por(g, geoTenis, M.tenis, 0, .005, .03); por(g, geoSola, M.sola, 0, -.034, .03); por(g, new T.TorusGeometry(.044, .014, 10, 22), M.cetim, 0, .066, -.012).rotation.x = PI / 2; const c = por(g, new T.BoxGeometry(.052, .008, .05), M.cetim, 0, .056, .068); c.rotation.x = .62; return g; });

  /* ===== corpo ===== */
  const CORPO = [[-.1, .02, .02], [-.09, .075, .07], [-.05, .112, .095], [0, .112, .092], [.07, .088, .074], [.14, .086, .072], [.21, .106, .086], [.27, .122, .088], [.302, .116, .074], [.324, .092, .06], [.338, .062, .05], [.348, .042, .04]];
  { const curva = new T.CatmullRomCurve3(CORPO.map(c => V(...c))), n = 26; CORPO.length = 0; for (let i = 0; i < n; i++) { const c = curva.getPoint(i / (n - 1)); CORPO.push([c.x, c.y, c.z]); } }
  const medida = y => { let i = 1; while (i < CORPO.length - 1 && CORPO[i][0] < y) i++; const a = CORPO[i - 1], b = CORPO[i], k = max(0, min(1, (y - a[0]) / (b[0] - a[0]))); return [a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]; };
  const decote = a => .32 - .036 * max(0, sin(a)) ** 1.5 - .022 * max(0, -sin(a)); // borda do vestido: desce na frente e um pouco atrás
  const busto = aneis(12, 32, M.pele), corpo = aneis(22, 40, M.vestido), pescoco = aneis(4, 18, M.pele), vies = aneis(4, 40, M.cetim), faixa = aneis(6, 36, M.cetim);
  // saia: três babados que nascem na cintura, debaixo da faixa
  const SAIA = [[[.086, .096], [.112, .055], [.158, -.02], [.196, -.098]], [[.122, -.03], [.17, -.09], [.214, -.15], [.242, -.203]], [[.172, -.13], [.222, -.195], [.262, -.25], [.284, -.305]]].map(q => { const c = new T.CatmullRomCurve3(q.map(([r, y]) => V(r, y, 0))); return [0, .14, .3, .48, .66, .84, .95, 1].map(k => { const v = c.getPoint(k); return [v.x, v.y, k]; }); });
  const prega = (a, n) => { const f = a * (9 + n * 2) + n * 2; return sin(f) + .28 * sin(f * 2 + .8); };
  const GOMA = 90;
  const saias = SAIA.map((p, i) => aneis(p.length, GOMA, M.babados[i], (u, a) => { const l = u > .9 ? 1.45 : (.5 + .5 * min(1, u * 1.9)) * (.92 + .16 * prega(a, i) * u); return [l, l * (u > .9 ? 1.12 : 1), l * (u > .9 ? 1.05 : 1)]; }));
  const GOMOS = 9, MANGA = [[0, .028], [.1, .05], [.26, .067], [.46, .074], [.64, .068], [.8, .05], [.87, .046], [.94, .053], [1, .061]];
  const mangas = [0, 1].map(() => aneis(MANGA.length, 45, M.babados[2], (u, a) => { const l = u > .95 ? 1.4 : (u > .74 && u < .86 ? .72 : 1) * (.9 + .18 * cos(a * GOMOS)); return [l, l, l]; }));
  // laço da faixa
  const laco = grupo(raiz);
  { const alca = new T.SphereGeometry(1, 16, 12), a = alca.attributes.position; for (let i = 0; i < a.count; i++) { const x = (a.getX(i) + 1) / 2, k = .28 + .72 * sin(min(1, x * 1.15) * PI / 2); a.setXYZ(i, x, a.getY(i) * k, a.getZ(i) * k); } alca.computeVertexNormals();
    const ponta = new T.PlaneGeometry(.03, .085, 3, 6), b = ponta.attributes.position; for (let i = 0; i < b.count; i++) { const k = .5 - b.getY(i) / .085; b.setXYZ(i, b.getX(i) * (.55 + .6 * k), b.getY(i) - .0425, .006 * sin(k * 5) + .004 * cos(b.getX(i) * 200)); } ponta.computeVertexNormals();
    por(laco, juntar([{geo: alca, m: lugar(.004, 0, 0, 0, -.25, .28, .062, .028, .016)}, {geo: alca, m: lugar(-.004, 0, 0, 0, PI + .25, -.28, .062, .028, .016)}, {geo: bola, m: lugar(0, 0, .004, 0, 0, 0, .014, .016, .013)}, {geo: ponta, m: lugar(.008, -.004, .002, -.15, 0, .32)}, {geo: ponta, m: lugar(-.008, -.004, .002, -.15, 0, -.3)}]), M.cetim); }
  const colar = por(raiz, juntar(Array.from({length: 22}, (_, i) => { const a = i / 22 * PI * 2; return {geo: new T.SphereGeometry(.0085, 8, 6), m: lugar(cos(a) * .07, -.012 * sin(a), sin(a) * .064)}; })), M.ouro);
  const bracos = [0, 1].map(() => aneis(21, 14, M.pele)), pernas = [0, 1].map(() => aneis(23, 18, M.pele));

  /* ===== dança =====
     q: quadril [x, y, z, giro, tomba]; c: tronco [inclina, torce, tomba]; k: cabeça [sim, não, tomba]
     mE, mD: mãos, a partir do meio dos ombros; pE, pD: pés [x, z, altura, bico]; riso: olhos fechados de alegria; paz: mão em V */
  const BPM = 1.9, bat = t => sin(t * PI * BPM), pulo = t => abs(cos(t * PI * BPM));
  const parada = {q: [0, 0, 0, 0, 0], c: [0, 0, 0], k: [0, 0, 0], mE: [-.3, -.2, .1], mD: [.3, -.2, .1], pE: [-.095, .02, 0, 0], pD: [.095, .02, 0, 0], riso: 0, paz: 0, boca: 1};
  const P = o => Object.assign({}, parada, o);
  const passinho = t => { // passo e toque: o peso cai num quadril, o outro pé chega na ponta e os ombros compensam
    const b = bat(t), g = pulo(t), br = bat(t - .07), cb = bat(t - .11), e = suave01(b), d = suave01(-b);
    return P({q: [b * .085, -.05 - .022 * g, 0, b * .26, b * .17], c: [.05 + .03 * g, b * .16, -b * .27], k: [.03 - .06 * g, -cb * .16, cb * .2],
      mE: [-.31 - .05 * br, .03 + .17 * br, .15 + .05 * br], mD: [.31 - .05 * br, .03 - .17 * br, .15 - .05 * br],
      pE: [-.135 + e * .055, .02 + e * .045, e * .03, e * .55], pD: [.135 - d * .055, .02 + d * .045, d * .03, d * .55]});
  };
  const POSES = [
    [0, passinho],
    // acena, com o peso num lado só e a outra mão na cintura
    [1.1, t => P({q: [-.065, -.032 - .012 * pulo(t), 0, -.16, -.15], c: [0, .04, .24], k: [.02, .1, -.08 + bat(t) * .035], mD: [.36 + sin(t * 11) * .055, .25 + cos(t * 11) * .012, .1], mE: [-.185, -.205, .07], pD: [.165, .1, .012, .28], pE: [-.075, .01, 0, 0], paz: 0})],
    [2.9, passinho],
    // rodopio: o vestido abre
    [4.6, t => P({q: [0, .02, 0, 0, 0], c: [-.04, 0, 0], k: [-.05, 0, .05], mE: [-.4, .06, .03], mD: [.4, .06, .03], pE: [-.05, .02, .01, .25], pD: [.05, .02, .01, .25], riso: 1})],
    // sinal de paz do lado do rosto, quadril para o lado
    [5.9, t => P({q: [.075, -.034 - .012 * pulo(t), 0, .2, .17], c: [.03, .02, -.27], k: [.02, -.12, .06 + bat(t) * .04], mD: [.3, .2, .15], mE: [-.19, -.2, .08], pE: [-.165, .1, .012, .3], pD: [.075, .01, 0, 0], paz: 1})],
    // braços para o alto, pulando
    [7.2, t => { const h = max(0, sin(t * PI * BPM * 2)) * .075; return P({q: [bat(t) * .03, h - .045 * (1 - h * 9), 0, bat(t) * .1, bat(t) * .06], c: [-.08, 0, -bat(t) * .12], k: [-.12, 0, bat(t) * .12], mE: [-.42, .33 + h * .4, .03], mD: [.42, .33 + h * .4, .03], pE: [-.12, .02, h, h * 3], pD: [.12, .02, h, h * 3], riso: 1}); }],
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
  function membro(tubo, linhas, colunas, ini, alvo, comp, polo, raio, dobra, manga, eixo) {
    D.copy(alvo).sub(ini); let d = D.length(); const maximo = comp * 1.985; if (d > maximo) { alvo.copy(ini).addScaledVector(D, maximo / d); d = maximo; }
    D.normalize(); E1.copy(polo).addScaledVector(D, -polo.dot(D)).normalize();
    const meio = V().copy(ini).add(alvo).multiplyScalar(.5).addScaledVector(E1, sqrt(max(0, comp * comp - d * d / 4)));
    E2.crossVectors(D, E1).normalize(); ant.copy(E2);
    // reto nas pontas e redondo na junta: cotovelo e joelho aparecem, sem quina
    const h = dobra, p0 = ini.clone().lerp(meio, 1 - 2 * h), p1 = alvo.clone().lerp(meio, 1 - 2 * h);
    const ponto = u => {
      if (u < .5 - h) { A.copy(ini).lerp(meio, 2 * u); tg.copy(meio).sub(ini); } else if (u > .5 + h) { A.copy(meio).lerp(alvo, 2 * u - 1); tg.copy(alvo).sub(meio); }
      else { const k = (u - .5 + h) / (2 * h), w = 1 - k; A.set(0, 0, 0).addScaledVector(p0, w * w).addScaledVector(meio, 2 * w * k).addScaledVector(p1, k * k); tg.set(0, 0, 0).addScaledVector(p0, -w).addScaledVector(meio, w - k).addScaledVector(p1, k); }
      tg.normalize(); E2.copy(ant).addScaledVector(tg, -ant.dot(tg)).normalize(); E1.crossVectors(E2, tg);
    };
    if (manga) { MANGA.forEach(([k, r], i) => { ponto(k * .3); for (let j = 0; j <= 45; j++) { const a = j / 45 * PI * 2, R = r * (1 + .075 * cos(a * GOMOS) * sin(min(1, k * 1.1) * PI)); manga.por(i, j, v.copy(A).addScaledVector(E1, cos(a) * R).addScaledVector(E2, sin(a) * R).addScaledVector(cima, .012 * sin(k * PI))); } }); manga.pronto(); ant.copy(E2); }
    for (let i = 0; i < linhas; i++) {
      const u = i / (linhas - 1), r = raio(u); ponto(u); ant.copy(E2); if (eixo && i < 13) eixo[i].copy(A);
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
    const noCorpo = (x, y, z) => { const k = suave((y - .02) / .2); A.set(x, y, z).applyMatrix4(mQ); return k > 0 ? A.lerp(B.set(x, y - .3, z).applyMatrix4(mT), k) : A; };
    const volta = (tubo, linhas, colunas, f) => { for (let i = 0; i < linhas; i++) for (let j = 0; j <= colunas; j++) { const a = PI * 1.5 - j / colunas * PI * 2, [y, sobra] = f(i / (linhas - 1), a, i), [rx, rz] = medida(y); tubo.por(i, j, noCorpo(cos(a) * (rx + sobra), y, sin(a) * (rz + sobra))); } tubo.pronto(); };
    volta(corpo, 22, 40, (u, a) => [-.06 + u * (decote(a) + .06), .004]); volta(busto, 12, 32, u => [.24 + u * .108, 0]);
    volta(vies, 4, 40, (u, a, i) => [decote(a) + [-.012, -.005, .005, .003][i], [.004, .0095, .0085, -.001][i]]);
    volta(faixa, 6, 36, (u, a, i) => [.076 + u * .046, [.001, .009, .0075, .0085, .009, .001][i] + .0012 * sin(a * 3 + i * 2)]);
    { const a = 1.02, [rx, rz] = medida(.098); laco.position.copy(noCorpo(cos(a) * (rx + .016), .098, sin(a) * (rz + .016))); laco.quaternion.copy(qB.copy(qQ).slerp(qT, .4)).multiply(qA.setFromAxisAngle(Y, PI / 2 - a)); laco.rotateX(-molaY * .4); laco.rotateZ(max(-.3, min(.3, molaZ))); }
    colar.position.set(0, .037, .006).applyMatrix4(mT); colar.quaternion.copy(qT);
    // cabeça olha para a câmera, com limite
    if (alvoOlhar !== undefined) olhar += (max(-.75, min(.75, alvoOlhar)) * (1 - suave(abs(t - 5.25) < .8 ? 1 : 0)) - olhar) * .1;
    B.set(0, .226, .012).applyMatrix4(mT); cabeca.position.copy(B); cabeca.quaternion.copy(qT).multiply(qA.setFromEuler(eul.set(p.k[0] - p.c[0] * .6, p.k[1] - p.c[1] * .7 + olhar, p.k[2] - p.c[2] * .6, 'YXZ')));
    for (let i = 0; i < 4; i++) for (let j = 0; j <= 18; j++) { const a = -j / 18 * PI * 2, r = [.056, .044, .039, .042][i]; pescoco.por(i, j, v.set(cos(a) * r, .034 + i * .03, sin(a) * r).applyMatrix4(mT)); } pescoco.pronto();
    // rosto: pisca, e fecha os olhos quando ri
    const f = seg % 3.1, fecha = f < .16 ? 1 - abs(f - .08) / .08 : 0, ri = p.riso > .5; abertos.forEach(o => { o.visible = !ri && fecha < .8; const k = 1 - fecha * .85; o.scale.y = k; o.position.set(0, .004 * (1 - k), .006 * (1 - k)); }); fechados.forEach(o => { o.visible = ri || fecha >= .8; });
    { const k = 1 + .1 * p.riso - .16 * pulo(seg) * (1 - p.riso); boca.scale.y = k; boca.position.y = -.082 * (1 - k); }
    // cabelo e saia têm peso: chegam atrasados
    const vx = dt ? (p.q[0] - xAnt) / dt : 0, vy = dt ? (p.q[1] - yAnt) / dt : 0; xAnt = p.q[0]; yAnt = p.q[1];
    if (saltou) { gSaia = giro; vSaia = abre = molaX = molaZ = molaY = velX = velZ = velY = 0; }
    let falta = giro - gSaia; if (falta > PI) { gSaia += PI * 2; falta -= PI * 2; } else if (falta < -PI) { gSaia -= PI * 2; falta += PI * 2; }
    const passo = min(1, dt * 11); gSaia += falta * passo; vSaia = dt ? falta * 11 : 0;
    abre += (min(1, abs(vSaia) / 6) + max(-.3, min(.5, -vy * .5)) - abre) * min(1, dt * 8);
    velZ += (-molaZ * 130 - velZ * 9 + vx * 9) * dt; molaZ += velZ * dt; velX += (-molaX * 130 - velX * 9 + vSaia * .9) * dt; molaX += velX * dt; velY += (-molaY * 160 - velY * 9 - vy * 7) * dt; molaY += velY * dt;
    cabelo.rotation.set(0, -max(-.22, min(.22, molaX * 1.4)), max(-.14, min(.14, molaZ))); cabelo.scale.set(1 - molaY * .1, 1 + max(-.05, min(.05, molaY * .3)), 1 - molaY * .1);
    // braços
    [p.mE, p.mD].forEach((m, i) => {
      const s = i ? 1 : -1; const ini = V(s * .108, .006, 0).applyMatrix4(mT); cima.set(s * .3, 1, 0).applyQuaternion(qT);
      const alvo = V(m[0], m[1], m[2]).applyMatrix4(mT), polo = V(s * .8, -.75, -.35).applyQuaternion(qT);
      const dir = membro(bracos[i], 21, 14, ini, alvo, .24, polo, u => .039 - .013 * u + .004 * sin(max(0, u * 2 - 1) * PI), .2, mangas[i]);
      const h = maos[i]; h.g.position.copy(alvo).addScaledVector(dir, -.012);
      // dedos para fora do braço, palma para a frente
      B.copy(dir).negate(); D.set(0, 0, 1).applyQuaternion(qT); D.addScaledVector(B, -D.dot(B)); if (D.lengthSq() < .02) D.set(0, 1, 0).applyQuaternion(qT).addScaledVector(B, -B.dot(v.set(0, 1, 0).applyQuaternion(qT))); D.normalize(); E1.crossVectors(B, D);
      h.g.quaternion.setFromRotationMatrix(mTmp.makeBasis(E1, B, D)); h.vitoria.visible = i === 1 && p.paz > .5; h.aberta.visible = !h.vitoria.visible;
    });
    // pernas: os pés mandam
    [p.pE, p.pD].forEach((f, i) => {
      const s = i ? 1 : -1; qA.setFromAxisAngle(Y, giro - p.q[3] * .6); const ini = V(s * .055, -.045, -.01).applyMatrix4(mQ);
      const pe = V(f[0], .062 + f[2], f[1]).applyQuaternion(qA); pes[i].position.copy(pe); pes[i].quaternion.copy(qA).multiply(qB.setFromEuler(eul.set(f[3], s * .28, 0, 'YXZ')));
      const alvo = V(0, .058, -.012).applyQuaternion(pes[i].quaternion).add(pe); membro(pernas[i], 23, 18, ini, alvo, .338, V(s * (.3 + f[3] * .35), 0, 1).applyQuaternion(qA), coxa, .17, null, eixoPerna[i]);
    });
    // saia: três babados, que se apoiam nas pernas em vez de atravessá-las
    qB.copy(qQ).multiply(qA.setFromAxisAngle(Y, gSaia - giro)).conjugate(); centros.forEach((c, i) => c.forEach((q, l) => { q.copy(eixoPerna[i][l]).sub(pQ).applyQuaternion(qB); }));
    qA.setFromAxisAngle(Y, gSaia - giro);
    const abriu = abre * (1 - abs(p.q[4]));
    SAIA.forEach((perfil, n) => {
      for (let j = 0; j <= GOMA; j++) { const a = j / GOMA * PI * 2, o = j * 5; coluna[o] = cos(a); coluna[o + 1] = sin(a); coluna[o + 2] = prega(a + sin(seg * .6) * .05, n) * .062; coluna[o + 3] = sin(a * 2 + seg * 5 + n) * .025; coluna[o + 4] = cos(a * (9 + n * 2) + n * 2) * .007; }
      perfil.forEach(([r, y, k], i) => {
        const coxas = centros.map(c => { let q = 1; while (q < c.length - 1 && c[q].y > y) q++; const e = c[q - 1], f = c[q], w = max(0, min(1, (e.y - y) / (e.y - f.y || 1))); return [e.x + (f.x - e.x) * w, e.z + (f.z - e.z) * w]; });
        const lr = y < .02 ? .082 + (2 - n) * .008 : .001, cresce = 1 + abriu * .3 * (k * .6 + n * .25) * min(1, k * 2 + n), topo = n ? 1 : k, sobe = abriu * .075 * (k * .5 + n * .45), aperto = n ? 0 : 1 - k;
        for (let j = 0; j <= GOMA; j++) {
          const o = j * 5, ca = coluna[o], sa = coluna[o + 1]; let R = r * (cresce + (coluna[o + 2] + coluna[o + 3]) * k);
          for (const [lx, lz] of coxas) { const ao = ca * lx + sa * lz, de = ca * lz - sa * lx, e = ao + lr * 1.05; if (ao > -.02 && e > R) R = max(R, ao + lr * 1.05 * exp(-de * de / (lr * lr) * .7)); }
          v.set(ca * R, y + topo * (sobe - ca * vx * .02 * k + ca * p.q[4] * R * .6) + coluna[o + 4] * k, sa * R * (sa > 0 ? 1.04 - .16 * aperto : .95 - .1 * aperto)).applyQuaternion(qA); saias[n].por(i, j, noCorpo(v.x, v.y, v.z));
        }
      }); saias[n].pronto();
    });
  }
  const coluna = new Float32Array((GOMA + 1) * 5), mTmp = new T.Matrix4(), cima = V(), eixoPerna = [0, 1].map(() => Array.from({length: 13}, () => V())), centros = [0, 1].map(() => Array.from({length: 13}, () => V())), PERNA = [.066, .064, .058, .05, .045, .049, .05, .044, .036, .032, .031];
  function coxa(u) { const x = u * 10, i = min(9, Math.floor(x)), k = x - i; return PERNA[i] + (PERNA[i + 1] - PERNA[i]) * k; } // coxa, joelho, panturrilha e tornozelo
  animar(0);
  const externo = new T.Group(); raiz.scale.setScalar(1.12); externo.add(raiz); // quem usa escala e posiciona o grupo de fora
  return {grupo: externo, animar, ciclo: CICLO};
};
