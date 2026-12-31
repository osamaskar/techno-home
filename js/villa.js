// The villa on the home page. One scroll value P (0 to 6) drives everything:
// 0 drawing, 1 ground, 2 structure, 3 electrical and plumbing, 4 finishing, 5 handover at dusk.
import * as T from './three.module.min.js';

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ease = x => x * x * (3 - 2 * x);
const W = 16, D = 13, F = 4.2, H2 = F * 2;
const M = (x = 0, y = 0, z = 0, ry = 0, s = 1) =>
  new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(0, ry, 0)), new T.Vector3(s, s, s));

function merge(list) {
  const pos = [], nor = [];
  for (const g0 of list) {
    const g = g0.index ? g0.toNonIndexed() : g0;
    pos.push(g.attributes.position.array); nor.push(g.attributes.normal.array);
  }
  const join = a => { const o = new Float32Array(a.reduce((n, x) => n + x.length, 0)); let i = 0; for (const x of a) { o.set(x, i); i += x.length; } return o; };
  const out = new T.BufferGeometry();
  out.setAttribute('position', new T.BufferAttribute(join(pos), 3));
  out.setAttribute('normal', new T.BufferAttribute(join(nor), 3));
  return out;
}
const box = (w, h, d, x, y, z) => new T.BoxGeometry(w, h, d).translate(x, y, z);
const tri = (w, h, d, x, y, z) => {
  const s = new T.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(0, h); s.closePath();
  return new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }).translate(x, y, z);
};

export function mountVilla(canvas, { rtl = false, still = false } = {}) {
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.localClippingEnabled = true;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(35, 1, 1, 400);

  const below = new T.Plane(new T.Vector3(0, -1, 0), 0);  // finished work, revealed upwards
  const above = new T.Plane(new T.Vector3(0, 1, 0), 0);   // drawing lines, removed upwards
  const scafTop = new T.Plane(new T.Vector3(0, -1, 0), 0);
  const std = (color, o = {}) => new T.MeshStandardMaterial({ color, roughness: .85, ...o });
  const fin = (color, o = {}) => std(color, { clippingPlanes: [below], clipShadows: true, ...o });
  const add = (g, m, cast = true, recv = true) => { const x = new T.Mesh(g, m); x.castShadow = cast; x.receiveShadow = recv; scene.add(x); return x; };

  /* light */
  const hemi = new T.HemisphereLight(0xffffff, 0xd9c7ad, 1.5); scene.add(hemi);
  const sun = new T.DirectionalLight(0xfff1dc, 3); sun.castShadow = true;
  sun.shadow.mapSize.setScalar(innerWidth < 900 ? 1024 : 2048); sun.shadow.bias = -.0004; sun.shadow.normalBias = .05;
  Object.assign(sun.shadow.camera, { left: -26, right: 26, top: 24, bottom: -20, near: 1, far: 110 });
  scene.add(sun);
  const lamps = [[0, 3.2, 8.4], [-5.2, .8, 9.5], [5.2, .8, 9.5]].map(p => { const l = new T.PointLight(0xffa54a, 0, 16, 1.6); l.position.set(...p); scene.add(l); return l; });

  /* ground */
  const fade = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')); return new T.CanvasTexture(c); };
  const disc = fade(256, 256, x => { const g = x.createRadialGradient(128, 128, 30, 128, 128, 128); g.addColorStop(0, '#fff'); g.addColorStop(.55, '#999'); g.addColorStop(1, '#000'); x.fillStyle = g; x.fillRect(0, 0, 256, 256); });
  const strip = fade(256, 4, x => { const g = x.createLinearGradient(0, 0, 256, 0); g.addColorStop(0, '#000'); g.addColorStop(.3, '#fff'); g.addColorStop(.7, '#fff'); g.addColorStop(1, '#000'); x.fillStyle = g; x.fillRect(0, 0, 256, 4); });
  const flat = (w, d, m, y, z = 0) => { const g = add(new T.PlaneGeometry(w, d).rotateX(-Math.PI / 2).translate(0, y, z), m, false); return g; };
  const groundM = std(0xe2cfae, { transparent: true, alphaMap: disc, depthWrite: false });
  flat(150, 150, groundM, 0).renderOrder = -3;
  const roadM = std(0x5b5866, { transparent: true, alphaMap: strip, depthWrite: false });
  flat(110, 7, roadM, .02, 19).renderOrder = -2;
  const dashM = std(0xffffff, { transparent: true, depthWrite: false });
  const dashes = new T.InstancedMesh(new T.BoxGeometry(2, .02, .18), dashM, 11);
  for (let i = 0; i < 11; i++) dashes.setMatrixAt(i, M((i - 5) * 4.4, .04, 19)); dashes.renderOrder = -1; scene.add(dashes);
  const grid = new T.GridHelper(60, 30, 0x4a3f69, 0x4a3f69); grid.material.transparent = true; grid.position.y = .01; scene.add(grid);
  const paving = flat(24, 20, std(0xb9b4bd, { transparent: true, depthWrite: false }), .05, 3); paving.renderOrder = -1;

  /* pipes and cables, drawn along their length */
  const tubes = [];
  const tube = (pts, r, color, a, b) => {
    const c = new T.CurvePath(); const v = pts.map(p => new T.Vector3(...p));
    for (let i = 1; i < v.length; i++) c.add(new T.LineCurve3(v[i - 1], v[i]));
    const seg = v.length * 14, g = new T.TubeGeometry(c, seg, r, 8);
    const m = new T.Mesh(g, new T.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: .45, roughness: .4 }));
    scene.add(m); tubes.push({ m, a, b, n: g.index.count });
  };
  const BLUE = 0x2f7fc4, ORG = 0xe47c14, PLUM = 0x4a3f69;
  tube([[-34, -1.2, 14], [34, -1.2, 14]], .42, PLUM, .75, 1.35);
  tube([[4, -1.2, 14], [4, -1.2, 5], [4, 0, 5]], .24, PLUM, 1.1, 1.5);
  tube([[-34, -.7, 12.4], [34, -.7, 12.4]], .2, BLUE, .85, 1.45);
  tube([[-4, -.7, 12.4], [-4, -.7, 5], [-4, 0, 5]], .14, BLUE, 1.15, 1.55);
  const underground = tubes.slice();
  for (const [x, z] of [[-4, 5], [6.2, -3]]) {
    tube([[x, 0, z], [x, 3.7, z], [-6.6, 3.7, z], [-6.6, 1, z]], .1, BLUE, 3, 3.5);
    tube([[x, 3.7, z], [x, 7.9, z], [-6.6, 7.9, z], [-6.6, 5.2, z]], .1, BLUE, 3.25, 3.75);
  }
  for (const z of [4.6, 0, -4.6]) for (const f of [0, 1]) {
    const y = f * F + 3.9;
    tube([[7.2, f * F + .4, z], [7.2, y, z], [-7, y, z], [-7, y - 2.4, z]], .06, ORG, 3.05 + f * .2, 3.6 + f * .2);
    for (const x of [-4.5, 0, 4.5]) tube([[x, y, z], [x, y - .7, z]], .06, ORG, 3.4 + f * .2, 3.7 + f * .2);
  }
  tube([[7.4, 0, 5.6], [7.4, 8.3, 5.6]], .14, ORG, 3, 3.4);
  const bulbM = new T.MeshStandardMaterial({ color: 0xffe2b5, emissive: 0xffb04a, emissiveIntensity: 0 });
  const bulbs = new T.InstancedMesh(new T.SphereGeometry(.24, 12, 8), bulbM, 18); let bi = 0;
  for (const f of [0, 1]) for (const z of [4.6, 0, -4.6]) for (const x of [-4.5, 0, 4.5]) bulbs.setMatrixAt(bi++, M(x, f * F + 3.1, z));
  scene.add(bulbs);

  /* structure */
  const conc = std(0xb4b1b9), dark = std(0x3a3742);
  const CX = [-7.4, -2.5, 2.5, 7.4], CZ = [-5.9, 0, 5.9], cols = [];
  const inst = (g, m, n) => { const x = new T.InstancedMesh(g, m, n); x.castShadow = x.receiveShadow = true; x.frustumCulled = false; scene.add(x); return x; };
  for (const x of CX) for (const z of CZ) cols.push([x, z]);
  const foot = inst(new T.BoxGeometry(1.7, .7, 1.7), dark, 12);
  const col1 = inst(new T.BoxGeometry(.45, F, .45).translate(0, F / 2, 0), conc, 12);
  const col2 = inst(new T.BoxGeometry(.45, F, .45).translate(0, F / 2, 0), conc, 12);
  const slab = (y, a) => ({ m: add(new T.BoxGeometry(W - .5, .32, D - .5).translate((W - .5) / 2, 0, 0), conc), y, a });
  const slabs = [slab(.12, 1.45), slab(F, 2.1), slab(H2 - .05, 2.55)];
  slabs.forEach(s => s.m.position.set(-(W - .5) / 2, s.y, 0));
  const rebar = y => {
    const p = []; for (let x = -7.6; x <= 7.6; x += .6) p.push(x, y, -6.2, x, y, 6.2); for (let z = -6.2; z <= 6.2; z += .6) p.push(-7.6, y, z, 7.6, y, z);
    for (const [x, z] of cols) for (const d of [-.15, .15]) p.push(x + d, y, z + d, x + d, y + 1, z + d, x - d, y, z + d, x - d, y + 1, z + d);
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
    const l = new T.LineSegments(g, new T.LineBasicMaterial({ color: 0x9a4a22 })); scene.add(l); return { l, n: p.length / 3 };
  };
  const bars = [[rebar(.18), 1.15], [rebar(F + .06), 1.85], [rebar(H2), 2.35]];

  /* openings: x centre, y bottom, width, height */
  const front = [[-5.2, 1.2, 1.9, 2.1], [5.2, 1.2, 1.9, 2.1], [-5.2, 5.4, 1.9, 2], [5.2, 5.4, 1.9, 2], [0, 5.4, 1.9, 2], [0, 0, 2.1, 3.1]];
  const side = [[-3.4, 1.2, 1.6, 2.1], [3.4, 1.2, 1.6, 2.1], [-3.4, 5.4, 1.6, 2], [3.4, 5.4, 1.6, 2]];
  const faces = [
    { w: W, o: front, m: M(0, 0, D / 2), front: true }, { w: D, o: side, m: M(W / 2, 0, 0, Math.PI / 2) },
    { w: W, o: side, m: M(0, 0, -D / 2, Math.PI) }, { w: D, o: side, m: M(-W / 2, 0, 0, -Math.PI / 2) }];

  /* block walls */
  const blocks = []; let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  for (const f of faces) for (let r = 0; r < 11; r++) {
    const y = .62 + r * .72 + (r > 4 ? .3 : 0), off = r % 2 ? .5 : 0;
    for (let x = -f.w / 2 + .5 + off; x < f.w / 2 - .2; x++) {
      if (f.o.some(([ox, oy, ow, oh]) => Math.abs(x - ox) < ow / 2 + .42 && y > oy - .3 && y < oy + oh + .3)) continue;
      const v = new T.Vector3(x, y, -.2).applyMatrix4(f.m);
      blocks.push({ v, q: new T.Quaternion().setFromRotationMatrix(f.m), a: 2.35 + (r / 11) * .5 + rnd() * .12, c: .78 + rnd() * .22 });
    }
  }
  const blockM = std(0xc4c1c8, { transparent: true });
  const wall = inst(new T.BoxGeometry(.96, .68, .32), blockM, blocks.length);
  blocks.forEach((b, i) => wall.setColorAt(i, new T.Color(b.c, b.c, b.c)));

  /* finishing, modelled on the company's own villa design */
  const stone = [], frame = [], glass = [], wood = [], steps = [], bal = [];
  for (const f of faces) {
    const s = new T.Shape(); s.moveTo(-f.w / 2, 0); s.lineTo(f.w / 2, 0); s.lineTo(f.w / 2, H2); s.lineTo(-f.w / 2, H2); s.closePath();
    for (const [x, y, w, h] of f.o) { const p = new T.Path(), b = Math.max(y, .01); p.moveTo(x - w / 2, b); p.lineTo(x - w / 2, y + h); p.lineTo(x + w / 2, y + h); p.lineTo(x + w / 2, b); p.closePath(); s.holes.push(p); }
    const L = [new T.ExtrudeGeometry(s, { depth: .22, bevelEnabled: false })], Fr = [], G = [];
    for (const [x, y, w, h] of f.o) {
      if (y === 0) continue;
      L.push(box(.2, h + .3, .16, x - w / 2 - .12, y + h / 2, .28), box(.2, h + .3, .16, x + w / 2 + .12, y + h / 2, .28),
        box(w + .9, .22, .3, x, y + h + .2, .34), box(w + .8, .18, .34, x, y - .16, .34));
      if (f.front && y > 4) L.push(tri(w + .7, .55, .22, x, y + h + .31, .24));
      if (f.front && y > 4 && x) { L.push(box(w + .1, 1.1, .1, x, 4.2, .26)); for (let i = -3; i <= 3; i++) bal.push([x + i * .27, y + .3, .42, .55]); L.push(box(w + .2, .1, .2, x, y + .62, .42)); }
      G.push(box(w, h, .06, x, y + h / 2, .02));
      Fr.push(box(.08, h, .1, x, y + h / 2, .08), box(w, .08, .1, x, y + h * .55, .08), box(.09, h, .1, x - w / 2 + .05, y + h / 2, .08), box(.09, h, .1, x + w / 2 - .05, y + h / 2, .08));
    }
    for (let i = 0; i < 13; i++) for (const e of [-1, 1]) L.push(box(.95, .55, .16, e * (f.w / 2 - .4), .4 + i * .635, .29));
    L.forEach(g => stone.push(g.applyMatrix4(f.m))); Fr.forEach(g => frame.push(g.applyMatrix4(f.m))); G.forEach(g => glass.push(g.applyMatrix4(f.m)));
    if (f.front) bal.splice(0, bal.length, ...bal.map(b => [b[0], b[1], b[2] + D / 2, b[3]]));
  }
  stone.push(box(W + 1.1, .3, D + 1.1, 0, H2 + .12, 0), box(W + 1.6, .26, D + 1.6, 0, H2 + .4, 0));
  const top = H2 + .53, railZ = D / 2 + .3, railX = W / 2 + .3;
  for (const [x, z] of [[-railX, railZ], [railX, railZ], [-railX, -railZ], [railX, -railZ], [-4.4, railZ], [4.4, railZ], [railX, 0], [-railX, 0], [0, -railZ]]) stone.push(box(.7, 1.15, .7, x, top + .57, z));
  stone.push(box(W + .9, .14, .34, 0, top + .92, -railZ), box(5.2, .14, .34, -5.4, top + .92, railZ), box(5.2, .14, .34, 5.4, top + .92, railZ), box(.34, .14, D + .6, railX, top + .92, 0), box(.34, .14, D + .6, -railX, top + .92, 0));
  for (let x = -7.8; x <= 7.8; x += .42) { bal.push([x, top + .43, -railZ, .86]); if (Math.abs(x) > 3) bal.push([x, top + .43, railZ, .86]); }
  for (let z = -6.2; z <= 6.2; z += .42) bal.push([railX, top + .43, z, .86], [-railX, top + .43, z, .86]);
  stone.push(box(5.8, 1.15, .9, 0, top + .57, D / 2 + .35), box(6.4, .2, 1.1, 0, top + 1.24, D / 2 + .4), tri(6.2, 1.5, .9, 0, top + 1.34, D / 2 - .05));
  for (let i = -6; i <= 6; i++) stone.push(box(.16, .8, .12, i * .4, top + .55, D / 2 + .84));
  for (const e of [-1, 1]) {
    stone.push(box(1.3, F, 1.3, e * 2.35, F / 2, D / 2 + 1.75), box(.5, 3.7, .28, e * 1.75, 6.55, D / 2 + .34), box(.72, .26, .42, e * 1.75, 8.2, D / 2 + .38));
    for (let i = 0; i < 5; i++) stone.push(box(1.42, .04, 1.42, e * 2.35, .6 + i * .78, D / 2 + 1.75));
    for (let i = 0; i < 4; i++) bal.push([e * 2.85, F + .8, D / 2 + .7 + i * .42, .7]);
    stone.push(box(.28, .12, 2.3, e * 2.85, F + 1.2, D / 2 + 1.2));
  }
  stone.push(box(6.6, .34, 2.8, 0, F + .17, D / 2 + 1.3), box(6.2, .12, .28, 0, F + 1.2, D / 2 + 2.3));
  for (let x = -2.8; x <= 2.8; x += .4) bal.push([x, F + .8, D / 2 + 2.3, .7]);
  for (let i = 0; i < 3; i++) steps.push(box(3.4, .16, 1.9 - i * .5, 0, .1 + i * .16, D / 2 + 1.5 - i * .25));
  wood.push(box(2.05, 2.7, .12, 0, 1.85, D / 2 + .05), box(.06, 2.7, .18, 0, 1.85, D / 2 + .06));
  for (const e of [-1, 1]) stone.push(box(.35, 1.9, 24, e * 12.2, .95, 1), box(.55, .16, 24, e * 12.2, 1.95, 1), box(.8, 2.4, .8, e * 12.2, 1.2, 13));
  stone.push(box(24.7, 1.9, .35, 0, .95, -11), box(24.9, .16, .55, 0, 1.95, -11));

  const stoneG = merge(stone), frameG = merge(frame), woodG = merge(wood), stepG = merge(steps);
  add(stoneG, fin(0xf6f1e8)); add(frameG, fin(0xffffff)); add(woodG, fin(0x6b3a22)); add(stepG, fin(0x9c6a4e));
  const glassM = fin(0x6f8fae, { roughness: .15, metalness: .2, emissive: 0xffa94d, emissiveIntensity: 0 });
  add(merge(glass), glassM, false);
  const balG = new T.CylinderGeometry(.09, .12, 1, 7), balI = inst(balG, fin(0xf6f1e8), bal.length);
  bal.forEach(([x, y, z, h], i) => balI.setMatrixAt(i, new T.Matrix4().makeScale(1, h, 1).setPosition(x, y, z)));

  /* the drawing */
  const wireG = new T.EdgesGeometry(merge([stoneG, frameG, woodG, stepG]), 30);
  const wireM = new T.LineBasicMaterial({ color: 0x4a3f69, transparent: true, clippingPlanes: [above] });
  const wire = new T.LineSegments(wireG, wireM); scene.add(wire);
  // a white paper model behind the lines, so only the lines you would really see are drawn
  const paperM = new T.MeshBasicMaterial({ color: 0xfdfbff, toneMapped: false, transparent: true, polygonOffset: true, polygonOffsetFactor: 1.5, polygonOffsetUnits: 2, side: T.DoubleSide });
  const paper = new T.Mesh(merge([stoneG, frameG, woodG, stepG, merge(glass)]), paperM); scene.add(paper); paper.renderOrder = -1; wire.renderOrder = 1;
  const wireN = wireG.attributes.position.count;

  /* scaffold */
  const sc = []; const S = (a, b) => sc.push(...a, ...b);
  for (let x = -9; x <= 9; x += 2) for (const z of [8.9, 10]) S([x, 0, z], [x, 10, z]);
  for (let y = 1.9; y < 10; y += 1.9) { S([-9, y, 8.9], [9, y, 8.9]); S([-9, y, 10], [9, y, 10]); for (let x = -9; x < 9; x += 2) { S([x, y, 10], [x + 2, y - 1.9, 10]); S([x, y, 8.9], [x, y, 10]); } }
  for (let z = -7; z <= 7; z += 2) for (const x of [9, 10]) S([x, 0, z], [x, 10, z]);
  for (let y = 1.9; y < 10; y += 1.9) { S([9, y, -7], [9, y, 7]); S([10, y, -7], [10, y, 7]); for (let z = -7; z < 7; z += 2) S([10, y, z], [10, y - 1.9, z + 2]); }
  const scG = new T.BufferGeometry(); scG.setAttribute('position', new T.Float32BufferAttribute(sc, 3));
  scene.add(new T.LineSegments(scG, new T.LineBasicMaterial({ color: 0xb5651d, clippingPlanes: [scafTop] })));
  const planks = []; for (let y = 1.9; y < 10; y += 1.9) planks.push(box(18, .07, 1, 0, y, 9.45), box(1, .07, 14, 9.5, y, 0));
  add(merge(planks), std(0xc99a5b, { clippingPlanes: [scafTop], clipShadows: true }));

  /* crane */
  const crane = new T.Group(), jib = new T.Group(), yel = std(0xe47c14, { roughness: .6 }); scene.add(crane); crane.add(jib);
  crane.position.set(4, 0, -12);
  const cm = (g, p = crane) => { const m = new T.Mesh(g, yel); m.castShadow = true; p.add(m); return m; };
  const mast = []; for (const x of [-.6, .6]) for (const z of [-.6, .6]) mast.push(box(.14, 19, .14, x, 9.5, z)); for (let y = .6; y < 19; y += 1.3) mast.push(box(1.3, .09, .09, 0, y, .6), box(1.3, .09, .09, 0, y, -.6), box(.09, .09, 1.3, .6, y, 0), box(.09, .09, 1.3, -.6, y, 0));
  cm(merge(mast)); jib.position.y = 19;
  const jb = [box(20, .14, .14, 8, 0, -.45), box(20, .14, .14, 8, 0, .45), box(17, .14, .14, 8, 1.1, 0), box(1.4, 1.6, 1.4, 0, .6, 0), box(2, 1.5, 1.3, -4.6, -.4, 0), box(6, .14, .9, -3, 0, 0), box(.16, 3, .16, 0, 2.4, 0)];
  for (let x = 1; x < 18; x += 1.2) jb.push(new T.BoxGeometry(.08, 1.35, .08).rotateZ(.55).translate(x, .55, .22), new T.BoxGeometry(.08, 1.35, .08).rotateZ(-.55).translate(x + .6, .55, -.22));
  cm(merge(jb), jib);
  const cable = cm(box(.06, 1, .06, 0, -.5, 0), jib), load = new T.Mesh(new T.BoxGeometry(2.4, .9, 1.1), conc); load.castShadow = true; jib.add(load);

  /* palms */
  const palms = []; const trunkM = std(0x8a6a4a), leafM = std(0x55733f, { side: T.DoubleSide });
  for (const [x, z, h] of [[-10, 9.6, 6.2], [10.2, 10.4, 5.2], [10.6, -6, 7]]) {
    const g = new T.Group(); g.position.set(x, 0, z);
    const t = new T.Mesh(new T.CylinderGeometry(.2, .32, h, 8).translate(0, h / 2, 0), trunkM); t.castShadow = true; g.add(t);
    const lp = [];
    for (let i = 0; i < 16; i++) {
      const a = i / 16 * 6.283, up = i % 2 ? .9 : .35, c = Math.cos(a), s = Math.sin(a); let prev;
      for (let k = 0; k <= 7; k++) {
        const u = k / 7, r = u * 3, y = h + up * Math.sin(u * 2.4) * 1.5 - u * u * 1.7, w = .42 * Math.sin(Math.min(1, u + .12) * 2.9);
        const q = [[c * r - s * w, y - .12, s * r + c * w], [c * r, y, s * r], [c * r + s * w, y - .12, s * r - c * w]];
        if (prev) for (const e of [0, 1]) lp.push(...prev[e], ...q[e], ...q[e + 1], ...prev[e], ...q[e + 1], ...prev[e + 1]);
        prev = q;
      }
    }
    const lg = new T.BufferGeometry(); lg.setAttribute('position', new T.Float32BufferAttribute(lp, 3)); lg.computeVertexNormals();
    const l = new T.Mesh(lg, leafM); l.castShadow = true; g.add(l); scene.add(g); palms.push(g);
  }

  /* camera path */
  const track = (keys, P) => { const i = clamp(Math.floor(P), 0, keys.length - 2); return keys[i] + (keys[i + 1] - keys[i]) * ease(clamp(P - i)); };
  const AZ = [.62, .8, .5, -.35, -.55, -.3, .16], EL = [7, 13, 16, 10, 9, 7.5, 5], RD = [42, 44, 43, 41, 40, 40, 41];
  let P = 0, target = 0, intro = still ? 1 : 0, mx = 0, my = 0, tx = 0, ty = 0, w = 1, h = 1, dirty = true, live = true;
  const dummy = new T.Matrix4(), v3 = new T.Vector3(), one = new T.Vector3(), cNight = new T.Color(0x8f7fd0), cDay = new T.Color(0xfff1dc), cWarm = new T.Color(0xff9a4a);

  function update() {
    const k = (a, b) => ease(clamp((P - a) / (b - a)));
    const dusk = k(5, 5.75), xr = k(2.95, 3.15) * (1 - k(3.95, 4.2)), dig = k(.7, .95) * (1 - k(1.6, 1.95)), H = -1 + k(4.05, 5.05) * 14;
    below.constant = H; above.constant = -H;
    wire.geometry.setDrawRange(0, Math.floor(wireN * ease(intro) / 2) * 2);
    wireM.opacity = .9 - .76 * k(.45, 1.1); paperM.opacity = ease(clamp(intro * 2 - .9)) * (1 - k(.4, .85)); paper.visible = paperM.opacity > .01; paperM.depthWrite = paperM.opacity > .5;
    wire.visible = H < 12;
    grid.material.opacity = .16 * (1 - k(.5, 1.2)); grid.visible = grid.material.opacity > .003;
    groundM.opacity = k(.35, 1) * (1 - .62 * dig); roadM.opacity = k(1.2, 1.7); dashM.opacity = roadM.opacity; paving.material.opacity = k(4.3, 4.9);
    for (const t of tubes) { const q = k(t.a, t.b); t.m.visible = q > 0; t.m.geometry.setDrawRange(0, Math.floor(t.n * q / 48) * 48); }
    const under = P < 2.1; underground.forEach(t => { if (!under) t.m.visible = false; });
    bulbM.emissiveIntensity = 2.4 * k(3.6, 3.85); bulbs.visible = P > 3.5 && P < 4.6;
    cols.forEach(([x, z], i) => {
      const s = (m, y, a, drop) => { const q = k(a + i * .02, a + .28 + i * .02); dummy.compose(v3.set(x, y + (1 - q) * drop, z), new T.Quaternion(), one.set(1, Math.max(q, .0001), 1)); m.setMatrixAt(i, dummy); };
      s(foot, -.4, .95, 5); s(col1, .2, 1.65, 0); s(col2, F + .1, 2.15, 0);
    });
    foot.instanceMatrix.needsUpdate = col1.instanceMatrix.needsUpdate = col2.instanceMatrix.needsUpdate = true;
    foot.visible = P > .9; col1.visible = P > 1.6; col2.visible = P > 2.1;
    for (const s of slabs) { const q = k(s.a, s.a + .3); s.m.visible = q > 0; s.m.scale.x = Math.max(q, .001); }
    for (const [b, a] of bars) { const q = k(a, a + .35); b.l.visible = q > 0 && P < 4.3; b.l.geometry.setDrawRange(0, Math.floor(b.n * q / 2) * 2); }
    wall.visible = P > 2.3;
    if (wall.visible) {
      blocks.forEach((b, i) => { const q = k(b.a, b.a + .16); dummy.compose(v3.set(b.v.x, b.v.y + (1 - q) * 5, b.v.z), b.q, one.setScalar(q < .02 ? .0001 : Math.min(1, q * 1.4))); wall.setMatrixAt(i, dummy); });
      wall.instanceMatrix.needsUpdate = true;
    }
    blockM.opacity = 1 - .88 * xr; blockM.depthWrite = xr < .3; wall.castShadow = xr < .5;
    scafTop.constant = -.1 + 11 * (k(2.55, 3) * (1 - k(5, 5.35)) - (P < 3.1 || P > 3.9 ? 0 : 0)) * (1 - .999 * xr);
    const cr = k(1.35, 1.75) * (1 - k(4.55, 4.95)); crane.visible = cr > .01; crane.scale.set(1, Math.max(cr, .01), 1);
    jib.rotation.y = -.35 + Math.sin(P * 3.1) * .55; const drop = 5 + 4 * Math.sin(P * 5); cable.position.x = load.position.x = 11 + 3 * Math.sin(P * 2.2); cable.scale.y = drop; load.position.y = -drop - .4;
    palms.forEach((g, i) => { const q = k(4.75 + i * .1, 5.2 + i * .1); g.visible = q > 0; g.scale.setScalar(Math.max(q, .001)); });
    const a = -.9 + P * .33; sun.position.set(Math.sin(a) * 34, 34 - Math.abs(P - 2.6) * 4.5, 32);
    sun.intensity = 3 - 2.45 * dusk; sun.color.copy(cDay).lerp(P > 4 ? cWarm : cDay, k(4.4, 5.3)); hemi.intensity = 1.5 - .8 * dusk; hemi.color.set(0xffffff).lerp(cNight, dusk);
    glassM.emissiveIntensity = 1.7 * k(5.25, 5.7); lamps.forEach((l, i) => l.intensity = (i ? 12 : 30) * k(5.3, 5.8));

    const aspect = w / h, wide = w > 900, tan = Math.tan(cam.fov * Math.PI / 360);
    const R = Math.max(track(RD, P), (wide ? 42 : 25) / (2 * tan * aspect)), az = (track(AZ, P) + mx * .07) * (rtl ? -1 : 1), el = track(EL, P) * R / 35 - my * .8;
    cam.position.set(Math.sin(az) * R, el, Math.cos(az) * R); cam.lookAt(0, 4.6, 0); cam.aspect = aspect;
    cam.setViewOffset(w, h, wide ? w * .2 * (rtl ? 1 : -1) : 0, wide ? h * .02 : h * .15, w, h);
    renderer.render(scene, cam);
  }
  function size() { w = canvas.clientWidth; h = canvas.clientHeight; renderer.setPixelRatio(Math.min(devicePixelRatio || 1, w < 900 ? 1.6 : 1.75)); renderer.setSize(w, h, false); dirty = true; }
  let last = performance.now();
  function loop(now) {
    const dt = Math.min(.05, (now - last) / 1000); last = now;
    if (live) {
      if (intro < 1) { intro = Math.min(1, intro + dt / 2.2); dirty = true; }
      const d = target - P; if (Math.abs(d) > .0005) { P = still ? target : P + d * Math.min(1, dt * 7); dirty = true; }
      if (Math.abs(tx - mx) + Math.abs(ty - my) > .002) { mx += (tx - mx) * dt * 4; my += (ty - my) * dt * 4; dirty = true; }
      if (dirty) { dirty = false; update(); }
    }
    requestAnimationFrame(loop);
  }
  new ResizeObserver(size).observe(canvas); size();
  if (!still && matchMedia('(pointer:fine)').matches) addEventListener('pointermove', e => { tx = e.clientX / innerWidth * 2 - 1; ty = e.clientY / innerHeight * 2 - 1; }, { passive: true });
  new IntersectionObserver(e => { live = e[0].isIntersecting; }).observe(canvas);
  requestAnimationFrame(loop);
  return { to: v => { target = v; } };
}
