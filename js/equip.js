/* Eclipse Saga: the full stat sheet, and boots and kits that any hero can wear.
   Weapons and armour are made for one hero and forged at the blacksmith; a hero can wear any grade already forged. Boots and kits are bought, owned by the party,
   and put on whichever hero you choose. Most of them raise one number and lower another. */
const STAT_NAMES = [['hp', 'HP'], ['mp', 'MP'], ['atk', 'Attack'], ['mag', 'Magic'], ['def', 'Defence'], ['spd', 'Speed']];
const SLOT_NAMES = { w: 'Weapon', a: 'Armour', b: 'Boots', k: 'Kit' };

/* the six numbers of a hero, with the gear given (or the gear worn now) */
function sheet(m, gear) {
  const st = evoStats(G, m.id, heroStats(m.id, m.lvl, G.form, gear || G.gear[m.id], dawnShards(G)));
  return { hp: st.hp, mp: st.mp, atk: Math.round(st.atk), mag: Math.round(st.mag), def: Math.round((1 - st.guard) * 100), spd: st.spd };
}
const statText = (k, v) => k === 'def' ? v + '%' : String(v);
function modText(p) {
  return STAT_NAMES.filter(s => p.mods[s[0]]).map(s => {
    const v = p.mods[s[0]], good = v > 0;
    return '<span class="' + (good ? 'weak' : 'resist') + '">' + s[1] + ' ' + (good ? '+' : '') + (s[0] === 'spd' ? v : Math.round(v * 100) + '%') + '</span>';
  }).join(', ');
}
const wornBy = key => G.party.filter(m => G.gear[m.id].b === key || G.gear[m.id].k === key);
const spare = key => (G.wear[key] || 0) - wornBy(key).length;
function gearName(id, slot) {
  const g = G.gear[id];
  return slot === 'w' || slot === 'a' ? GEAR[id][slot][g[slot]] : g[slot] && WEAR[g[slot]] ? WEAR[g[slot]].name : 'None';
}

/* the line under each hero on the Party screen */
function partyGearRow(m) {
  const s = sheet(m);
  return '<tr class="sub"><td></td><td colspan="2"><small>' + STAT_NAMES.slice(2).map(n => n[1] + ' <b>' + statText(n[0], s[n[0]]) + '</b>').join(' &nbsp; ') +
    '<br>' + Object.keys(SLOT_NAMES).map(k => SLOT_NAMES[k] + ': <b>' + gearName(m.id, k) + '</b>').join(' &nbsp; ') + '</small></td>' +
    '<td class="btns"><button onclick="showEquip(\'' + m.id + '\')">Stats and gear</button></td></tr>';
}

/* one hero: every number, the four things worn, and what could be worn instead */
function showEquip(id, slot) {
  const m = G.party.find(p => p.id === id); if (!m) return;
  const d = HEROES[id], g = G.gear[id], now = sheet(m);
  let h = '<h2>' + d.name + ' &middot; ' + (evoOn(G, id) ? EVO[id].title : d.role) + ' &middot; Level ' + m.lvl + '</h2><table class="list stats"><tr>' +
    '<td rowspan="2"><div class="face" style="' + faceStyle(evoStand(G, id), 72, 72) + '"></div></td>' +
    STAT_NAMES.map(n => '<td><small>' + n[1] + '</small><br><b>' + statText(n[0], now[n[0]]) + '</b></td>').join('') + '</tr></table>' +
    '<p class="small">Defence is the share of every hit that the hero\'s gear blocks. Speed decides how often the hero\'s turn comes round.</p>' +
    '<h3>Worn now</h3><table class="list">';
  const gradeText = (s, grade) => !grade ? 'No bonus' : s === 'w' ? 'Attack and Magic +' + Math.round(WEAPON_POWER * grade * 100) + '%' : 'HP +' + Math.round(ARMOUR_HP * grade * 100) + '%, Defence +' + Math.round(ARMOUR_GUARD * grade * 100) + '%';
  ['w', 'a'].forEach(s => {
    h += '<tr><td>' + SLOT_NAMES[s] + '</td><td><b>' + gearName(id, s) + '</b><br><small><span class="' + (g[s] ? 'weak' : '') + '">' + gradeText(s, g[s]) + '</span>' + (s === 'w' && RUNES[g.r] ? ' &nbsp; <span class="gold">' + RUNES[g.r].name + ': ' + RUNES[g.r].text + '</span>' : '') + '</small></td>' +
      '<td class="btns"><button onclick="showEquip(\'' + id + '\',\'' + s + '\')">Change</button></td></tr>';
  });
  ['b', 'k'].forEach(s => {
    const p = WEAR[g[s]];
    h += '<tr><td>' + SLOT_NAMES[s] + '</td><td><b>' + gearName(id, s) + '</b><br><small>' + (p ? modText(p) : 'Nothing worn') + '</small></td>' +
      '<td class="btns"><button onclick="showEquip(\'' + id + '\',\'' + s + '\')">Change</button></td></tr>';
  });
  h += '</table>';
  if (slot === 'w' || slot === 'a') {
    const best = G.own[id][slot];
    h += '<h3>Choose ' + (slot === 'w' ? 'a weapon' : 'armour') + ' for ' + d.name + '</h3><p class="small">Made for ' + d.name + ' alone. ' + (best < 4 ? 'The blacksmith in town forges the next grade from materials that monsters drop.' : 'This is the best there is.') + '</p><table class="list">';
    for (let grade = best; grade >= 0; grade--) {
      const after = sheet(m, Object.assign({}, g, { [slot]: grade }));
      const change = STAT_NAMES.filter(n => after[n[0]] !== now[n[0]]).map(n => '<span class="' + (after[n[0]] > now[n[0]] ? 'weak' : 'resist') + '">' + n[1] + ' ' + statText(n[0], now[n[0]]) + ' &rarr; ' + statText(n[0], after[n[0]]) + '</span>').join(', ');
      h += '<tr><td><b>' + GEAR[id][slot][grade] + '</b><br><small>' + gradeText(slot, grade) + '</small></td><td><small>' + (g[slot] === grade ? 'Worn now' : change || 'No change') + '</small></td>' +
        '<td class="btns"><button ' + (g[slot] === grade ? 'disabled ' : '') + 'onclick="equipPiece(\'' + id + '\',\'' + slot + '\',\'' + grade + '\')">Wear</button></td></tr>';
    }
    h += '</table>';
  }
  if (slot === 'b' || slot === 'k') {
    const owned = Object.keys(WEAR).filter(k => WEAR[k].slot === slot && G.wear[k] > 0);
    h += '<h3>Choose ' + (slot === 'b' ? 'boots' : 'a kit') + ' for ' + d.name + '</h3>';
    if (!owned.length) h += '<p class="small">The party owns none yet. The shops in town sell them.</p>';
    else {
      h += '<table class="list">';
      const row = (key, name, mods, note, can) => {
        const after = sheet(m, Object.assign({}, g, { [slot]: key }));
        const change = STAT_NAMES.filter(n => after[n[0]] !== now[n[0]]).map(n => '<span class="' + (after[n[0]] > now[n[0]] ? 'weak' : 'resist') + '">' + n[1] + ' ' + statText(n[0], now[n[0]]) + ' &rarr; ' + statText(n[0], after[n[0]]) + '</span>').join(', ');
        h += '<tr><td><b>' + name + '</b><br><small>' + mods + '</small></td><td><small>' + (g[slot] === key ? 'Worn now' : change || 'No change') + (note ? '<br>' + note : '') + '</small></td>' +
          '<td class="btns"><button ' + (can && g[slot] !== key ? '' : 'disabled ') + 'onclick="equipPiece(\'' + id + '\',\'' + slot + '\',\'' + (key || '') + '\')">' + (key ? 'Wear' : 'Take off') + '</button></td></tr>';
      };
      owned.forEach(k => {
        const others = wornBy(k).filter(o => o.id !== id).map(o => HEROES[o.id].name), free = spare(k) > 0 || g[slot] === k;
        row(k, WEAR[k].name, modText(WEAR[k]), 'Owned ' + G.wear[k] + (others.length ? ', worn by ' + others.join(' and ') : ''), free);
      });
      if (g[slot]) row(null, 'Nothing', 'Take off what is worn', '', true);
      h += '</table>';
    }
  }
  openModal(h + '<p class="btns"><button class="inline" onclick="showParty()">Back to the party</button></p>');
}
function equipPiece(id, slot, key) {
  const m = G.party.find(p => p.id === id), g = G.gear[id]; if (!m || !SLOT_NAMES[slot]) return;
  if (slot === 'w' || slot === 'a') { const grade = Math.round(Number(key)); if (!(grade >= 0 && grade <= G.own[id][slot])) return; g[slot] = grade; }
  else {
    key = key || null;
    if (key && (!WEAR[key] || WEAR[key].slot !== slot || (spare(key) < 1 && g[slot] !== key))) return;
    g[slot] = key;
  } const st = statsFor(G, m); m.hp = Math.min(m.hp, st.hp); m.mp = Math.min(m.mp, st.mp);
  sound('buy'); autosave(); showEquip(id);
}

/* the boots and kits part of a town shop */
/* the small picture beside an item, a weapon or a piece of gear in the lists */
const HERO_WEAPON = { kai: ['tideblade', 'dawnbreaker'], lyra: ['emberstaff', 'phoenixheart'], ren: ['guardspear', 'skyspear'], suri: ['caravanbow', 'caravanbow'], vega: ['nightedge', 'nightedge'], tavi: ['wi_kitehook', 'wi_kitehook'], wick: ['brightglass', 'brightglass'] };
const itemPic = name => '<img class="ipic" src="art/item_' + name + '.png" alt="" onerror="this.style.visibility=\'hidden\'">';
const weaponPic = (hero, grade) => itemPic(HERO_WEAPON[hero][grade >= 5 ? 1 : 0]);
const ownPic = k => typeof ITEM_PIC !== 'undefined' && !!ITEM_PIC[k];   // Book Two: a material, boots or kit with its own picture
const wearPic = k => itemPic(k === 'suncrest' || ownPic(k) ? k : WEAR[k].slot === 'b' ? 'boots' : 'charm');
const matPic = k => itemPic(ownPic(k) ? k : 'scale');
function shopWearHtml(id) {
  const list = NODES[id].wear; if (!list) return '';
  let h = '</table><h3>Boots and kits</h3><p class="small">Any hero can wear these. Buy one, then open Party and items, pick a hero and choose Stats and gear to put it on.</p><table class="list">';
  list.forEach(k => {
    const p = WEAR[k], have = G.wear[k] || 0;
    h += '<tr><td>' + wearPic(k) + '<b>' + p.name + '</b> <small>(' + SLOT_NAMES[p.slot].toLowerCase() + ')</small><br><small>' + modText(p) + '</small></td><td>' + p.price + ' Sol</td><td>You have ' + have + ' of 3</td>' +
      '<td class="btns"><button ' + (G.gil < p.price || have >= 3 ? 'disabled ' : '') + 'onclick="buyWear(\'' + id + '\',\'' + k + '\')">Buy</button></td></tr>';
  });
  return h;
}
function buyWear(id, k) {
  const p = WEAR[k]; if (!p || G.gil < p.price || (G.wear[k] || 0) >= 3) return;
  G.gil -= p.price; G.wear[k] = (G.wear[k] || 0) + 1; sound('buy'); autosave(); showShop(id); showTown(id);
  toast(p.name + ' bought. Put it on a hero from Party and items.');
}
