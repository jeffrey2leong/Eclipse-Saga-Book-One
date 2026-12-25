/* Prints every spoken line as JSON, for tools/voice_batch.py:  node tools/export_lines.js > lines.json
   Each group becomes sound/voice/<group>_<line number>.ogg. Story scenes come from js/data.js; the town talk,
   the townsfolk questions and their answers come from js/quiz.js and js/townwalk.js (one set of voices per town). */
const fs = require('fs'), path = require('path'), vm = require('vm');
const read = f => fs.readFileSync(path.join(__dirname, '..', 'js', f), 'utf8');
const box = {}; vm.createContext(box);
vm.runInContext(read('data.js') + '\n' + read('quiz.js') + '\n' + read('townwalk.js') + '\n' + read('skills.js') + '\n' + read('regions.js') + '\n' + read('dungeon.js') + '\n' + read('quests.js') + '\n' + read('hunts.js') + '\n' + read('dragon.js') + '\n' + read('relics.js') + '\n' + read('stories1.js') +
  '\nthis.X = { SCENES, TALK, QUIZ, HELPERS, TOWN_LINES, TOWN_WALK, TOPIC_ORDER, SIDE, sideLines, DUNGEONS, dungeonLines, QUESTS, DRAGON, RELICS, RELIC_LINES, STORIES };', box);
const { SCENES, TALK, QUIZ, HELPERS, TOWN_LINES, TOWN_WALK, TOPIC_ORDER, SIDE, sideLines, DUNGEONS, dungeonLines, QUESTS, DRAGON, RELICS, RELIC_LINES, STORIES } = box.X, out = {};
Object.keys(SCENES).forEach(k => { out[k] = SCENES[k].lines.map(l => ({ w: l.w, t: l.t })); });
Object.keys(TOWN_WALK).forEach(town => {
  const cfg = TOWN_WALK[town], pre = cfg.pre, L = TOWN_LINES[town];
  const who = role => (cfg.people.find(p => p.role === role) || {}).speaker, asks = topic => cfg.people.find(p => p.topic === topic).speaker;
  out['talk_' + town] = TALK[town].map(line => ({ w: who('talk'), t: line.slice(line.indexOf(': ') + 2) }));
  out[pre + 'townask'] = TOPIC_ORDER.map(t => ({ w: asks(t), t: HELPERS[town][t].ask }));
  ['right', 'wrong', 'more'].forEach(kind => { out[pre + 'town' + kind] = TOPIC_ORDER.map(t => ({ w: asks(t), t: L[kind][t] })); });
  out[pre + 'towninn'] = L.inn.map(t => ({ w: who('inn'), t }));
  out[pre + 'townsmith'] = L.smith.map(t => ({ w: who('smith'), t }));
  TOPIC_ORDER.forEach(t => {
    out[pre + 'quizq_' + t] = QUIZ[t].map(x => ({ w: asks(t), t: x.q }));
    out[pre + 'quizw_' + t] = QUIZ[t].map(x => ({ w: asks(t), t: x.why }));
  });
});
TOPIC_ORDER.forEach(t => { out['quiza_' + t] = [].concat(...QUIZ[t].map(x => x.a.map(a => ({ w: 'Kai', t: a })))); });   // answer n of question i is line i * 4 + n
Object.keys(SIDE).forEach(id => { out['side_' + id] = sideLines(id).map(l => ({ w: l.w, t: l.t })); });      // the side places on the region maps
Object.keys(DUNGEONS).forEach(id => { const L = dungeonLines(id); out['camp_' + id] = L.camp.map(l => ({ w: l.w, t: l.t })); out['door_' + id] = L.door.map(l => ({ w: l.w, t: l.t })); });   // dungeon camps and sealed doors
Object.keys(QUESTS).forEach(id => {                                    // quests: offer and wait by the giver, done by whoever it is handed to
  const q = QUESTS[id], voice = (town, pid) => TOWN_WALK[town].people.find(p => p.id === pid).speaker, giver = voice(q.town, q.giver), end = q.to ? voice(q.to.town, q.to.person) : giver;
  out['quest_' + id] = [{ w: giver, t: q.offer }, { w: giver, t: q.wait }, { w: end, t: q.done }];
});
out.dragon = DRAGON.lines.map(t => ({ w: '', t }));                    // the dragon companion's story lines
out.relic = RELIC_LINES.concat(Object.keys(RELICS).map(id => RELICS[id].line)).map(t => ({ w: '', t }));   // waking a relic weapon
/* The hero stories (js/stories1.js). Their scenes are in SCENES, so they are listed above as <scene>_<line> (the number of a
   line is its place in the scene, also for a line that is said only when a certain hero is with the party). A scene that is
   another scene with a few lines changed (from:) lists only the changed lines: the others share the first scene's files.
   The lines that are not in a scene:
     <chapter>_offer_0     the townsperson's offer that starts a chapter
     <question>_q_0, _q_1  a chapter's question (asked by a person of the chapter) and its lesson (the storyteller)
     <question>_a_<n>      the four answers, said by the hero who answers (Kai, or the hero of a switch chapter)
     <chapter>_choose_0    the question of a choice that is not a quiz (Lyra's two flames)
   The game asks for these files only when ST_VOICED in the story file is true: until then every line of a chapter is silent. */
Object.keys(SCENES).forEach(k => { const src = SCENES[k].from && SCENES[SCENES[k].from]; if (src) out[k] = SCENES[k].lines.map((l, i) => (src.lines[i] && src.lines[i].t === l.t ? null : { w: l.w, t: l.t })); });
Object.keys(STORIES).forEach(id => {
  const ch = STORIES[id];
  if (ch.start) out[id + '_offer'] = [{ w: TOWN_WALK[ch.start.town].people.find(p => p.id === ch.start.person).speaker, t: ch.start.offer }];
  ch.steps.forEach(s => {
    if (s.kind === 'ask') { const x = ch.questions[s.q]; out[s.q + '_q'] = [{ w: s.who, t: x.q }, { w: '', t: x.why }]; out[s.q + '_a'] = x.a.map(t => ({ w: s.by || 'Kai', t })); }
    if (s.kind === 'choose') out[id + '_choose'] = [{ w: s.who, t: s.ask }];
  });
  const idles = []; Object.keys(ch.people || {}).forEach(k => { const p = ch.people[k]; if (p.idle && !idles.some(l => l.t === p.idle)) idles.push({ w: p.speaker, t: p.idle }); });   // <chapter>_idle_<n>: what a person of a place says when clicked and it is not their part
  if (idles.length) out[id + '_idle'] = idles;
});
process.stdout.write(JSON.stringify(out, null, 1));
/* a summary of the hero stories' lines goes to the error stream, so it does not end up in the JSON */
{ const mine = Object.keys(out).filter(g => /^(ly|rn)_/.test(g)), who = {}; mine.forEach(g => out[g].forEach(l => { if (l) who[l.w || '(storyteller)'] = (who[l.w || '(storyteller)'] || 0) + 1; }));
  process.stderr.write('Hero stories of Book One: ' + mine.length + ' groups, ' + mine.reduce((n, g) => n + out[g].filter(Boolean).length, 0) + ' lines. Speakers: ' + Object.keys(who).sort((a, b) => who[b] - who[a]).map(k => k + ' ' + who[k]).join(', ') + '\n'); }
