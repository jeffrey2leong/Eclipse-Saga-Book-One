/* Plays, at high speed, every optional part of Book One that the story robot (playtest.js) does not reach:
   every side place, every quest, every hunt, the hidden super boss, all three relics, all five runes, the dragon at
   each stage, and the three later dungeons end to end. Fights are real fights on AUTO.
   Part 9: the hero stories, each chapter from its start to its end (see storyPart): Lyra's with the party, Ren's as a switch
   chapter with its companion, a lost fight, wrong answers, a save and reload in the middle, the evolution and the return.
   Load this file in the game page (after tools/layoutcheck.js, so the new screens are measured too), then run:  checkAll(40)
   It returns one line per part: ok or what went wrong. */
async function checkAll(speed) {
  const K = speed || 40, realNow = performance.now.bind(performance), realTimeout = window.setTimeout.bind(window);
  performance.now = () => realNow() * K;
  window.setTimeout = (fn, ms, ...rest) => realTimeout(fn, (ms || 0) / K, ...rest);
  const sleep = ms => new Promise(r => realTimeout(r, ms));
  const out = {}, errors = []; let lostFights = 0, wonFights = 0;
  window.addEventListener('error', e => errors.push(String(e.message)));
  /* drive the game until done() is true: speak through scenes, pick a reply with choose(texts), fight on AUTO */
  const drive = async (done, choose, limit) => {
    for (let n = 0; n < (limit || 4000); n++) {
      await sleep(25);
      if (done()) return true;
      if (mode === 'story' && story) {
        const p = story.lines[story.i].pick;
        if (p) { const k = choose ? choose(p.map(x => x.t)) : 0; storyPick(k < 0 ? 0 : k); } else { storyNext(); storyNext(); }
        continue;
      }
      if (mode === 'battle') {
        if (!auto) toggleAuto();
        if (!ended) continue;
        const defeat = $('over').textContent.includes('DEFEAT'); if (defeat) lostFights++; else wonFights++;
        const b = [...$('over').querySelectorAll('button')]; (defeat ? b[b.length - 1] : b[0]).click(); continue;
      }
      if (mode === 'dungeon') { dungeonAuto(); continue; }
      if (modalOpen()) closeModal();
    }
    return false;
  };
  const strong = () => { G.party.forEach(m => { const st = statsFor(G, m); m.hp = st.hp; m.mp = st.mp; }); Object.keys(ITEMS).forEach(k => { G.items[k] = ITEMS[k].max; }); };
  const person = (town, pid) => TOWN_WALK[town].people.find(p => p.id === pid);
  const rightOf = texts => { for (const t of Object.keys(QUIZ)) for (const q of QUIZ[t]) if (texts.includes(q.a[0]) && q.a.every(a => texts.includes(a))) return texts.indexOf(q.a[0]); return -1; };
  const pickText = word => texts => { const r = rightOf(texts); return r >= 0 ? r : Math.max(0, texts.findIndex(t => t.includes(word))); };
  try {
    /* a party at the end of chapter 4, before the last boss */
    G = trialState(22, 4, ['kai', 'lyra', 'ren']);
    Object.assign(G.flags, { intro: true, lyra: true, ren: true, ironhold: true, drake: true, warden: true, vega: true, shrine1: true, shrine2: true, shrine3: true });
    G.clears = { coast: 3, emberwood: 3, pass: 3, causeway: 3 }; G.node = 'causeway'; G.town = 'ironhold'; G.gil = 9000; strong();

    /* 1. every side place and hidden cache (the Altar and the Wyrm need the ending: later) */
    for (const id of Object.keys(SIDE).filter(k => k !== 'wyrm' && k !== 'altar' && SIDE[k].kind !== 'story')) {   // the place of a hero story is played in part 9
      strong(); showMap(); await sleep(60);
      if (!sideOpen(id)) { out['side ' + id] = 'NOT OPEN'; continue; }
      let tries = 0; while (!sideDone(id) && tries++ < 3) { strong(); sideEnter(id); await drive(() => mode === 'map' || mode === 'town', pickText('zzz')); }
      out['side ' + id] = sideDone(id) ? 'ok' : 'NOT DONE';
    }

    /* 2. every quest, in order: take it, meet its needs, hand it in */
    for (const id of Object.keys(QUESTS)) {
      const q = QUESTS[id]; strong();
      if (!questOffered(id)) { out['quest ' + id] = 'NOT OFFERED'; continue; }
      showTown(q.town); await sleep(80); questTalk(q.town, person(q.town, q.giver), id, () => showTown(q.town));
      await drive(() => mode === 'town', pickText('I will do it'));
      if (G.q[id] !== 'on') { out['quest ' + id] = 'NOT TAKEN'; continue; }
      Object.keys(q.needs.mats || {}).forEach(k => { G.mats[k] = Math.max(G.mats[k] || 0, q.needs.mats[k]); });           // as if dropped by fiends
      Object.keys(q.needs.quiz || {}).forEach(t => { for (let i = 0; i < q.needs.quiz[t]; i++) G.quiz.done[quizId(t, i)] = true; });   // as if answered in town
      const miss = questMissing(id); if (miss.length) { out['quest ' + id] = 'STILL MISSING ' + miss.join('; '); continue; }
      const end = q.to || { town: q.town, person: q.giver };
      if (questAt(end.town, end.person) !== id) { out['quest ' + id] = 'WRONG PERSON'; continue; }
      showTown(end.town); await sleep(80); questTalk(end.town, person(end.town, end.person), id, () => showTown(end.town));
      await drive(() => mode === 'town' && G.q[id] === 'done', null);
      out['quest ' + id] = G.q[id] === 'done' ? 'ok' : 'NOT FINISHED';
    }

    /* 3. the four hunts */
    for (const id of Object.keys(HUNTS)) {
      const h = HUNTS[id]; let tries = 0;
      while (!G.hunts[id] && tries++ < 4) { strong(); showTown(h.town); await sleep(80); huntPost(h.town, person(h.town, 'board'), id); await drive(() => mode === 'town' || mode === 'map', pickText('Take the hunt')); }
      out['hunt ' + id] = G.hunts[id] ? 'ok after ' + tries + ' tr' + (tries === 1 ? 'y' : 'ies') : 'NOT BEATEN';
    }

    /* 4. the three relics, woken by a blacksmith */
    out['relics ready'] = relicReady().join(' ') || 'NONE';
    for (const id of ['kai', 'lyra', 'ren']) {
      const before = sheet(G.party.find(m => m.id === id)).atk; showTown('ironhold'); await sleep(80);
      if (!relicReady().includes(id)) { out['relic ' + id] = 'NOT READY'; continue; }
      relicWake('ironhold', person('ironhold', 'smith2'), id); await drive(() => mode === 'town', null);
      out['relic ' + id] = G.gear[id].w === 5 && gearName(id, 'w') === RELICS[id].name ? 'ok, Attack ' + before + ' to ' + sheet(G.party.find(m => m.id === id)).atk : 'NOT AWAKE';
    }

    /* 5. all five runes: the price is taken, the numbers move, the two battle runes act */
    for (const k of Object.keys(RUNES)) {
      const r = RUNES[k], m = G.party[0]; Object.keys(r.cost).forEach(x => { G.mats[x] = r.cost[x]; }); G.gear.kai.r = null;
      const a = sheet(m); showTown('ironhold'); await sleep(60); setRune('ironhold', 'kai', k); await sleep(60); closeModal(); const b = sheet(m);
      const paid = Object.keys(r.cost).every(x => G.mats[x] === 0), moved = !r.mods || Object.keys(r.mods).every(s => b[s] > a[s]);
      let acted = true;
      if (r.onHit) {
        acted = false; strong(); startBattle({ foes: ['golem'], bg: 'peaks', state: G, canRun: true, noReward: true }); const f = units.find(u => !u.hero); f.hp = f.max = 500000;
        for (let n = 0; n < 40 && !acted; n++) { for (let i = 0; i < 400; i++) { if (active && active.id === 'kai' && !busy) break; if (active && active.hero && !busy) doGuard(); await sleep(20); } doAttack(); await sleep(60); acted = hasSt(f, r.onHit[0]); }
        leaveBattle();
      }
      out['rune ' + k] = G.gear.kai.r === k && paid && moved && acted ? 'ok' : 'FAILED set ' + (G.gear.kai.r === k) + ' paid ' + paid + ' numbers ' + moved + ' in battle ' + acted;
    }

    /* 6. the dragon at each stage: summoned, breathes three times, flies off */
    for (const stage of [1, 2, 3]) {
      strong(); G.dragon = { stage, fed: 0, wins: 5, food: { Fire: 3 } };
      startBattle({ foes: ['golem'], bg: 'peaks', state: G, canRun: true, noReward: true }); const f = units.find(u => !u.hero); f.hp = f.max = 500000;
      for (let i = 0; i < 400; i++) { if (active && active.hero && !busy) break; await sleep(20); }
      active.ki = 3; doSummon(); await sleep(60); const seen = !!dragonOut(), hp0 = f.hp; let breaths = 0, gone = false;
      for (let i = 0; i < 3000 && !gone; i++) { if (active && active.hero && !busy) doGuard(); const d = dragonOut(); if (d) breaths = Math.max(breaths, DRAGON.turns - d.left); else if (seen) gone = true; await sleep(20); }
      out['dragon stage ' + stage] = seen && gone && hp0 - f.hp > 0 ? 'ok, three breaths did ' + Math.round(hp0 - f.hp) + ' damage, then it flew off' : 'FAILED seen ' + seen + ' gone ' + gone;
      leaveBattle();
    }

    /* 7. the three later dungeons, end to end (the first was played by hand) */
    for (const id of ['heartwood', 'summit', 'tower']) {
      strong(); G.dg = {}; G.dragon = null; const bf = NODES[id].boss; delete G.flags[bf];              // as on the first visit, before its boss
      showMap(); await sleep(60); enterNode(id);
      for (let i = 0; i < 200 && mode !== 'dungeon'; i++) await sleep(25);
      const okRun = await drive(() => { if (mode === 'dungeon' || mode === 'story' || mode === 'battle') strong(); return !!(G.dg[id] && G.dg[id].open) && mode !== 'story' && mode !== 'battle'; }, pickText('zzz'), 9000);
      out['dungeon ' + id] = okRun ? 'ok, door opened' + (id === 'heartwood' ? ', egg ' + (G.dragon ? 'found' : 'NOT FOUND') : '') : 'NOT FINISHED (room ' + (G.dg[id] ? G.dg[id].room : '?') + ', mode ' + mode + ')';
      if (mode === 'dungeon') leaveDungeon(); await sleep(80); G.flags[bf] = true;
    }

    /* 8. after the ending: the last cache and the hidden super boss */
    G.flags.done = true; G.node = 'causeway'; strong();
    showMap(); await sleep(60); sideEnter('altar'); await drive(() => mode === 'map', null); out['side altar'] = sideDone('altar') ? 'ok' : 'NOT DONE';
    out['wyrm open'] = sideOpen('wyrm') ? 'ok' : 'NOT OPEN';
    G.dragon = { stage: 3, fed: 18, wins: 5, food: { Fire: 9 } }; let tries = 0;
    while (!sideDone('wyrm') && tries++ < 6) { strong(); showMap(); await sleep(60); sideEnter('wyrm'); await drive(() => mode === 'map' || mode === 'town', null, 9000); }
    out['wyrm'] = sideDone('wyrm') ? 'ok after ' + tries + ' tr' + (tries === 1 ? 'y' : 'ies') + ', Sun Crest ' + (G.wear.suncrest ? 'given' : 'NOT GIVEN') : 'NOT BEATEN in ' + (tries - 1) + ' tries';
    const c = cleanState({ state: JSON.parse(JSON.stringify(G)) });
    out['save keeps it all'] = Object.keys(QUESTS).every(id => c.q[id] === 'done') && Object.keys(HUNTS).every(id => c.hunts[id]) && c.gear.kai.w === 5 && c.gear.kai.r === G.gear.kai.r && c.dragon.stage === 3 && c.flags.side_wyrm ? 'ok' : 'FAILED';
    /* ---------- THE HERO STORIES (the same text in the checkall.js of both books) ----------
       storyPart(id, make, more) plays one chapter from its start to its end as a child would meet it: the townsperson's
       offer ("Not now" first, then yes) or the place where the hero leaves; every question and choice answered wrong once;
       the first fight lost (it must cost nothing, and the next try must be easier); in a switch chapter the top bar, the
       Party screen, no ship, no SUMMON, the companion who acts alone and cannot be hurt or aimed at, and a save and reload
       in the middle; the evolution scene and its numbers; the "Back with Kai" card and the return fight with the finishing
       move ready; then the finishing move itself, the Party screen, the quest log and what a save keeps. */
    const storyPart = async (id, make, more) => {
      const ch = STORIES[id], hero = ch.hero, name = HEROES[hero].name, solo = ch.mode === 'switch', bad = [], need = (ok, what) => { if (!ok) bad.push(what); };
      make(); strong(); G.lost = {}; G.chap = {}; G.evo = Object.assign({}, G.evo); delete G.evo[hero];
      const m = () => G.party.find(p => p.id === hero), bagOf = it => Object.keys(it).reduce((n, k) => n + (it[k] || 0), 0), others = () => G.party.filter(p => p.id !== hero).map(p => p.lvl + ':' + p.xp).join();
      const before = { gil: G.gil, node: G.node, town: G.town, ids: G.party.map(p => p.id).join(), others: others(), lvl: m().lvl };
      const seen = { wrong: 0, lost: 0, lostCost: '', cards: [], bar: '', soloParty: '', ways: -1, reload: null, cardReload: null, evolveLine: false, mate: '', mateBad: '', mateActed: false, summon: false, od: false, backOthers: null, backPlace: null, retTeam: '', retOd: false, easier: null, said: {}, hp0: 0 };
      let lose = 1, declined = false, reloadAt = solo ? 2 : -1, tok = -1, lostHp = 0; const wrongQ = {};
      const run = async (done, limit) => {
        for (let n = 0; n < (limit || 9000); n++) {
          await sleep(25);
          if (done()) return true;
          if (mode === 'story' && story) {
            const l = story.lines[story.i]; if (/ evolved: /.test(l.t)) seen.evolveLine = true; (more && more.probes || []).forEach(p => { if (l.t.includes(p)) seen.said[p] = true; }); if (seen.idle && l.t === seen.idle) seen.idleHeard = true;
            if (!l.pick) { storyNext(); storyNext(); continue; }
            const texts = l.pick.map(x => x.t); let k = stPick(texts);
            if (k >= 0 && !wrongQ[l.t]) { wrongQ[l.t] = true; seen.wrong++; k = (k + 1) % texts.length; }           // every question and every choice: a wrong reply first
            else if (k < 0 && texts.includes('Not now') && !declined) { declined = true; k = texts.indexOf('Not now'); }   // the offer: "Not now" first
            storyPick(k < 0 ? 0 : k); continue;
          }
          if (mode === 'card') {
            const text = $('screen').textContent.trim(); if (seen.cards[seen.cards.length - 1] !== text) { seen.cards.push(text); const p = typeof layoutProblems === 'function' ? layoutProblems() : []; if (p.length) bad.push('card layout: ' + p.join('; ')); }
            if (text.startsWith('Back with Kai')) {
              seen.backOthers = others() === before.others; seen.backPlace = G.node === before.node && G.town === before.town && !G.solo && !!G.gone[hero];
              if (ch.ret.now() && seen.cardReload === null) { G = parseSave(saveText()).state; showMap(); await sleep(60); seen.cardReload = mode === 'story' && !!G.gone[hero]; continue; }   // the game is closed on this card: the next load plays the return
            }
            stCardGo(); continue;
          }
          if (mode === 'chapter') {
            if (stWalk) continue;
            { const p = typeof layoutProblems === 'function' ? layoutProblems() : [], k = 'chapter screen, part ' + ((G.chap[id] || 0) + 1) + ': ' + p.join('; '); if (p.length && !bad.includes(k)) bad.push(k); }
            if (solo && G.solo) {
              seen.bar = $('screen').querySelector('.topbar b').textContent; seen.soloParty = stPartyList().map(p => p.id).join(); seen.ways = Travel.ways().length;
              if ((G.chap[id] || 0) === reloadAt) { reloadAt = -1; G = parseSave(saveText()).state; showMap(); await sleep(60); seen.reload = mode === 'chapter' && !!G.solo && (G.chap[id] || 0) === 2 && $('screen').textContent.includes(ch.steps[2].goal); continue; }   // a save made in the middle, loaded again
            }
            if (stPlaceNow && !seen.place) {                              // a place to walk in: the list instead ("Menu") and back; then the marker is clicked, the hero walks there and the part begins
              const mark = document.querySelector('#screen .node.spot.goal'), hint = $('screen').querySelector('.goalbar'), at = G.chap[id] || 0;
              seen.place = { lead: Town3D.leadKey, mark: !!mark, hint: hint ? hint.textContent : '' };
              stMenu(); await sleep(40); seen.place.menu = !!$('screen').querySelector('.side') && $('screen').textContent.includes('Walk around') && !stPlaceNow; stShow(id); await sleep(40); seen.place.back = !!stPlaceNow;
              document.querySelector('#screen .node.spot.goal').click(); seen.place.ordered = !!Town3D.target && !!stPlaceNow && !!stPlaceNow.going; let moved = false; for (let k = 0; k < 600 && !moved; k++) { await sleep(20); moved = mode !== 'chapter' || (G.chap[id] || 0) !== at; }
              seen.place.began = moved; continue;   // (how far the hero got is not measured: a hidden window draws few frames, and the part then begins by itself)
            }
            { const idler = stPlaceNow && !seen.idle && stPlaceNow.people.find(p => p.id !== stPlaceNow.who && p.idle), body = idler && Town3D.people.find(q => q.id === idler.id);   // someone who is not the person of this part: clicked, they say their own line
              if (body) { seen.idle = idler.idle; stPlaceClick(body, 0, 0); for (let k = 0; k < 600 && mode === 'chapter'; k++) await sleep(20); continue; } }
            stAuto(); continue;
          }
          if (mode === 'battle') {
            if (!auto) toggleAuto();
            if (!ended) {
              const mate = units.find(u => u.ally && u.act), h = U(hero);
              if (mate) { seen.mate = mate.name; if (mate.hp !== 1) seen.mateBad = 'was hurt'; if (mate.turns > 0) seen.mateActed = true; const t0 = target; setTarget(mate.id); if (target === mate) { seen.mateBad = 'can be aimed at'; target = t0; } }
              if (solo && G.solo && [...$('menu').querySelectorAll('.row')].some(r => r.textContent.startsWith('SUMMON'))) seen.summon = true;
              if ($('banner').textContent.includes(EVO[hero].od.toUpperCase())) seen.od = true;
              if (tok !== battleTok) {                                   // a new fight
                tok = battleTok;
                if (B.story && !B.ally && ch.ret && B.foes === ch.ret.foes) { seen.retTeam = heroes().map(u => u.id).join(); seen.retOd = !!h && (h.od >= 100 || seen.od); }
                if (B.story && lostHp) { seen.easier = foes()[0].max < lostHp; lostHp = 0; }
                if (lose > 0 && B.story) { lose--; lostHp = foes()[0].max; seen.hp0 = { gil: G.gil, bag: bagOf(JSON.parse(battleSnap).items) }; units.concat(bench).forEach(u => { if (u.hero) u.hp = Math.min(u.hp, 1); else if (!u.ally) { u.atk = 1e7; u.next = 0; } }); }   // this fight will be lost
              }
              continue;
            }
            const defeat = $('over').textContent.includes('DEFEAT'), b = [...$('over').querySelectorAll('button')]; if (defeat) lostFights++; else wonFights++;
            (defeat ? b[b.length - 1] : b[0]).click();
            if (defeat) { seen.lost++; await sleep(50); seen.lostCost = G.gil === seen.hp0.gil && bagOf(G.items) === seen.hp0.bag && G.lost[id] === 1 && m().hp === statsFor(G, m()).hp ? 'nothing' : 'Sol ' + seen.hp0.gil + ' to ' + G.gil + ', bag ' + seen.hp0.bag + ' to ' + bagOf(G.items) + ', lost count ' + G.lost[id] + ', HP ' + m().hp; }
            continue;
          }
          if (modalOpen()) closeModal();
        }
        return false;
      };
      /* the start */
      if (ch.start) {
        need(stTownButtons(ch.start.town).length === 1, 'no button in the town menu'); showQuests(); need($('modalBody').textContent.includes(ch.start.hint), 'the quest log does not say who has a story to start'); closeModal();
        showTown(ch.start.town); await sleep(80); let other = false;
        need(stAt(ch.start.town, ch.start.person, () => { other = true; showTown(ch.start.town); }), 'the townsperson does not offer it'); await run(() => other, 600);
        need(other, '"Not now" does not lead on to the person\'s usual talk'); await sleep(60);
        stAt(ch.start.town, ch.start.person, () => showTown(ch.start.town)); await run(() => !!G.flags[id + '_open'] && (mode === 'map' || mode === 'chapter'), 2000);
      } else { showMap(); await sleep(60); enterNode(more.leave); await run(() => !!G.flags[id + '_open'] && mode === 'chapter', 2000); }
      need(!!G.flags[id + '_open'], 'it did not start');
      if (ch.spot) {
        await sleep(60); need(mode === 'map' && [...document.querySelectorAll('#screen .node.spot span')].some(s => s.textContent.includes(SIDE[ch.spot].name)), 'the new place is not on the map');
        showQuests(); need($('modalBody').textContent.includes('Go to ' + SIDE[ch.spot].name), 'the quest log does not show the open story'); closeModal();
        G.at = ch.spot; showMap(); await sleep(40); travelSide(ch.spot); await sleep(60); need(mode === 'chapter', 'the place does not open the chapter screen');
      }
      /* the whole chapter, to its last scene (and, when the hero comes back at once, through the return fight) */
      const ended2 = await run(() => !!G.flags[id + '_done'] && (mode === 'map' || mode === 'town') && (!ch.ret || !ch.ret.now() || !!G.flags[id + '_back']));
      need(ended2, 'NOT FINISHED: step ' + (G.chap[id] || 0) + ', mode ' + mode);
      const st = statsFor(G, m()), plain = heroStats(hero, m().lvl, G.form, G.gear[hero]), steps = ch.steps.filter(s => s.kind === 'ask' || s.kind === 'choose').length;
      need(G.evo[hero] === 1 && seen.evolveLine, 'the evolution scene was not played');
      need(st.hp === Math.round(plain.hp * EVO_STEP.hp) && Math.abs(st.atk / plain.atk - EVO_STEP.atk) < 1e-9 && Math.abs(st.mag / plain.mag - EVO_STEP.mag) < 1e-9, 'evolved numbers: HP ' + plain.hp + ' to ' + st.hp);
      need(evoOdName(G, hero) === EVO[hero].od && evoSpell(G, { hero: true, id: hero }, HEROES[hero].el) === EVO_STEP.spell && evoWeak(G, { hero: true, id: hero }, 1.5) === EVO_STEP.weak && evoWeak(G, { hero: true, id: 'kai' }, 1.5) === 1.5, 'element rules');
      need(seen.wrong === steps, 'wrong answers tried: ' + seen.wrong + ' of ' + steps);
      need(seen.lost === 1 && seen.lostCost === 'nothing' && seen.easier === true, 'the lost fight: lost ' + seen.lost + ', cost ' + seen.lostCost + ', easier ' + seen.easier);
      need(G.gil > before.gil && G.party.map(p => p.id).join() === before.ids && G.node === before.node && G.town === before.town, 'Sol, party or place: ' + before.gil + ' to ' + G.gil + ', ' + G.node + ', ' + G.town);
      if (solo) {
        need(seen.bar === name + '\'s story', 'top bar: ' + seen.bar); need(seen.soloParty === hero, 'Party screen in the story: ' + seen.soloParty); need(seen.ways === 0, 'a ship can sail in the middle of the story');
        need(seen.reload === true, 'save and reload in the middle'); need(!seen.summon, 'SUMMON is offered'); need(!!seen.mate && !seen.mateBad && seen.mateActed, 'the companion: ' + (seen.mate || 'none') + ' ' + seen.mateBad + (seen.mateActed ? '' : ' never acted'));
        need(seen.cards.length === 2 && seen.cards[0].startsWith('Meanwhile, ' + name) && seen.cards[1].startsWith('Back with Kai'), 'cards: ' + seen.cards.map(c => c.slice(0, 30)).join(' | '));
        need(seen.backOthers === true && seen.backPlace === true, 'back with Kai: others unchanged ' + seen.backOthers + ', place ' + seen.backPlace);
        need(!G.solo, 'still in the story');
        if (ch.ret.now()) need(seen.cardReload === true && !!G.flags[id + '_back'] && !G.gone[hero] && seen.retTeam.split(',').includes(hero) && seen.retTeam.split(',').includes('kai') && seen.retOd && seen.od, 'the return: reload on the card ' + seen.cardReload + ', team ' + seen.retTeam + ', gauge full ' + seen.retOd + ', finishing move used ' + seen.od);
      }
      if (window.Town3D && Town3D.ok && ch.places) {
        const pl = seen.place || {}, leads = String(pl.lead).split('|'), leadOk = solo ? leads.includes(hero + '_walk') && leads.every(f => f.indexOf(hero) === 0) : pl.lead === 'kai_walk';   // the hero of a switch chapter walks with its own model (the evolved walk model, the walk model, then the battle model), never Kai's
        need(pl.mark && pl.hint.includes('Next:') && pl.hint.includes('Click') && pl.menu && pl.back && pl.began && pl.ordered && leadOk, 'the place to walk in: ' + JSON.stringify(pl));
        if (Object.keys(ch.people || {}).some(k => ch.people[k].idle)) need(seen.idleHeard === true, 'a person of the place does not say their line when clicked');
      }
      if (more && more.after) await more.after({ need, run, seen, more: n => { lose = n; }, m });
      /* the finishing move, used by hand: the new name is in the menu, it does damage, and it does its one more thing */
      {
        strong(); G.team = ['kai', hero].concat(G.party.map(p => p.id).filter(k => k !== 'kai' && k !== hero && !stOut(G, k))).slice(0, 3);
        startBattle({ foes: ch.steps.find(s => s.kind === 'fight').foes, bg: ch.bg, state: G, canRun: true, noReward: true }); if (auto) toggleAuto();
        foes().forEach(f => { f.hp = f.max = 5e6; f.atk = 1; }); let mine = false;
        for (let n = 0; n < 80 && !mine; n++) { let free = false; for (let i = 0; i < 600 && !free; i++) { free = !!active && active.hero && !busy && !ended; if (!free) await sleep(15); } if (!free) break; if (active.id === hero) mine = true; else { doGuard(); await sleep(30); } }
        if (!mine) bad.push('the finishing move: ' + name + ' had no turn');
        else {
          const a = active; a.od = 100; heroes().forEach(h => { h.hp = Math.round(h.max * 0.5); h.st = {}; }); const hp0 = foes().reduce((n, f) => n + f.hp, 0), mineHp = a.hp; render();
          const row = [...$('menu').querySelectorAll('.row')].find(r => r.textContent.startsWith('FINISHER')), shown = !!row && row.textContent.includes(EVO[hero].od); let twelve = false, effect = false;
          doOverdrive();
          for (let i = 0; i < 400 && !effect; i++) {
            await sleep(8); if (pops.some(p => p.text === 'TWELVE!')) twelve = true;
            effect = hero === 'lyra' ? alive(heroes()).every(h => h.hp > h.max * 0.6) : hero === 'ren' ? alive(heroes()).every(h => hasSt(h, 'protect')) : hero === 'suri' ? twelve : a.hp >= mineHp + Math.round(a.max * 0.2) - 1;
          }
          const dmg = hp0 - foes().reduce((n, f) => n + f.hp, 0);
          need(shown && dmg > 0 && effect, 'the finishing move ' + EVO[hero].od + ': in the menu ' + shown + ', damage ' + Math.round(dmg) + ', its second effect ' + effect);
          seen.odDmg = Math.round(dmg);
        }
        leaveBattle(); showMap(); await sleep(60);
      }
      /* afterwards: the Party screen, the quest log, the place on the map, the save */
      showParty(); await sleep(60); need($('modalBody').textContent.includes('Evolved: ' + EVO[hero].title) && $('modalBody').textContent.includes('Finisher: ' + EVO[hero].od), 'the Party screen does not show the evolved form'); { const p = typeof layoutProblems === 'function' ? layoutProblems() : []; if (p.length) bad.push('party layout: ' + p.join('; ')); } closeModal();
      showQuests(); need($('modalBody').textContent.includes(ch.name + ' \u2713'), 'the quest log does not show the story as told'); closeModal();
      if (ch.spot) { need(sideDone(ch.spot), 'the place is not marked done'); G.at = ch.spot; showMap(); await sleep(40); sideEnter(ch.spot); await sleep(60); need(mode === 'map', 'a told story opens again'); }
      const c = cleanState({ state: JSON.parse(JSON.stringify(G)) });
      need(!!c && c.evo[hero] === 1 && c.flags[id + '_open'] && c.flags[id + '_done'] && c.chap[id] === ch.steps.length && !c.solo && !Object.keys(c.gone).length && Object.keys(c.lost).length === 0 && c.party.find(p => p.id === hero).hp === statsFor(G, m()).hp, 'the save does not keep it: ' + (c ? JSON.stringify([c.evo, c.chap, c.lost, c.gone, c.solo || null]) : 'no save'));
      return bad.length ? 'FAILED ' + bad.join('; ') : 'ok: ' + (ch.start ? 'offered, declined, then started' : 'the hero left by himself') + '; ' + seen.wrong + ' wrong replies asked again; a lost fight cost nothing and the next try was easier; ' +
        (seen.place ? 'walked to the thing to click; ' : '') + (solo ? 'played as ' + name + ' alone with ' + seen.mate + ', saved and reloaded in the middle, no ship; back with Kai at ' + NODES[G.node].name + '; ' : '') + name + ' Lv ' + m().lvl + ' evolved: ' + EVO[hero].title + ', HP ' + plain.hp + ' to ' + st.hp + ', ' + EVO[hero].od + ' did ' + seen.odDmg + '; reward ' + (G.gil - before.gil) + ' Sol';
    };

    /* 9. the hero stories of Book One: Lyra's chapter (with the party) at two strengths, and Ren's (a switch chapter) */
    const early = lvl => () => { G = trialState(lvl, 1, ['kai', 'lyra']); Object.assign(G.flags, { intro: true, lyra: true, drake: true, shrine1: true }); G.clears = { coast: 3 }; G.node = G.town = 'tidewatch'; G.gil = 500; };
    const five = lvl => () => { G = trialState(lvl, 4, ['kai', 'lyra', 'ren', 'suri', 'vega']); FLAGS.forEach(f => { if (!/^(ly|rn|side_ly)_/.test(f)) G.flags[f] = true; }); PATH.forEach(k => { if (NODES[k].type === 'field') G.clears[k] = 3; }); G.node = G.town = 'tidewatch'; G.gil = 500; G.evo = { suri: 1, vega: 1 }; G.dragon = { stage: 3, fed: 18, wins: 5, food: { Fire: 9 } }; };
    out['story ly (Lyra: The Two Flames), Kai Lv 6, two heroes'] = await storyPart('ly', early(6));
    out['story ly, Lv 34, five heroes come back from Book Two'] = await storyPart('ly', five(34));
    const guard = lvl => () => { G = trialState(lvl, 3, ['kai', 'lyra', 'ren']); Object.assign(G.flags, { intro: true, lyra: true, ren: true, ironhold: true, drake: true, warden: true, vega: true, shrine1: true, shrine2: true, shrine3: true }); G.clears = { coast: 3, emberwood: 3, pass: 3 }; G.node = G.town = 'ironhold'; G.gil = 500; G.dragon = { stage: 2, fed: 9, wins: 5, food: { Fire: 3 } }; };
    out['story rn (Ren: The Long Watch), Lv 11, a switch chapter'] = await storyPart('rn', guard(11), { probes: ['You are two imps in a coat', 'I guard the road, and all who walk it. And you are standing on a road.'],
      after: async t => { t.need(t.seen.said['You are two imps in a coat'] && t.seen.said['I guard the road, and all who walk it. And you are standing on a road.'], 'a scene was not played'); } });
    out['story rn, Lv 34, five heroes'] = await storyPart('rn', () => { five(34)(); G.node = G.town = 'ironhold'; });
    { /* the states of the two practice modes have no evolutions; the Story scenes viewer lists every scene of the chapters with a title */
      const s = trialState(13, 4, ['kai', 'lyra', 'ren']); showTheatre(); const list = $('modalBody').textContent, raw = Object.keys(SCENES).filter(k => /^(ly|rn)_/.test(k) && !SCENE_PIECES.includes(k) && !SCENE_TITLES[k]); closeModal();
      out['story scenes viewer and trial states'] = !Object.keys(s.evo).length && !raw.length && list.includes('Hero stories') && list.includes(SCENE_TITLES.ly_evolve) && list.includes(SCENE_TITLES.rn_return) && !/\b(ly|rn)_[a-zA-Z0-9]+/.test(list) ? 'ok' : 'FAILED untitled: ' + raw.join(' ');
    }
  } catch (e) { out.CRASH = String(e && e.stack || e); }
  performance.now = realNow; window.setTimeout = realTimeout;
  out.fights = wonFights + ' won, ' + lostFights + ' lost'; out.errors = errors;
  return out;
}
