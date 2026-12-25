/* Eclipse Saga: abilities, support magic and status effects in battle.
   A status is a mark on a hero or a fiend that lasts some of that unit's own turns:
     good: ATK+ hits harder, DEF+ takes less, PRO halves weapon hits, VEL halves magic and special attacks,
           RNW heals each turn, HST turns come sooner, TNT fiends go for this hero
     bad:  DEF- takes more, PSN loses HP each turn, SLP misses turns until hit, SIL no magic or MP abilities, SLW turns come later
   Abilities are learned by level and cost MP or KI. They are in the ABILITY list of the battle menu. */
const STATUS = {
  atkUp: { tag: 'ATK+', good: true, name: 'Attack up' }, defUp: { tag: 'DEF+', good: true, name: 'Defence up' }, protect: { tag: 'PRO', good: true, name: 'Protect' },
  shell: { tag: 'VEL', good: true, name: 'Veil' }, regen: { tag: 'RNW', good: true, name: 'Renew' }, haste: { tag: 'HST', good: true, name: 'Haste' }, taunt: { tag: 'TNT', good: true, name: 'Taunt' },
  twice: { tag: 'x2', good: true, name: 'Check Twice' },
  defDown: { tag: 'DEF-', name: 'Defence down' }, poison: { tag: 'PSN', name: 'Poison' }, sleep: { tag: 'SLP', name: 'Sleep' }, silence: { tag: 'SIL', name: 'Silence' }, slow: { tag: 'SLW', name: 'Slow' }
};
const SKILLS = {
  kai: [{ id: 'break', name: 'Guard Break', lvl: 3, ki: 1, note: 'foe takes more' },
    { id: 'rally', name: 'Rally', lvl: 6, mp: 14, note: 'party attack up' }],
  lyra: [{ id: 'protect', name: 'Protect', lvl: 3, mp: 10, note: 'halves weapon hits' },
    { id: 'haste', name: 'Haste', lvl: 4, mp: 12, note: 'party acts sooner' },
    { id: 'cleanse', name: 'Cleanse', lvl: 5, mp: 8, note: 'cures statuses' },
    { id: 'shell', name: 'Veil', lvl: 6, mp: 10, note: 'halves magic' },
    { id: 'firestorm', name: 'Firestorm', lvl: 7, mp: 28, note: 'Fire, all foes' },
    { id: 'regen', name: 'Renew', lvl: 8, mp: 14, note: 'heals each turn' }],
  ren: [{ id: 'taunt', name: 'Taunt', lvl: 5, ki: 1, note: 'foes attack Ren' },
    { id: 'brace', name: 'Brace', lvl: 6, mp: 8, note: 'defence up, +1 KI' }],
  /* Book Two. Suri joins near level 21 and Vega near level 28: the first ability of each is known at once. */
  suri: [{ id: 'mark', name: 'Marked Shot', lvl: 1, mp: 10, note: 'weak point' },
    { id: 'shortcut', name: 'Short Cut', lvl: 23, mp: 12, note: 'faster, cures slow' },
    { id: 'three', name: 'Count of Three', lvl: 25, mp: 18, note: '3 arrows' }],
  vega: [{ id: 'cleave', name: 'Dusk Cleave', lvl: 1, mp: 16, note: 'one heavy cut' },
    { id: 'cover', name: 'Behind Me', lvl: 29, mp: 10, note: 'foes attack Vega' },
    { id: 'heart', name: 'Whole Heart', lvl: 31, mp: 20, note: 'big, costs HP' }],
  /* Book Three */
  tavi: [{ id: 'snare', name: 'Line Snare', lvl: 1, ki: 1, note: 'hits and slows' },
    { id: 'downpour', name: 'Downpour', lvl: 34, mp: 30, note: 'Water, all foes' },
    { id: 'twice', name: 'Check Twice', lvl: 36, mp: 12, note: 'next attack x2' }],
  wick: [{ id: 'why', name: 'Why?', lvl: 1, mp: 8, note: 'shows the weak point' },
    { id: 'glow', name: 'Warm Glow', lvl: 1, mp: 16, note: 'heals all' },
    { id: 'prism', name: 'Prism Flash', lvl: 43, ki: 1, note: 'all foes' }]
};
/* what fiends do to heroes with an ordinary attack: [status, chance, turns]; and what bosses put on themselves: [status, every n turns, turns] */
const FIEND_STATUS = { stalker: ['poison', 0.3, 3], harpy: ['silence', 0.25, 2], shade: ['sleep', 0.14, 2], golem: ['slow', 0.25, 3], lord: ['silence', 0.12, 2] };
const FIEND_BUFF = { warden: ['atkUp', 5, 2], vega: ['haste', 5, 2], lord: ['shell', 6, 2] };

const hasSt = (u, s) => !!(u.st && u.st[s] > 0);
const badSt = u => Object.keys(u.st || {}).filter(s => u.st[s] > 0 && !STATUS[s].good);
function addStatus(u, s, turns, quiet) {
  if (!u.st || u.hp <= 0) return;
  u.st[s] = Math.max(u.st[s] || 0, turns + (u === active ? 1 : 0));         // a status put on yourself is not used up by the turn that made it
  if (!quiet) pop(STATUS[s].name.toUpperCase(), u.x, topY(u) - 14, STATUS[s].good ? '#9adfff' : '#ff9a8a', 18);
}
const speedMod = u => (hasSt(u, 'haste') ? 1.5 : 1) * (hasSt(u, 'slow') ? 0.6 : 1);
/* how statuses change one hit. kind: 'phys' a weapon or claw, 'magic' a spell or a special attack */
function dmgMod(att, t, kind) {
  let m = 1;
  if (att && hasSt(att, 'atkUp')) m *= 1.3;
  if (hasSt(t, 'defDown')) m *= 1.4;
  if (hasSt(t, 'defUp')) m *= 0.6;
  if (kind === 'phys' && hasSt(t, 'protect')) m *= 0.5;
  if (kind === 'magic' && hasSt(t, 'shell')) m *= 0.5;
  return m;
}
/* at the start of a unit's turn: poison and regen act; a sleeper misses the turn. Returns true when the turn is lost. */
function statusTurn(u) {
  if (hasSt(u, 'poison')) { const d = Math.min(u.hp - 1, Math.max(1, Math.round(u.max * 0.06))); if (d > 0) { u.hp -= d; pop('-' + d + ' poison', u.x, topY(u) + 20, '#c58aff', 18); } }
  if (hasSt(u, 'regen') && u.hp > 0 && u.hp < u.max) { const d = Math.round(u.max * 0.08); u.hp = Math.min(u.max, u.hp + d); pop('+' + d, u.x, topY(u) + 20, '#7dff9a', 18); }
  if (!hasSt(u, 'sleep')) return false;
  busy = true; hint(u.name + ' is asleep and misses the turn. A hit wakes a sleeper.'); showBanner(u.name, 'ASLEEP'); pop('Zzz', u.x, topY(u) - 10, '#bcd0ff', 22); render();
  later(900, () => endTurn(0.8)); return true;
}
function tickStatuses(u) { Object.keys(u.st || {}).forEach(s => { if (u.st[s] > 0 && --u.st[s] <= 0) delete u.st[s]; }); }
const statusTags = u => Object.keys(u.st || {}).filter(s => u.st[s] > 0).map(s => '<span class="tag ' + (STATUS[s].good ? 'good' : 'bad') + '">' + STATUS[s].tag + '</span>').join(' ');
const tauntTarget = list => list.find(h => hasSt(h, 'taunt')) || null;
function enemyInflict(e, h) {
  const f = FIEND_STATUS[e.tid]; if (!f || h.hp <= 0 || h.guard || hasSt(h, f[0]) || Math.random() >= f[1]) return;
  /* Book Three: the Latchkeeper's padlock (silence). A spare key cut at the camp opens the first one by itself. */
  if (e.tid === 'mf_latchkeeper' && BS.flags && BS.flags.mf_spare && !B.spareUsed) { B.spareUsed = true; pop('THE SPARE KEY OPENS IT', h.x, topY(h) - 14, '#ffe14a', 18); hint('Vega turns the spare key. The first padlock falls off before it can close!'); sound('save'); return; }
  addStatus(h, f[0], f[2]); renderStatus();
}
function enemyBuff(e) {
  const f = FIEND_BUFF[e.tid]; if (!f || e.turns % f[1] !== 0) return;
  addStatus(e, f[0], f[2]); hint(e.name + ' gathers strength: ' + STATUS[f[0]].name + '.'); sound('awaken'); renderStatus();
}

/* ---------- the heroes' abilities ---------- */
const skillsOf = a => (SKILLS[a.id] || []).filter(s => a.lvl >= s.lvl);
const HEART_COST = 0.15;                                               // Whole Heart: the share of his own HP that Vega puts into the blow
const skillOk = (a, s) => (s.ki ? a.ki >= s.ki : a.mp >= s.mp && !hasSt(a, 'silence')) && (s.id !== 'cleanse' || alive(heroes()).some(h => badSt(h).length)) && (s.id !== 'heart' || a.hp > a.max * HEART_COST);
function doSkill(id) {
  const a = active, s = (SKILLS[a.id] || []).find(x => x.id === id); if (busy || !s || a.lvl < s.lvl || !skillOk(a, s)) return;
  if (s.ki) a.ki -= s.ki; else a.mp -= s.mp;
  dawnUse(id === 'firestorm' ? 'Fire' : a.el);
  const party = alive(heroes()), glow = (u, col) => addFx({ type: 'charge', u, color: col, t0: now(), dur: 800 }), all = (st, turns, col) => party.forEach(h => { addStatus(h, st, turns); glow(h, col); });
  const say = what => start(a.name + ' uses ' + s.name + '. ' + what, 'ABILITY', 'ABILITY: ' + s.name.toUpperCase());
  let wait = 950, weight = 0.8;
  if (id === 'break') {
    const t = target; say(t.name + ' takes more damage for 3 turns.'); a.dash = { t0: now(), dur: 900, tx: t.x - 150 };
    later(320, () => { addFx({ type: 'cut', x: t.x, y: t.y - A(t).h * 0.5, ang: -0.6, big: true, t0: now(), dur: 320 }); hit(t, a.atk * 0.7 * power(a) * phys(a, t)[0], '', '#fff', 'phys'); addStatus(t, 'defDown', 3); flash('#fff', 140); });
    wait = 1100; weight = 1;
  } else if (id === 'rally') { say('The party hits harder for 3 turns.'); all('atkUp', 3, '#ffd24a'); sound('awaken'); }
  else if (id === 'protect') { say('Weapon hits on the party are halved for 3 turns.'); all('protect', 3, '#9adfff'); sound('guard'); }
  else if (id === 'shell') { say('Magic and special attacks on the party are halved for 3 turns.'); all('shell', 3, '#c9a0ff'); sound('guard'); }
  else if (id === 'haste') { say('The party\'s turns come sooner for 3 turns.'); all('haste', 3, '#ffe14a'); sound('awaken'); }
  else if (id === 'regen') { say('The party heals a little every turn for 4 turns.'); all('regen', 4, '#7dff9a'); sound('heal'); }
  else if (id === 'cleanse') { say('Poison, sleep, silence and slow are washed away.'); party.forEach(h => { badSt(h).forEach(b => delete h.st[b]); glow(h, '#bfffe0'); }); pop('CLEANSED', 300, 150, '#bfffe0', 26); sound('heal'); }
  else if (id === 'taunt') { say('Foes go for Ren for 2 turns, and he takes less.'); addStatus(a, 'taunt', 2); addStatus(a, 'defUp', 2, true); glow(a, '#ffd24a'); sound('guard'); weight = 0.6; }
  else if (id === 'brace') { say('Ren takes less damage for 3 turns, +1 KI.'); addStatus(a, 'defUp', 3); gainKi(a); glow(a, '#ffd24a'); sound('guard'); weight = 0.6; }
  else if (id === 'mark' || id === 'three') {
    /* Suri's arrows. Marked Shot finds the weak point: the foe takes more. Count of Three is three arrows, one after another.
       An arrow hits a FLYING monster in full (ARMOUR still halves it). */
    const t = target, [pm, ptag] = phys(a, t), n = id === 'three' ? 3 : 1, total = a.atk * (n > 1 ? 1.9 : 0.7) * power(a) * pm, col = EL.Earth;
    say(n > 1 ? 'Three arrows, one after another, at ' + t.name + '.' : t.name + ' takes more damage for 2 turns.'); glow(a, col);
    for (let i = 0; i < n; i++) later(380 + i * 260, () => {
      addFx({ type: 'kiball', x1: a.x + 40, y1: a.y - A(a).h * 0.6, x2: t.x, y2: t.y - A(t).h * 0.5, color: col, t0: now(), dur: 200 });
      later(200, () => {
        const last = i === n - 1; if (n > 1) pop(['ONE', 'TWO', 'THREE!'][i], t.x, topY(t) - 40, '#ffe14a', 20);
        addFx({ type: 'blast', x: t.x, y: t.y - A(t).h * 0.4, r: last ? 48 : 34, color: col, t0: now(), dur: 300 }); hit(t, total / n, last ? ptag : '', col, 'phys');
        if (last) { flash(col, 120); if (n === 1) addStatus(t, 'defDown', 2); }
      });
    });
    wait = n > 1 ? 1500 : 1050; weight = 1;
  } else if (id === 'shortcut') { say('The party\'s turns come sooner for 2 turns, and slow is shaken off.'); party.forEach(h => { delete h.st.slow; }); all('haste', 2, '#ffe14a'); sound('awaken'); }
  else if (id === 'cleave' || id === 'heart') {
    /* Vega's dark blade. Dusk Cleave is one heavy cut. Whole Heart is one great blow that costs him a share of his own HP
       (it never takes his last point). A sword: ARMOURED and FLYING monsters halve it. */
    const t = target, [pm, ptag] = phys(a, t), big = id === 'heart', total = a.atk * (big ? 3 : 1.8) * power(a) * pm, col = '#b06cff';
    if (big) { const pay = Math.min(a.hp - 1, Math.round(a.max * HEART_COST)); a.hp -= pay; pop('-' + pay + ' HP', a.x, topY(a) + 20, col, 18); darkEnd = now() + 1300; }
    say(big ? 'Vega puts some of his own HP into one great blow.' : 'One heavy cut at ' + t.name + '.'); glow(a, col); a.dash = { t0: now(), dur: big ? 1250 : 1000, tx: t.x - 150 };
    later(big ? 520 : 340, () => {
      addFx({ type: 'cut', x: t.x, y: t.y - A(t).h * 0.5, ang: -0.9, big: true, t0: now(), dur: 340 });
      if (big) { addFx({ type: 'cut', x: t.x, y: t.y - A(t).h * 0.5, ang: 0.7, big: true, t0: now(), dur: 340 }); addFx({ type: 'blast', x: t.x, y: t.y, r: 110, color: col, t0: now(), dur: 800 }); }
      hit(t, total, ptag, col, 'phys'); flash(col, big ? 240 : 140);
    });
    wait = big ? 1500 : 1150; weight = 1;
  } else if (id === 'cover') { say('Foes go for Vega for 2 turns, and weapon hits on him are halved.'); addStatus(a, 'taunt', 2); addStatus(a, 'protect', 2, true); glow(a, '#b06cff'); sound('guard'); weight = 0.6; }
  else if (id === 'snare') {
    const t = target; say(t.name + ' is slowed for 3 turns.'); a.dash = { t0: now(), dur: 900, tx: t.x - 150 };
    later(320, () => { addFx({ type: 'cut', x: t.x, y: t.y - A(t).h * 0.5, ang: -0.3, big: true, t0: now(), dur: 320 }); hit(t, a.atk * 0.7 * power(a) * phys(a, t)[0], '', '#9adfff', 'phys'); addStatus(t, 'slow', 3); flash('#9adfff', 140); });
    wait = 1100; weight = 1;
  } else if (id === 'twice') { say('Her next ATTACK strikes twice.'); addStatus(a, 'twice', 3); glow(a, '#9adfff'); sound('guard'); weight = 0.5; }
  else if (id === 'why') {
    const t = target, weak = weakTo(t.el); say(t.name + ' is ' + (t.el === 'None' ? 'of no element: only Dawn hurts it in full' : t.el + ': weak to ' + weak) + '. It takes more damage for 2 turns.');
    addStatus(t, 'defDown', 2); glow(a, '#ffe14a'); pop('WHY?', t.x, topY(t) - 40, '#ffe14a', 24); sound('awaken'); weight = 0.6;
  } else if (id === 'glow') {
    say('Every hero is warmed and healed.'); party.forEach(h => { const d = Math.round(h.max * 0.2); h.hp = Math.min(h.max, h.hp + d); delete h.st.slow; pop('+' + d, h.x, topY(h) + 10, '#7dff9a', 22); glow(h, '#ffc86a'); }); sound('heal');
  } else if (id === 'firestorm' || id === 'downpour' || id === 'prism') {
    /* a spell on every foe: Lyra's Firestorm, Tavi's Downpour (Water, may slow), Wick's Prism Flash (the colour of its glass) */
    const el = id === 'firestorm' ? 'Fire' : id === 'downpour' ? 'Water' : a.el, col = EL[el];
    const tier = spellTier(a.lvl), list = alive(foes()); say(el + ' falls on every foe.'); darkEnd = now() + 2400; glow(a, col); wait = 2300; weight = 1;
    list.forEach((t, k) => {
      const m = mult(el, t.el), total = TIERS[tier].pow * 0.75 * (a.mag / 100) * power(a) * m * evoSpell(BS, a, el);
      later(500 + k * 120, () => addFx({ type: 'storm', x: t.x, color: col, t0: now(), dur: 1300 }));
      [0, 1, 2].forEach(i => later(900 + i * 260 + k * 90, () => { addFx({ type: 'strike', x: t.x + rnd(-40, 40), y: t.y, color: col, big: i === 2, el: i === 2 ? el : '', t0: now(), dur: i === 2 ? 700 : 430 }); hit(t, total / 3, i === 2 ? tagOf(m) : '', col, 'magic'); flash(col, 90);
        if (i === 2 && id === 'downpour' && t.hp > 0 && Math.random() < 0.3) addStatus(t, 'slow', 2); }));
    });
  }
  renderStatus(); later(wait, () => { addOd(a, 10); endTurn(weight); });
}
/* AUTO battle: use an ability when it clearly helps. Returns true when one was used. */
function autoSkill(a, fl, hs, saving) {
  const can = id => { const s = skillsOf(a).find(x => x.id === id); return s && skillOk(a, s) ? s : null; }, boss = !!B.boss || fl.some(f => f.max >= 4000);
  if (can('cleanse') && hs.some(h => hasSt(h, 'sleep') || hasSt(h, 'silence')) || (can('cleanse') && hs.filter(h => badSt(h).length).length >= 2)) { doSkill('cleanse'); return true; }
  if (can('glow') && hs.filter(h => h.hp / h.max < 0.6).length >= 2) { doSkill('glow'); return true; }
  if (!boss) return false;
  const spare = a.mp - spellCost(a) * 2;                                // keep enough MP for two spells
  if (can('why') && spare >= 8) { const t = fl.slice().sort((p, q) => q.hp - p.hp)[0]; if (!hasSt(t, 'defDown') && t.hp > t.max * 0.3) { target = t; doSkill('why'); return true; } }
  if (!saving && can('snare') && a.ki >= 2) { const t = fl.slice().sort((p, q) => q.hp - p.hp)[0]; if (!hasSt(t, 'slow') && t.hp > t.max * 0.3) { target = t; doSkill('snare'); return true; } }
  if (can('twice') && spare >= 12 && !hasSt(a, 'twice') && Math.random() < 0.4) { doSkill('twice'); return true; }
  if (fl.length >= 2 && can('downpour') && spare >= 30 && Math.random() < 0.5) { doSkill('downpour'); return true; }
  if (fl.length >= 2 && !saving && can('prism') && a.ki >= 2) { doSkill('prism'); return true; }
  if (can('regen') && spare >= 14 && !hs.some(h => hasSt(h, 'regen')) && hs.some(h => h.hp / h.max < 0.8)) { doSkill('regen'); return true; }
  if (can('shell') && spare >= 10 && !hs.some(h => hasSt(h, 'shell')) && fl.some(f => f.charging > 0)) { doSkill('shell'); return true; }
  if (can('protect') && spare >= 10 && !hs.some(h => hasSt(h, 'protect')) && fl.every(f => f.charging === 0) && Math.random() < 0.5) { doSkill('protect'); return true; }
  if (can('rally') && spare >= 14 && !hasSt(a, 'atkUp')) { doSkill('rally'); return true; }
  if (can('brace') && !hasSt(a, 'defUp') && fl.some(f => f.charging > 0)) { doSkill('brace'); return true; }
  if (!saving && can('break') && a.ki >= 2) { const t = fl.slice().sort((p, q) => q.hp - p.hp)[0]; if (!hasSt(t, 'defDown') && t.hp > t.max * 0.3) { target = t; doSkill('break'); return true; } }
  /* Suri and Vega. Short Cut when a hero is slowed or a foe is hasted; Behind Me when a friend is badly hurt and Vega is not;
     Marked Shot on a foe that is not marked yet and still has more than half its HP; the strong hits on a foe their own element is not strong against (there, magic
     is the better choice), and not every turn, so that ATTACK still fills their KI for the CHAIN. */
  if (can('shortcut') && spare >= 12 && !hs.some(h => hasSt(h, 'haste')) && (hs.some(h => hasSt(h, 'slow')) || fl.some(f => hasSt(f, 'haste')))) { doSkill('shortcut'); return true; }
  if (can('cover') && !hs.some(h => hasSt(h, 'taunt')) && a.hp / a.max > 0.6 && hs.some(h => h !== a && h.hp / h.max < 0.45) && fl.every(f => f.charging === 0)) { doSkill('cover'); return true; }
  const big = fl.slice().sort((p, q) => q.hp - p.hp)[0], better = a.od >= 100 || (hs.length >= 2 && hs.every(h => h.ki === 3)),      // a FINISHER or a CHAIN is ready: that comes first
    plain = !saving && !better && mult(a.el, big.el) <= 1 && phys(a, big)[0] >= 1;
  if (!saving && can('mark') && spare >= 10 && !hasSt(big, 'defDown') && big.hp > big.max * 0.5) { target = big; doSkill('mark'); return true; }   // in the first half of a long fight only: by itself AUTO must not shorten a boss fight by much
  if (plain && can('heart') && spare >= 20 && a.hp / a.max > 0.7 && big.hp > big.max * 0.2 && Math.random() < 0.5) { target = big; doSkill('heart'); return true; }
  if (plain && can('cleave') && spare >= 16 && a.ki >= 2 && Math.random() < 0.5) { target = big; doSkill('cleave'); return true; }
  if (plain && can('three') && spare >= 18 && a.ki >= 2 && Math.random() < 0.5) { target = big; doSkill('three'); return true; }
  return false;
}
