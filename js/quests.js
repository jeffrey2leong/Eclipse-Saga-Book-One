/* Eclipse Saga: quests. A townsperson asks for something; the quest log lists what is open and what is done.
   A quest has a giver (a person in a walkable town), things it needs, and a reward. When 'to' is set, the quest is
   handed in to another person, in another town. 'after' = a quest that must be finished first (a chain);
   'when' = a story flag that must be set before it is offered.
   needs:  mats { shell: 3 }   bring these materials (they are handed over)
           quiz { cyber: 3 }   have this many questions of a subject solved
           side 'pond'         have visited this side place on a region map
           fight [...]         a fight that starts when everything else is ready
   G.q[<quest>] is 'on' or 'done'. The three spoken lines of each quest are offer, wait and done (voice files quest_<id>_0..2). */
const QUESTS = {
  shells: { name: 'Shells for Mira', town: 'tidewatch', giver: 'mira', needs: { mats: { shell: 3 } }, reward: { gil: 120, items: { ether: 1 } },
    want: 'Bring Mira 3 Reef Shells. Reef Crawlers on the Sunken Coast drop them.',
    offer: 'The crawlers have smashed every lobster pot I own. If you could bring me three good reef shells, I can mend them. I will pay.',
    wait: 'Three reef shells, that is all I need. The crawlers on the coast carry them.', done: 'Oh, these are perfect! Here, take this, and my thanks.' },
  strongbox: { name: 'Bram\'s Strongbox', town: 'tidewatch', giver: 'bram', after: 'shells', needs: { quiz: { cyber: 3 }, fight: ['imp', 'imp', 'crawler'] }, reward: { gil: 200, wear: 'band' },
    want: 'Solve 3 of Bram\'s questions about keeping secrets safe, then help him catch the thieves at the strongbox.',
    offer: 'Someone has been at the village strongbox, three nights running. Help me think like a thief first: answer three of my questions. Then we set a trap.',
    wait: 'Three of my questions first. A guard who cannot think like a thief catches nobody.', done: 'Imps! Imps with a stolen key. Well fought. The village owes you, and so do I. Take this band.' },
  remedy: { name: 'Sato\'s Remedy', town: 'tidewatch', giver: 'sato', when: 'shrine1', needs: { side: 'pond' }, reward: { items: { hipotion: 2 }, wear: 'locket' },
    want: 'Find the Firefly Pond in the Ember Forest for Old Sato.',
    offer: 'There is a pond in the Ember Forest where the fireflies gather. Its water is the best medicine I know. I am too old to walk there. Would you find it for me?',
    wait: 'The Firefly Pond, in the Ember Forest. You will know it by the light.', done: 'You found it, and it still shines! Then the forest is not lost. Take these. I made them from the last water I had.' },
  letter: { name: 'A Letter to Ironhold', town: 'tidewatch', giver: 'elder', when: 'shrine2', to: { town: 'ironhold', person: 'hale' }, needs: {}, reward: { gil: 500 },
    want: 'Carry the Elder\'s letter to Captain Hale in Ironhold.',
    offer: 'You are going to the mountains. Captain Hale of Ironhold was a girl in this village once. Take her this letter. She should know what is coming.',
    wait: 'The letter is for Captain Hale, at the gate of Ironhold.', done: 'From the Elder? Give it here. So it has reached the sea too. Thank you for carrying this. Ironhold pays its messengers.' },
  ledger: { name: 'The Gate Ledger', town: 'ironhold', giver: 'hale', after: 'letter', needs: { quiz: { cyber: 6 }, side: 'mine' }, reward: { gil: 600, wear: 'charm' },
    want: 'Solve 6 questions about keeping secrets safe in all, and clear the Old Mine in the Iron Peaks.',
    offer: 'My ledger says the Old Mine is sealed. My ears say it is not. Clear it for me. And sharpen your wits while you are at it: six of the guard\'s questions answered, between you and my watchman cousin in Tidewatch.',
    wait: 'The Old Mine, and six questions answered. A gate is held by wits as much as by iron.', done: 'The mine is quiet, and you think like a captain. Wear this. It kept me alive at the wall.' },
  weights: { name: 'Dorn\'s Lost Weights', town: 'ironhold', giver: 'dorn', needs: { mats: { plate: 2, feather: 1 } }, reward: { gil: 800, wear: 'greaves' },
    want: 'Bring Dorn 2 Iron Plates and 1 Storm Feather. Golems and harpies on the Iron Pass drop them.',
    offer: 'The harpies carried off my counterweights. I need two iron plates to cast new ones, and one storm feather for the pointer. Bring them and I will see you right.',
    wait: 'Two iron plates and a storm feather. The pass is full of both, if you can take them.', done: 'True weight again, at last! Here. And take these greaves. A miner\'s legs are his living.' },
  proof: { name: 'Ysa\'s Proof', town: 'ironhold', giver: 'ysa', needs: { quiz: { science: 6 } }, reward: { items: { elixir: 1 }, wear: 'ring' },
    want: 'Solve 6 questions about nature in all.',
    offer: 'Everyone here believes the dark sun is a curse. I believe it can be understood. Show me you think the same way: six questions of nature answered, and I will share my best work.',
    wait: 'Six questions of nature. Old Sato in Tidewatch asks them too. Truth is the same in both towns.', done: 'Six. Then you test before you believe. This elixir took me a year. It is yours.' }
};
const questState = id => G.q[id] || '';
const quizSolved = topic => QUIZ[topic].filter((x, i) => G.quiz.done[quizId(topic, i)]).length;
/* the parts of a quest still missing, as text; empty when it can be handed in (a fight, if any, comes last) */
function questMissing(id) {
  const n = QUESTS[id].needs, out = [];
  Object.keys(n.mats || {}).forEach(k => { const have = G.mats[k] || 0; if (have < n.mats[k]) out.push(MATS[k] + ' ' + have + ' of ' + n.mats[k]); });
  Object.keys(n.quiz || {}).forEach(t => { const have = quizSolved(t); if (have < n.quiz[t]) out.push(TOPIC_NAMES[t] + ' questions ' + have + ' of ' + n.quiz[t]); });
  if (n.side && !sideDone(n.side)) out.push('Visit ' + SIDE[n.side].name);
  return out;
}
const questOffered = id => { const q = QUESTS[id]; return !questState(id) && (!q.after || questState(q.after) === 'done') && (!q.when || G.flags[q.when]); };
/* the quest this person has something to say about right now, if any */
function questAt(town, pid) {
  return Object.keys(QUESTS).find(id => {
    const q = QUESTS[id], st = questState(id);
    if (st === 'done') return false;
    if (st === 'on' && q.to) return q.to.town === town && q.to.person === pid;
    return q.town === town && q.giver === pid && (st === 'on' || questOffered(id));
  });
}
function questFinish(id) {
  const q = QUESTS[id];
  Object.keys(q.needs.mats || {}).forEach(k => { G.mats[k] -= q.needs.mats[k]; });
  G.q[id] = 'done'; const got = giveReward(q.reward); autosave(); sound('evolve');
  return { w: '', t: 'Quest complete: ' + q.name + '. Received: ' + got + '.' };
}
/* talking to a person about their quest. other = what else this person does (their questions, the inn, and so on) */
function questTalk(town, person, id, other) {
  const q = QUESTS[id], st = questState(id), sp = person.speaker, v = n => 'quest_' + id + '_' + n, bye = { t: 'Something else', go: other };
  if (!st) return townSay(town, [{ w: sp, t: q.offer, v: v(0), pick: [
    { t: 'I will do it', go: () => { G.q[id] = 'on'; autosave(); sound('save'); townSay(town, [{ w: '', t: 'New quest: ' + q.name + '. ' + q.want }], null, person); } }, bye] }], null, person);
  const missing = questMissing(id);
  if (missing.length) return townSay(town, [{ w: sp, t: q.wait, v: v(1), pick: [{ t: 'I am working on it (' + missing.join('; ') + ')', go: () => showTown(town) }, bye] }], null, person);
  const finish = () => townSay(town, [{ w: sp, t: q.done, v: v(2) }, questFinish(id)], null, person);
  if (q.needs.fight) return townSay(town, [{ w: '', t: 'That night, ' + person.name.split(',')[0] + ' and the party kept watch. Just after midnight, something came for the strongbox.' }], () =>
    startBattle({ foes: q.needs.fight, bg: NODES[town].bg, state: G, canRun: false, fall: fallText, onLose: fallBack, onWin: () => { showTown(town); finish(); } }), person);
  finish();
}
function showQuests() {
  if (!G) return;
  const ids = Object.keys(QUESTS), on = ids.filter(id => questState(id) === 'on'), done = ids.filter(id => questState(id) === 'done'), open = ids.filter(questOffered);
  let h = '<h2>Quests</h2>';
  h += '<h3>In hand</h3>' + (on.length ? '<table class="list">' + on.map(id => {
    const q = QUESTS[id], miss = questMissing(id), where = q.to ? TOWN_WALK[q.to.town].people.find(p => p.id === q.to.person).name + ' in ' + NODES[q.to.town].name : TOWN_WALK[q.town].people.find(p => p.id === q.giver).name + ' in ' + NODES[q.town].name;
    return '<tr><td><b>' + esc(q.name) + '</b><br><small>' + esc(q.want) + '</small></td><td><small>' + (miss.length ? '<span class="resist">Still needed: ' + esc(miss.join('; ')) + '</span>' : '<span class="weak">Ready. Go and see ' + esc(where) + '.</span>') + '</small></td></tr>';
  }).join('') + '</table>' : '<p class="small">None. People in the towns have troubles: walk up and talk to them.</p>');
  if (open.length) h += '<h3>Someone needs help</h3><p class="small">' + open.map(id => esc(TOWN_WALK[QUESTS[id].town].people.find(p => p.id === QUESTS[id].giver).name + ' in ' + NODES[QUESTS[id].town].name)).join(' &nbsp;&middot;&nbsp; ') + '</p>';
  h += '<h3>Done</h3>' + (done.length ? '<p>' + done.map(id => esc(QUESTS[id].name) + ' &#10003;').join(' &nbsp;&middot;&nbsp; ') + '</p>' : '<p class="small">None yet.</p>');
  h += stQuestHtml();                                                  // the heroes' own stories: open, waiting to be started, told
  openModal(h);
}
