/* Spinner360: convidado 3D articulado, com roupa de festa e uma sequência de dança de 9,5 s.
   Uso: const b = criarBoneco(THREE); cena.add(b.grupo); a cada quadro: b.animar(segundos). */
window.criarBoneco = function (T) {
  const fis = (c, o = {}) => new T.MeshPhysicalMaterial(Object.assign({color: c, roughness: .45, metalness: 0, clearcoat: .6, clearcoatRoughness: .35}, o));
  const M = {
    pele: fis(0xc88a68, {roughness: .55, clearcoat: .25}),
    top: fis(0xff2bd6, {metalness: .45, roughness: .28, clearcoat: 1}),
    saia: fis(0x7c4dff, {side: T.DoubleSide, metalness: .55, roughness: .3, clearcoat: 1, emissive: 0x2a1060, emissiveIntensity: .35}),
    cabelo: fis(0x22130e, {roughness: .5, clearcoat: .8}),
    oculos: fis(0x0b0b10, {metalness: .6, roughness: .15, clearcoat: 1}),
    lente: fis(0x2ee6d6, {metalness: .9, roughness: .1, emissive: 0x0e5f59, emissiveIntensity: .6}),
    tenis: fis(0xf5eefa, {roughness: .4}),
    sola: fis(0xc6f24e, {roughness: .5}),
    bastao: new T.MeshStandardMaterial({color: 0xc6f24e, emissive: 0xc6f24e, emissiveIntensity: 1.1})
  };
  // cápsula que desce a partir da articulação (y = 0 é o centro da junta)
  function capsula(r1, r2, L, mat, seg = 18) {
    const pts = [];
    for (let i = 0; i <= 8; i++) { const a = -Math.PI / 2 + i / 8 * Math.PI / 2; pts.push(new T.Vector2(Math.cos(a) * r2, -L + Math.sin(a) * r2)); }
    for (let i = 0; i <= 8; i++) { const a = i / 8 * Math.PI / 2; pts.push(new T.Vector2(Math.cos(a) * r1, Math.sin(a) * r1)); }
    pts[pts.length - 1].x = 0; pts[0].x = 0;
    const m = new T.Mesh(new T.LatheGeometry(pts, seg), mat);
    m.castShadow = true; return m;
  }
  const junta = (pai, x, y, z = 0) => { const g = new T.Group(); g.position.set(x, y, z); pai.add(g); return g; };

  const raiz = new T.Group();
  const quadril = junta(raiz, 0, .86);
  // pelve
  const pelve = new T.Mesh(new T.SphereGeometry(.15, 20, 14), M.top); pelve.scale.set(1, .7, .78); pelve.castShadow = true; quadril.add(pelve);
  // saia rodada com brilho
  const perfilSaia = [[.128, .13], [.14, .06], [.17, -.04], [.22, -.16], [.28, -.27], [.29, -.29]].map(([x, y]) => new T.Vector2(x, y));
  const saia = new T.Mesh(new T.LatheGeometry(perfilSaia, 32), M.saia); saia.castShadow = true;
  const giroSaia = junta(quadril, 0, 0); giroSaia.add(saia);
  // tronco
  const coluna = junta(quadril, 0, .04);
  const perfilTronco = [[0, -.02], [.135, 0], [.128, .1], [.15, .24], [.17, .36], [.175, .44], [.14, .52], [.06, .565], [0, .57]].map(([x, y]) => new T.Vector2(x, y));
  const tronco = new T.Mesh(new T.LatheGeometry(perfilTronco, 28), M.top); tronco.scale.z = .7; tronco.castShadow = true; coluna.add(tronco);
  const pescoco = capsula(.045, .045, .07, M.pele, 12); pescoco.position.y = .63; coluna.add(pescoco);
  const cabeca = junta(coluna, 0, .66);
  const cranio = new T.Mesh(new T.SphereGeometry(.112, 28, 20), M.pele); cranio.scale.set(.95, 1.12, 1); cranio.position.y = .1; cranio.castShadow = true; cabeca.add(cranio);
  const cab1 = new T.Mesh(new T.SphereGeometry(.12, 28, 20, 0, Math.PI * 2, 0, Math.PI * .56), M.cabelo); cab1.scale.set(.98, 1.1, 1.04); cab1.position.set(0, .115, -.008); cab1.rotation.x = -.25; cabeca.add(cab1);
  const coque = new T.Mesh(new T.SphereGeometry(.065, 18, 14), M.cabelo); coque.position.set(0, .24, -.07); cabeca.add(coque);
  const franja = new T.Mesh(new T.SphereGeometry(.118, 24, 12, -Math.PI * .9, Math.PI * .8, Math.PI * .28, Math.PI * .22), M.cabelo); franja.scale.set(.98, 1.1, 1.04); franja.position.y = .11; franja.rotation.y = Math.PI / 2; cabeca.add(franja);
  // óculos de festa
  const armacao = new T.Mesh(new T.BoxGeometry(.2, .05, .025), M.oculos); armacao.position.set(0, .115, .1); cabeca.add(armacao);
  for (const x of [-.048, .048]) { const l = new T.Mesh(new T.BoxGeometry(.078, .042, .01), M.lente); l.position.set(x, .115, .114); cabeca.add(l); }
  // braços
  function braco(lado) {
    const ombro = junta(coluna, lado * .205, .46);
    const ombreira = new T.Mesh(new T.SphereGeometry(.062, 16, 12), M.top); ombro.add(ombreira);
    ombro.add(capsula(.055, .045, .26, M.pele));
    const cotovelo = junta(ombro, 0, -.27);
    cotovelo.add(capsula(.045, .036, .23, M.pele));
    const pulso = junta(cotovelo, 0, -.245);
    const mao = new T.Mesh(new T.SphereGeometry(.048, 14, 10), M.pele); mao.scale.set(.85, 1.15, .7); mao.position.y = -.04; mao.castShadow = true; pulso.add(mao);
    return {ombro, cotovelo, pulso};
  }
  const bE = braco(-1), bD = braco(1);
  const bastao = capsula(.018, .018, .26, M.bastao, 10); bastao.position.set(0, .05, .0); bastao.rotation.x = -Math.PI / 2; bastao.position.z = .02; bD.pulso.add(bastao);
  const luzBastao = new T.PointLight(0xc6f24e, .8, 1.6); bD.pulso.add(luzBastao); luzBastao.position.set(0, -.04, .12);
  // pernas
  function perna(lado) {
    const anca = junta(quadril, lado * .085, -.04);
    anca.add(capsula(.085, .06, .37, M.pele));
    const joelho = junta(anca, 0, -.38);
    joelho.add(capsula(.06, .045, .35, M.pele));
    const tornozelo = junta(joelho, 0, -.365);
    const tenis = new T.Mesh(T.CapsuleGeometry ? new T.CapsuleGeometry(.045, .12, 6, 12) : new T.SphereGeometry(.06, 14, 10), M.tenis);
    if (!T.CapsuleGeometry) tenis.scale.set(.85, .7, 1.9); else tenis.rotation.x = Math.PI / 2;
    tenis.position.set(0, -.03, .05); tenis.castShadow = true; tornozelo.add(tenis);
    const sola = new T.Mesh(new T.BoxGeometry(.09, .018, .21), M.sola); sola.position.set(0, -.065, .05); tornozelo.add(sola);
    return {anca, joelho, tornozelo};
  }
  const pE = perna(-1), pD = perna(1);

  // ---- poses (radianos). sLz/sRz: braço para o lado; sLx/sRx: braço para a frente (negativo); e*: cotovelo; w*: punho
  const base = {sLx: .05, sLz: -.18, eL: -.2, wL: 0, sRx: .05, sRz: .18, eR: -.2, wR: 0, ry: 0, lx: 0, lz: 0, hx: 0, hy: 0, hz: 0, tL: 0, tR: 0, kL: .05, kR: .05, aL: 0, aR: 0, y: 0, eLz: 0, eRz: 0};
  const P = o => Object.assign({}, base, o);
  const sin = Math.sin, PI = Math.PI;
  const batida = t => sin(t * PI * 2 * 1.9); // ~114 bpm
  const POSES = [
    // [início (s), pose(t)]
    [0, t => P({hy: sin(t * 1.2) * .15, lz: sin(t * 1.9) * .03})],
    [1.0, t => P({sRz: 2.55, sRx: -.2, eR: -.15, eRz: .35 + sin(t * 9) * .4, sLz: -.55, sLx: .25, eL: -1.7, hz: -.12, lz: .05, hy: .2})],
    [2.9, t => { const b = batida(t), s = b > 0 ? 1 : -1; return P({sLx: -1.2 - .9 * Math.max(0, b), sLz: -.35, eL: -.9, sRx: -1.2 - .9 * Math.max(0, -b), sRz: .35, eR: -.9, ry: .32 * s, lz: .1 * b, hz: -.12 * b, hx: .08, kL: .25 + .2 * Math.max(0, b), kR: .25 + .2 * Math.max(0, -b), tL: -.12, tR: -.12, y: -.05 - .03 * Math.abs(b)}); }],
    [5.6, t => P({sRx: -1.55, sRz: .12, eR: -.05, wR: .2, sLz: -.6, sLx: .2, eL: -1.6, ry: -.25, lz: -.06, hx: .05, hy: -.15, kL: .3, tL: -.25, aL: .1, y: -.03})],
    [7.2, t => P({sLz: -2.6, sRz: 2.6, sLx: -.15, sRx: -.15, eL: -.25, eR: -.25, lx: -.1, hx: -.22, kL: .12, kR: .12, y: .01 + sin(t * 6) * .012})],
    [9.1, t => P({hy: sin(t * 1.2) * .15})]
  ];
  const CICLO = 9.5;
  const suave = x => x * x * (3 - 2 * x);
  function pose(t) {
    t = ((t % CICLO) + CICLO) % CICLO;
    let i = POSES.length - 1;
    while (POSES[i][0] > t) i--;
    const atual = POSES[i][1](t), prox = POSES[(i + 1) % POSES.length], inicioProx = i + 1 < POSES.length ? prox[0] : CICLO;
    const trans = .45, falta = inicioProx - t;
    if (falta > trans) return atual;
    const k = suave(1 - falta / trans), alvo = prox[1](t);
    const r = {};
    for (const c in atual) r[c] = atual[c] + (alvo[c] - atual[c]) * k;
    return r;
  }
  let saiaAng = 0, ultimo = 0, olhar = 0;
  function animar(t, alvoOlhar) {
    const p = pose(t), dt = Math.min(.05, Math.max(0, t - ultimo)); ultimo = t;
    const resp = sin(t * 2.4) * .006;
    quadril.position.y = .86 + p.y;
    quadril.rotation.set(0, p.ry, p.lz * .5);
    coluna.rotation.set(p.lx, -p.ry * .35, -p.lz * 1.1);
    tronco.scale.set(1 + resp, 1 + resp * .6, .7 + resp);
    if (alvoOlhar !== undefined) olhar += (Math.max(-.7, Math.min(.7, alvoOlhar)) - olhar) * .08;
    cabeca.rotation.set(p.hx, p.hy + olhar, p.hz);
    bE.ombro.rotation.set(p.sLx, 0, p.sLz); bE.cotovelo.rotation.set(p.eL, 0, -p.eLz); bE.pulso.rotation.set(p.wL, 0, 0);
    bD.ombro.rotation.set(p.sRx, 0, p.sRz); bD.cotovelo.rotation.set(p.eR, 0, p.eRz); bD.pulso.rotation.set(p.wR, 0, 0);
    // pernas: dobra do joelho compensada na coxa e no tornozelo para os pés ficarem no chão
    pE.anca.rotation.set(p.tL - p.kL * .5, 0, -p.lz * .5 + p.aL * -.5); pE.joelho.rotation.x = p.kL; pE.tornozelo.rotation.x = -p.kL * .5 - p.tL;
    pD.anca.rotation.set(p.tR - p.kR * .5, 0, -p.lz * .5 + p.aR * .5); pD.joelho.rotation.x = p.kR; pD.tornozelo.rotation.x = -p.kR * .5 - p.tR;
    // a saia acompanha o quadril com atraso e balança
    saiaAng += (p.ry - saiaAng) * Math.min(1, dt * 6);
    giroSaia.rotation.set(sin(t * 7.6) * .04 * Math.abs(p.lz * 8), saiaAng - p.ry, -p.lz * .6);
    coque.position.y = .24 + Math.abs(batida(t)) * .006;
    luzBastao.intensity = .6 + Math.abs(batida(t)) * .5;
  }
  raiz.scale.setScalar(1.15);
  return {grupo: raiz, animar, ciclo: CICLO};
};
