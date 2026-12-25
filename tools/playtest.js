/* Plays the whole story by itself at high speed, to check that every step works and to measure the difficulty.
   Load this file in the game page, then run:  playtest(25)
   The robot fights on auto battle, rests at inns, buys items, and when it loses a fight it goes hunting until it has
   gained a level, then tries again, like a player who trains. The result shows, for each boss: the level it was beaten
   at, how many times it was lost to first, and how many training fights were needed. */
/* playtest(6, true) is the WATCH run: slower, and story scenes are shown line by line instead of skipped */
/* The hero stories are played too: Lyra's chapter when Bram can start it (after the Water Shrine), Ren's when Captain Hale
   can (after the Metal Shrine). The result counts their fights apart: storyFights, storyLost, stories. */
async function playtest(speed, watch, resume) {                    // resume: carry on from the game as it stands, not a new game
  const K = speed || 25, realNow = performance.now.bind(performance), realTimeout = window.setTimeout.bind(window);
  performance.now = () => realNow() * K;
  window.setTimeout = (fn, ms, ...rest) => realTimeout(fn, (ms || 0) / K, ...rest);
  const sleep = ms => new Promise(r => realTimeout(r, ms));
  const log = [], errors = []; let lineSeen = null, lineAt = 0;
  let shopDue = false, lost = 0, freeHeals = 0, fights = 0, hunts = 0, guard = 0, trainTo = 0, lostHere = 0, huntsHere = 0, retryNode = '';
  window.addEventListener('error', e => errors.push(String(e.message)));
  /* the hero stories. chStart: a chapter that someone in an open town can start; chSpot: the place on the map of a chapter that is open.
     A chapter screen and a title card are pressed on by stAuto(). A lost chapter fight costs nothing and is easier the next time, so the robot does not train for it. */
  const chapters = () => Object.keys(STORIES).map(k => STORIES[k]);
  const chStart = () => (window.PLAY_NO_STORIES ? undefined : chapters().find(c => c.start && stCanStart(c) && isOpen(c.start.town)));   // PLAY_NO_STORIES: a run that starts no chapter, to compare with
  const chSpot = () => chapters().find(c => c.spot && G.flags[c.id + '_open'] && !G.flags[c.id + '_done']);
  let storyFights = 0, storyLost = 0; const storyLog = [], evolvedAt = {};
  const hurt = () => G.party.some(m => m.hp / statsFor(G, m).hp < 0.7);
  const prepare = () => {
    while (G.party.some(m => m.hp < 1) && G.items.revive > 0) useFieldItem('revive');
    let n = 0; while (hurt() && n++ < 12 && (G.items.potion > 0 || G.items.hipotion > 0)) useFieldItem(G.items.hipotion > 0 ? 'hipotion' : 'potion');
    closeModal(); if (hurt()) { fullHeal(); freeHeals++; }
  };
  const huntGround = () => { const open = PATH.filter(isOpen).filter(id => NODES[id].type === 'field' && (G.clears[id] || 0) >= 1); return open[open.length - 1]; };
  if (!(resume && G)) newGame();
  const steps = 20000 * 40 / K;                                        // the step limit allows the same playing time at any speed
  while (guard++ < steps) {
    await sleep(30);
    if (modalOpen() && mode !== 'battle') { if (G && G.flags.done) break; closeModal(); continue; }
    if (mode === 'story') {
      const pk = story && story.lines[story.i].pick, ahead = story && story.lines.find((l, i) => i > story.i && l.pick);
      if (pk) { const k = stPick(pk.map(x => x.t)); if (k >= 0) { storyPick(k); continue; } }                       // a question or a choice of a hero story: answer it
      if (story && !watch && ahead && stPick(ahead.pick.map(x => x.t)) >= 0) { storyNext(); storyNext(); continue; }   // one is coming: do not skip past it
      if (!watch || !story || pk) { storySkip(); continue; }
      const key = story.lines[story.i];                               // watch run: leave each line on screen for a moment
      if (key !== lineSeen) { lineSeen = key; lineAt = realNow(); }
      else if (realNow() - lineAt > 2400) { storyNext(); storyNext(); }
      continue;
    }
    if (mode === 'dungeon') { dungeonAuto(); continue; }
    if (mode === 'chapter' || mode === 'card') { stAuto(); continue; }  // a hero story: the card button, a rest when a hero is hurt, then the big button
    if (mode === 'battle') {
      if (!auto) toggleAuto();
      if (!ended) continue;
      const defeat = $('over').textContent.includes('DEFEAT'), names = foes().map(f => f.name).join(', '); fights++;
      if (B.story) { storyFights++; if (defeat) storyLost++; }
      if (defeat && B.story) { [...$('over').querySelectorAll('button')].pop().click(); continue; }    // a chapter fight: nothing is lost, and it is easier the next time
      if (defeat) {
        lost++; lostHere++; retryNode = G.node; trainTo = lead().lvl + 1;
        if (lost > 60) { log.push('GAVE UP at ' + names); break; }
        [...$('over').querySelectorAll('button')].pop().click(); continue;
      }
      if (B.story) { if (B.boss) storyLog.push(foes()[0].name + ': beaten by ' + heroes().concat(bench).map(u => u.name + ' Lv ' + u.lvl).join(', ') + (G.lost[B.story] ? ', after ' + G.lost[B.story] + ' lost' : '')); $('over').querySelector('button').click(); continue; }
      if (B.boss) { log.push(foes()[0].name + ': beaten at Kai Lv ' + lead().lvl + ', lost ' + lostHere + ' times first, ' + huntsHere + ' training fights, weapons ' + G.party.map(m => G.gear[m.id].w).join('') + ', armour ' + G.party.map(m => G.gear[m.id].a).join('') + ', Sol ' + G.gil); lostHere = 0; huntsHere = 0; }
      $('over').querySelector('button').click(); continue;
    }
    if (trainTo && lead().lvl >= trainTo) { trainTo = 0; shopDue = true; }
    if (mode === 'map') {
      if (mapWalk) continue;
      const smith = G.party.some(m => canForge(m.id, 'w') || canForge(m.id, 'a')), towns = PATH.filter(isOpen).filter(id => NODES[id].type === 'town');
      if ((smith || shopDue) && G.node !== towns[towns.length - 1]) { travel(towns[towns.length - 1]); continue; }
      if (smith || shopDue) { shopDue = false; enterNode(G.node); continue; }
      if (trainTo) { const g = huntGround(); if (g) { travel(g); continue; } trainTo = 0; }
      const cs = chSpot(); if (cs) { if (regionOf(G.node) !== SIDE[cs.spot].region) { pickRegion(SIDE[cs.spot].region); continue; } travelSide(cs.spot); continue; }   // a hero story is open: go to its place
      const c0 = chStart(); if (c0) { if (G.node !== c0.start.town || G.at) travel(c0.start.town); else enterNode(G.node); continue; }                                  // someone has one to start: go and see them
      const [goal] = objective(); if (!goal) break;
      travel(retryNode && isOpen(retryNode) ? retryNode : goal); retryNode = ''; continue;
    }
    if (mode === 'town') {
      { const c0 = chStart(); if (c0 && c0.start.town === G.node) { stBegin(c0.id); continue; } }
      inn(G.node); const shop = NODES[G.node].shop;
      const sold = NODES[G.node].mats || {};
      for (const slot of ['w', 'a']) for (let pass = 0; pass < 4; pass++) G.party.forEach(m => {
        const r = recipe(m.id, slot); if (!r) return;
        Object.keys(r.mats).forEach(k => { while (sold[k] && (G.mats[k] || 0) < r.mats[k] && G.gil >= sold[k] + r.fee) buyMat(G.node, k); });
        if (canForge(m.id, slot)) forge(G.node, m.id, slot);
      });
      const sells = NODES[G.node].wear || [], want = { kai: ['charm', 'ring'], lyra: ['locket', 'ring'], ren: ['fury', 'band'] }, boots = ['wind', 'travel'];
      G.party.forEach(m => [['k', want[m.id]], ['b', boots]].forEach(([slot, picks]) => {
        const pick = picks.find(k => sells.includes(k)), have = picks.indexOf(G.gear[m.id][slot]);
        if (!pick || (have >= 0 && have <= picks.indexOf(pick)) || G.gil < WEAR[pick].price + 150 || WEAR[pick].price > 1200) return;
        buyWear(G.node, pick); equipPiece(m.id, slot, pick);
      }));
      if (shop.includes('antidote')) while (G.gil >= 200 && G.items.antidote < 3 && chapterNow() >= 2) buy(G.node, 'antidote');
      if (shop.includes('remedy')) while (G.gil >= 600 && G.items.remedy < 3) buy(G.node, 'remedy');
      if (G.dragon && G.dragon.stage >= 1) ['ember', 'shell', 'thorn', 'core'].forEach(k => { let n = 0; while ((G.mats[k] || 0) > 6 && G.dragon.stage < 3 && n++ < 12 && mode === 'town') feedDragon(k); });
      if (mode === 'story') continue;                                  // the dragon grew: let its scene play
      while (G.gil >= 200 && shop.includes('hipotion') && G.items.hipotion < 8) buy(G.node, 'hipotion');
      while (G.gil >= 900 && shop.includes('megapotion') && G.items.megapotion < 3) buy(G.node, 'megapotion');
      while (G.gil >= 700 && shop.includes('hiether') && G.items.hiether < 3) buy(G.node, 'hiether');
      while (G.gil >= 60 && G.items.potion < 8) buy(G.node, 'potion');
      if (shop.includes('revive')) while (G.gil >= 500 && G.items.revive < 3) buy(G.node, 'revive');
      closeModal(); shopDue = false; showMap(); continue;
    }
    if (mode === 'field') {
      prepare();
      if (trainTo && (G.clears[G.node] || 0) >= 1) { hunts++; huntsHere++; fieldFight(G.node, true); continue; }
      if (trainTo) { showMap(); continue; }
      if ((G.clears[G.node] || 0) < 3) fieldFight(G.node, false); else { shopDue = true; showMap(); } continue;
    }
    if (mode === 'boss') {
      if (trainTo) { showMap(); continue; }
      prepare(); const b = $('screen').querySelector('.side button.primary');
      if (b && !b.textContent.startsWith('Rest')) b.click(); else showMap(); continue;
    }
  }
  performance.now = realNow; window.setTimeout = realTimeout;
  return { done: !!(G && G.flags.done), fights, storyFights, storyLost, stories: storyLog, evolved: G ? Object.keys(G.evo || {}) : [], lost, trainingFights: hunts, freeHeals, levels: G ? G.party.map(m => m.id + ' ' + m.lvl) : [], gil: G ? G.gil : 0, errors, log };
}
