/* Eclipse Saga: a painted map for each chapter, with the island map as the overview.
   Every place of the story has a spot on its region map (RPOS). Each region also has three side places (SIDE):
   a chest, a fight with a reward, or someone who asks a question for a prize. Each can be done once.
   The lines of a side place are spoken: tools/export_lines.js reads sideLines() to make the voice files. */
const REGIONS = {
  1: { map: 'map_coast', name: 'The Sunken Coast' }, 2: { map: 'map_forest', name: 'The Ember Forest' },
  3: { map: 'map_peaks', name: 'The Iron Peaks' }, 4: { map: 'map_tower', name: 'The Black Causeway' }
};
/* where each place of the story is on its region map (stage pixels) */
const RPOS = { tidewatch: [478, 420], coast: [500, 215], ruins: [500, 118], emberwood: [236, 448], heartwood: [493, 292],
  ironhold: [164, 398], pass: [566, 296], summit: [664, 112], causeway: [157, 262], tower: [789, 240] };
const SIDE = {
  cove: { region: 1, name: 'Wreck Cove', pos: [129, 290], kind: 'chest', needs: 'coast', bg: 'ruins',
    intro: ['West of the beach, an old ship lay broken on the rocks, its hull open to the tide.', 'In the captain\'s cabin, under a fallen beam, Kai found a sea chest that the water had not reached.'],
    reward: { gil: 150, mats: { shell: 2 }, items: { potion: 2 } } },
  pools: { region: 1, name: 'Tide Pools', pos: [455, 306], kind: 'fight', needs: 'coast', bg: 'ruins', foes: ['crawler', 'crawler', 'imp'],
    intro: ['The tide pools were full of bright shells, and of the things that wear them.'],
    after: ['When the last crawler sank back under the water, the pools were still, and the shells were there for the taking.'],
    reward: { mats: { shell: 3 }, items: { ether: 1 } } },
  cliff: { region: 1, name: 'Watcher\'s Cliff', pos: [716, 340], kind: 'quiz', needs: 'coast', bg: 'ruins', who: 'Hermit', topic: 'science', q: 4,
    intro: ['On the cliff above the village lived a hermit who had watched the sky every day for forty years.'],
    ask: 'They call it the Eclipse and run from it. But tell me, boy, since you carry a sword at it.',
    right: 'Ha! So someone still thinks. Take these. My walking days are done, and yours are not.', wrong: 'No. Come back when you have thought about it.',
    reward: { wear: 'travel' } },
  camp: { region: 2, name: 'Ranger Camp', pos: [443, 398], kind: 'chest', needs: 'emberwood', bg: 'forest', rest: true,
    intro: ['In a clearing the rangers of the forest had left their camp standing: tents, a fire still warm, a pot of stew.', 'A note pinned to the pole said only: eat, rest, take what you need. We have gone to fight the fire.'],
    reward: { items: { hipotion: 1, ether: 1 }, mats: { thorn: 2 } } },
  grove: { region: 2, name: 'Burnt Grove', pos: [752, 352], kind: 'fight', needs: 'emberwood', bg: 'forest', foes: ['stalker', 'garg', 'stalker'],
    intro: ['The grove had burned black, and the cracks in the dead trees still glowed red. Something moved between them.'],
    after: ['The glow in the trees faded a little. Under the ash lay wood that the fire had hardened like stone.'],
    reward: { mats: { thorn: 3, core: 2 }, gil: 300 } },
  pond: { region: 2, name: 'Firefly Pond', pos: [243, 178], kind: 'quiz', needs: 'emberwood', bg: 'forest', who: 'Spirit', topic: 'science', q: 2,
    intro: ['Deep in the trees was a pond where the fireflies gathered, and among them a light that was not a firefly.'],
    ask: 'Little flame-carrier. The forest breathes, even now. Do you know how?',
    right: 'You listen to green things. Then take the pond\'s gift, and mend what burns.', wrong: 'Not so. Listen to the leaves, and return.',
    reward: { items: { hiether: 1 }, gil: 200 } },
  mine: { region: 3, name: 'Old Mine', pos: [321, 352], kind: 'fight', needs: 'pass', bg: 'peaks', foes: ['golem', 'golem'],
    intro: ['The old mine had been closed for years. The machines inside it had not stopped working.'],
    after: ['The golems fell apart into plates of good iron, enough to load a cart.'],
    reward: { mats: { plate: 3 }, gil: 500 } },
  lake: { region: 3, name: 'Frozen Lake', pos: [478, 346], kind: 'chest', needs: 'pass', bg: 'peaks',
    intro: ['The lake was frozen so clear that the party could see down to its floor.', 'Locked in the ice near the shore was a miner\'s strongbox. Lyra melted it free, very pleased with herself.'],
    reward: { gil: 400, items: { megapotion: 1 }, mats: { feather: 1 } } },
  watch: { region: 3, name: 'Watchtower', pos: [536, 166], kind: 'quiz', needs: 'pass', bg: 'peaks', who: 'Sentry', topic: 'cyber', q: 10,
    intro: ['An old watchtower stood over the pass. One sentry still kept it, alone, with a ledger of everyone who had ever held a key.'],
    ask: 'Halt. Before I let you up my stair, answer me as a guard would.',
    right: 'Good. A guard who knows that keeps a tower standing. This was my captain\'s. Wear it well.', wrong: 'Wrong. And that is how towers fall. Come back when you know.',
    reward: { wear: 'charm' } },
  gate: { region: 4, name: 'Ruined Gatehouse', pos: [343, 240], kind: 'fight', needs: 'causeway', bg: 'tower', foes: ['shade', 'shade'],
    intro: ['Halfway along the causeway the old gatehouse still stood, and the shadows inside it stood up as the party came near.'],
    after: ['The shades came apart like smoke. What they left on the stones was cold, dark and heavy.'],
    reward: { mats: { essence: 2 }, gil: 800 } },
  statues: { region: 4, name: 'Field of Statues', pos: [557, 220], kind: 'quiz', needs: 'causeway', bg: 'tower', who: 'Statue', topic: 'math', q: 3,
    intro: ['Hundreds of broken statues faced the tower. One of them, whole, turned its head.'],
    ask: 'We were builders once. Every stone of that tower was measured. Measure this, and I will know you.',
    right: 'Yes. You measure truly. Take what we hid from him.', wrong: 'No. A builder who cannot measure builds ruins.',
    reward: { items: { elixir: 1 } } },
  crack: { region: 4, name: 'Lava Crack', pos: [457, 418], kind: 'chest', needs: 'causeway', bg: 'tower',
    intro: ['Where the black rock had split, red light came up from below, and in the heat lay a lump of metal that did not glow.', 'Ren lifted it out with the butt of his spear. It was steel, but darker than any he had seen.'],
    reward: { mats: { steel: 1, essence: 1 } } }
};
const sideOpen = id => (SIDE[id].when ? SIDE[id].when() : (G.clears[SIDE[id].needs] || 0) >= 1);
const sideDone = id => !!G.flags['side_' + id];
/* every spoken line of a side place, in the order of its voice files side_<id>_<n> */
function sideLines(id) {
  const s = SIDE[id], out = s.intro.map(t => ({ w: '', t }));
  (s.after || []).forEach(t => out.push({ w: '', t }));
  if (s.kind === 'quiz') { const x = QUIZ[s.topic][s.q]; out.push({ w: s.who, t: s.ask }, { w: s.who, t: x.q }, { w: s.who, t: s.right }, { w: s.who, t: s.wrong }, { w: s.who, t: x.why }); }
  return out;
}
function giveReward(r) {
  const got = [];
  if (r.gil) { G.gil += r.gil; got.push(r.gil + ' Sol'); }
  Object.keys(r.items || {}).forEach(k => { const n = Math.min(r.items[k], ITEMS[k].max - G.items[k]); if (n > 0) { G.items[k] += n; got.push(ITEMS[k].name + (n > 1 ? ' x' + n : '')); } });
  Object.keys(r.mats || {}).forEach(k => { G.mats[k] = Math.min(99, (G.mats[k] || 0) + r.mats[k]); got.push(MATS[k] + ' x' + r.mats[k]); });
  if (r.wear && (G.wear[r.wear] || 0) < 3) { G.wear[r.wear] = (G.wear[r.wear] || 0) + 1; got.push(WEAR[r.wear].name); }
  return got.join(', ');
}
function sideEnter(id) {
  if (SIDE[id].kind === 'story') return stShow(SIDE[id].story);       // the place of a hero's own story (the hero stories)
  const s = SIDE[id], L = sideLines(id), v = n => 'side_' + id + '_' + n, line = n => Object.assign({ v: v(n) }, L[n]), ni = s.intro.length, na = (s.after || []).length;
  if (sideDone(id)) { showMap(); toast('You have been here. Nothing more to find.'); return; }
  const finish = () => {
    if (s.rest) fullHeal();
    const got = giveReward(s.reward); G.flags['side_' + id] = true; autosave(); sound('buy');
    return { w: '', t: (s.rest ? 'The party rested. HP and MP restored. ' : '') + 'Received: ' + got + '.' };
  };
  const intro = s.intro.map((t, i) => line(i));
  if (s.kind === 'chest') return playLines(intro.concat([{ w: '', t: 'A chest!', snd: 'save' }]), s.bg, () => playLines([finish()], s.bg, showMap));
  if (s.kind === 'fight') return playLines(intro, s.bg, () => startBattle({ foes: s.foes, bg: s.bg, state: G, boss: !!s.boss, canRun: true, fall: fallText, onLose: fallBack, onRun: showMap,
    onWin: () => playLines((s.after || []).map((t, i) => line(ni + i)).concat([finish()]), s.bg, showMap) }));
  const x = QUIZ[s.topic][s.q], order = [0, 1, 2, 3].sort(() => Math.random() - 0.5), base = ni + na;
  playLines(intro.concat([line(base), Object.assign(line(base + 1), { pick: order.map(n => ({ t: x.a[n], go: () => {
    const right = n === 0, pay = quizReward(s.topic, s.q, right), kai = { w: 'Kai', t: x.a[n], v: 'quiza_' + s.topic + '_' + (s.q * 4 + n) };
    if (right) playLines([kai, line(base + 2), line(base + 4), finish()], s.bg, showMap);
    else { autosave(); playLines([kai, line(base + 3), line(base + 4), { w: '', t: 'The answer was: ' + x.a[0] + '. Come back and try again.' }], s.bg, showMap); }
  } })) })]), s.bg, showMap);
}

/* ---------- the map screen ---------- */
let mapIsland = false;
const regionOf = id => NODES[id].chapter;
const regionOpen = r => PATH.some(id => regionOf(id) === r && isOpen(id));
const herePos = () => G.at && SIDE[G.at] && SIDE[G.at].region === regionOf(G.node) ? SIDE[G.at].pos : RPOS[G.node];
function showMap() {
  if (stResume()) return;                                              // a hero's own story is being told, or a hero is due back: that comes first
  if (dragonHatchDue()) return dragonHatch(showMap);                   // the egg hatches on the road
  setMode('map'); screenBg = 'map'; const [goal, text] = objective(), r = regionOf(G.node);
  let h = topbar() + '<div class="win goalbar"><b>Next:</b> ' + esc(text) + (goal && regionOf(goal) !== r && !mapIsland ? ' <span class="gold">(in ' + REGIONS[regionOf(goal)].name + ': open the Island map)</span>' : '') + '</div>';
  if (mapIsland) {
    pic('worldmap');
    Object.keys(REGIONS).forEach(k => {
      const ids = PATH.filter(id => regionOf(id) === Number(k)), x = ids.reduce((t, id) => t + NODES[id].x, 0) / ids.length, y = ids.reduce((t, id) => t + NODES[id].y, 0) / ids.length, open = regionOpen(Number(k));
      h += '<div class="node region' + (Number(k) === r ? ' here' : '') + (goal && regionOf(goal) === Number(k) ? ' goal' : '') + (open ? '' : ' shut') + '" style="left:' + x + 'px;top:' + y + 'px"' + (open ? ' onclick="pickRegion(' + k + ')"' : '') + '><i></i><span>' + esc(REGIONS[k].name) + (open ? '' : '<small>Not yet. First wake the shrine of ' + esc(REGIONS[k - 1].name.replace(/^The /, 'the ')) + '.</small>') + '</span></div>';
    });
    /* the ship in the bay: the way on to the other books, once Book One is cleared (js/travel.js). Book Two's World map shows the island in the same way. */
    const FAR = { 2: [128, 462, 'The ship'], 3: [124, 236, 'The far sky'] };       // 3: the way to Book Three, shown once the party has been there
    Travel.ways().forEach(w => { const p = FAR[w.n]; if (!p) return;
      h += '<div class="node region far' + (w.shut ? ' shut' : '') + '" style="left:' + p[0] + 'px;top:' + p[1] + 'px"' + (w.shut ? '' : ' onclick="Travel.go(' + w.n + ')"') + '><i></i><span>' + p[2] + '<small>' + (w.shut ? w.small : Travel.label(w)) + '</small></span></div>'; });
    $('screen').innerHTML = h + '<div class="mapHint">The whole island. Click a region to go there.</div>';
    return;
  }
  pic(REGIONS[r].map);
  PATH.filter(id => regionOf(id) === r && isOpen(id)).forEach(id => {
    const n = NODES[id], p = RPOS[id];
    h += '<div class="node ' + n.type + (id === G.node && !G.at ? ' here' : '') + (id === goal ? ' goal' : '') + '" style="left:' + p[0] + 'px;top:' + p[1] + 'px" onclick="travel(\'' + id + '\')"><i></i><span>' + esc(n.name) + '</span></div>';
  });
  Object.keys(SIDE).filter(id => SIDE[id].region === r && sideOpen(id)).forEach(id => {
    const s = SIDE[id];
    h += '<div class="node spot' + (G.at === id ? ' here' : '') + (sideDone(id) ? ' done' : '') + (SIDE[id].kind === 'story' && !sideDone(id) ? ' goal' : '') + '" style="left:' + s.pos[0] + 'px;top:' + s.pos[1] + 'px" onclick="travelSide(\'' + id + '\')"><i></i><span>' + esc(s.name) + (sideDone(id) ? ' &#10003;' : '') + '</span></div>';
  });
  $('screen').innerHTML = h + '<div class="win regionName">' + esc(REGIONS[r].name) + '</div><div class="walkbtns"><button class="inline" onclick="showIsland()">Island map</button></div>' +
    '<div class="mapHint">Click a place to walk there, then click it again to go in. Arrow keys and Enter work too.</div>';
}
function showIsland() { if (mapWalk) return; mapIsland = true; showMap(); }
function pickRegion(r) {
  mapIsland = false;
  if (regionOf(G.node) !== r) { G.node = PATH.find(id => regionOf(id) === r && isOpen(id)); G.at = null; autosave(); }
  showMap();
}
function walkFrom(to, id, side) {
  const from = herePos().slice(), len = Math.hypot(to[0] - from[0], to[1] - from[1]);
  mapWalk = { pts: [from, to], cum: [0, len], len, t0: now(), dur: Math.max(250, len / 0.2), to: id, side, lastStep: 0 };
}
function travel(id) {
  if (mapWalk || mode !== 'map' || !isOpen(id)) return;
  if (mapIsland || regionOf(id) !== regionOf(G.node)) {                 // a place in another region: go to that region first
    mapIsland = false;
    if (regionOf(id) !== regionOf(G.node)) { G.node = PATH.find(k => regionOf(k) === regionOf(id) && isOpen(k)); G.at = null; }
    showMap();
  }
  if (id === G.node && !G.at) { enterNode(id); return; }
  walkFrom(RPOS[id], id, false);
}
function travelSide(id) {
  if (mapWalk || mode !== 'map' || !SIDE[id] || !sideOpen(id)) return;
  if (G.at === id) { sideEnter(id); return; }
  walkFrom(SIDE[id].pos, id, true);
}
function walkPos(t) {
  if (!mapWalk) { const p = herePos(); return [p[0], p[1], 1]; }
  const w = mapWalk, p = Math.min(1, (t - w.t0) / w.dur), d = ease(p) * w.len, k = w.len ? d / w.len : 1;
  const x = w.pts[0][0] + (w.pts[1][0] - w.pts[0][0]) * k, y = w.pts[0][1] + (w.pts[1][1] - w.pts[0][1]) * k;
  if (t - w.lastStep > 260) { w.lastStep = t; sound('step'); }
  if (p >= 1) {
    mapWalk = null;
    if (w.side) { G.at = w.to; showMap(); sideEnter(w.to); } else { G.node = w.to; G.at = null; showMap(); enterNode(w.to); }
  }
  return [x, y, w.pts[1][0] >= w.pts[0][0] ? 1 : -1];
}
function drawMap(t) {
  const r = regionOf(G.node), img = pic(mapIsland ? 'worldmap' : REGIONS[r].map);
  if (img) drawCover(img, 0.06); else { ctx.fillStyle = '#123a5a'; ctx.fillRect(0, 0, 960, 540); }
  if (mapIsland) { const n = NODES[G.node]; standing('kai', n.x, n.y - 6 - Math.sin(t / 500) * 1.5, 56); return; }
  ctx.save(); ctx.setLineDash([3, 9]); ctx.lineCap = 'round';
  const ids = PATH.filter(id => regionOf(id) === r && isOpen(id));
  for (let pass = 0; pass < 2; pass++) {
    ctx.lineWidth = pass ? 3 : 5; ctx.strokeStyle = pass ? '#fff4c8' : 'rgba(0,0,0,.55)'; ctx.lineDashOffset = pass ? -t / 60 : 0;
    ctx.beginPath(); ids.forEach((id, i) => { const p = RPOS[id]; if (i) ctx.lineTo(p[0], p[1]); else ctx.moveTo(p[0], p[1]); }); ctx.stroke();
    Object.keys(SIDE).filter(id => SIDE[id].region === r && sideOpen(id)).forEach(id => {     // a thinner path out to each side place
      const a = RPOS[SIDE[id].needs], b = SIDE[id].pos; ctx.globalAlpha = 0.7; ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke(); ctx.globalAlpha = 1;
    });
  }
  ctx.restore();
  const [x, y, dir] = walkPos(t), bob = mapWalk ? Math.abs(Math.sin(t / 90)) * 5 : Math.sin(t / 500) * 1.5;
  standing('kai', x, y - 6 - bob, 68, dir < 0);
}
