/* Eclipse Saga: the 3D layer for battles. It draws the battlefield picture and a 3D model for every fighter that has
   one, underneath the game's own 2D layer (beams, numbers, menus). The battle engine (js/battle.js) stays in charge:
   every frame it tells this layer where each fighter is and what is happening to it, and this layer answers with the
   fighters it is drawing, so the painted figure is used for any fighter whose model is missing.
   Models: models/<name>.glb, made from the same paintings (tools/run_3d.ps1). Heroes get a skeleton and swing when they
   attack; fiends and the dragon are moved whole: they breathe, turn, hover, flinch and fall.
   Positions are in stage pixels (960 x 540, y down), as in js/town3d.js. */
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { loadActor, loadCreature } from './actor3d.js';
import { RIGS } from './rigs3d.js';

const W = 960, H = 540;
const B3D = { ok: false, on: false, tok: -1 };
let renderer, scene, camera, bg, canvas, clock, shadowProto, bgFile = '';
const recs = new Map(), missing = {}, shapes = {}, drawn = new Set();
const loader = new THREE.TextureLoader(), textures = {};
const tex = file => textures[file] || (textures[file] = loader.load(file, t => { t.colorSpace = THREE.SRGBColorSpace; }));
const FILES = { kai2: 'kai2_b', kai_awake: 'kai_awake_b', kai_final: 'kai_final_b', lyra: 'lyra_b', ren: 'ren_b', suri: 'suri_b', vega_hero: 'vega_b',
  lyra_evo: 'lyra_evo_b', ren_evo: 'ren_evo_b', suri_evo: 'suri_evo_b', vega_evo: 'vega_evo_b', tavi_evo: 'tavi_evo_b', wick_evo: 'wick_evo_b' };   // the evolved heroes (the hero stories): until a model is made, the evolved painting is shown   // heroes fight with models made for battle: the weapon is held clear of the body, so the arm can swing
const SCALE = { kai2_b: 1.22, kai_awake_b: 1.22, kai_final_b: 1.22, lyra_b: 1.05, ren_b: 1.33, suri_b: 1.06, vega_b: 1.18,
  /* Book Three: a model is sized by its height, and these came out wider or narrower for their height than their paintings (the shape lies flatter, or a tail is shorter): the number keeps the creature about as large on the screen as its painting (the same area) */
  wi_crab: 0.89, wi_ray: 0.85, mf_mite: 1.12, mf_wisp: 0.9, gt_burrower: 0.83, gt_wickice: 0.87, mr_lizard: 0.92, ng_wisp: 0.89 };   // the evolved heroes need none: their height in ART is the height of the battle pose itself   // a raised weapon makes the model taller: keep the body the size it was
const FLAT = {};                                                         // models that came out wrong, as { name: true }: the painting is shown instead, and the file is not asked for.
const RIG_AS = { lyra_evo_b: 'lyra_b', ren_evo_b: 'ren_b', suri_evo_b: 'suri_b', vega_evo_b: 'vega_b', tavi_evo_b: 'tavi', wick_evo_b: 'wick' };   // an evolved hero moves by the hero's own rig until a tuned one is added to js/rigs3d.js under the model's own name
const LIFT = { harpy: 0.42, shade: 0.18, vega: 0.14 };                    // models that came out darker than their paintings are lit a little from within                                         // a picture whose model has another name

function init() {
  const stage = document.getElementById('stage');
  canvas = document.createElement('canvas'); canvas.id = 'gl2';
  canvas.style.cssText = 'position:absolute;left:0;top:0;width:960px;height:540px;display:none';
  stage.insertBefore(canvas, stage.firstChild);
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1)); renderer.setSize(W, H, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  scene = new THREE.Scene();
  camera = new THREE.OrthographicCamera(-W / 2, W / 2, H / 2, -H / 2, 1, 6000); camera.position.set(W / 2, H / 2, 3000);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x6a5a48, 2.5));
  const sun = new THREE.DirectionalLight(0xfff2d8, 1.5); sun.position.set(-300, 600, 800); scene.add(sun);
  bg = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: 0xffffff })); bg.position.z = -1000; scene.add(bg);
  shadowProto = new THREE.Mesh(new THREE.CircleGeometry(1, 32), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.32, depthWrite: false }));
  clock = new THREE.Clock();
  B3D.ok = true;
}

/* a fiend's shape, loaded once and shared by every fiend of that kind: 2 units tall, feet on the ground */
function shapeOf(file) {
  return shapes[file] || (shapes[file] = new Promise((resolve, reject) => new GLTFLoader().load('models/' + file + '.glb', g => {
    let source = null; g.scene.updateMatrixWorld(true); g.scene.traverse(o => { if (o.isMesh && !source) source = o; });
    if (!source) return reject(new Error('no mesh'));
    const geo = source.geometry.clone(); geo.applyMatrix4(source.matrixWorld); geo.computeBoundingBox();
    const b = geo.boundingBox, k = 2 / (b.max.y - b.min.y);
    geo.translate(-(b.min.x + b.max.x) / 2, -b.min.y, -(b.min.z + b.max.z) / 2); geo.scale(k, k, k);
    resolve({ geo, material: source.material });
  }, undefined, reject)));
}
function drop(rec) { if (rec.root) scene.remove(rec.root); if (rec.shade) scene.remove(rec.shade); rec.gone = true; }
function make(item) {
  const file = FILES[item.key] || item.key, rec = { key: item.key, state: 'loading', root: null, actor: null, mat: null, shade: null, fall: 0, phase: Math.random() * 6, dash: null, turn: 0, wasHit: false };
  const ready = (root, mat, actor) => {
    if (rec.gone) return;
    rec.root = root; rec.mat = mat; rec.actor = actor || null; rec.state = 'ready'; rec.shade = shadowProto.clone(); rec.shade.material = shadowProto.material.clone();
    mat.emissive = mat.emissive || new THREE.Color(0); mat.emissiveMap = mat.map || null; mat.needsUpdate = true; rec.lift = LIFT[file] || 0; rec.scale = SCALE[file] || 1; scene.add(root); scene.add(rec.shade);
  };
  const fail = () => { missing[item.key] = true; rec.state = 'none'; }, rig = RIGS[file] || RIGS[RIG_AS[file]];
  if (FLAT[file]) { fail(); return rec; }
  if (item.hero && rig) loadCreature('models/' + file + '.glb', rig).then(a => ready(a.root, a.mesh.material, a)).catch(fail);   // a hero whose weapon arm is rigged
  else if (item.hero) loadActor('models/' + file + '.glb').then(a => ready(a.root, a.mesh.material, a)).catch(fail);
  else if (rig) loadCreature('models/' + file + '.glb', rig).then(a => ready(a.root, a.mesh.material, a)).catch(fail);   // a creature whose limbs move
  else shapeOf(file).then(s => { const m = s.material.clone(), mesh = new THREE.Mesh(s.geo, m), root = new THREE.Group(); mesh.frustumCulled = false; root.add(mesh); ready(root, m); }).catch(fail);
  return rec;
}

/* a battle starts: show the battlefield picture (art/<file>.png) */
B3D.begin = (file, tok) => {
  if (!B3D.ok) return;
  recs.forEach(drop); recs.clear(); B3D.on = true; B3D.tok = tok; canvas.style.display = 'block'; clock.getDelta();
  bgFile = file; const map = tex('art/' + file + '.png'); bg.material.map = map; bg.material.needsUpdate = true; B3D.bgSized = false;
};
B3D.end = () => { if (!B3D.on) return; B3D.on = false; canvas.style.display = 'none'; canvas.style.transform = ''; recs.forEach(drop); recs.clear(); };

const tmp = new THREE.Color();
/* one frame. list: one entry for each fighter { u, key, x, y, lean, moving, h, dead, hit, hero, ally, tint, hover, busy, act, glow }.
   dark: 0 to 1, how far the field is dimmed for a big move. sx, sy: screen shake. Returns the fighters drawn here. */
B3D.frame = (list, dark, sx, sy) => {
  drawn.clear(); if (!B3D.on) return drawn;
  const dt = Math.min(0.05, clock.getDelta()), time = clock.elapsedTime;
  if (!B3D.bgSized) { const im = bg.material.map && bg.material.map.image; if (im && im.width) { B3D.bgSized = true; const s = Math.max(W / im.width, H / im.height); bg.scale.set(im.width * s, im.height * s, 1); bg.position.set(W / 2, im.height * s / 2, -1000); } }
  bg.material.color.setRGB(1 - 0.62 * dark, 1 - 0.6 * dark, 1 - 0.42 * dark);
  const seen = new Set();
  list.forEach(it => {
    seen.add(it.u); if (missing[it.key]) return;
    let rec = recs.get(it.u);
    if (rec && rec.key !== it.key) { drop(rec); rec = null; }           // Kai changed form: another model
    if (!rec) { rec = make(it); recs.set(it.u, rec); }
    if (rec.state !== 'ready') return;
    drawn.add(it.u);
    const dir = it.hero || it.ally ? 1 : -1, r = rec.root, s = it.h / 2 * (rec.scale || 1);
    rec.fall += ((it.dead ? 1 : 0) - rec.fall) * Math.min(1, dt * 5);
    rec.turn += ((it.moving ? 0.45 : 0) - rec.turn) * Math.min(1, dt * 10);
    const breathe = it.dead || it.moving ? 0 : Math.sin(time * 2 + rec.phase) * 0.012, hover = it.hover ? (Math.sin(time * 1.7 + rec.phase) * 0.035 + 0.04) * it.h * (1 - rec.fall) : 0;
    r.scale.set(s * (it.ally ? -1 : 1), s * (1 + (rec.actor ? 0 : breathe)), s);
    r.position.set(it.x, H - it.y + hover, it.y * 5);                 // five times further apart in depth than on the screen, so a deep model (a lizard, a beetle) does not poke through its neighbour
    r.rotation.y = (it.dead ? 0 : Math.sin(time * 0.7 + rec.phase) * 0.09) + dir * rec.turn * (it.ally ? -1 : 1);
    r.rotation.z = -it.lean * 1.1 + (it.hit ? dir * 0.1 : 0) + rec.fall * dir * 1.42;
    if (rec.actor) {
      const acts = it.act || it.u.dash || (it.busy ? 1 : null);       // a finishing move made on the spot (act counts its swings: each new number is a new swing), an attack with a run-up, or a fiend's move
      if (acts && rec.dash !== acts && !it.dead) rec.actor.play('attack'); rec.dash = acts;
      if (it.hit && !rec.wasHit && rec.actor.kind === 'creature' && rec.actor.move !== 'attack') rec.actor.play('hit'); rec.wasHit = it.hit;
      if (!it.dead) rec.actor.update(dt);
    }
    const m = rec.mat, shadeK = 1 - 0.55 * rec.fall;
    if (it.tint) { tmp.set(it.tint); m.color.setRGB((0.45 + 0.55 * tmp.r) * shadeK, (0.45 + 0.55 * tmp.g) * shadeK, (0.45 + 0.55 * tmp.b) * shadeK); } else m.color.setScalar(shadeK);
    if (it.hit) m.emissive.set(it.hero ? 0x8a1010 : 0x6a6a6a);
    else if (it.glow && !it.dead) { tmp.set(it.glow); m.emissive.copy(tmp).multiplyScalar((it.hero ? 0.3 : 0.14) + Math.sin(time * 9) * 0.07); }   // a fiend that is charging, or a hero who shines in a finishing move
    else m.emissive.setScalar(rec.lift * shadeK);
    rec.shade.position.set(it.x, H - it.y, it.y - 700); rec.shade.scale.set(it.h * (it.hero ? 0.26 : 0.38), it.h * 0.05, 1); rec.shade.material.opacity = 0.32 * (1 - 0.5 * rec.fall);
  });
  recs.forEach((rec, u) => { if (!seen.has(u)) { drop(rec); recs.delete(u); } });
  canvas.style.transform = sx || sy ? 'translate(' + sx + 'px,' + sy + 'px)' : '';
  renderer.render(scene, camera);
  return drawn;
};

try { init(); } catch (e) { console.warn('3D is not available: battles use the paintings', e); }
window.Battle3D = B3D;
