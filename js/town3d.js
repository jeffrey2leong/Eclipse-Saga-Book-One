/* Eclipse Saga: the 3D layer for towns. It draws the painted town, the townsfolk standing in it, and 3D Kai walking
   among them, underneath the game's own 2D layer (menus, film bars, close-ups).
   Positions are in stage pixels (960 x 540, y down). Depth is by distance up the street: further away is smaller.
   The game talks to it through window.Town3D (see js/townwalk.js). */
import * as THREE from 'three';
import { loadActor } from './actor3d.js';

const W = 960, H = 540, lerp = (a, b, t) => a + (b - a) * t, clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const T = { ok: false, active: false, town: '', people: [], kai: null, kaiPos: { x: 430, y: 500 }, target: null, onArrive: null, facing: 0,
  zoom: 1, zoomTo: 1, cx: W / 2, cy: H / 2, cxTo: W / 2, cyTo: H / 2, modelForward: 0, walk: null, noModel: {} };
let renderer, scene, camera, bg, clock, running = false, canvas, shadow;
const loader = new THREE.TextureLoader(), textures = {};
const tex = file => textures[file] || (textures[file] = loader.load(file, t => { t.colorSpace = THREE.SRGBColorSpace; }));

/* how tall a grown person is, in pixels, at this distance up the street */
T.heightAt = y => { const w = T.walk; return lerp(w.farH, w.nearH, clamp((y - w.farY) / (w.nearY - w.farY), 0, 1)); };
T.clampWalk = (x, y) => {
  const w = T.walk; y = clamp(y, w.farY, w.nearY); const t = (y - w.farY) / (w.nearY - w.farY);
  return { x: clamp(x, lerp(w.farX[0], w.nearX[0], t), lerp(w.farX[1], w.nearX[1], t)), y };
};

const WALK = new Set(['lyra', 'ren', 'suri', 'vega', 'tavi', 'wick']);                                  // heroes with a models/<name>_walk.glb to follow Kai in town; add a name here when its model is made
/* a walk model that is not shaped like a person: where its joints are, as shares of its height (see SHAPES.stand in js/actor3d.js).
   Wick is a lantern on two short legs: the legs begin under the brass base, and the lamp above them moves as one piece. */
const WALK_SHAPE = { wick_walk: { hip: 0.22, knee: 0.11, waist: 0.3, shoulder: 0.5, neck: 0.97 }, wick_evo_walk: { hip: 0.22, knee: 0.11, waist: 0.3, shoulder: 0.5, neck: 0.97 } };
/* how tall a hero's walk model stands beside a grown person (Kai, Lyra, Ren, Suri and Vega are 1): from the heights in ART */
const WALK_REL = { tavi: 0.88, wick: 0.6 }, relOf = file => WALK_REL[String(file).replace(/_(evo_)?walk$/, '')] || 1;
const standOf = file => Object.assign({ rig: 'stand' }, WALK_SHAPE[file]);
T.shapes = WALK_SHAPE;
function init() {
  const stage = document.getElementById('stage'), c2d = document.getElementById('c');
  canvas = document.createElement('canvas'); canvas.id = 'gl';
  canvas.style.cssText = 'position:absolute;left:0;top:0;width:960px;height:540px;display:none';
  stage.insertBefore(canvas, stage.firstChild);
  if (c2d) c2d.style.position = 'absolute';
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1)); renderer.setSize(W, H, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  scene = new THREE.Scene();
  camera = new THREE.OrthographicCamera(-W / 2, W / 2, H / 2, -H / 2, 1, 6000); camera.position.set(W / 2, H / 2, 3000);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x6a5a48, 2.5));
  const sun = new THREE.DirectionalLight(0xfff2d8, 1.5); sun.position.set(-300, 600, 800); scene.add(sun);
  bg = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: 0xffffff })); bg.position.z = -1000; scene.add(bg);
  shadow = new THREE.Mesh(new THREE.CircleGeometry(1, 32), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.32, depthWrite: false }));
  scene.add(shadow);
  clock = new THREE.Clock();
  T.ok = true;
}

function placeKai() {
  if (!T.kai) return;
  const p = T.kaiPos, h = T.heightAt(p.y) * (T.leadRel || 1), r = T.kai.root;
  r.scale.setScalar(h / 2); r.position.set(p.x, H - p.y, p.y); r.rotation.y = T.modelForward - T.facing;
  shadow.position.set(p.x, H - p.y, p.y - 2); shadow.scale.set(h * 0.2, h * 0.055, 1); shadow.visible = true;
}

/* show a town: cfg = { town, bg, walk: {farY, nearY, farH, nearH, farX:[a,b], nearX:[a,b]}, start: [x, y], people: [{id, file, x, y, rel}] } */
T.enter = cfg => {
  if (!T.ok) return false;
  const sig = cfg.town + '|' + cfg.people.map(p => p.id).join(',');   // the place and who is standing in it
  if (T.town !== cfg.town) {
    T.town = cfg.town; T.walk = cfg.walk; T.kaiPos = { x: cfg.start[0], y: cfg.start[1] }; T.target = null; T.facing = Math.PI / 2;
    (T.followers || []).forEach((f, i) => { f.pos = { x: T.kaiPos.x + (i ? 105 : -105), y: Math.min(T.walk.nearY, T.kaiPos.y + 8) }; f.facing = Math.PI / 2; });
    const map = tex(cfg.bg); bg.material.map = map; bg.material.needsUpdate = true;
    const size = () => { const im = map.image; if (!im || !im.width) return; T.bgSized = true; const s = Math.max(W / im.width, H / im.height); bg.scale.set(im.width * s, im.height * s, 1); bg.position.set(W / 2, im.height * s / 2, -1000); };
    T.sizeBg = size; T.bgSized = false; size();
  }
  if (T.sig !== sig) {
    T.sig = sig;
    T.people.forEach(p => { scene.remove(p.mesh); scene.remove(p.shade); if (p.actor) scene.remove(p.actor.root); }); T.people = [];
    cfg.people.forEach(p => {
      const map2 = tex(p.file), mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: map2, transparent: true, alphaTest: 0.08 }));
      const shade = shadow.clone(), person = Object.assign({ mesh, shade, w: 60, h: 120 }, p);
      const fit = () => { const im = map2.image; if (!im || !im.width) return; person.sized = true; person.h = T.heightAt(p.y) * (p.rel || 0.95); person.w = person.h * im.width / im.height;
        mesh.scale.set(person.w * (p.flip ? -1 : 1), person.h, 1); mesh.position.set(p.x, H - p.y + person.h / 2, p.y);
        shade.position.set(p.x, H - p.y, p.y - 2); shade.scale.set(person.w * 0.42, person.h * 0.05, 1); };
      person.fit = fit; fit();
      const use = (a, walker) => { if (T.sig !== sig) return; person.actor = a; person.walker = walker; mesh.visible = false; scene.add(a.root); a.t = Math.random() * 6; };
      person.home = { x: p.x, y: p.y }; person.facing = Math.PI / 2; person.goal = null; person.wait = 3 + Math.random() * 8;
      if (p.model) loadActor(p.model.replace('.glb', '_stand.glb'), { rig: 'stand' }).then(a => use(a, true))     // a standing model that can walk
        .catch(() => loadActor(p.model).then(a => use(a, false)).catch(() => { /* no model yet: the painted figure stays */ }));
      scene.add(shade); scene.add(mesh); T.people.push(person);
    });
  }
  /* who walks: Kai, or the hero of a switch chapter (cfg.lead: the model files to try, in order; cfg.leadName: whose mouth moves) */
  const lead = (cfg.lead && cfg.lead.length ? cfg.lead : ['kai_walk']).filter(f => !T.noModel[f]), leadKey = lead.join('|') || 'kai_walk';
  if (T.leadKey !== leadKey) { if (T.kai) scene.remove(T.kai.root); T.kai = null; T.loading = false; T.leadKey = leadKey; }
  T.leadName = cfg.leadName || 'Kai';
  // the rest of the party walks behind Kai
  /* walkAs: { lyra: 'lyra_evo_walk' } a hero who has evolved walks with models/lyra_evo_walk.glb; until that model is made, with the hero's own */
  const want = cfg.party || [], as = cfg.walkAs || {}, fileOf = id => (as[id] && !T.noModel[as[id]] ? as[id] : id + '_walk');
  T.followers = (T.followers || []).filter(f => { if (want.includes(f.id) && f.file === fileOf(f.id)) return true; f.gone = true; if (f.actor) scene.remove(f.actor.root); scene.remove(f.shade); return false; });
  want.forEach((id, i) => {
    if (T.followers.some(f => f.id === id)) return;
    const f = { id, file: fileOf(id), actor: null, shade: shadow.clone(), pos: { x: T.kaiPos.x + (i ? 105 : -105), y: Math.min(T.walk.nearY, T.kaiPos.y + 8) }, facing: Math.PI / 2 };
    scene.add(f.shade); T.followers.push(f);
    const use = a => { if (f.gone) return; f.actor = a; a.t = i * 1.7; scene.add(a.root); }, own = () => { if (WALK.has(id)) loadActor('models/' + id + '_walk.glb', standOf(id + '_walk')).then(use).catch(() => { /* no model yet */ }); };
    if (f.file !== id + '_walk') loadActor('models/' + f.file + '.glb', standOf(f.file)).then(use).catch(() => { T.noModel[f.file] = true; f.file = id + '_walk'; own(); }); else own();
  });
  T.active = true; T.zoomTo = 1; T.cxTo = W / 2; T.cyTo = H / 2;
  if (!T.kai && !T.loading) {
    T.loading = true;
    const use = (a, forward) => { if (T.leadKey !== leadKey) return; T.kai = a; T.modelForward = forward; scene.add(a.root); placeKai(); };
    const standing = f => /_walk$/.test(f);                           // a file that is not a walk model is a battle model: it faces the side, and has no walking rig (the hero of a chapter whose walk model is not made yet)
    const tryAt = n => loadActor('models/' + (lead[n] || 'kai_walk') + '.glb', standing(lead[n] || 'kai_walk') ? standOf(lead[n] || 'kai_walk') : undefined).then(a => { T.leadRel = relOf(lead[n] || 'kai_walk'); use(a, standing(lead[n] || 'kai_walk') ? Math.PI / 2 : 0); })          // the standing model, which walks like a person
      .catch(() => { if (lead[n] && lead[n] !== 'kai_walk') T.noModel[lead[n]] = true; if (n + 1 < lead.length) tryAt(n + 1); else loadActor('models/kai.glb').then(a => { T.leadRel = 1; use(a, 0); }).catch(e => { console.warn('3D Kai did not load', e); }); });
    tryAt(0);
  }
  placeKai(); start(); return true;
};
T.remove = id => { const i = T.people.findIndex(p => p.id === id); if (i < 0) return; const p = T.people[i]; scene.remove(p.mesh); scene.remove(p.shade); if (p.actor) scene.remove(p.actor.root); T.people.splice(i, 1); };
T.setVisible = on => { if (canvas) canvas.style.display = on ? 'block' : 'none'; if (on) start(); else running = false; };
T.blur = on => { if (canvas) canvas.style.filter = on ? 'blur(2.5px) brightness(0.72)' : 'none'; };
T.leave = () => { T.active = false; T.target = null; };

/* who is standing at this point of the stage, if anyone (nearest to the viewer first) */
T.hit = (x, y) => T.people.filter(p => Math.abs(x - p.x) < p.w * 0.42 && y < p.y + 6 && y > p.y - p.h).sort((a, b) => Math.abs(x - a.x) / a.w - Math.abs(x - b.x) / b.w)[0] || null;   // when two people overlap, the one the click is nearer the middle of
T.walkTo = (x, y, done) => { const p = T.clampWalk(x, y); T.target = p; T.faceWant = null; T.onArrive = done || null; };
T.standBy = (person, done) => {                                      // walk up beside someone and turn to them
  person.goal = null; person.wait = 10;                              // they wait for him
  const side = person.x > T.kaiPos.x ? -1 : 1, gap = (person.w * 0.5 + T.heightAt(person.y) * 0.22);
  T.walkTo(person.x + side * gap, person.y + 6, () => { T.faceTo(person.x, person.y); if (done) done(); });
};
T.faceTo = (x, y) => { T.faceWant = Math.atan2((y - T.kaiPos.y) * 2.2, x - T.kaiPos.x); };
T.focus = (x, y, zoom) => { T.zoomTo = zoom; T.cxTo = x; T.cyTo = y; };
T.unfocus = () => { T.zoomTo = 1; T.cxTo = W / 2; T.cyTo = H / 2; };
T.say = on => { if (T.kai && !T.target) T.kai.play(on ? 'talk' : 'idle'); };
T.speaker = name => T.people.forEach(p => { if (p.actor) p.actor.play(name && p.speaker === name ? 'talk' : 'idle'); });   // whoever is speaking moves as they talk
T.with = id => { T.talkTo = id || null; };                            // the person Kai is talking to turns toward him

/* turn Kai toward an angle by the short way round, at most 'most' radians this frame; returns how far is still left */
function turnToward(want, most) {
  let d = want - T.facing; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI;
  const turn = Math.max(-most, Math.min(most, d)); T.facing += turn; return d - turn;
}
/* a townsperson with a standing model strolls near their spot, and stops to face Kai when he comes close or speaks to them */
function strollPerson(p, dt) {
  const k = T.kaiPos, far = (ax, ay, bx, by) => Math.hypot(ax - bx, (ay - by) * 2.2), inScene = typeof mode !== 'undefined' && mode === 'story';
  const withKai = T.talkTo === p.id || far(p.x, p.y, k.x, k.y) < 170;
  const turnTo = want => { let d = want - p.facing; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; p.facing += Math.max(-dt * 6, Math.min(dt * 6, d)); return d; };
  let moving = false;
  if (withKai || inScene) { p.goal = null; p.wait = Math.max(p.wait, 4); if (withKai) turnTo(Math.atan2((k.y - p.y) * 2.2, k.x - p.x)); else turnTo(Math.PI / 2); }
  else if (p.goal) {
    const dx = p.goal.x - p.x, dy = p.goal.y - p.y, d = Math.hypot(dx, dy * 2.2), step = T.heightAt(p.y) * 0.32 * dt;
    if (d <= step || far(p.goal.x, p.goal.y, k.x, k.y) < 90) { p.goal = null; p.wait = 6 + Math.random() * 8; }
    else if (Math.abs(turnTo(Math.atan2(dy * 2.2, dx))) < 0.7) { p.x += dx / d * step; p.y += dy / d * step; moving = true; }
  } else {
    turnTo(Math.PI / 2);                                             // standing: face the street
    p.wait -= dt;
    if (p.wait <= 0) {
      const g = T.clampWalk(p.home.x + (Math.random() - 0.5) * 120, p.home.y + (Math.random() - 0.5) * 30);
      const clear = far(g.x, g.y, k.x, k.y) > 110 && T.people.every(o => o === p || far(g.x, g.y, o.x, o.y) > 70) && (T.followers || []).every(f => far(g.x, g.y, f.pos.x, f.pos.y) > 80);
      if (clear) p.goal = g; else p.wait = 2;
    }
  }
  const h = T.heightAt(p.y) * (p.rel || 0.95), r = p.actor.root;
  p.h = h; r.scale.setScalar(h / 2); r.position.set(p.x, H - p.y, p.y); r.rotation.y = Math.PI / 2 - p.facing;
  p.shade.position.set(p.x, H - p.y, p.y - 2); p.shade.scale.set(h * 0.2, h * 0.05, 1);
  if (moving) p.actor.play('walk'); else if (p.actor.move === 'walk') p.actor.play('idle');
  p.actor.update(dt);
}
function frame() {
  if (!running) return;
  const dt = Math.min(0.05, clock.getDelta());
  if (T.target) {
    const p = T.kaiPos, dx = T.target.x - p.x, dy = T.target.y - p.y, far = Math.hypot(dx, dy * 2.2), step = T.heightAt(p.y) * (T.kai && T.kai.kind === 'stand' ? 0.5 : 0.95) * dt;
    if (far <= step) { p.x = T.target.x; p.y = T.target.y; T.target = null; if (T.kai) T.kai.play('idle'); const f = T.onArrive; T.onArrive = null; placeKai(); if (f) f(); }
    else {
      const want = Math.atan2(dy * 2.2, dx), off = turnToward(want, dt * 9);        // first turn to face the way, like a person
      if (Math.abs(off) < 0.7) { p.x += dx / far * step; p.y += dy / far * step; if (T.kai) T.kai.play('walk'); }
      else if (T.kai) T.kai.play('idle');
    }
  }
  if (!T.target && T.faceWant != null) { if (Math.abs(turnToward(T.faceWant, dt * 9)) < 0.01) T.faceWant = null; }   // turning to the person he is talking to
  if (!T.bgSized && T.sizeBg) T.sizeBg();                           // the town picture arrived late: size it now
  if (T.kai) T.kai.update(dt);
  (T.followers || []).forEach((f, i) => {                              // each one keeps a few steps behind the one in front
    const lead = i ? T.followers[i - 1].pos : T.kaiPos, h = T.heightAt(f.pos.y), dx = lead.x - f.pos.x, dy = lead.y - f.pos.y, far = Math.hypot(dx, dy * 2.2), gap = h * 0.42;
    let moving = false;
    if (far > gap * 1.15) {
      const want = Math.atan2(dy * 2.2, dx); let d = want - f.facing; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI;
      f.facing += Math.max(-dt * 9, Math.min(dt * 9, d));
      if (Math.abs(d) < 0.9) { const step = Math.min(far - gap, h * 0.5 * dt * (far > gap * 2.2 ? 1.5 : 1)); f.pos.x += dx / far * step; f.pos.y += dy / far * step; moving = true; }
    }
    f.shade.position.set(f.pos.x, H - f.pos.y, f.pos.y - 2); f.shade.scale.set(h * 0.2, h * 0.055, 1); f.shade.visible = !!f.actor;   // no model yet (a new hero): no shadow walking by itself
    if (f.actor) { const r = f.actor.root; r.scale.setScalar(h / 2 * relOf(f.file)); r.position.set(f.pos.x, H - f.pos.y, f.pos.y); r.rotation.y = Math.PI / 2 - f.facing; f.actor.play(moving ? 'walk' : 'idle'); f.actor.update(dt); }
  });
  T.people.forEach(p => {
    if (!p.sized) p.fit();                                           // a picture that arrived late is sized now
    if (p.actor && p.walker) { strollPerson(p, dt); return; }
    if (p.actor) { const r = p.actor.root, near = Math.hypot(T.kaiPos.x - p.x, (T.kaiPos.y - p.y) * 2.2) < 190,       // people look at Kai when he comes close
        turn = T.talkTo === p.id ? Math.max(-0.7, Math.min(0.7, (T.kaiPos.x - p.x) / 160)) : near ? Math.max(-0.45, Math.min(0.45, (T.kaiPos.x - p.x) / 220)) : 0;
      r.scale.setScalar(p.h / 2); r.position.set(p.x, H - p.y, p.y); r.rotation.y += (turn - r.rotation.y) * 0.08; p.actor.update(dt); }
  });
  placeKai();
  const k = 1 - Math.pow(0.002, dt);                                   // the camera eases toward where it should look
  T.zoom += (T.zoomTo - T.zoom) * k; T.cx += (T.cxTo - T.cx) * k; T.cy += (T.cyTo - T.cy) * k;
  const halfW = W / 2 / T.zoom, halfH = H / 2 / T.zoom;
  camera.zoom = T.zoom; camera.position.x = clamp(T.cx, halfW, W - halfW); camera.position.y = clamp(H - T.cy, halfH, H - halfH); camera.updateProjectionMatrix();
  renderer.render(scene, camera);
  requestAnimationFrame(frame);
}
function start() { if (running) return; running = true; clock.getDelta(); requestAnimationFrame(frame); }

try { init(); } catch (e) { console.warn('3D is not available, the town menu will be used instead', e); }
window.Town3D = T;
