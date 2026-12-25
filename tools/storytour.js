/* Story tour: plays one hero's own chapter from its start to its end at NORMAL speed, with voices and music, so that it can
   be watched. THIS FILE IS THE SAME IN EVERY BOOK. Load it in the game page, then run:
     storyTour('lyra')   storyTour('ren')        in Book One
     storyTour('suri')   storyTour('vega')       in Book Two
   Each line stays until its voice has finished (a line with no voice stays long enough to read). Questions and choices are
   answered right. In a place the hero walks to the thing to click. Fights are played on AUTO at the game's own speed.
   It ends at the last scene of a chapter played with the party, and at the "Back with Kai" card and the return fight of a
   switch chapter (Vega in a game before the Hollow King: at the map, where he is away; he comes back at the Hollow Throne).
   storyTourStop() stops it at the next step.

   It works from a fresh page: it makes a game of its own with the heroes, levels and story flags the chapter needs.
   That game is NEVER SAVED (G.noSave: autosave and "Save here" do nothing), so a tour cannot write over a real save, also
   when the page is served by the launcher. The game you had on screen is not kept in memory: go to Title and Continue.
   It returns { hero, chapter, lines, silent: [voice files that gave no sound], fights, lost, evolved, ended }. */
async function storyTour(who) {
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const speaking = () => typeof voice !== 'undefined' && !voice.paused && !voice.ended;
  const id = Object.keys(STORIES).find(k => STORIES[k].hero === who || k === who), out = { hero: who, chapter: '', lines: 0, silent: [], fights: 0, lost: 0, evolved: false, ended: '' };
  if (!id) { out.ended = 'this book has no chapter for "' + who + '". Here: ' + Object.keys(STORIES).map(k => STORIES[k].hero).join(', '); return out; }
  const ch = STORIES[id]; out.chapter = ch.name; let stop = false; window.storyTourStop = () => { stop = true; };
  /* a game of its own, at the point where this chapter opens */
  const lands = typeof LANDS !== 'undefined' ? LANDS : null, flagsOf = n => { lands.slice(0, n).forEach(l => { l.flags.forEach(f => { G.flags[f] = true; }); PATH.forEach(k => { if (NODES[k].chapter === l.chapter && NODES[k].type === 'field') G.clears[k] = 3; }); }); };
  const make = {
    ly: () => { G = trialState(8, 1, ['kai', 'lyra']); Object.assign(G.flags, { intro: true, lyra: true, drake: true, shrine1: true }); G.clears = { coast: 3 }; G.node = G.town = 'tidewatch'; },
    rn: () => { G = trialState(12, 3, ['kai', 'lyra', 'ren']); Object.assign(G.flags, { intro: true, lyra: true, ren: true, ironhold: true, drake: true, warden: true, vega: true, shrine1: true, shrine2: true, shrine3: true }); G.clears = { coast: 3, emberwood: 3, pass: 3 }; G.node = G.town = 'ironhold'; },
    su: () => { G = trialState(23, 4, ['kai', 'lyra', 'ren', 'suri']); flagsOf(1); G.flags.side_ds_cache = true; G.node = G.town = 'ds_dunehaven'; },
    vg: () => { G = trialState(30, 4, ['kai', 'lyra', 'ren', 'suri', 'vega']); flagsOf(3); G.flags.cn_arrive = G.flags.cn_gate = true; G.town = 'cn_highmesa'; G.node = 'cn_rimroad'; }
  }[id];
  if (!make) { out.ended = 'no start is written for chapter ' + id; return out; }
  if (typeof closeModal === 'function') closeModal();
  make(); G.noSave = true; G.gil = 1500; G.party.forEach(m => { const st = statsFor(G, m); m.hp = st.hp; m.mp = st.mp; });
  [id + '_open', id + '_done', id + '_back'].concat(ch.spot ? ['side_' + ch.spot] : []).forEach(f => delete G.flags[f]);
  /* hear the scene on screen to its end; a question or a choice is answered right */
  async function hear() {
    let guard = 0;
    while (mode === 'story' && story && !stop && guard++ < 400) {
      const line = story.lines[story.i], at = story.i, lines = story.lines; out.lines++;
      await sleep(900);                                              // let the voice start
      let heard = speaking(), waited = 0;
      while (speaking() && waited < 45000 && !stop) { await sleep(150); waited += 150; heard = true; }
      if (line.v && !heard) out.silent.push(line.v);
      await sleep(heard ? 500 : Math.min(5000, 1300 + String(line.t || '').length * 48));   // a line with no voice stays long enough to read
      if (mode !== 'story' || !story || story.lines !== lines || story.i !== at) continue;   // it moved on by itself
      if (line.pick) { const texts = line.pick.map(p => p.t), k = stPick(texts); await sleep(1500); storyPick(k >= 0 ? k : 0); }
      else { storyNext(); if (story && story.lines === lines && story.i === at) storyNext(); }
      await sleep(250);
    }
  }
  const told = () => !!G && !!G.flags[id + '_done'] && (mode === 'map' || mode === 'town') && (!ch.ret || !ch.ret.now() || !!G.flags[id + '_back']);
  /* the start: the townsperson's scene, or the place where the hero leaves by himself */
  if (ch.start) { showTown(ch.start.town); await sleep(1500); stBegin(id); } else { showMap(); await sleep(1200); enterNode(G.node); }
  for (let guard = 0; guard < 4000 && !stop && !told(); guard++) {
    await sleep(300);
    if (typeof modalOpen === 'function' && modalOpen() && mode !== 'battle') { closeModal(); continue; }
    if (mode === 'story') { await hear(); continue; }
    if (mode === 'card') { await sleep(5000); if (mode === 'card') stCardGo(); continue; }
    if (mode === 'chapter') {
      if (stWalk || (stPlaceNow && stPlaceNow.going)) continue;
      if (G.party.some(m => !stOut(G, m.id) && m.hp < statsFor(G, m).hp * 0.6)) { stRest(); await sleep(1200); }
      await sleep(2200); if (mode !== 'chapter') continue;
      if (stPlaceNow) stPlaceGo(); else stGo();
      for (let i = 0; i < 60 && mode === 'chapter' && !stop; i++) await sleep(250);
      continue;
    }
    if (mode === 'map') {                                             // a chapter played with the party: walk to its place on the map
      if (mapWalk) continue;
      if (ch.spot && G.flags[id + '_open'] && !G.flags[id + '_done']) { await sleep(1200); travelSide(ch.spot); await sleep(600); }
      continue;
    }
    if (mode === 'battle') {
      if (!auto) toggleAuto();
      if (!ended) continue;
      const defeat = $('over').textContent.includes('DEFEAT'), b = [...$('over').querySelectorAll('button')]; out.fights++; if (defeat) out.lost++;
      await sleep(2500); if (auto) toggleAuto(); (defeat ? b[b.length - 1] : b[0]).click(); continue;
    }
  }
  if (typeof auto !== 'undefined' && auto && mode !== 'battle') toggleAuto();
  out.evolved = !!(G && G.evo && G.evo[ch.hero]);
  out.ended = stop ? 'stopped' : told() ? (ch.mode === 'switch' ? (G.gone[ch.hero] ? 'back with Kai; ' + HEROES[ch.hero].name + ' is away and comes back later on the road' : 'back with Kai, and ' + HEROES[ch.hero].name + ' is back with the party') : 'the story is told') : 'NOT FINISHED (mode ' + mode + ')';
  if (typeof toast === 'function') toast('Story tour over. This game is not saved: go to Title to play your own.');
  return out;
}
