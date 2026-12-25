/* Eclipse Saga: hunts. Each walkable town has a hunt board. It posts bounties on named fiends: bigger, tinted,
   much stronger cousins of the ordinary ones, each with its own nasty habit. Each can be claimed once.
   When all four are done and the Eclipse Lord has fallen, one more fiend appears on the Black Causeway.
   A hunt fiend is made from an ordinary one: same picture, drawn larger and tinted. */
const HUNTS = {
  ironclaw: { town: 'tidewatch', base: 'crawler', name: 'Old Ironclaw', bg: 'ruins', scale: 1.5, tint: '#2f5cff', hp: 3200, atk: 78, xp: 260, gil: 0, status: ['slow', 0.35, 2],
    post: 'Old Ironclaw. A reef crawler as big as a fishing boat. It has been seen at the tide pools.', bounty: { gil: 600, mats: { shell: 4 }, wear: 'sandals' } },
  cinder: { town: 'tidewatch', base: 'stalker', name: 'Cinder Fang', bg: 'forest', scale: 1.45, tint: '#ff4a1c', hp: 9500, atk: 185, xp: 700, gil: 0, status: ['poison', 0.5, 3], when: 'shrine1',
    post: 'Cinder Fang. A stalker from the burnt grove whose bite poisons. Three rangers have not come back.', bounty: { gil: 1500, mats: { thorn: 4, core: 2 }, items: { hiether: 1 } } },
  gale: { town: 'ironhold', base: 'harpy', name: 'The Gale Queen', bg: 'peaks', scale: 1.4, tint: '#4affd8', hp: 17000, atk: 300, xp: 1500, gil: 0, status: ['silence', 0.4, 2],
    post: 'The Gale Queen. She rules the harpies of the pass, and her scream takes the voice from mages.', bounty: { gil: 3000, mats: { feather: 4 }, wear: 'wind' } },
  nightfall: { town: 'ironhold', base: 'shade', name: 'Nightfall', bg: 'tower', scale: 1.35, tint: '#ff3ab8', hp: 30000, atk: 470, xp: 3200, gil: 0, status: ['sleep', 0.35, 2], when: 'shrine3',
    post: 'Nightfall. A shade that walks the causeway. Those who meet its eyes lie down and do not get up.', bounty: { gil: 5000, mats: { essence: 3, steel: 1 }, wear: 'fury' } }
};
const WYRM = { base: 'drake', name: 'The Eclipse Wyrm', scale: 1.9, tint: '#7a2cff', hp: 130000, atk: 600, xp: 20000, gil: 20000, status: ['slow', 0.3, 2] };
/* make the fiends, their pictures, and the last one's place on the map */
Object.keys(HUNTS).concat(['wyrm']).forEach(id => {
  const h = id === 'wyrm' ? WYRM : HUNTS[id], b = ENEMIES[h.base];
  ENEMIES[id] = Object.assign({}, b, { name: h.name, hp: h.hp, atk: h.atk, xp: h.xp, gil: h.gil, drop: null, tint: h.tint, boss: true, hunt: true });
  ART[id] = Object.assign({}, ART[h.base], { h: Math.round(ART[h.base].h * h.scale) });
  FIEND_STATUS[id] = h.status;
});
ENEMIES.wyrm.el = 'random'; ENEMIES.wyrm.shift = 3;
ENEMIES.wyrm.special = { name: 'Void Breath', power: 950, chance: 0.4, color: '#b070ff', turns: 2 };
ENEMIES.wyrm.phase2 = { at: 0.4, atk: 1.25, spd: 1.2, msg: 'The Wyrm spreads its wings. Its strikes come faster and harder.' };
WEAR.suncrest = { name: 'Sun Crest', slot: 'k', price: 0, mods: { atk: 0.2, mag: 0.2, hp: 0.1 } };
SIDE.wyrm = { region: 4, name: 'The Dark Shore', pos: [700, 420], kind: 'fight', needs: 'causeway', bg: 'tower', foes: ['wyrm'], boss: true,
  when: () => !!G.flags.done && Object.keys(HUNTS).every(id => G.hunts[id]),
  intro: ['With every bounty claimed and the black sun broken, the island should have been at peace. But on the dark shore below the tower, something older than the Eclipse Lord had been waiting for the light to return.',
    'It unfolded from the rock like a piece of the night that had forgotten to leave.'],
  after: ['The Wyrm sank into the sea, and where it fell the water shone. Something bright lay on the stones: a crest in the shape of the sun, whole again.'],
  reward: { wear: 'suncrest', mats: { sun: 1 }, gil: 0 } };

const tintCache = {};
/* a fiend's picture with its colour laid over it, made once */
function tintedOnce(img, key, color) {
  if (!tintCache[key]) { const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const x = c.getContext('2d'); x.drawImage(img, 0, 0); x.globalCompositeOperation = 'source-atop'; x.globalAlpha = 0.42; x.fillStyle = color; x.fillRect(0, 0, c.width, c.height); tintCache[key] = c; }
  return tintCache[key];
}
const huntOpen = id => !G.hunts[id] && (!HUNTS[id].when || G.flags[HUNTS[id].when]);
function rewardText(r) {
  const out = []; if (r.gil) out.push(r.gil + ' Sol');
  Object.keys(r.mats || {}).forEach(k => out.push(MATS[k] + ' x' + r.mats[k])); Object.keys(r.items || {}).forEach(k => out.push(ITEMS[k].name)); if (r.wear) out.push(WEAR[r.wear].name);
  return out.join(', ');
}
/* reading the hunt board in a town */
function huntTalk(town, person) {
  const list = Object.keys(HUNTS).filter(id => HUNTS[id].town === town), open = list.filter(huntOpen), done = list.filter(id => G.hunts[id]).length;
  if (!open.length) return townSay(town, [{ w: '', t: done === list.length ? 'The hunt board is bare. Every bounty posted here has been claimed.' : 'The hunt board is empty for now. New bounties go up as the dark spreads.' }], null, person);
  townSay(town, [{ w: '', t: 'The hunt board. A bounty is paid for each named monster. They are far stronger than their kind: go ready.', pick:
    open.map(id => ({ t: HUNTS[id].name + ': ' + rewardText(HUNTS[id].bounty), go: () => huntPost(town, person, id) })).concat([{ t: 'Leave the board', go: () => showTown(town) }]) }], null, person);
}
function huntPost(town, person, id) {
  const h = HUNTS[id];
  townSay(town, [{ w: '', t: h.post, pick: [{ t: 'Take the hunt now', go: () => startBattle({ foes: [id], bg: h.bg, state: G, boss: true, canRun: true, fall: fallText, onLose: fallBack, onRun: () => showTown(town),
    onWin: () => { G.hunts[id] = true; const got = giveReward(h.bounty); autosave(); showTown(town); townSay(town, [{ w: '', t: h.name + ' is no more. The bounty is paid: ' + got + '.', snd: 'buy' }], null, person); } }) },
    { t: 'Not yet', go: () => huntTalk(town, person) }] }], null, person);
}
