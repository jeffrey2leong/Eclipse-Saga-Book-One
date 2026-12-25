/* Eclipse Saga: relic weapons, runes and hidden caches.
   RELICS  one legendary weapon for each hero. It sleeps until its Crest and its Sigil are both found: the Crest is the
           prize of a side place, the Sigil of a hunt. Then either blacksmith can wake it. It is weapon grade 5, stronger
           than anything that can be forged.
   RUNES   a blacksmith can cut ONE rune into a hero's weapon, for materials. A new rune replaces the old one.
   CACHES  one hidden cache in each region, which shows on the map only after that region's boss has fallen. */
const RELICS = {
  kai: { name: 'Daybreak', crest: 'statues', sigil: 'nightfall', line: 'The Tideblade drank the light of the forge and came out the colour of morning. Daybreak, the sword that ends eclipses, was awake.' },
  lyra: { name: 'Phoenix Heart', crest: 'pond', sigil: 'cinder', line: 'The orb of the staff cracked, burned, and was whole again, brighter. Phoenix Heart, the staff that cannot go out, was awake.' },
  ren: { name: 'Skyspear', crest: 'watch', sigil: 'gale', line: 'The spear rang like a bell struck by lightning, and the air around it stayed charged. Skyspear, the lance of the storm guard, was awake.' },
  /* Book Two: the two heroes who join on the mainland. Their Crests are in two hidden caches and their Sigils are two hunts of
     Book Two (they are not on this island: here the list says where they are). New heroes go on the END: the voice files are numbered in this order. */
  suri: { name: 'Starcounter', crest: 'ds_cache', sigil: 'ds_glasstail', line: 'The bow hummed like one long note, and every grain of sand on the forge floor lay still, as if it was waiting to be counted. Starcounter, the bow that never loses its mark, was awake.' },
  vega: { name: 'Nightvow', crest: 'cn_cache', sigil: 'jg_mudjaw', line: 'The black blade grew darker still. Then one thin line of silver ran along its edge, like first light under a door. Nightvow, the sword that guards what it once fought, was awake.' },
  /* Book Three: the two heroes who join in the lands of the sky. Their Crests and Sigils are there (not in this book: here the list says where they are). */
  tavi: { name: 'Rainhook', crest: 'wi_spare', sigil: 'wi_skybreaker', line: 'The hook rang once, like the first drop of rain on a tin roof, and every rope in the forge pulled tight by itself. Rainhook, the hook that always comes back with something, was awake.' },
  wick: { name: 'Morning Glass', crest: 'gt_thawed', sigil: 'ng_hunt', line: 'The glass went clear, clearer than air. Then it took a little of every colour in the room, and gave each one back brighter. Morning Glass, the shade that keeps no light and lets all of it through, was awake.' }
};
const RELIC_LINES = ['The smith laid the Crest and the Sigil on the anvil, one on each side of the weapon, and for a long moment only looked at them.',
  'Then the hammer came down, once. The Crest and the Sigil were gone, and the metal was singing.'];
Object.keys(RELICS).forEach(id => GEAR[id].w.push(RELICS[id].name));       // weapon grade 5
if (typeof HERO_WEAPON !== 'undefined') { HERO_WEAPON.tavi[1] = 'rainhook'; HERO_WEAPON.wick[1] = 'morningglass'; }      // the pictures of the two relics of Book Three (art/item_rainhook.png, art/item_morningglass.png)
const hasCrest = id => sideDone(RELICS[id].crest), hasSigil = id => !!G.hunts[RELICS[id].sigil], relicAwake = id => !!RELICS[id] && G.gear[id].w >= 5;
const relicReady = () => G.party.map(m => m.id).filter(id => RELICS[id] && SIDE[RELICS[id].crest] && HUNTS[RELICS[id].sigil] && hasCrest(id) && hasSigil(id) && !relicAwake(id));
function relicWake(town, person, id) {
  const m = G.party.find(p => p.id === id), before = statsFor(G, m);
  G.own[id].w = 5; G.gear[id].w = 5; const st = statsFor(G, m); m.hp = Math.min(st.hp, m.hp + st.hp - before.hp); autosave();
  townSay(town, [{ w: '', t: RELIC_LINES[0], v: 'relic_0' }, { w: '', t: RELIC_LINES[1], v: 'relic_1', fx: ['flash', 'glow'], snd: 'evolve' },
    { w: '', t: RELICS[id].line, v: 'relic_' + (2 + Object.keys(RELICS).indexOf(id)) }, { w: '', t: HEROES[id].name + ' now wields ' + RELICS[id].name + ': Attack and Magic +' + Math.round(WEAPON_POWER * 5 * 100) + '%.' }], null, person);
}
/* the relic part of the Party screen. A relic whose Crest and Sigil are in another book: its line says where. */
const relicFar = id => (id === 'tavi' || id === 'wick' ? 'in the lands of the sky, in Book Three' : 'in the lands of Book Two');
function relicPartyHtml() {
  const mark = ok => (ok ? '<span class="weak">&#10003; found</span>' : '<span class="resist">not found</span>');
  let h = '</table><h3>Relic weapons</h3><p class="small">Each hero has a sleeping relic. Find its Crest and its Sigil, then ask a blacksmith to wake it.</p><table class="list">';
  G.party.filter(m => RELICS[m.id]).forEach(m => {
    const r = RELICS[m.id], here = !!SIDE[r.crest] && !!HUNTS[r.sigil], awake = relicAwake(m.id);       // the places of Suri and Vega are in Book Two, those of Tavi and Wick in Book Three
    h += '<tr><td>' + itemPic(HERO_WEAPON[m.id][1]) + '<b>' + r.name + '</b><br><small>' + HEROES[m.id].name + '</small></td><td><small>' +
      (here ? 'Crest: ' + mark(hasCrest(m.id)) + ' &nbsp; (' + SIDE[r.crest].name + ', ' + REGIONS[SIDE[r.crest].region].name + ')<br>Sigil: ' + mark(hasSigil(m.id)) + ' &nbsp; (hunt: ' + HUNTS[r.sigil].name + ')'
        : awake ? 'Woken ' + relicFar(m.id) + '.<br>Attack and Magic +' + Math.round(WEAPON_POWER * 5 * 100) + '%' : 'Its Crest and its Sigil are ' + relicFar(m.id) + '.') + '</small></td><td><small>' +
      (awake ? '<b class="gold">AWAKE</b>' : here && hasCrest(m.id) && hasSigil(m.id) ? '<b class="weak">Ready: see a blacksmith</b>' : 'asleep') + '</small></td></tr>';
  });
  return h;
}

/* ---------- runes ---------- */
const RUNES = {
  tide: { name: 'Tide Rune', text: 'Magic +12%', cost: { shell: 5 }, mods: { mag: 0.12 } },
  stone: { name: 'Stone Rune', text: 'Defence +10%', cost: { core: 5 }, mods: { def: 0.1 } },
  storm: { name: 'Storm Rune', text: 'Speed +1', cost: { feather: 3 }, mods: { spd: 1 } },
  ember: { name: 'Ember Rune', text: 'ATTACK may poison the monster', cost: { ember: 4, scale: 1 }, onHit: ['poison', 0.3, 3] },
  shadow: { name: 'Shadow Rune', text: 'ATTACK may weaken the monster\'s defence', cost: { essence: 3 }, onHit: ['defDown', 0.25, 2] }
};
const runeCan = k => Object.keys(RUNES[k].cost).every(m => (G.mats[m] || 0) >= RUNES[k].cost[m]);
function setRune(town, hero, k) {
  const r = RUNES[k], m = G.party.find(p => p.id === hero); if (!r || !m || !runeCan(k) || G.gear[hero].r === k) return;
  Object.keys(r.cost).forEach(x => { G.mats[x] -= r.cost[x]; }); G.gear[hero].r = k;
  const st = statsFor(G, m); m.hp = Math.min(m.hp, st.hp); m.mp = Math.min(m.mp, st.mp);
  sound('evolve'); autosave(); showTown(town); showShop(town); toast(r.name + ' cut into ' + HEROES[hero].name + '\'s weapon: ' + r.text + '.');
}
/* the rune part of the blacksmith's screen */
function shopRuneHtml(id) {
  let h = '</table><h3>Runes</h3><p class="small">The smith cuts one rune into a weapon. A new rune replaces the old one. Now: ' +
    G.party.map(m => HEROES[m.id].name + ' ' + (RUNES[G.gear[m.id].r] ? '<b>' + RUNES[G.gear[m.id].r].name + '</b>' : 'none')).join(' &nbsp;&middot;&nbsp; ') + '</p><table class="list">';
  Object.keys(RUNES).forEach(k => {
    const r = RUNES[k], needs = Object.keys(r.cost).map(m => '<span class="' + ((G.mats[m] || 0) >= r.cost[m] ? 'weak' : 'resist') + '">' + MATS[m] + ' ' + (G.mats[m] || 0) + '/' + r.cost[m] + '</span>').join(', ');
    h += '<tr><td>' + itemPic('rune') + '<b>' + r.name + '</b><br><small>' + r.text + '</small></td><td><small>' + needs + '</small></td><td class="btns">' +
      G.party.map(m => '<button ' + (runeCan(k) && G.gear[m.id].r !== k ? '' : 'disabled ') + 'onclick="setRune(\'' + id + '\',\'' + m.id + '\',\'' + k + '\')">' + HEROES[m.id].name + '</button>').join('') + '</td></tr>';
  });
  return h;
}
/* in battle: a rune that acts when the hero's ATTACK lands */
function runeHit(a, t) {
  const r = RUNES[a.rune]; if (!r || !r.onHit || t.hp <= 0 || hasSt(t, r.onHit[0]) || Math.random() >= r.onHit[1]) return;
  addStatus(t, r.onHit[0], r.onHit[2]); renderStatus();
}

/* ---------- hidden caches: one per region, shown after its boss has fallen ---------- */
Object.assign(SIDE, {
  cairn: { region: 1, name: 'Hilltop Cairn', pos: [770, 150], kind: 'chest', needs: 'coast', bg: 'ruins', when: () => !!G.flags.drake,
    intro: ['With the drake gone, the gulls came back to the hill above the ruins. Under the cairn they circled, someone had buried a box long ago.'], reward: { gil: 300, items: { megapotion: 1 }, mats: { scale: 1 } } },
  stump: { region: 2, name: 'Hollow Stump', pos: [880, 470], kind: 'chest', needs: 'emberwood', bg: 'forest', when: () => !!G.flags.warden,
    intro: ['When the Warden fell, the fire in the forest went out, and a hollow stump that had been hidden by smoke stood open to the light.'], reward: { items: { hiether: 1 }, mats: { branch: 2 } } },
  ledge: { region: 3, name: 'Eagle Ledge', pos: [860, 400], kind: 'chest', needs: 'pass', bg: 'peaks', when: () => !!G.flags.vega,
    intro: ['After the storm on the summit broke, a ledge that no one had been able to reach lay still and clear. An eagle had lined its nest with bright things.'], reward: { gil: 900, mats: { steel: 1, feather: 2 } } },
  altar: { region: 4, name: 'Broken Altar', pos: [610, 330], kind: 'chest', needs: 'causeway', bg: 'tower', when: () => !!G.flags.done,
    intro: ['With the black sun broken, colour came back to the stones of the causeway. On a broken altar, an offering left a thousand years ago was waiting to be taken.'], reward: { items: { elixir: 1, kicrystal: 2 }, mats: { sun: 1 } } }
});
