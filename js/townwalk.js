/* Eclipse Saga: towns you walk around in. Kai walks where you click; click a person and he walks over and they talk.
   Conversations are spoken and shown in the film bar, with your replies as lines to pick. No pop-up boxes.
   The 3D drawing is in js/town3d.js. A town not listed here, or a browser without 3D, uses the button menu.
   Each person has a role: 'quiz' (asks questions on a topic), 'talk' (the town's story line), 'inn' or 'smith'.
   speaker = the name shown and the voice used. pre = the start of this town's voice file names. */
const TOWN_WALK = {
  tidewatch: {
    pre: '', start: [430, 500],
    walk: { farY: 352, nearY: 522, farH: 112, nearH: 250, farX: [505, 735], nearX: [70, 895] },
    people: [
      { id: 'innkeeper', role: 'inn', speaker: 'Innkeeper', name: 'Hana, the innkeeper', art: 'innkeeper', x: 205, y: 452, rel: 0.95 },
      { id: 'mira', role: 'quiz', topic: 'math', speaker: 'Mira', name: 'Mira, the fishmonger', art: 'mira', x: 452, y: 428, rel: 0.9, flip: true },
      { id: 'elder', role: 'talk', speaker: 'Elder', name: 'The Elder', art: 'elder_full', x: 652, y: 420, rel: 0.85 },
      { id: 'bram', role: 'quiz', topic: 'cyber', speaker: 'Bram', name: 'Bram, the harbour watchman', art: 'bram', x: 598, y: 364, rel: 0.98 },
      { id: 'sato', role: 'quiz', topic: 'science', speaker: 'Sato', name: 'Old Sato, the herb healer', art: 'sato', x: 778, y: 446, rel: 0.9 },
      { id: 'smith', role: 'smith', speaker: 'Smith', name: 'Goran, the blacksmith', art: 'smith', x: 858, y: 506, rel: 1.0 },
      { id: 'board', role: 'hunts', speaker: '', name: 'Hunt board', art: 'board', x: 322, y: 404, rel: 0.82 }
    ]
  },
  ironhold: {
    pre: 'ih_', start: [450, 512],
    walk: { farY: 404, nearY: 526, farH: 138, nearH: 250, farX: [110, 850], nearX: [60, 900] },
    people: [
      { id: 'smith2', role: 'smith', speaker: 'Brenna', name: 'Brenna, the blacksmith', art: 'smith2', x: 172, y: 446, rel: 0.95 },
      { id: 'hale', role: 'quiz', topic: 'cyber', speaker: 'Hale', name: 'Captain Hale of the gate', art: 'hale', x: 318, y: 418, rel: 0.98 },
      { id: 'merchant', role: 'talk', speaker: 'Merchant', name: 'The travelling merchant', art: 'merchant_full', x: 470, y: 432, rel: 0.92 },
      { id: 'ysa', role: 'quiz', topic: 'science', speaker: 'Ysa', name: 'Ysa, the alchemist', art: 'ysa', x: 612, y: 414, rel: 0.9 },
      { id: 'dorn', role: 'quiz', topic: 'math', speaker: 'Dorn', name: 'Dorn, the ore weigher', art: 'dorn', x: 706, y: 502, rel: 0.82 },
      { id: 'innkeeper2', role: 'inn', speaker: 'Tam', name: 'Tam, the innkeeper', art: 'innkeeper2', x: 862, y: 508, rel: 1.0 },
      { id: 'board', role: 'hunts', speaker: '', name: 'Hunt board', art: 'board', x: 556, y: 512, rel: 0.7 }
    ]
  }
};
const TOPIC_ORDER = ['cyber', 'math', 'science'];
/* the fixed lines people say. Every line here is spoken: see tools/export_lines.js */
const TOWN_LINES = {
  tidewatch: {
    right: { cyber: 'That is it exactly. You would make a good watchman.', math: 'Yes! That is it. Bless you.', science: 'Just so. You have a clear head.' },
    wrong: { cyber: 'Not quite, lad. Listen, this one matters.', math: 'Oh, no, that is not it. Here is how it goes.', science: 'Hm. No. Let me tell you how it really is.' },
    more: { cyber: 'Have you time for another?', math: 'Could you look at one more for me?', science: 'Shall we try another?' },
    inn: ['Welcome in, dear. You look worn to the bone. Will you take a bed for the night?', 'Sleep well. The sea will sing you down.', 'The door is always open.'],
    smith: ['Hm. Scales, shells, thorns. Bring me what the monsters drop and I will make it into something that bites back.', 'Come back when your pack is heavier.']
  },
  ironhold: {
    right: { cyber: 'Correct. I would trust you with a gate key.', math: 'Aye, that is the weight of it. Good.', science: 'Yes. That is what the test shows too.' },
    wrong: { cyber: 'No. That mistake opens gates. Hear me.', math: 'No, no. The scale says otherwise. Listen.', science: 'Not so. I have tested it. Here is the truth.' },
    more: { cyber: 'I have another, if you can spare the time.', math: 'One more cart to weigh. Will you help?', science: 'Another experiment for your mind?' },
    inn: ['Come in out of the cold. There is cider on the fire and a bed upstairs. Will you stay the night?', 'Rest well. The mountain is quiet tonight.', 'Mind the ice on the step.'],
    smith: ['Iron, storm feathers, shadow stuff. Bring me the hard things and I will forge you the best blade in the peaks.', 'The forge will still be hot when you come back.']
  }
};

const townWalkOn = id => typeof window !== 'undefined' && !!window.Town3D && Town3D.ok && !!TOWN_WALK[id] && !window.townMenuOnce;
function showTownWalk(id) {
  const cfg = TOWN_WALK[id];
  const walkAs = {}; teamOf(G).forEach(k => { if (evoWalk(G, k)) walkAs[k] = evoWalk(G, k); });      // an evolved hero walks in the new look
  Town3D.enter({ town: id, party: teamOf(G).filter(k => k !== 'kai'), walkAs, bg: 'art/' + BACKGROUNDS[NODES[id].bg] + '.png', walk: cfg.walk, start: cfg.start,
    people: cfg.people.map(p => ({ id: p.id, name: p.name, file: 'art/' + ART[p.art].file + '.png', model: p.role === 'hunts' ? null : 'models/' + p.art + '.glb', speaker: p.speaker, x: p.x, y: p.y, rel: p.rel, flip: p.flip })) });
  Town3D.unfocus(); Town3D.blur(false); Town3D.say(false); Town3D.speaker(''); Town3D.with(null);
  $('screen').innerHTML = topbar() + '<div class="win walkhint">Click the street to walk. Click a person to talk.</div>' +
    '<div class="walkbtns">' + (Travel.ways().length ? '<button class="inline primary" onclick="showHarbour()">The harbour</button>' : '') + '<button class="inline" onclick="showMap()">Leave town</button><button class="inline" onclick="townMenu(\'' + id + '\')">Town menu</button></div><div id="walkName" class="win"></div>';
}
function townMenu(id) { window.townMenuOnce = true; try { showTown(id); } finally { window.townMenuOnce = false; } }
const stagePoint = e => { const r = $('stage').getBoundingClientRect(); return [(e.clientX - r.left) / r.width * 960, (e.clientY - r.top) / r.height * 540]; };
const walking = () => typeof Town3D !== 'undefined' && Town3D.active && $('modal').style.display !== 'block' && ((mode === 'town' && TOWN_WALK[G.town]) || stPlaceOn());   // stPlaceOn: a place of a hero's own story
function townClick(x, y) {
  const p = Town3D.hit(x, y);
  if (stPlaceOn()) return stPlaceClick(p, x, y);                      // a place of a hero's own story (the hero stories)
  if (p) Town3D.standBy(p, () => townTalk(G.town, p.id)); else Town3D.walkTo(x, y);
}

/* ---------- conversations ---------- */
function townSay(id, lines, then, person) {
  playLines(lines, NODES[id].bg, then || (() => showTown(id)));
  story.over3d = true; Town3D.blur(!!PORTRAITS[lines[0].w]);
  if (person) { Town3D.with(person.id); const k = Town3D.kaiPos; Town3D.focus((k.x + person.x) / 2, Math.min(k.y, person.y) - Town3D.heightAt(person.y) * 0.45, 1.45); }
}
function townTalk(id, pid) {                                          // a quest comes first, if this person has one to talk about
  const person = TOWN_WALK[id].people.find(p => p.id === pid), q = typeof questAt === 'function' ? questAt(id, pid) : null;
  if (q) return questTalk(id, person, q, () => townRole(id, pid));
  if (stAt(id, pid, () => townRole(id, pid))) return;                // this person has a hero's own story to start (the hero stories)
  townRole(id, pid);
}
function townRole(id, pid) {
  const cfg = TOWN_WALK[id], person = cfg.people.find(p => p.id === pid), n = NODES[id], L = TOWN_LINES[id], pre = cfg.pre, sp = person.speaker;
  if (person.role === 'hunts') return huntTalk(id, person);
  if (person.role === 'quiz') return townQuiz(id, person, true);
  if (person.role === 'talk') {
    const f = G.flags, c = G.clears.pass || 0;
    const i = f.done ? 4 : id === 'tidewatch' ? (f.shrine3 ? 3 : f.shrine2 ? 2 : f.shrine1 ? 1 : 0) : (f.vega ? 3 : c >= 3 ? 2 : c >= 1 ? 1 : 0);
    const line = TALK[id][i], k = line.indexOf(': ');
    return townSay(id, [{ w: sp, t: line.slice(k + 2), v: 'talk_' + id + '_' + i }], null, person);
  }
  if (person.role === 'inn') return townSay(id, [{ w: sp, t: L.inn[0], v: pre + 'towninn_0', pick: [
    { t: 'Yes, a bed for the night (' + n.inn + ' Sol)', go: () => townSay(id, [{ w: sp, t: L.inn[1], v: pre + 'towninn_1' }], () => inn(id), person) },
    { t: 'Not now', go: () => townSay(id, [{ w: sp, t: L.inn[2], v: pre + 'towninn_2' }], null, person) }] }], null, person);
  if (person.role === 'smith') return townSay(id, [{ w: sp, t: L.smith[0], v: pre + 'townsmith_0', pick: relicReady().map(h => ({ t: 'Wake ' + HEROES[h].name + '\'s relic: ' + RELICS[h].name, go: () => relicWake(id, person, h) })).concat([
    { t: 'Show me the forge and the shop', go: () => { showTown(id); showShop(id); } },
    { t: 'Not now', go: () => townSay(id, [{ w: sp, t: L.smith[1], v: pre + 'townsmith_1' }], null, person) }]) }], null, person);
}
function townQuiz(id, person, greet) {
  const topic = person.topic, list = QUIZ[topic], sp = person.speaker, pre = TOWN_WALK[id].pre, ti = TOPIC_ORDER.indexOf(topic);
  const open = list.map((x, i) => i).filter(i => !G.quiz.done[quizId(topic, i)]), pool = open.length ? open : list.map((x, i) => i);
  let i = pickOne(pool); if (quizNow && quizNow.topic === topic && quizNow.i === i && pool.length > 1) i = pickOne(pool.filter(n => n !== i));
  quizNow = { id, topic, i, answered: false };
  const x = list[i], order = [0, 1, 2, 3].sort(() => Math.random() - 0.5);
  const lines = (greet ? [{ w: sp, t: HELPERS[id][topic].ask, v: pre + 'townask_' + ti }] : []).concat([{ w: sp, t: x.q, v: pre + 'quizq_' + topic + '_' + i,
    pick: order.map(n => ({ t: x.a[n], go: () => townAnswer(id, person, i, n) })) }]);
  townSay(id, lines, null, person);
}
function townAnswer(id, person, i, n) {
  const topic = person.topic, x = QUIZ[topic][i], sp = person.speaker, pre = TOWN_WALK[id].pre, ti = TOPIC_ORDER.indexOf(topic), L = TOWN_LINES[id];
  const right = n === 0, pay = quizReward(topic, i, right);
  const result = right ? person.name.split(',')[0] + ' pays you ' + pay.gil + ' Sol' + pay.extra + '.' + (pay.first ? '' : ' You had solved this one before, so it pays little.')
    : 'The answer was: ' + x.a[0] + '. Nothing is lost; the question will come round again.';
  autosave();
  townSay(id, [
    { w: 'Kai', t: x.a[n], v: 'quiza_' + topic + '_' + (i * 4 + n) },
    { w: sp, t: L[right ? 'right' : 'wrong'][topic], v: pre + (right ? 'townright_' : 'townwrong_') + ti },
    { w: sp, t: x.why, v: pre + 'quizw_' + topic + '_' + i },
    { w: '', t: result, snd: right ? 'buy' : '' },
    { w: sp, t: L.more[topic], v: pre + 'townmore_' + ti, pick: [
      { t: 'Yes, ask me another', go: () => townQuiz(id, person, false) },
      { t: 'That is all for now', go: () => showTown(id) }] }
  ], null, person);
}

/* the forge and shop, shown film style when the town is walkable: the smith stands beside the list, the town soft behind */
function shopFilm(id) {
  if (!townWalkOn(id) || mode !== 'town') return;
  const smith = TOWN_WALK[id].people.find(p => p.role === 'smith'), m = $('modal');
  m.classList.add('film'); Town3D.blur(true);
  let face = $('shopFace'); if (!face) { face = document.createElement('div'); face.id = 'shopFace'; m.appendChild(face); }
  face.style.backgroundImage = 'url(art/' + ART[smith.art].file + '.png)'; face.style.display = 'block';
}
function shopFilmOff() {
  const m = $('modal'); if (!m.classList.contains('film')) return;
  m.classList.remove('film'); const face = $('shopFace'); if (face) face.style.display = 'none';
  if (typeof Town3D !== 'undefined' && Town3D.ok && mode === 'town') Town3D.blur(false);
}

if (typeof document !== 'undefined') {
  $('screen').addEventListener('click', e => { if (walking() && e.target === $('screen')) { const p = stagePoint(e); townClick(p[0], p[1]); } });
  $('screen').addEventListener('mousemove', e => {
    const tag = $('walkName'); if (!tag) return;
    if (!walking() || e.target !== $('screen')) { tag.style.display = 'none'; $('screen').style.cursor = ''; return; }
    const p = stagePoint(e), who = Town3D.hit(p[0], p[1]);
    $('screen').style.cursor = who ? 'pointer' : 'crosshair';
    if (who) { tag.textContent = who.name; tag.style.display = 'block'; tag.style.left = Math.min(760, Math.max(8, who.x - 90)) + 'px'; tag.style.top = Math.max(46, who.y - who.h - 34) + 'px'; }
    else tag.style.display = 'none';
  });
}
