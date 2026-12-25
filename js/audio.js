/* Eclipse Saga - sound. Recorded effects and orchestral music from free public-domain (CC0) packs, see sound/SOURCES.txt */

let soundOn = true, unlocked = false, musicWanted = false;
/* a fixed set of players is reused in turn, because a browser allows only a limited number of them */
const SND = 'sound/sfx/', sndPool = Array.from({ length: 16 }, () => new Audio());
let sndNext = 0;
const bgm = new Audio('sound/music/battle.ogg');
bgm.loop = true;
bgm.volume = 0.3;

function play(name, vol) {
  if (!soundOn || !unlocked) return;
  const a = sndPool[sndNext++ % sndPool.length];
  a.src = SND + name + '.ogg';
  a.volume = Math.min(1, vol || 0.6);
  a.play().catch(() => {});
}
const any = (base, n) => base + (1 + Math.floor(Math.random() * n));

const SFX = {
  click: () => play('hitm2', 0.12),
  cut: f => { if (f.red) play(any('hit', 3), 0.7); else { play(any('cut', 3), 0.75); play(any('hitm', 2), 0.35); } if (f.big) play('boom1', 0.55); },
  strike: f => { play(any('thunder', 5), f.big ? 0.95 : 0.6); if (f.big) play('boom3', 0.6); },
  storm: () => play('rumble', 0.7),
  charge: () => play('whoosh1', 0.45),
  kiball: () => play('kishot', 0.5),
  blast: f => play(f.r > 120 ? 'boom4' : f.r > 60 ? 'boom2' : 'boom1', Math.min(1, 0.3 + f.r / 200)),
  megabeam: () => { play('beam', 0.95); play('rumble', 0.9); },
  clash: () => { play('beam', 1); play('sphere', 0.8); play('rumble', 0.9); },
  beam: () => play('feed', 0.45),
  sphere: () => { play('sphere', 0.8); play('whoosh2', 0.6); },
  nova: () => { play('boombig', 1); play('rumble2', 1); },
  heal: () => play(any('heal', 3), 0.6),
  guard: () => play('guard', 0.55),
  awaken: () => { play('awaken', 0.8); play('thunder3', 0.5); },
  evolve: () => { play('evolve', 0.8); play('whoosh2', 0.5); },
  od: () => { play('od', 0.8); play('whoosh1', 0.5); },
  victory: () => { play('win', 0.9); bgm.volume = 0.12; },
  defeat: () => { play('rumble2', 0.8); bgm.volume = 0.12; },
  step: () => play('hitm1', 0.1),
  buy: () => play('guard', 0.3),
  save: () => play('heal2', 0.4)
};
function sound(n, f) { if (SFX[n]) try { SFX[n](f || {}); } catch (e) { /* a missing sound must never stop the game */ } }

/* battle music plays only while a battle is on */
function music(on) {
  musicWanted = on;
  bgm.volume = 0.3;
  if (on && soundOn && unlocked) bgm.play().catch(() => {});
  else bgm.pause();
}
function unlock() {
  if (unlocked) return;
  unlocked = true;
  if (musicWanted && soundOn) bgm.play().catch(() => {});
}
function setSound(on) {
  soundOn = on;
  if (on) { unlock(); if (musicWanted) bgm.play().catch(() => {}); } else { bgm.pause(); if (typeof voiceStop === 'function') voiceStop(); }
  document.querySelectorAll('.sndBtn').forEach(b => { b.textContent = 'SOUND: ' + (soundOn ? 'ON' : 'OFF'); });
}
document.addEventListener('click', e => {
  unlock();
  if (e.target.closest('.row:not(.off):not(.lock),button,.node')) sound('click');
});

/* ---------- music for each place (the battle tune above is separate) ---------- */
const AREA_TRACK = { tidewatch: 'town', ironhold: 'calm', shrine: 'shrine', tower: 'tower', ruins: 'journey', forest: 'journey', peaks: 'journey' };
const area = new Audio(); area.loop = true; area.volume = 0;
let areaNow = '', areaWant = '', areaTok = 0;
/* called every frame by the game: picks the tune for where the player is, and fades between tunes */
function areaMusicTick() {
  let want = '';
  if (typeof mode !== 'undefined' && mode !== 'battle' && soundOn && unlocked)
    want = mode === 'title' ? 'journey' : mode === 'map' ? 'map' : mode === 'dungeon' ? (screenBg === 'tower' ? 'tower' : 'shrine') : AREA_TRACK[screenBg] || 'journey';
  areaWant = want;
  if (areaNow !== areaWant) {
    if (area.volume > 0.02 && areaNow) { area.volume = Math.max(0, area.volume - 0.012); return; }   // fade the old tune out first
    area.pause(); areaNow = areaWant;
    if (areaNow) { const tok = ++areaTok; area.src = 'sound/music/' + areaNow + '.ogg'; area.volume = 0; area.play().catch(() => { if (tok === areaTok) areaNow = ''; }); }   // only the newest request may ask for a retry: an older one that was cut short by a change of place must not stop the new tune
    return;
  }
  const speaking = typeof voice !== 'undefined' && !voice.paused, top = speaking ? 0.1 : 0.24;          // quieter under a voice
  if (areaNow && area.paused) area.play().catch(() => {});
  if (areaNow) area.volume += (top - area.volume) * 0.04;
}
