/* Eclipse Saga: dungeons. Each boss place is first a short dungeon of rooms that the party walks through in 3D
   (drawn by js/town3d.js, the same way as a town). In a room there can be:
     fiends  a group standing in the way: walk up to them to fight
     chest   walk up to open it
     camp    rest, and the party talks (spoken)
     gate    the way on to the next room; it opens when the room's fiends are beaten
     door    the sealed door at the end: it opens only to the right answer to a question (a wrong answer wakes its guardians)
   Behind the door is the boss place itself (showBoss in game.js). Progress is kept in G.dg[<place>].
   Positions are stage pixels on the room's picture. The spoken lines are listed by dungeonLines() for tools/export_lines.js. */
const DG_WALK = { farY: 366, nearY: 526, farH: 128, nearH: 250, farX: [230, 730], nearX: [60, 900] };
const DUNGEONS = {
  ruins: { name: 'The Sunken Ruins', rooms: [
    { bg: 'dg_ruins1', start: [240, 508], things: [
      { id: 'f1', kind: 'fiends', name: 'Reef Crawlers', art: 'crawler', foes: ['crawler', 'imp'], x: 500, y: 446 },
      { id: 'c1', kind: 'chest', reward: { gil: 120, items: { potion: 2 } }, x: 270, y: 440 },
      { id: 'gate', kind: 'gate', x: 790, y: 428 }] },
    { bg: 'dg_ruins2', start: [400, 514], things: [
      { id: 'camp', kind: 'camp', x: 150, y: 470 },
      { id: 'c2', kind: 'chest', reward: { mats: { shell: 3 }, items: { ether: 1 } }, x: 760, y: 486 },
      { id: 'mid', kind: 'fiends', mid: true, name: 'The Reef Pack', art: 'crawler', foes: ['crawler', 'crawler', 'imp'], x: 480, y: 452 },
      { id: 'door', kind: 'door', topic: 'cyber', q: 0, x: 480, y: 368 }] }],
    camp: [{ w: 'Lyra', t: 'So this is what a shrine looks like from the inside. Wet.' }, { w: 'Kai', t: 'The Elder said the blade came from here. I think it knows the way.' }, { w: 'Lyra', t: 'Then let it lead. I will keep the fire going while you sleep.' }],
    door: ['The last door was sealed with a ring of blue runes. As Kai came near, words appeared in the stone.', 'The runes went dark, and the door ground open on the Water Shrine.', 'The runes flared red. Something scraped across the floor behind them.'] },
  heartwood: { name: 'The Heartwood', rooms: [
    { bg: 'dg_forest1', start: [240, 508], things: [
      { id: 'f1', kind: 'fiends', name: 'Thorn Stalkers', art: 'stalker', foes: ['stalker', 'stalker'], x: 500, y: 446 },
      { id: 'c1', kind: 'chest', reward: { gil: 300, items: { hipotion: 1 } }, x: 270, y: 440 },
      { id: 'gate', kind: 'gate', x: 790, y: 428 }] },
    { bg: 'dg_forest2', start: [400, 514], things: [
      { id: 'camp', kind: 'camp', x: 150, y: 470 },
      { id: 'c2', kind: 'chest', reward: { mats: { thorn: 3, core: 1 }, items: { ether: 1 } }, x: 760, y: 486 },
      { id: 'mid', kind: 'fiends', mid: true, name: 'The Ash Wardens', art: 'garg', foes: ['garg', 'stalker', 'garg'], x: 480, y: 452 },
      { id: 'door', kind: 'door', topic: 'science', q: 2, x: 480, y: 368 }] }],
    camp: [{ w: 'Ren', t: 'My patrol camped in a hollow like this one. We thought the forest was only burning.' }, { w: 'Lyra', t: 'It is not burning. It is being told to burn. There is a difference, and I mean to find who is telling it.' }, { w: 'Kai', t: 'We find them together. Rest, Ren. You have been awake for three days.' }],
    door: ['A door of woven roots barred the way to the heart of the tree. Letters grew across it like moss.', 'The roots drew back, and green light poured through.', 'The roots tightened. From the dark, eyes opened.'] },
  summit: { name: 'The Storm Summit', rooms: [
    { bg: 'dg_peaks1', start: [240, 508], things: [
      { id: 'f1', kind: 'fiends', name: 'Mine Golem', art: 'golem', foes: ['golem', 'harpy'], x: 500, y: 446 },
      { id: 'c1', kind: 'chest', reward: { gil: 600, items: { hipotion: 2 } }, x: 270, y: 440 },
      { id: 'gate', kind: 'gate', x: 790, y: 428 }] },
    { bg: 'dg_peaks2', start: [400, 514], things: [
      { id: 'camp', kind: 'camp', x: 150, y: 470 },
      { id: 'c2', kind: 'chest', reward: { mats: { plate: 2, feather: 2 }, items: { hiether: 1 } }, x: 760, y: 486 },
      { id: 'mid', kind: 'fiends', mid: true, name: 'The Storm Guard', art: 'harpy', foes: ['harpy', 'golem', 'harpy'], x: 480, y: 452 },
      { id: 'door', kind: 'door', topic: 'math', q: 3, x: 480, y: 368 }] }],
    camp: [{ w: 'Lyra', t: 'I can see Tidewatch from here. It is a dot. Kai, your whole village is a dot.' }, { w: 'Kai', t: 'It is still there. That is what matters.' }, { w: 'Ren', t: 'Whoever waits above has seen us coming for an hour. Sleep while you can. I will take the first watch.' }],
    door: ['The iron door at the top of the stair had no lock, only numbers cut deep into the metal.', 'A bolt slid back somewhere inside the iron, and the door swung open on wind and lightning.', 'The numbers glowed white hot. Wings beat overhead.'] },
  tower: { name: 'The Eclipse Tower', rooms: [
    { bg: 'dg_tower1', start: [240, 508], things: [
      { id: 'f1', kind: 'fiends', name: 'Eclipse Shades', art: 'shade', foes: ['shade', 'harpy'], x: 500, y: 446 },
      { id: 'c1', kind: 'chest', reward: { gil: 1000, items: { megapotion: 1 } }, x: 270, y: 440 },
      { id: 'gate', kind: 'gate', x: 790, y: 428 }] },
    { bg: 'dg_tower2', start: [400, 514], things: [
      { id: 'camp', kind: 'camp', x: 150, y: 470 },
      { id: 'c2', kind: 'chest', reward: { mats: { essence: 2 }, items: { elixir: 1, hiether: 1 } }, x: 760, y: 486 },
      { id: 'mid', kind: 'fiends', mid: true, name: 'The Tower Guard', art: 'shade', foes: ['shade', 'shade', 'golem'], x: 480, y: 452 },
      { id: 'door', kind: 'door', topic: 'cyber', q: 13, x: 480, y: 368 }] }],
    camp: [{ w: 'Ren', t: 'One more stair. I never thought I would see the top of this place.' }, { w: 'Lyra', t: 'When this is over I am going to sleep for a week, and then I am going to write it all down.' }, { w: 'Kai', t: 'Whatever is up there, it ends tonight. Thank you both, for walking this far with me.' }],
    door: ['The black door carried five lights, one for each element, and under them a single line of writing.', 'One by one the five lights went out. The door opened without a sound.', 'The lights turned the colour of the dark sun. The shadows in the room stood up.'] }
};
const DG_PROP = { chest: ['prop_chest_cut', 0.36, 'A chest'], camp: ['prop_camp_cut', 0.42, 'Camp'], gate: ['prop_gate_cut', 1.35, 'The way on'], door: ['prop_door_cut', 1.4, 'The sealed door'] };

/* every spoken line of a dungeon: camp_<place>_<n> and door_<place>_<n> (door: 0 the door, 1 the question, 2 opens, 3 wakes the guard, 4 the reason) */
function dungeonLines(id) {
  const d = DUNGEONS[id], door = d.rooms[d.rooms.length - 1].things.find(t => t.kind === 'door'), x = QUIZ[door.topic][door.q];
  return { camp: d.camp, door: [{ w: '', t: d.door[0] }, { w: '', t: x.q }, { w: '', t: d.door[1] }, { w: '', t: d.door[2] }, { w: '', t: x.why }] };
}
const dgState = id => (G.dg[id] = G.dg[id] || { room: 0, done: {}, open: false, talked: false });
const dgKey = (room, tid) => room + tid;
const dungeonOn = id => !!DUNGEONS[id] && typeof Town3D !== 'undefined' && Town3D.ok && !dgState(id).open && !G.flags[NODES[id].boss];
let dgNow = '';

function showDungeon(id) {
  const d = DUNGEONS[id], st = dgState(id), room = d.rooms[st.room], n = NODES[id];
  dgNow = id; setMode('dungeon'); screenBg = n.bg; G.node = id;
  const left = room.things.filter(t => !(st.done[dgKey(st.room, t.id)] && (t.kind === 'fiends' || t.kind === 'chest')));
  Town3D.enter({ town: 'dg_' + id + '_' + st.room, party: G.party.map(m => m.id).filter(k => k !== 'kai'), bg: 'art/' + room.bg + '.png', walk: room.walk || DG_WALK, start: room.start,
    people: left.map(t => {
      const prop = DG_PROP[t.kind];
      return { id: t.id, name: t.name || prop[2], file: 'art/' + (prop ? prop[0] : ART[t.art].file) + '.png', x: t.x, y: t.y, rel: t.rel || (prop ? prop[1] : Math.min(1.5, ART[t.art].h / 185)) };
    }) });
  Town3D.people.slice().forEach(p => { if (!left.some(t => t.id === p.id)) Town3D.remove(p.id); });
  Town3D.unfocus(); Town3D.blur(false); Town3D.say(false); Town3D.with(null);
  $('screen').innerHTML = topbar() + '<div class="win regionName">' + esc(d.name) + ' &middot; room ' + (st.room + 1) + ' of ' + d.rooms.length + '</div>' +
    '<div class="win walkhint">Click the floor to walk. Click monsters to fight them, a chest to open it, the way on to go deeper.</div>' +
    '<div class="walkbtns"><button class="inline" onclick="leaveDungeon()">Leave</button></div><div id="walkName" class="win"></div>';
}
function leaveDungeon() { Town3D.leave(); showMap(); }
function dgSay(id, lines, then) { playLines(lines, NODES[id].bg, then || (() => showDungeon(id))); story.over3d = true; Town3D.blur(false); }
function dgFiendsLeft(id) { const st = dgState(id); return DUNGEONS[id].rooms[st.room].things.filter(t => t.kind === 'fiends' && !st.done[dgKey(st.room, t.id)]); }
function dungeonTouch(id, tid) {
  const d = DUNGEONS[id], st = dgState(id), room = d.rooms[st.room], t = room.things.find(x => x.id === tid), key = dgKey(st.room, tid), n = NODES[id]; if (!t) return;
  if (t.kind === 'fiends') return startBattle({ foes: t.foes, bg: n.bg, state: G, canRun: true, fall: fallText, onLose: fallBack, onRun: () => showDungeon(id),
    onWin: () => { st.done[key] = true; autosave(); showDungeon(id); } });
  if (t.kind === 'chest') {
    st.done[key] = true; const got = giveReward(t.reward), egg = id === 'heartwood' && t.id === 'c2' ? dragonFind() : []; autosave(); sound('save');
    return dgSay(id, [{ w: '', t: 'The chest held: ' + got + '.' }].concat(egg));
  }
  if (t.kind === 'camp') {
    fullHeal(); sound('heal'); autosave();
    const rest = { w: '', t: 'The party made camp. HP and MP restored.' };
    if (st.talked) return dgSay(id, [rest]);
    st.talked = true; const have = w => G.party.some(m => HEROES[m.id].name === w);
    return dgSay(id, [rest].concat(d.camp.map((l, i) => Object.assign({ v: 'camp_' + id + '_' + i }, l)).filter(l => have(l.w))));
  }
  if (t.kind === 'gate') {
    if (dgFiendsLeft(id).length) { toast('Monsters still bar the way.'); return; }
    st.room = Math.min(d.rooms.length - 1, st.room + 1); autosave(); sound('step'); return showDungeon(id);
  }
  if (t.kind === 'door') {
    if (dgFiendsLeft(id).length) { toast('Its guardians still stand. Beat them first.'); return; }
    const x = QUIZ[t.topic][t.q], order = [0, 1, 2, 3].sort(() => Math.random() - 0.5), v = k => 'door_' + id + '_' + k;
    return dgSay(id, [{ w: '', t: d.door[0], v: v(0) }, { w: '', t: x.q, v: v(1), pick: order.map(k => ({ t: x.a[k], go: () => dungeonAnswer(id, k === 0) })) }]);
  }
}
function dungeonAnswer(id, right) {
  const d = DUNGEONS[id], st = dgState(id), room = d.rooms[st.room], t = room.things.find(x => x.kind === 'door'), x = QUIZ[t.topic][t.q], v = k => 'door_' + id + '_' + k, n = NODES[id];
  quizReward(t.topic, t.q, right);
  if (right) { st.open = true; autosave(); sound('evolve'); return dgSay(id, [{ w: '', t: d.door[1], v: v(2), fx: 'flash' }, { w: '', t: x.why, v: v(4) }], () => { Town3D.leave(); showBoss(id); }); }
  const guard = room.things.find(g => g.mid) || room.things.find(g => g.kind === 'fiends');
  dgSay(id, [{ w: '', t: d.door[2], v: v(3), fx: 'shake' }, { w: '', t: 'The answer was: ' + x.a[0] + '. ' + x.why }], () =>
    startBattle({ foes: guard.foes, bg: n.bg, state: G, canRun: false, fall: fallText, onLose: fallBack, onWin: () => { autosave(); showDungeon(id); } }));
}
/* for the robot playtest (local only): do the next thing this room needs */
function dungeonAuto() {
  if (!TEST_LOCAL) return;
  const id = dgNow, st = dgState(id), room = DUNGEONS[id].rooms[st.room], f = dgFiendsLeft(id)[0];
  if (f) return dungeonTouch(id, f.id);
  const chest = room.things.find(t => t.kind === 'chest' && !st.done[dgKey(st.room, t.id)]); if (chest) return dungeonTouch(id, chest.id);
  if (room.things.some(t => t.kind === 'gate')) return dungeonTouch(id, 'gate');
  dungeonAnswer(id, true);
}

if (typeof document !== 'undefined') {
  const inDg = () => mode === 'dungeon' && typeof Town3D !== 'undefined' && Town3D.active && $('modal').style.display !== 'block';
  $('screen').addEventListener('click', e => {
    if (!inDg() || e.target !== $('screen')) return;
    const p = stagePoint(e), who = Town3D.hit(p[0], p[1]);
    if (who) Town3D.standBy(who, () => dungeonTouch(dgNow, who.id)); else Town3D.walkTo(p[0], p[1]);
  });
  $('screen').addEventListener('mousemove', e => {
    const tag = $('walkName'); if (!tag || mode !== 'dungeon') return;
    if (!inDg() || e.target !== $('screen')) { tag.style.display = 'none'; $('screen').style.cursor = ''; return; }
    const p = stagePoint(e), who = Town3D.hit(p[0], p[1]);
    $('screen').style.cursor = who ? 'pointer' : 'crosshair';
    if (who) { tag.textContent = who.name; tag.style.display = 'block'; tag.style.left = Math.min(760, Math.max(8, who.x - 90)) + 'px'; tag.style.top = Math.max(46, who.y - who.h - 34) + 'px'; }
    else tag.style.display = 'none';
  });
}
