/* Eclipse Saga: story scenes played like film.
   Every story line is a shot. A line with a speaker is a close-up of that speaker; a line without one is a wide shot.
   A line may also carry stage directions:
     bg:   'ironhold'                      change the place (cross-fade)
     cam:  [x, y, zoom, ms]                move the camera to look at this point of the picture
     cast: [{ k, x, y, h, flip, from, dark }]   who stands in the wide shot; from: 'left' | 'right' | 'rise' | 'fade'
     fx:   'shake' | 'flash' | 'night' | 'day' | 'eclipse' | 'blade' | 'glow'   (one, or a list)
     snd:  a sound name from audio.js
     clip: 'kai_awake'                     play video/kai_awake.webm as the picture from here on ('' to stop)
     art:  { Kai: 'kai_awake' }            show a speaker with another picture from here on */
const CINE_TOP = 40, CINE_BOTTOM = 96, TYPE_SPEED = 55;
let cine = null;

/* spoken lines: sound/voice/<scene>_<line>.ogg, for the scenes listed in VOICED (data.js) */
const voice = new Audio();
function voiceStop() { try { voice.pause(); } catch (e) { /* nothing playing */ } }
/* living pictures: short looping clips made from the paintings (tools/video_clip.py) */
const clips = {};
function clipGet(name) {
  if (!clips[name]) {
    const v = clips[name] = document.createElement('video'), url = 'video/' + name + '.webm';
    v.muted = true; v.loop = true; v.playsInline = true;
    fetch(url).then(r => r.ok ? r.arrayBuffer() : Promise.reject()).then(b => { v.src = URL.createObjectURL(new Blob([b], { type: 'video/webm' })); if (cine && cine.clip === name) v.play().catch(() => {}); })
      .catch(() => { v.src = url; });
  }
  return clips[name];
}
function clipStop() { Object.keys(clips).forEach(k => { try { clips[k].pause(); } catch (e) { /* not started */ } }); }
function voicePlay(id, i, file) {
  voiceStop(); if (!soundOn || (!file && (!id || !(VOICED.includes(id) || stVoicedScene(id))))) return;
  voice.src = 'sound/voice/' + (file || id + '_' + i) + '.ogg'; voice.volume = 1; voice.play().catch(() => {});
}
function cineNew(bg) {
  return { t0: now(), bg, oldBg: null, bgT: -9999, cam: { x: 480, y: 270, z: 1.05 }, from: { x: 480, y: 270, z: 1.05 }, to: { x: 480, y: 270, z: 1.05 }, camT: now(), camDur: 1,
    cast: [], close: null, oldClose: null, night: 0, nightTo: 0, eclipse: null, fx: [], shake: -9999, lineT: now(), shown: -1, text: '', art: {} };
}
function camTo(x, y, z, ms) { const c = cine; c.from = { x: c.cam.x, y: c.cam.y, z: c.cam.z }; c.to = { x, y, z }; c.camT = now(); c.camDur = ms || 1600; }
function cineFx(name) {
  const c = cine, t = now();
  if (name === 'shake') c.shake = t;
  else if (name === 'night') c.nightTo = 0.62;
  else if (name === 'day') { c.nightTo = 0; c.eclipse = null; }
  else if (name === 'eclipse') { c.eclipse = t; c.nightTo = 0.34; }
  else c.fx.push({ name, t0: t });
}

function showLine() {
  const l = story.lines[story.i], t = now(), d = $('dlg');
  if (!story.cine) { cine = cineNew(screenBg); story.cine = true; story.lines.forEach(x => { if (x.clip) clipGet(x.clip); }); }
  const c = cine;
  if (l.bg && l.bg !== c.bg) { c.oldBg = c.bg; c.bg = l.bg; c.bgT = t; screenBg = l.bg; }
  if (l.art) Object.assign(c.art, l.art);
  if (l.clip !== undefined) { clipStop(); c.clip = l.clip || null; c.clipT = t; if (c.clip) { const v = clipGet(c.clip); try { v.currentTime = 0; } catch (e) { /* not loaded yet */ } v.play().catch(() => {}); } }
  if (l.cast) {
    const old = c.cast;
    c.cast = l.cast.map(a => { const was = old.find(o => o.k === a.k && !o.out); return Object.assign({ t0: was ? was.t0 : t, x0: was ? was.x : null }, a); })
      .concat(old.filter(o => !o.out && !l.cast.some(a => a.k === o.k)).map(o => Object.assign(o, { out: t })));
  }
  const key = c.art[l.w] ? evoClose(c.art[l.w]) : evoFace(l.w, PORTRAITS[l.w]);   // an evolved hero speaks with the new face; a picture that is missing: the hero's own
  c.oldClose = c.close && (!key || c.close.key !== key) ? Object.assign(c.close, { out: t }) : c.oldClose;
  if (key) { if (!c.close || c.close.key !== key) c.close = { key, left: !!HEROES[PORTRAITS[l.w]], t0: t }; } else c.close = null;
  if (l.cam) camTo(l.cam[0], l.cam[1], l.cam[2], l.cam[3]);
  else if (key) camTo(c.close.left ? 560 : 400, 280, 1.2, 1400);
  else camTo(480, 270, 1.06, 2200);
  [].concat(l.fx || []).forEach(cineFx);
  if (l.snd) sound(l.snd, {});
  voicePlay(story.id, story.i, l.v);
  c.lineT = t; c.shown = -1; c.text = l.t;
  d.className = 'win cine' + (l.w ? '' : ' tale') + (l.pick ? ' ask' : ''); d.style.display = 'flex';
  d.innerHTML = '<div class="words">' + (l.w ? '<b>' + esc(l.w) + '</b>' : '') + '<p></p>' +
    (l.pick ? '<div class="picks">' + l.pick.map((p, k) => '<button data-k="' + k + '" onclick="storyPick(this.dataset.k)">&#9656; ' + esc(p.t) + '</button>').join('') + '</div>' : '') +
    '</div>' + (l.pick ? '' : '<small>Click, or press Space &#9654;</small>');
  if (typeof Town3D !== 'undefined' && Town3D.ok) { Town3D.blur(!!key && !!story.over3d); Town3D.say(l.w === (Town3D.leadName || 'Kai')); Town3D.speaker(l.w); }
}
function cineTyped() { return Math.floor((now() - cine.lineT) / 1000 * TYPE_SPEED); }
function storyNext() {
  if (mode !== 'story' || !story) return;
  if (cine && cineTyped() < cine.text.length) { cine.lineT = -1e9; return; }   // first click shows the whole line
  if (story.lines[story.i].pick) return;                                      // a reply must be picked
  sound('click'); story.i++;
  if (story.i >= story.lines.length) storySkip(); else showLine();
}

/* the player picks one of the replies offered by the line on screen */
function storyPick(k) {
  if (mode !== 'story' || !story) return; const p = (story.lines[story.i].pick || [])[Number(k)]; if (!p) return;
  sound('click'); story = null; $('dlg').style.display = 'none'; voiceStop(); clipStop(); p.go();
}

/* ---------- drawing ---------- */
function cineBg(file, alpha) {
  const img = pic(BACKGROUNDS[file] || 'bg_ruins'); if (!img) return;
  const s = Math.max(960 / img.width, 540 / img.height), w = img.width * s, h = img.height * s;
  ctx.globalAlpha = alpha; ctx.drawImage(img, (960 - w) / 2, 540 - h, w, h); ctx.globalAlpha = 1;
}
function cineActor(a, t, far) {
  const key = evoHave(a.k), img = artPic(key); if (!img) return;
  const art = ART[key], h = a.h || art.h * 1.15, w = img.width * h / img.height, age = t - a.t0, k = ease(Math.min(1, age / 900));
  let x = a.x, y = a.y || 470, alpha = 1;
  if (a.x0 != null) x = a.x0 + (a.x - a.x0) * k;
  else if (a.from === 'left') x = -120 + (a.x + 120) * k;
  else if (a.from === 'right') x = 1080 + (a.x - 1080) * k;
  else if (a.from === 'rise') y += (1 - k) * 170;
  else alpha = k;
  if (a.out) alpha *= Math.max(0, 1 - (t - a.out) / 500);
  if (alpha <= 0) return;
  const walking = k < 1 && (a.from === 'left' || a.from === 'right' || a.x0 != null);
  y -= walking ? Math.abs(Math.sin(age / 95)) * 6 : art.hover ? 14 + Math.sin(t / 420 + a.x) * 6 : 0;
  const breathe = 1 + Math.sin(t / 900 + a.x) * 0.006;
  ctx.save(); ctx.globalAlpha = alpha;
  if (!art.hover) { ctx.fillStyle = 'rgba(0,0,0,.32)'; ctx.beginPath(); ctx.ellipse(x, (a.y || 470) + 2, w * 0.34, 8, 0, 0, 7); ctx.fill(); }
  if (a.dark || far) ctx.filter = a.dark ? 'brightness(0.22) saturate(0.6)' : 'brightness(0.55)';
  ctx.translate(x, y); ctx.scale(a.flip ? -1 : 1, breathe); ctx.drawImage(img, -w / 2, -h, w, h); ctx.restore();
}
function cineClose(cl, t) {
  const img = artPic(cl.key); if (!img) return;
  const f = ART[cl.key].face, bust = cl.key === 'elder' || cl.key === 'merchant';
  const s = (bust ? 165 : 132) / (f[2] * img.width), w = img.width * s, h = img.height * s;
  const inK = ease(Math.min(1, (t - cl.t0) / 320)), outK = cl.out ? Math.max(0, 1 - (t - cl.out) / 220) : 1, dir = cl.left ? -1 : 1;
  const cx = (cl.left ? 250 : 710) + dir * (1 - inK) * 60, cy = (bust ? 250 : 200) + Math.sin(t / 1100) * 2;
  ctx.save(); ctx.globalAlpha = inK * outK; ctx.shadowColor = 'rgba(0,0,0,.55)'; ctx.shadowBlur = 24;
  ctx.drawImage(img, cx - f[0] * w, cy - f[1] * h, w, h); ctx.restore();
}
function drawStory(t) {
  const c = cine; if (!c) return;
  const k = ease(Math.min(1, (t - c.camT) / c.camDur)), drift = Math.sin(t / 5200) * 6;
  c.cam.z = c.from.z + (c.to.z - c.from.z) * k;
  c.cam.x = Math.min(960 - 480 / c.cam.z, Math.max(480 / c.cam.z, c.from.x + (c.to.x - c.from.x) * k + drift));
  c.cam.y = Math.min(540 - 270 / c.cam.z, Math.max(270 / c.cam.z, c.from.y + (c.to.y - c.from.y) * k));
  c.night += (c.nightTo - c.night) * 0.03;
  const sh = t - c.shake < 700 ? (1 - (t - c.shake) / 700) * 9 : 0, far = !!c.close;
  const over = !!(story && story.over3d);                             // the 3D town is underneath: draw only the film layer
  if (over) ctx.clearRect(0, 0, 960, 540); else { ctx.fillStyle = '#000'; ctx.fillRect(0, 0, 960, 540); }
  if (!over) {
  ctx.save();
  ctx.translate(480 + rnd(-sh, sh), 270 + rnd(-sh, sh)); ctx.scale(c.cam.z, c.cam.z); ctx.translate(-c.cam.x, -c.cam.y);
  if (far) ctx.filter = 'blur(3px) brightness(0.7)';
  const fade = Math.min(1, (t - c.bgT) / 900);
  if (c.oldBg && fade < 1) cineBg(c.oldBg, 1);
  cineBg(c.bg, fade);
  const film = c.clip && clips[c.clip] && clips[c.clip].readyState >= 2 ? clips[c.clip] : null;
  if (film) {
    const s = Math.max(960 / film.videoWidth, 540 / film.videoHeight), w = film.videoWidth * s, h = film.videoHeight * s;
    ctx.globalAlpha = Math.min(1, (t - c.clipT) / 600); ctx.drawImage(film, (960 - w) / 2, 540 - h, w, h); ctx.globalAlpha = 1;
  }
  ctx.filter = 'none';
  if (c.eclipse) {                                   // the sun being eaten
    const e = Math.min(1, (t - c.eclipse) / 5200), sx = 700, sy = 96;
    const g = ctx.createRadialGradient(sx, sy, 8, sx, sy, 120); g.addColorStop(0, 'rgba(255,240,170,.95)'); g.addColorStop(0.3, 'rgba(255,200,90,.5)'); g.addColorStop(1, 'rgba(255,170,60,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(sx, sy, 120, 0, 7); ctx.fill();
    ctx.fillStyle = '#fff2c0'; ctx.beginPath(); ctx.arc(sx, sy, 30, 0, 7); ctx.fill();
    ctx.fillStyle = '#06030f'; ctx.beginPath(); ctx.arc(sx + 64 - e * 58, sy - 10 + e * 9, 30, 0, 7); ctx.fill();
  }
  if (c.night > 0.01) { ctx.fillStyle = 'rgba(6,10,52,' + c.night + ')'; ctx.fillRect(-40, -40, 1040, 620); }
  c.cast = c.cast.filter(a => !a.out || t - a.out < 500);
  c.cast.filter(a => !c.close || a.k !== c.close.key).sort((p, q) => (p.y || 470) - (q.y || 470)).forEach(a => cineActor(a, t, far));
  ctx.restore();
  }
  c.fx = c.fx.filter(f => t - f.t0 < 2600);
  c.fx.forEach(f => {
    const p = (t - f.t0) / 1000;
    if (f.name === 'flash' && p < 0.5) { ctx.fillStyle = 'rgba(255,255,255,' + (1 - p * 2) * 0.9 + ')'; ctx.fillRect(0, 0, 960, 540); }
    if (f.name === 'blade' || f.name === 'glow') {
      const col = f.name === 'blade' ? '120,200,255' : '255,225,110', a = Math.max(0, Math.min(1, p * 3) * (1 - p / 2.6));
      const g = ctx.createRadialGradient(480, 250, 4, 480, 250, 300); g.addColorStop(0, 'rgba(255,255,255,' + a + ')'); g.addColorStop(0.25, 'rgba(' + col + ',' + a * 0.7 + ')'); g.addColorStop(1, 'rgba(' + col + ',0)');
      ctx.fillStyle = g; ctx.fillRect(0, 0, 960, 540);
      ctx.save(); ctx.translate(480, 250); ctx.globalAlpha = a;
      for (let i = 0; i < 12; i++) { ctx.rotate(Math.PI / 6); ctx.fillStyle = 'rgba(255,255,255,.75)'; ctx.fillRect(-1.5, 30 + p * 40, 3, 90 + (i % 3) * 50); }
      if (f.name === 'blade') { ctx.rotate(-Math.PI / 5); ctx.fillStyle = '#eaf8ff'; ctx.shadowColor = '#58c8ff'; ctx.shadowBlur = 30; ctx.beginPath(); ctx.moveTo(0, -120); ctx.lineTo(9, 60); ctx.lineTo(-9, 60); ctx.closePath(); ctx.fill(); ctx.fillStyle = '#e8c060'; ctx.fillRect(-26, 60, 52, 8); ctx.fillRect(-5, 68, 10, 40); }
      ctx.restore();
    }
  });
  if (c.oldClose) { if (t - c.oldClose.out > 220) c.oldClose = null; else cineClose(c.oldClose, t); }
  if (c.close) cineClose(c.close, t);
  const bar = ease(Math.min(1, (t - c.t0) / 500));                       // film bars
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, 960, CINE_TOP * bar); ctx.fillRect(0, 540 - CINE_BOTTOM * bar, 960, CINE_BOTTOM * bar);
  const n = Math.min(c.text.length, cineTyped());
  if (n !== c.shown) { c.shown = n; const p = $('dlg').querySelector('p'); if (p) p.textContent = c.text.slice(0, n); }
}

/* ---------- theatre: watch any story scene from the title screen ---------- */
const SCENE_TITLES = { intro: 'The Eclipse begins', meetLyra: 'Lyra', preDrake: 'Before the Armoured Drake', postDrake: 'The Water Shrine', form1: 'Evolution: Tide and Leaf',
  meetRen: 'Ren', preWarden: 'Before the Forest Warden', postWarden: 'The Wood Shrine', form2: 'Evolution: Stone Tide', ironhold: 'Ironhold', preVega: 'Before Vega',
  postVega: 'Vega falls', form3: 'Evolution: Golden Awakening', preTower: 'The last shrine', form4: 'Evolution: Five-Element Ascended', preLord: 'The Eclipse Lord', ending: 'The ending' };
/* A scene with a question in the middle is kept in pieces (the part before the question, the part after a right answer, the
   short part after a wrong one). The list shows it as ONE scene: SCENE_NEXT names the piece played straight after it (the
   right answer), and the pieces in SCENE_PIECES are not listed by themselves. The hero stories fill both in. */
const SCENE_NEXT = {}, SCENE_PIECES = [];
const sceneParts = id => [id].concat(SCENE_NEXT[id] && SCENES[SCENE_NEXT[id]] ? [SCENE_NEXT[id]] : []);
function showTheatre() {
  let h = '<h2>Story scenes</h2><p class="small">Watch any story scene, with its voices. Scenes later in the list give away the story. Nothing here changes your saved game.</p><table class="list">', land = null;
  Object.keys(SCENES).filter(id => !SCENE_PIECES.includes(id)).forEach((id, i) => {
    const l = typeof LANDS !== 'undefined' ? LANDS.find(x => id.indexOf(x.id + '_') === 0) : null, lines = [].concat(...sceneParts(id).map(k => SCENES[k].lines));
    if (l && l !== land) { land = l; h += '<tr><td colspan="3"><h3>' + esc(CHAPTERS[l.chapter]) + '</h3></td></tr>'; }      // the scenes of each land under its own heading, in story order
    if (!l && land !== 'stories' && typeof STORIES !== 'undefined' && Object.keys(STORIES).some(k => id.indexOf(k + '_') === 0)) { land = 'stories'; h += '<tr><td colspan="3"><h3>Hero stories</h3></td></tr>'; }   // the heroes' own chapters
    h += '<tr><td>' + (i + 1) + '</td><td><b>' + esc(SCENE_TITLES[id] || id) + '</b><br><small>' + lines.length + ' lines' + (lines.some(x => x.clip) ? ' &middot; has a living clip' : '') + '</small></td>' +
      '<td class="btns"><button data-id="' + id + '" onclick="watchScene(this.dataset.id)">Watch</button></td></tr>';
  });
  openModal(h + '</table>');
}
function watchScene(id) {
  if (!SCENES[id] || SCENE_PIECES.includes(id)) return; unlock();
  const back = () => { showTitle(); showTheatre(); }, parts = sceneParts(id), play = n => playScene(parts[n], n + 1 < parts.length ? () => play(n + 1) : back);
  play(0);
}
