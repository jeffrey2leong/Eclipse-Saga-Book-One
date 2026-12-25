/* Eclipse Saga: 3D characters that move.
   A model made from a painting has no skeleton, so one is fitted when it loads. Each point of the surface follows the
   nearest bones, blended smoothly. The moves (stand, walk, talk, attack) are small formulas, not recorded animation.
   Two kinds of skeleton:
     'stand'  for a model made from a relaxed standing picture: hips, spine, head, two arms with elbows, two legs with knees.
              It walks like a person: legs stride, knees bend, arms swing.
     'stance' for a model frozen in another pose (a battle stance, or holding something): hips, chest, head, two legs.
   A model faces +z (toward the viewer) with its feet on the ground and is 2 units tall. */
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/* where the joints are, as shares of the model's height (feet 0, top 1) */
const SHAPES = {
  stance: { hip: 0.40, waist: 0.48, neck: 0.72, legGap: 0.07 },
  stand: { hip: 0.47, waist: 0.56, shoulder: 0.76, neck: 0.80, knee: 0.25, legGap: 0.035 }
};

/* the gap between a hanging arm and the body, found by looking for empty space across each level of the model */
function armLine(pos, H) {
  const found = [];
  for (let y = 0.44 * H; y < 0.70 * H; y += 0.03 * H) {
    const xs = [];
    for (let i = 0; i < pos.count; i++) { const py = pos.getY(i); if (py >= y && py < y + 0.03 * H) xs.push(Math.abs(pos.getX(i))); }
    if (xs.length < 30) continue;
    xs.sort((a, b) => a - b);
    let best = 0, at = 0;
    for (let k = 1; k < xs.length; k++) { const g = xs[k] - xs[k - 1]; if (xs[k - 1] > 0.05 * H && g > best) { best = g; at = (xs[k] + xs[k - 1]) / 2; } }
    if (best > 0.012 * H) found.push(at);
  }
  if (found.length < 3) return 0;
  found.sort((a, b) => a - b); return found[Math.floor(found.length / 2)];
}

export function fitSkeleton(source, shape) {
  const kind = (shape && shape.rig) || 'stance', s = Object.assign({}, SHAPES[kind], shape), geo = source.geometry.clone();
  geo.applyMatrix4(source.matrixWorld); geo.computeBoundingBox();
  const box = geo.boundingBox, k = 2 / (box.max.y - box.min.y), H = 2;
  geo.translate(-(box.min.x + box.max.x) / 2, -box.min.y, -(box.min.z + box.max.z) / 2); geo.scale(k, k, k);
  const pos = geo.attributes.position, n = pos.count, idx = new Uint16Array(n * 4), wgt = new Float32Array(n * 4);
  const hipY = s.hip * H, waistY = s.waist * H, neckY = s.neck * H, gap = s.legGap * H;
  const names = [], at = {}, parent = {}, put = (name, x, y, z, up) => { names.push(name); at[name] = [x, y, z]; parent[name] = up || null; };
  let weigh;
  if (kind === 'stand') {
    const shY = s.shoulder * H, kneeY = s.knee * H, B = armLine(pos, H), arms = B > 0;
    let handY = hipY; if (arms) for (let i = 0; i < n; i++) if (Math.abs(pos.getX(i)) > B + 0.02 && pos.getY(i) > 0.3 * H) handY = Math.min(handY, pos.getY(i));
    const elbowY = (shY + handY) / 2, shX = arms ? B + 0.04 : 0.3, hipX = 0.09 * H;
    put('hips', 0, hipY, 0); put('spine', 0, waistY, 0, 'hips'); put('head', 0, neckY, 0, 'spine');
    put('armL', shX, shY, 0, 'spine'); put('foreL', shX + 0.04, elbowY, 0, 'armL'); put('armR', -shX, shY, 0, 'spine'); put('foreR', -shX - 0.04, elbowY, 0, 'armR');
    put('thighL', hipX, hipY, 0, 'hips'); put('shinL', hipX, kneeY, 0, 'thighL'); put('thighR', -hipX, hipY, 0, 'hips'); put('shinR', -hipX, kneeY, 0, 'thighR');
    const zs = []; for (let i = 0; i < n; i += 7) zs.push(pos.getZ(i)); zs.sort((p, q) => p - q);
    const backZ = zs[Math.floor(zs.length / 2)] - 0.105 * H;            // anything this far behind the body is carried on the back
    weigh = (x, y, z) => {
      const w = new Float32Array(11), ax = Math.abs(x), left = x > 0;
      if (z < backZ && y > kneeY) { w[1] = 1; return w; }                // a sheathed sword or a pack follows the spine, not the legs
      const arm = arms ? smooth(B - 0.012, B + 0.03, ax) * (1 - smooth(shY - 0.02, shY + 0.09, y)) * smooth(handY - 0.08, handY, y) : 0;
      const fore = arm * (1 - smooth(elbowY - 0.05, elbowY + 0.05, y));
      w[left ? 3 : 5] = arm - fore; w[left ? 4 : 6] = fore;
      const rest = 1 - arm, head = smooth(neckY - 0.03, neckY + 0.08, y), leg = 1 - smooth(hipY - 0.16, hipY + 0.02, y);
      const shin = leg * (1 - smooth(kneeY - 0.07, kneeY + 0.07, y)), side = smooth(-gap, gap, x);
      w[7] = rest * (leg - shin) * side; w[8] = rest * shin * side; w[9] = rest * (leg - shin) * (1 - side); w[10] = rest * shin * (1 - side);
      const upper = smooth(hipY + 0.02, waistY + 0.1, y) * (1 - head) * (1 - leg);
      w[2] = rest * head; w[1] = rest * upper; w[0] = Math.max(0, rest * (1 - head - upper - leg));
      return w;
    };
  } else {
    put('hips', 0, hipY, 0); put('chest', 0, waistY, 0, 'hips'); put('head', 0, neckY, 0, 'chest'); put('legL', gap * 1.6, hipY, 0, 'hips'); put('legR', -gap * 1.6, hipY, 0, 'hips');
    weigh = (x, y) => {
      const head = smooth(neckY - 0.04, neckY + 0.1, y), upper = smooth(hipY + 0.02, waistY + 0.08, y) * (1 - head), leg = 1 - smooth(hipY - 0.3, hipY + 0.02, y), left = smooth(-gap, gap, x);
      return [Math.max(0, 1 - head - upper - leg), upper, head, leg * left, leg * (1 - left)];
    };
  }
  const all = names.map((x, i) => i);
  for (let i = 0; i < n; i++) {
    const w = weigh(pos.getX(i), pos.getY(i), pos.getZ(i)), order = all.slice().sort((p, q) => w[q] - w[p]).slice(0, 4), sum = order.reduce((t, b) => t + w[b], 0) || 1;
    order.forEach((b, j) => { idx[i * 4 + j] = b; wgt[i * 4 + j] = w[b] / sum; });
  }
  geo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(idx, 4));
  geo.setAttribute('skinWeight', new THREE.Float32BufferAttribute(wgt, 4));
  const bones = {};
  names.forEach(name => { const b = new THREE.Bone(), p = parent[name], a = at[name], pa = p ? at[p] : [0, 0, 0]; b.name = name; b.position.set(a[0] - pa[0], a[1] - pa[1], a[2] - pa[2]); if (p) bones[p].add(b); bones[name] = b; });
  const mesh = new THREE.SkinnedMesh(geo, source.material);
  mesh.add(bones.hips); mesh.updateMatrixWorld(true); mesh.bind(new THREE.Skeleton(names.map(x => bones[x])));
  mesh.frustumCulled = false;
  return { mesh, bones, hipY, kind };
}

/* the moves. b = bones, t = seconds since the actor started, mt = seconds in this move */
function moveStand(a) {
  const b = a.bones, t = a.t, m = a.move, mt = a.moveT, sin = Math.sin, cos = Math.cos, pos = Math.max;
  let bob = 0, lean = 0, twist = 0, sway = 0, breathe = sin(t * 2.1) * 0.01, nod = sin(t * 1.3) * 0.025;
  let tl = 0, tr = 0, sl = 0, sr = 0, al = 0.03 + sin(t * 1.7) * 0.02, ar = 0.03 - sin(t * 1.7) * 0.02, fl = -0.12, fr = -0.12, lunge = 0;
  if (m === 'walk') {
    const p = mt * 7.2;
    tl = -sin(p) * 0.36; tr = sin(p) * 0.36;                         // thighs stride, one forward as the other goes back
    sl = pos(0, cos(p)) * 0.6 + 0.05; sr = pos(0, -cos(p)) * 0.6 + 0.05;   // the knee bends as that leg swings forward
    al = sin(p) * 0.38; ar = -sin(p) * 0.38;                         // arms swing against the legs
    fl = -0.28 - pos(0, -sin(p)) * 0.35; fr = -0.28 - pos(0, sin(p)) * 0.35;
    bob = Math.abs(cos(p)) * 0.03 - 0.015; twist = sin(p) * 0.07; sway = cos(p) * 0.025; lean = 0.05;
  } else if (m === 'talk') {
    nod = sin(t * 6) * 0.045 + sin(t * 2.3) * 0.03; twist = sin(t * 1.1) * 0.05;
    ar = -0.55 + sin(t * 2.4) * 0.16; fr = -1.0 + sin(t * 3.1) * 0.22;      // one hand comes up and moves as he speaks
  } else if (m === 'attack') {
    const p = Math.min(1, mt / 0.55), back = sin(Math.min(1, p / 0.35) * Math.PI / 2), hit = smooth(0.35, 0.6, p), rest = smooth(0.75, 1, p);
    twist = -0.6 * back + 1.3 * hit - 0.7 * rest; lean = 0.3 * hit * (1 - rest); lunge = 0.4 * hit * (1 - rest);
    ar = 1.2 * back - 2.4 * hit + 1.2 * rest; fr = -0.6; tl = -0.5 * hit * (1 - rest); tr = 0.3 * hit * (1 - rest); sr = 0.3 * hit * (1 - rest);
    if (p >= 1) a.finish();
  }
  b.hips.position.y = a.hipY + bob; b.hips.position.z = lunge; b.hips.rotation.set(lean * 0.3, 0, sway);
  b.spine.rotation.set(lean + breathe, twist, -sway * 0.6); b.spine.scale.setScalar(1 + breathe);
  b.head.rotation.set(nod - lean * 0.5, -twist * 0.6, 0);
  b.armL.rotation.x = al; b.armR.rotation.x = ar; b.foreL.rotation.x = fl; b.foreR.rotation.x = fr;
  b.thighL.rotation.x = tl; b.thighR.rotation.x = tr; b.shinL.rotation.x = sl; b.shinR.rotation.x = sr;
}
function moveStance(a) {
  const b = a.bones, t = a.t, m = a.move, mt = a.moveT;
  let bob = 0, lean = 0, twist = 0, swing = 0, nod = Math.sin(t * 1.3) * 0.03, breathe = Math.sin(t * 2.1) * 0.012, lunge = 0;
  if (m === 'walk') { const p = mt * 8.5; swing = Math.sin(p) * 0.42; bob = Math.abs(Math.cos(p)) * 0.035 - 0.02; twist = Math.sin(p) * 0.09; lean = 0.07; }
  else if (m === 'attack') {
    const p = Math.min(1, mt / 0.55), back = Math.sin(Math.min(1, p / 0.35) * Math.PI / 2), hit = smooth(0.35, 0.6, p), rest = smooth(0.75, 1, p);
    twist = -0.7 * back + 1.5 * hit - 0.8 * rest; lean = 0.32 * hit * (1 - rest); lunge = 0.45 * hit * (1 - rest);
    if (p >= 1) a.finish();
  } else if (m === 'talk') { nod = Math.sin(t * 6) * 0.05 + Math.sin(t * 2.3) * 0.03; twist = Math.sin(t * 1.1) * 0.05; }
  b.hips.position.y = a.hipY + bob; b.hips.position.z = lunge; b.hips.rotation.x = lean * 0.4;
  b.chest.rotation.set(lean + breathe, twist, 0); b.chest.scale.setScalar(1 + breathe);
  b.head.rotation.set(nod - lean * 0.6, -twist * 0.5, 0);
  b.legL.rotation.x = -swing - lean * 0.4; b.legR.rotation.x = swing - lean * 0.4;
}

/* load a model and make it an actor: actor.root goes in the scene, actor.play('walk'), actor.update(seconds) every frame.
   shape: { rig: 'stand' } for a model made from a relaxed standing picture; otherwise the simple skeleton is used. */
export function loadActor(url, shape) {
  return new Promise((resolve, reject) => new GLTFLoader().load(url, g => {
    let source = null; g.scene.updateMatrixWorld(true); g.scene.traverse(o => { if (o.isMesh && !source) source = o; });
    if (!source) return reject(new Error('no mesh in ' + url));
    const { mesh, bones, hipY, kind } = fitSkeleton(source, shape), root = new THREE.Group(); root.add(mesh);
    resolve({ root, mesh, bones, hipY, kind, move: 'idle', t: 0, moveT: 0, onDone: null,
      play(name, onDone) { if (this.move !== name) { this.move = name; this.moveT = 0; } this.onDone = onDone || null; },
      finish() { this.move = 'idle'; this.moveT = 0; const f = this.onDone; this.onDone = null; if (f) f(); },
      update(dt) { this.t += dt; this.moveT += dt; (this.kind === 'stand' ? moveStand : moveStance)(this); } });
  }, undefined, reject));
}

/* ---------- creatures: limbs that move, from a list of joints marked on the painting (js/rigs3d.js) ---------- */
const creatures = {};
/* the shape with every point tied to the limbs near it, worked out once for each kind of creature */
function creatureShape(url, limbs) {
  return creatures[url] || (creatures[url] = new Promise((resolve, reject) => new GLTFLoader().load(url, g => {
    let source = null; g.scene.updateMatrixWorld(true); g.scene.traverse(o => { if (o.isMesh && !source) source = o; });
    if (!source) return reject(new Error('no mesh in ' + url));
    const geo = source.geometry.clone(); geo.applyMatrix4(source.matrixWorld); geo.computeBoundingBox();
    const box = geo.boundingBox, k = 2 / (box.max.y - box.min.y);
    geo.translate(-(box.min.x + box.max.x) / 2, -box.min.y, -(box.min.z + box.max.z) / 2); geo.scale(k, k, k); geo.computeBoundingBox();
    const b = geo.boundingBox, wide = b.max.x - b.min.x, px = fx => b.min.x + fx * wide, py = fy => 2 * (1 - fy);
    const L = limbs.map(l => ({ name: l[0], jx: px(l[1]), jy: py(l[2]), tx: px(l[3]), ty: py(l[4]), reach: l[5] * 2, idle: l[6], speed: l[7], attack: l[8], parent: l[9] || null, front: l[10] || 0 }));
    const zMin = b.min.z, zDeep = b.max.z - b.min.z;
    L.forEach(l => { const dx = l.tx - l.jx, dy = l.ty - l.jy; l.len = Math.hypot(dx, dy) || 1; l.ux = dx / l.len; l.uy = dy / l.len; l.side = dx >= 0 ? 1 : -1; });
    const pos = geo.attributes.position, n = pos.count, idx = new Uint16Array(n * 4), wgt = new Float32Array(n * 4), w = new Float32Array(L.length + 1);
    for (let i = 0; i < n; i++) {
      const x = pos.getX(i), y = pos.getY(i), zShare = (pos.getZ(i) - zMin) / zDeep;   // 0 at the back of the model, 1 at the front
      L.forEach((l, j) => {                                             // along the limb from its joint, and how far to the side of it
        const ax = x - l.jx, ay = y - l.jy, along = ax * l.ux + ay * l.uy, off = Math.abs(ax * l.uy - ay * l.ux);
        w[j + 1] = smooth(-0.04 * l.len, 0.28 * l.len, along) * (1 - smooth(l.reach * 0.7, l.reach * 1.25, off)) * (1 - smooth(l.len * 1.5, l.len * 2.2, along)) *
          (l.front ? smooth(l.front - 0.08, l.front + 0.08, zShare) : 1);   // a weapon held in front of the body takes only what is in front
      });
      L.forEach((l, j) => { if (l.parent) { const p = L.findIndex(q => q.name === l.parent); if (p >= 0) w[p + 1] *= 1 - w[j + 1]; } });
      let sum = 0; for (let j = 1; j <= L.length; j++) sum += w[j];
      if (sum > 1) { for (let j = 1; j <= L.length; j++) w[j] /= sum; sum = 1; }
      w[0] = 1 - sum;                                                   // whatever no limb claims belongs to the body
      const order = Array.from(w.keys()).sort((p, q) => w[q] - w[p]).slice(0, 4), tot = order.reduce((t, q) => t + w[q], 0) || 1;
      order.forEach((q, j) => { idx[i * 4 + j] = q; wgt[i * 4 + j] = w[q] / tot; });
    }
    geo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(idx, 4));
    geo.setAttribute('skinWeight', new THREE.Float32BufferAttribute(wgt, 4));
    resolve({ geo, material: source.material, L });
  }, undefined, reject)));
}
/* a creature that moves its limbs: actor.root goes in the scene; play('attack') or play('hit'); update(seconds) every frame.
   Every creature of one kind shares the shape; each has its own bones and its own colour. */
export function loadCreature(url, limbs) {
  return creatureShape(url, limbs).then(({ geo, material, L }) => {
    const body = new THREE.Bone(), bones = [body], byName = {};
    L.forEach(l => { const bn = new THREE.Bone(); byName[l.name] = bn; bones.push(bn); });
    L.forEach(l => { const p = l.parent && L.find(q => q.name === l.parent), bn = byName[l.name]; bn.position.set(l.jx - (p ? p.jx : 0), l.jy - (p ? p.jy : 0), 0); (p ? byName[p.name] : body).add(bn); });
    const mesh = new THREE.SkinnedMesh(geo, material.clone()), root = new THREE.Group();
    mesh.add(body); mesh.updateMatrixWorld(true); mesh.bind(new THREE.Skeleton(bones)); mesh.frustumCulled = false; root.add(mesh);
    const phase = Math.random() * 6;
    return { root, mesh, kind: 'creature', move: 'idle', t: phase, moveT: 0, onDone: null,
      play(name, onDone) { if (this.move !== name) { this.move = name; this.moveT = 0; } this.onDone = onDone || null; },
      finish() { this.move = 'idle'; this.moveT = 0; const f = this.onDone; this.onDone = null; if (f) f(); },
      update(dt) {
        this.t += dt; this.moveT += dt; const t = this.t, m = this.move, mt = this.moveT;
        let swing = 0, jolt = 0;
        if (m === 'attack') { const p = Math.min(1, mt / 0.7), back = Math.sin(Math.min(1, p / 0.35) * Math.PI / 2), hit = smooth(0.35, 0.55, p), rest = smooth(0.7, 1, p); swing = back * (1 - hit) - 0.9 * hit * (1 - rest); if (p >= 1) this.finish(); }
        else if (m === 'hit') { const p = Math.min(1, mt / 0.3); jolt = (1 - p) * 0.22; if (p >= 1) this.finish(); }
        const br = Math.sin(t * 2) * 0.012; body.scale.set(1 + br * 0.5, 1 + br, 1 + br * 0.5); body.rotation.z = Math.sin(t * 0.9) * 0.012;
        L.forEach((l, j) => { byName[l.name].rotation.z = l.side * (l.idle * Math.sin(t * l.speed + j * 1.7) + l.attack * swing + jolt * (j % 2 ? 1 : -1)); });
      } };
  });
}
