/* ════════════════════════════════════════════════════════════════
   PRINCE 3D DRIVING — script.js (Upgraded & Bug-Fixed)
   Drive. Earn. Unlock. Explore.  ·  Created by Prince.
   ════════════════════════════════════════════════════════════════ */
'use strict';

/* ══════════════════════════ 1. UTILITIES ══════════════════════ */
const $  = (s) => document.querySelector(s);
const $$ = (s) => Array.from(document.querySelectorAll(s));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp  = (a, b, t) => a + (b - a) * t;
const rand  = (a, b) => a + Math.random() * (b - a);
const randi = (a, b) => Math.floor(rand(a, b + 1));
const pick  = (arr) => arr[Math.floor(Math.random() * arr.length)];

const fmtN    = (n) => Math.round(n || 0).toLocaleString('en-US');
const fmtDist = (m) => m >= 1000 ? (m / 1000).toFixed(2) + ' km' : Math.round(m) + ' m';
const fmtTime = (s) => {
  const m = Math.floor(s / 60), r = Math.floor(s % 60);
  return m + ':' + String(r).padStart(2, '0');
};
const todayStr = () => new Date().toISOString().slice(0, 10);
const genPlayerId = () => {
  const c = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  let s = '';
  for (let i = 0; i < 6; i++) s += c[Math.floor(Math.random() * c.length)];
  return 'PRC-' + s;
};
function debounce(fn, ms) {
  let t = null;
  const wrapped = (...a) => {
    clearTimeout(t);
    t = setTimeout(() => { t = null; fn(...a); }, ms);
  };
  wrapped.cancel = () => { clearTimeout(t); t = null; };
  return wrapped;
}

const IS_TOUCH = ('ontouchstart' in window) || navigator.maxTouchPoints > 0;
const COIN_VALUE = 5;
const NEAR_MISS_BONUS = 25;

/* ══════════════════════ 2. GAME DATA ══════════════════════ */
const CAR_DATA = [
  { id: 'hatch', name: 'Starter Hatchback', price: 0,
    stats: { speed: 58, acc: 13, hand: 8 }, color: '#2E9BFF',
    model: { type: 'hatch', len: 3.7, wid: 1.78, hgt: 1.38, roof: 0.62, spoiler: false, wheels: 'std' },
    blurb: 'Nayi shuruaat — agile & smooth.' },
  { id: 'sedan', name: 'City Sedan', price: 500,
    stats: { speed: 74, acc: 15, hand: 7 }, color: '#C7D3E4',
    model: { type: 'sedan', len: 4.5, wid: 1.84, hgt: 1.42, roof: 0.58, spoiler: false, wheels: 'std' },
    blurb: 'City traffic ka king.' },
  { id: 'coupe', name: 'Sports Coupe', price: 1200,
    stats: { speed: 94, acc: 19, hand: 9 }, color: '#E8425A',
    model: { type: 'coupe', len: 4.3, wid: 1.9, hgt: 1.22, roof: 0.48, spoiler: true, wheels: 'alloy' },
    blurb: 'Low silhouette, punchy acceleration.' },
  { id: 'suv', name: 'Premium SUV', price: 2000,
    stats: { speed: 82, acc: 16, hand: 7 }, color: '#2F6B4F',
    model: { type: 'suv', len: 4.7, wid: 1.98, hgt: 1.78, roof: 0.8, spoiler: false, wheels: 'alloy' },
    blurb: 'Heavy, high, unbothered.' },
  { id: 'super', name: 'Supercar', price: 4000,
    stats: { speed: 124, acc: 23, hand: 9 }, color: '#FFC94D',
    model: { type: 'supercar', len: 4.55, wid: 2.04, hgt: 1.08, roof: 0.4, spoiler: true, wheels: 'turbo' },
    blurb: 'Mid-engine thunder.' },
  { id: 'hyper', name: 'Hypercar', price: 8000,
    stats: { speed: 152, acc: 28, hand: 10 }, color: '#7B5BE6',
    model: { type: 'hypercar', len: 4.75, wid: 2.12, hgt: 1.0, roof: 0.34, spoiler: true, wheels: 'turbo' },
    blurb: 'Final form — rocket on wheels.' }
];
const carById = (id) => CAR_DATA.find((c) => c.id === id) || CAR_DATA[0];

const PAINTS = [
  ['#2E9BFF', 'Electric Blue'], ['#C7D3E4', 'Lunar Silver'], ['#E8425A', 'Crimson'],
  ['#FFC94D', 'Gold Rush'],     ['#3ED598', 'Mint'],         ['#7B5BE6', 'Violet Storm'],
  ['#141B29', 'Midnight'],      ['#FF7847', 'Sunset Orange'],
  ['#DDE3EC', 'Pearl White'],   ['#19B8A6', 'Teal Glass']
];
const FINISHES = [
  { id: 'glossy',   name: 'Glossy' },
  { id: 'metallic', name: 'Metallic' },
  { id: 'matte',    name: 'Matte' }
];
const WHEEL_STYLES = [
  { id: 'std',   name: 'Standard' },
  { id: 'alloy', name: 'Alloy' },
  { id: 'turbo', name: 'Turbo' }
];
const FINISH_PRICE = 150, WHEEL_PRICE = 250;

const MODES = [
  { id: 'free',  name: 'FREE DRIVE',              ico: '🛣️', desc: 'Bina tension drive karo. Coins, nitro & near-misses!',  reward: 0,   goal: {} },
  { id: 'city',  name: 'CITY DRIVE',              ico: '🏙️', desc: '1,500 m traffic ke beech, bina ek bhi crash.',          reward: 250, goal: { dist: 1500, noCrash: true } },
  { id: 'coin',  name: 'COIN CHALLENGE',          ico: '🪙', desc: '90 seconds me 40 coins pakdo.',                         reward: 400, goal: { coins: 40, time: 90 } },
  { id: 'park',  name: 'PARKING CHALLENGE',       ico: '🅿️', desc: 'Car ko marked glowing bay me rok kar park karo.',       reward: 350, goal: { park: true } },
  { id: 'm1',    name: 'MISSION · LONG RUN',      ico: '🚀', desc: 'Ek hi run me 2,000 m chalo.',                           reward: 500, goal: { dist: 2000 } },
  { id: 'm2',    name: 'MISSION · COIN HUNTER',   ico: '💰', desc: 'Ek run me 60 coins collect karo.',                      reward: 600, goal: { coins: 60 } },
  { id: 'm3',    name: 'MISSION · PERFECT RUN',   ico: '🛡️', desc: '1,000 m bina ek bhi crash.',                            reward: 700, goal: { dist: 1000, noCrash: true } },
  { id: 'm4',    name: 'MISSION · DESTINATION',   ico: '🚩', desc: '3,000 m ke FINISH checkpoint gate tak pahuncho.',       reward: 800, goal: { dist: 3000 } }
];

const ACH = [
  { id: 'first_drive',    ico: '🏁', name: 'First Drive',         desc: 'Apna pehla run complete karo' },
  { id: 'coin_100',       ico: '🪙', name: 'Coin Collector',      desc: 'Total 100 coins kamao' },
  { id: 'coin_1000',      ico: '💰', name: 'Coin Tycoon',         desc: 'Total 1,000 coins kamao' },
  { id: 'perfect_park',   ico: '🅿️', name: 'Perfect Parking',     desc: 'Parking Challenge complete karo' },
  { id: 'safe_driver',    ico: '🛡️', name: 'Safe Driver',         desc: 'Koi bhi no-crash mission complete karo' },
  { id: 'long_distance',  ico: '🛣️', name: 'Long Distance',       desc: 'Total 10 km drive karo' },
  { id: 'mission_master', ico: '⭐', name: 'Mission Master',      desc: '4 alag missions complete karo' },
  { id: 'super_driver',   ico: '👑', name: 'Super Driver',        desc: 'Best score 5,000+ karo' },
  { id: 'garage_baron',   ico: '🏭', name: 'Garage Baron',        desc: '4 cars khareedo' }
];
const achById = (id) => ACH.find((a) => a.id === id);

const AVATARS = ['🏎️','🚗','🚙','🚕','🛻','🏁','🎮','👑','⚡','🔥','🦅','🏆'];
const BANNERS = [
  'linear-gradient(120deg,#0B1526,#123A6B,#2E9BFF)',
  'linear-gradient(120deg,#1A0B26,#4B1B6B,#7B5BE6)',
  'linear-gradient(120deg,#26140B,#6B3A1B,#FFC94D)',
  'linear-gradient(120deg,#0B2618,#1B6B3A,#3ED598)',
  'linear-gradient(120deg,#260B14,#6B1B32,#E8425A)',
  'linear-gradient(120deg,#101820,#2A3A4A,#C7D3E4)'
];

const DAILY_CHALLENGES = [
  { id: 'dc_coins', desc: 'Aaj 25 coins collect karo',   goal: { coins: 25 },              reward: 200 },
  { id: 'dc_dist',  desc: 'Aaj 2,000 m drive karo',      goal: { dist: 2000 },             reward: 200 },
  { id: 'dc_safe',  desc: 'Aaj 500 m bina ek bhi crash', goal: { dist: 500, noCrash: true }, reward: 250 }
];

const CAM_MODES = [
  { name: 'Chase', dy: 4.3, dz: 7.8, ly: 1.35, lz: -5.5, fov: 62 },
  { name: 'Close', dy: 2.8, dz: 5.5, ly: 1.15, lz: -6.0, fov: 66 },
  { name: 'Far',   dy: 6.4, dz: 11.2, ly: 1.2, lz: -5.0, fov: 58 },
  { name: 'Hood',  dy: 1.55, dz: -0.9, ly: 1.15, lz: -24, fov: 72 }
];

/* ══════════════ 3. SAVE SYSTEM ══════════════ */
const SAVE_VERSION = 2;
const SAVE_KEY = 'prince3ddrive_save';

function defaultSave() {
  return {
    v: SAVE_VERSION, coins: 0, lifetimeCoins: 0,
    ownedCars: ['hatch'], selectedCar: 'hatch',
    custom: {}, unlockedFinishes: ['glossy'], unlockedWheels: ['std'],
    settings: { quality: 'high', timeOfDay: 'day', camMode: 0, sound: true, volume: 0.7, cam: 1, ctrl: 1, steer: 1 },
    stats: { distance: 0, sessions: 0, bestScore: 0, crashes: 0, parks: 0, nearMisses: 0 },
    completedMissions: {}, history: [], achievements: [],
    profile: null,
    daily: { date: '', claimed: false, coins: 0, dist: 0, crashed: false }
  };
}

function migrateSave(d) {
  const base = defaultSave();
  if (!d || typeof d !== 'object') return base;
  const out = Object.assign(base, d);
  if (!Array.isArray(out.ownedCars) || !out.ownedCars.length) out.ownedCars = ['hatch'];
  if (!out.ownedCars.includes('hatch')) out.ownedCars.unshift('hatch');
  if (!Array.isArray(out.history)) out.history = [];
  if (!Array.isArray(out.achievements)) out.achievements = [];
  if (!Array.isArray(out.unlockedFinishes) || !out.unlockedFinishes.includes('glossy')) out.unlockedFinishes = ['glossy'];
  if (!Array.isArray(out.unlockedWheels) || !out.unlockedWheels.includes('std')) out.unlockedWheels = ['std'];
  out.custom = (d.custom && typeof d.custom === 'object') ? d.custom : {};
  out.completedMissions = (d.completedMissions && typeof d.completedMissions === 'object') ? d.completedMissions : {};
  out.settings = Object.assign(base.settings, d.settings || {});
  out.stats    = Object.assign(base.stats, d.stats || {});
  out.daily    = Object.assign(base.daily, d.daily || {});
  if (typeof out.coins !== 'number' || !Number.isFinite(out.coins)) out.coins = 0;
  if (typeof out.lifetimeCoins !== 'number' || !Number.isFinite(out.lifetimeCoins)) out.lifetimeCoins = Math.max(0, out.coins);
  if (!CAR_DATA.some((c) => c.id === out.selectedCar)) out.selectedCar = 'hatch';
  out.settings.camMode = clamp(parseInt(out.settings.camMode, 10) || 0, 0, CAM_MODES.length - 1);
  if (!['day', 'sunset', 'night'].includes(out.settings.timeOfDay)) out.settings.timeOfDay = 'day';
  if (!['low', 'medium', 'high', 'ultra'].includes(out.settings.quality)) out.settings.quality = 'high';
  out.v = SAVE_VERSION;
  return out;
}

const Save = {
  data: null,
  load() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      this.data = raw ? migrateSave(JSON.parse(raw)) : defaultSave();
    } catch (e) {
      console.warn('Save corrupted — fresh start.', e);
      this.data = defaultSave();
    }
    return this.data;
  },
  _write: debounce(function () {
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(Save.data)); }
    catch (e) { console.warn('Could not save:', e); }
  }, 300),
  save() { this._write(); },
  saveNow() {
    this._write.cancel();
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(Save.data)); }
    catch (e) { console.warn('Could not save:', e); }
  },
  reset() { this.data = defaultSave(); this.saveNow(); },
  earnCoins(n) { if (n > 0) { this.data.coins += n; this.data.lifetimeCoins += n; } this.save(); },
  spendCoins(n) { if (this.data.coins < n) return false; this.data.coins -= n; this.save(); return true; },
  historyPush(entry) {
    this.data.history.unshift(entry);
    if (this.data.history.length > 50) this.data.history.length = 50;
    this.save();
  },
  hasAch(id) { return this.data.achievements.includes(id); },
  unlockAch(id) {
    if (this.hasAch(id)) return false;
    this.data.achievements.push(id); this.save(); return true;
  }
};

window.addEventListener('beforeunload', () => Save.saveNow());
document.addEventListener('visibilitychange', () => { if (document.hidden) Save.saveNow(); });

function getCarPaint(carId) {
  const c = carById(carId);
  const cust = Save.data && Save.data.custom && Save.data.custom[carId];
  return (cust && cust.paint) ? cust.paint : c.color;
}

/* ══════════════════════ 4. AUDIO ENGINE ══════════════════════ */
const AUDIO = (() => {
  let ctx = null, master = null;
  let engGain = null, engFilter = null, engOsc1 = null, engOsc2 = null;
  let nitroGain = null, nitroSrc = null;
  let screechGain = null, screechSrc = null;
  let engineOn = false;

  function ok() {
    if (!ctx) return false;
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    return true;
  }
  function applyMaster() {
    if (!master || !Save.data) return;
    const s = Save.data.settings;
    master.gain.setTargetAtTime(s.sound ? s.volume * 0.9 : 0, ctx.currentTime, 0.05);
  }
  function unlock() {
    if (ctx) { ok(); return; }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0;
      master.connect(ctx.destination);
      applyMaster();
    } catch (e) { console.warn('Audio unavailable', e); }
  }
  function blip(freq, dur, type, vol, delay = 0) {
    if (!ok() || !master) return;
    const t = ctx.currentTime + delay;
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g); g.connect(master);
    o.start(t); o.stop(t + dur + 0.05);
  }
  function noise(dur, vol, freqCut) {
    if (!ok() || !master) return;
    const t = ctx.currentTime;
    const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource(); src.buffer = buf;
    const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = freqCut || 900;
    const g = ctx.createGain(); g.gain.value = vol;
    src.connect(f); f.connect(g); g.connect(master);
    src.start(t);
  }
  function makeLoopNoise(freq, type, q) {
    const len = ctx.sampleRate * 1;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true;
    const flt = ctx.createBiquadFilter(); flt.type = type; flt.frequency.value = freq; flt.Q.value = q;
    const g = ctx.createGain(); g.gain.value = 0;
    src.connect(flt); flt.connect(g); g.connect(master);
    src.start();
    return { src, g };
  }

  return {
    unlock, applyMaster,
    startEngine() {
      if (!ok() || !master || engineOn) return;
      engOsc1 = ctx.createOscillator(); engOsc1.type = 'sawtooth'; engOsc1.frequency.value = 55;
      engOsc2 = ctx.createOscillator(); engOsc2.type = 'triangle'; engOsc2.frequency.value = 28;
      engFilter = ctx.createBiquadFilter(); engFilter.type = 'lowpass'; engFilter.frequency.value = 280;
      engGain = ctx.createGain(); engGain.gain.value = 0;
      engOsc1.connect(engFilter); engOsc2.connect(engFilter);
      engFilter.connect(engGain); engGain.connect(master);
      engOsc1.start(); engOsc2.start();
      const nf = makeLoopNoise(650, 'bandpass', 1.4); nitroSrc = nf.src; nitroGain = nf.g;
      const sf = makeLoopNoise(1600, 'bandpass', 6); screechSrc = sf.src; screechGain = sf.g;
      engineOn = true;
    },
    setEngine(ratio, throttle, nitroOn, screech) {
      if (!engineOn || !engOsc1) return;
      const t = ctx.currentTime;
      const pitch = 52 + ratio * 195 + throttle * 22 + (nitroOn ? 48 : 0);
      engOsc1.frequency.setTargetAtTime(pitch, t, 0.08);
      engOsc2.frequency.setTargetAtTime(pitch * 0.5, t, 0.08);
      engFilter.frequency.setTargetAtTime(240 + ratio * 1400 + throttle * 450 + (nitroOn ? 900 : 0), t, 0.09);
      engGain.gain.setTargetAtTime(0.032 + ratio * 0.032 + throttle * 0.04, t, 0.09);
      if (nitroGain) nitroGain.gain.setTargetAtTime(nitroOn ? 0.14 : 0, t, 0.08);
      if (screechGain) screechGain.gain.setTargetAtTime(screech ? 0.065 : 0, t, 0.07);
    },
    stopEngine() {
      if (!engineOn) return;
      const t = ctx.currentTime;
      if (engGain) engGain.gain.setTargetAtTime(0, t, 0.05);
      if (nitroGain) nitroGain.gain.setTargetAtTime(0, t, 0.05);
      if (screechGain) screechGain.gain.setTargetAtTime(0, t, 0.05);
      const stops = [engOsc1, engOsc2, nitroSrc, screechSrc];
      setTimeout(() => stops.forEach((n) => { try { n && n.stop(); } catch (e) {} }), 320);
      engOsc1 = engOsc2 = nitroSrc = screechSrc = null;
      engGain = nitroGain = screechGain = null;
      engineOn = false;
    },
    click()    { blip(640, 0.045, 'square', 0.09); },
    select()   { blip(460, 0.065, 'triangle', 0.14); blip(690, 0.085, 'triangle', 0.11, 0.045); },
    coin(mult = 0) {
      const f = 880 * Math.pow(1.06, Math.min(mult, 8));
      blip(f, 0.085, 'sine', 0.2);
      blip(f * 1.498, 0.14, 'sine', 0.16, 0.055);
    },
    nearMiss() { blip(520, 0.09, 'triangle', 0.18); blip(780, 0.12, 'triangle', 0.16, 0.05); blip(1040, 0.16, 'sine', 0.13, 0.1); },
    crash()    { noise(0.42, 0.48, 720); blip(85, 0.34, 'sawtooth', 0.24); },
    purchase() { [523, 659, 784, 1046].forEach((f, i) => blip(f, 0.16, 'triangle', 0.15, i * 0.085)); },
    achieve()  { [660, 880, 1108, 1318, 1760].forEach((f, i) => blip(f, 0.2, 'sine', 0.15, i * 0.1)); },
    go()       { blip(440, 0.14, 'triangle', 0.18); blip(660, 0.28, 'triangle', 0.18, 0.15); }
  };
})();

(function bindAudioUnlock() {
  const once = () => { AUDIO.unlock(); document.removeEventListener('pointerdown', once); document.removeEventListener('keydown', once); };
  document.addEventListener('pointerdown', once);
  document.addEventListener('keydown', once);
})();

/* ══════════════════════════ 5. THREE.JS 3D ENGINE ══════════════════════════ */
const Game = {
  input: { gas: false, brake: false, left: false, right: false, hb: false, nitro: false },
  running: false, paused: false,
  mode: null,
  car: carById('hatch'),
  run: null,
  onFrame: null,
  onRunComplete: null,
  onCoin: null,
  onCrash: null,
  onNearMiss: null,
  onParkTick: null
};

const Engine = (() => {
  if (typeof THREE === 'undefined') {
    const err = $('#load-error'); if (err) err.hidden = false;
    return {
      init() {}, resize() {}, setCar() {}, setQuality() {}, setTimeOfDay() {},
      setView() {}, setCameraMode() {}, startRun() {}, endRun() {}, setPaused() {},
      isRunning() { return false; }, getSpeed() { return 0; }, getNitro() { return 100; },
      isNitroActive() { return false; }, getBayDist() { return 0; }
    };
  }

  let scene, camera, renderer, clock;
  let hemi, sun, ground, fog, skyDome;
  let player = null;
  let chunks = [];
  const CHUNK = 60, NUM_CHUNKS = 9;
  const ROAD_HALF = 10;
  const BOUND = 8.4;
  const LANE_X = [-6, -2, 2, 6];

  let coinPool = [], trafficPool = [], particles = [];
  let bay = null, gate = null;
  let roadTex, curbTex, windowTexes = [], glowTex, shadowTex, headBeamTex, skyTexes = {};
  let buildingMats = [], bulbMats = [], headMats = [], tailMats = [], glowMats = [], beamMats = [], neonMats = [];
  let timeMode = 'day';
  let quality = 'high';
  let viewMode = 'menu'; // 'menu' | 'garage' | 'game'
  let showroomAngle = 0.55;
  let shake = 0;
  let particleCooldown = 0;
  let coinSpawnZ = -45;
  let nitroActive = false;

  const std = (color, opt = {}) => new THREE.MeshStandardMaterial(Object.assign({ color, metalness: 0.2, roughness: 0.7 }, opt));
  const box = (w, h, d, mat) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.castShadow = quality !== 'low'; return m; };
  const cyl = (rt, rb, h, seg, mat) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat); m.castShadow = quality !== 'low'; return m; };

  function makeRoadTexture() {
    const c = document.createElement('canvas'); c.width = 512; c.height = 512;
    const g = c.getContext('2d');
    g.fillStyle = '#1f242e'; g.fillRect(0, 0, 512, 512);
    // Asphalt speckle noise
    for (let i = 0; i < 4200; i++) {
      const a = Math.random() * 0.06;
      g.fillStyle = Math.random() > 0.5 ? `rgba(255,255,255,${a})` : `rgba(0,0,0,${a * 1.4})`;
      g.fillRect(Math.random() * 512, Math.random() * 512, 2, 2);
    }
    // Subtle worn tire tracks per lane
    const px = (x) => ((x + ROAD_HALF) / (ROAD_HALF * 2)) * 512;
    g.fillStyle = 'rgba(0,0,0,0.14)';
    for (const lx of LANE_X) {
      g.fillRect(px(lx - 0.9), 0, 14, 512);
      g.fillRect(px(lx + 0.5), 0, 14, 512);
    }
    // Solid shoulder edge lines
    g.fillStyle = '#f2dca0';
    g.fillRect(px(-8.4) - 4, 0, 8, 512);
    g.fillRect(px(8.4) - 4, 0, 8, 512);
    // Center double yellow-ish line
    g.fillStyle = '#ffd166';
    g.fillRect(px(0) - 6, 0, 4, 512);
    g.fillRect(px(0) + 2, 0, 4, 512);
    // Outer dashed white lane lines
    g.fillStyle = '#e5eaf2';
    for (const lx of [-4, 4]) {
      const p = px(lx);
      for (let y = 0; y < 512; y += 128) g.fillRect(p - 3, y + 14, 6, 68);
    }
    const t = new THREE.CanvasTexture(c);
    t.wrapT = THREE.RepeatWrapping;
    t.wrapS = THREE.ClampToEdgeWrapping;
    t.anisotropy = 8;
    return t;
  }

  function makeCurbTexture() {
    const c = document.createElement('canvas'); c.width = 64; c.height = 256;
    const g = c.getContext('2d');
    for (let y = 0; y < 256; y += 32) {
      g.fillStyle = (y / 32) % 2 === 0 ? '#d8dee9' : '#d64550';
      g.fillRect(0, y, 64, 32);
    }
    const t = new THREE.CanvasTexture(c);
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(1, CHUNK / 8);
    return t;
  }

  function makeWindowTexture(base) {
    const c = document.createElement('canvas'); c.width = 128; c.height = 256;
    const g = c.getContext('2d');
    g.fillStyle = base; g.fillRect(0, 0, 128, 256);
    // Horizontal floor bands
    for (let y = 0; y < 256; y += 22) {
      g.fillStyle = 'rgba(0,0,0,0.22)'; g.fillRect(0, y, 128, 3);
    }
    for (let y = 8; y < 248; y += 22) {
      for (let x = 8; x < 120; x += 20) {
        const lit = Math.random() > 0.42;
        if (lit) {
          g.fillStyle = pick(['#ffe7a8', '#ffd27a', '#bfe3ff', '#9be2ff', '#fff5dc']);
        } else {
          g.fillStyle = 'rgba(8,14,26,0.65)';
        }
        g.fillRect(x, y, 12, 13);
      }
    }
    const t = new THREE.CanvasTexture(c);
    t.anisotropy = 4;
    return t;
  }

  function makeGlowTexture(inner = 'rgba(255,210,90,0.95)', outer = 'rgba(255,180,40,0)') {
    const c = document.createElement('canvas'); c.width = c.height = 64;
    const g = c.getContext('2d');
    const rg = g.createRadialGradient(32, 32, 2, 32, 32, 32);
    rg.addColorStop(0, inner); rg.addColorStop(1, outer);
    g.fillStyle = rg; g.fillRect(0, 0, 64, 64);
    return new THREE.CanvasTexture(c);
  }

  function makeShadowTexture() {
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const g = c.getContext('2d');
    const rg = g.createRadialGradient(64, 64, 18, 64, 64, 62);
    rg.addColorStop(0, 'rgba(0,0,0,0.65)');
    rg.addColorStop(0.65, 'rgba(0,0,0,0.28)');
    rg.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = rg; g.fillRect(0, 0, 128, 128);
    return new THREE.CanvasTexture(c);
  }

  function makeHeadBeamTexture() {
    const c = document.createElement('canvas'); c.width = 128; c.height = 256;
    const g = c.getContext('2d');
    const lg = g.createLinearGradient(0, 256, 0, 0);
    lg.addColorStop(0, 'rgba(255,245,200,0.58)');
    lg.addColorStop(0.55, 'rgba(255,240,180,0.16)');
    lg.addColorStop(1, 'rgba(255,240,180,0)');
    g.fillStyle = lg;
    g.beginPath();
    g.moveTo(46, 256); g.lineTo(82, 256); g.lineTo(128, 0); g.lineTo(0, 0);
    g.closePath(); g.fill();
    return new THREE.CanvasTexture(c);
  }

  function makeSignTexture(text, bg, fg, border) {
    const c = document.createElement('canvas'); c.width = 512; c.height = 128;
    const g = c.getContext('2d');
    g.fillStyle = bg; g.fillRect(0, 0, 512, 128);
    g.strokeStyle = border; g.lineWidth = 10; g.strokeRect(5, 5, 502, 118);
    g.fillStyle = fg;
    g.font = 'bold 54px Orbitron, Arial, sans-serif';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(text, 256, 66);
    const t = new THREE.CanvasTexture(c);
    t.anisotropy = 4;
    return t;
  }

  function makeSkyTexture(top, mid, bot, stars) {
    const c = document.createElement('canvas'); c.width = 512; c.height = 256;
    const g = c.getContext('2d');
    const lg = g.createLinearGradient(0, 0, 0, 256);
    lg.addColorStop(0, top); lg.addColorStop(0.5, mid); lg.addColorStop(0.85, bot); lg.addColorStop(1, bot);
    g.fillStyle = lg; g.fillRect(0, 0, 512, 256);
    if (stars) {
      for (let i = 0; i < 240; i++) {
        g.fillStyle = `rgba(255,255,255,${rand(0.25, 0.95)})`;
        const s = Math.random() > 0.85 ? 2 : 1.2;
        g.fillRect(Math.random() * 512, Math.random() * 145, s, s);
      }
    }
    return new THREE.CanvasTexture(c);
  }

  /* ── CANONICAL CAR BUILDER (Front = -Z, Rear = +Z, Right = +X) ── */
  function buildCar(spec, color, finish, wheelStyle, isPlayer = false) {
    const g = new THREE.Group();
    const fin = {
      glossy:   { m: 0.58, r: 0.24 },
      metallic: { m: 0.94, r: 0.16 },
      matte:    { m: 0.12, r: 0.72 }
    }[finish || 'glossy'];
    const paint = std(new THREE.Color(color), { metalness: fin.m, roughness: fin.r });
    const glass = std(new THREE.Color('#0c1728'), { metalness: 0.92, roughness: 0.08 });
    const dark  = std(new THREE.Color('#0d121a'), { metalness: 0.35, roughness: 0.55 });
    const chrome = std(new THREE.Color('#dce6f5'), { metalness: 0.95, roughness: 0.15 });
    const L = spec.len, W = spec.wid, H = spec.hgt, R = spec.roof;
    const isSuv = spec.type === 'suv';
    const isLow = spec.type === 'supercar' || spec.type === 'hypercar';
    const isHatch = spec.type === 'hatch';
    const isVan = spec.type === 'van';

    // Contact shadow plane
    const cs = new THREE.Mesh(
      new THREE.PlaneGeometry(W * 1.35, L * 1.22),
      new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, opacity: 0.82, depthWrite: false })
    );
    cs.rotation.x = -Math.PI / 2; cs.position.y = 0.04; g.add(cs);

    // Lower body chassis
    const body = box(W, H * 0.48, L, paint);
    body.position.set(0, 0.34 + H * 0.24, 0);
    g.add(body);

    // Side skirts & sculpted beltline
    const skirt = box(W + 0.06, 0.14, L * 0.78, dark);
    skirt.position.set(0, 0.28, 0);
    g.add(skirt);

    // Hood / upper shoulder deck
    const deck = box(W * 0.95, H * 0.22, L * 0.94, paint);
    deck.position.set(0, 0.34 + H * 0.48 + H * 0.07, isLow ? -0.04 : 0);
    g.add(deck);

    // Cabin / greenhouse
    const cabLen = isSuv || isVan ? L * 0.68 : isHatch ? L * 0.56 : isLow ? L * 0.46 : L * 0.5;
    const cabZ = isSuv || isVan ? 0.25 : isHatch ? 0.34 : isLow ? -0.08 : 0.1;
    const cabY = 0.34 + H * 0.52 + R * 0.45;
    const cab = box(W * 0.84, R * 0.92, cabLen, paint);
    cab.position.set(0, cabY, cabZ);
    g.add(cab);

    // Windscreen (front, facing -Z)
    const ws = box(W * 0.78, R * 0.86, 0.06, glass);
    ws.position.set(0, cabY - 0.02, cabZ - cabLen * 0.5 - 0.02);
    ws.rotation.x = isLow ? 0.65 : isSuv ? 0.32 : 0.48;
    g.add(ws);

    // Rear glass (facing +Z)
    const rg = box(W * 0.76, R * 0.82, 0.06, glass);
    rg.position.set(0, cabY - 0.02, cabZ + cabLen * 0.5 + 0.02);
    rg.rotation.x = isSuv || isVan ? -0.18 : isHatch ? -0.28 : isLow ? -0.68 : -0.45;
    g.add(rg);

    // Side windows
    const swL = box(0.05, R * 0.68, cabLen * 0.86, glass);
    swL.position.set(-W * 0.425, cabY + 0.02, cabZ);
    g.add(swL);
    const swR = swL.clone(); swR.position.x = W * 0.425; g.add(swR);

    // Side mirrors
    const mirL = box(0.22, 0.12, 0.14, paint);
    mirL.position.set(-W * 0.5 - 0.06, 0.34 + H * 0.54, cabZ - cabLen * 0.42);
    g.add(mirL);
    const mirR = mirL.clone(); mirR.position.x = W * 0.5 + 0.06; g.add(mirR);

    // Roof rails for SUV
    if (isSuv) {
      for (const sx of [-1, 1]) {
        const rail = box(0.08, 0.08, cabLen * 0.84, chrome);
        rail.position.set(sx * W * 0.33, cabY + R * 0.49, cabZ);
        g.add(rail);
      }
    }

    // Rear spoiler / GT wing
    if (spec.spoiler) {
      const wingY = isLow ? 0.34 + H * 0.62 + 0.24 : 0.34 + H * 0.62 + 0.18;
      const wingZ = L * 0.44;
      const wing = box(W * 0.96, 0.065, isLow ? 0.38 : 0.28, dark);
      wing.position.set(0, wingY, wingZ);
      wing.rotation.x = 0.08;
      g.add(wing);
      for (const sx of [-1, 1]) {
        const strut = box(0.07, 0.24, 0.14, dark);
        strut.position.set(sx * W * 0.28, wingY - 0.12, wingZ);
        g.add(strut);
      }
    }

    // Front bumper / grille / splitter (at -Z)
    const fBump = box(W * 0.98, 0.24, 0.22, dark);
    fBump.position.set(0, 0.3, -L * 0.5 + 0.02);
    g.add(fBump);
    const grille = box(W * 0.48, 0.18, 0.06, chrome);
    grille.position.set(0, 0.46, -L * 0.5 - 0.01);
    g.add(grille);

    // Rear bumper / diffuser (at +Z)
    const rBump = box(W * 0.98, 0.26, 0.22, dark);
    rBump.position.set(0, 0.32, L * 0.5 - 0.02);
    g.add(rBump);

    // Exhaust pipes
    const flames = [];
    const exCount = isLow ? 2 : 1;
    for (let i = 0; i < exCount; i++) {
      const exX = exCount === 2 ? (i === 0 ? -0.32 : 0.32) : W * 0.28;
      const ex = cyl(0.065, 0.065, 0.16, 10, chrome);
      ex.rotation.x = Math.PI / 2;
      ex.position.set(exX, 0.28, L * 0.5 + 0.06);
      g.add(ex);
      if (isPlayer) {
        const fm = new THREE.Mesh(
          new THREE.ConeGeometry(0.11, 0.85, 8),
          new THREE.MeshBasicMaterial({ color: 0x00e5ff, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false })
        );
        fm.rotation.x = Math.PI / 2;
        fm.position.set(exX, 0.28, L * 0.5 + 0.48);
        fm.visible = false;
        g.add(fm);
        flames.push(fm);
      }
    }

    // Taxi roof sign
    if (spec.taxi) {
      const tx = box(0.62, 0.2, 0.28, std(0xfff4c2, { emissive: new THREE.Color('#ffcf40'), emissiveIntensity: 0.7 }));
      tx.position.set(0, cabY + R * 0.56, cabZ);
      g.add(tx);
    }

    // Headlights (front -Z)
    const headMat = std(new THREE.Color('#fff9e8'), { emissive: new THREE.Color('#fff2c0'), emissiveIntensity: 1.0, metalness: 0.2, roughness: 0.2 });
    headMats.push(headMat);
    const hlW = isLow ? 0.42 : 0.36;
    const hL = box(hlW, 0.13, 0.08, headMat);
    hL.position.set(-W * 0.32, 0.56, -L * 0.5 - 0.01); g.add(hL);
    const hR = hL.clone(); hR.position.x = W * 0.32; g.add(hR);

    // Headlight ground beams (for Sunset / Night)
    let beamGroup = null;
    if (isPlayer) {
      beamGroup = new THREE.Group();
      const bMat = new THREE.MeshBasicMaterial({ map: headBeamTex, transparent: true, opacity: 0.0, blending: THREE.AdditiveBlending, depthWrite: false });
      beamMats.push(bMat);
      for (const sx of [-1, 1]) {
        const bm = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 15), bMat);
        bm.rotation.x = -Math.PI / 2;
        bm.position.set(sx * W * 0.3, 0.07, -L * 0.5 - 7.4);
        beamGroup.add(bm);
      }
      g.add(beamGroup);
    }

    // Taillights (rear +Z)
    const tailMat = std(new THREE.Color('#ff2f45'), { emissive: new THREE.Color('#ff1c32'), emissiveIntensity: 0.85, metalness: 0.2, roughness: 0.28 });
    tailMats.push(tailMat);
    const tL = box(isLow ? 0.52 : 0.4, 0.12, 0.08, tailMat);
    tL.position.set(-W * 0.31, 0.58, L * 0.5 + 0.01); g.add(tL);
    const tR = tL.clone(); tR.position.x = W * 0.31; g.add(tR);
    if (isLow) {
      const bar = box(W * 0.55, 0.05, 0.07, tailMat);
      bar.position.set(0, 0.58, L * 0.5 + 0.012); g.add(bar);
    }

    // Wheels
    const rollGroups = [], steerGroups = [];
    const tireMat = std(new THREE.Color('#0b0e14'), { metalness: 0.15, roughness: 0.92 });
    const rimColor = wheelStyle === 'turbo' ? '#FFC94D' : wheelStyle === 'alloy' ? '#d4deec' : '#6b7888';
    const rimMat = std(new THREE.Color(rimColor), { metalness: 0.9, roughness: 0.22 });
    const calMat = std(new THREE.Color(isLow ? '#ff334b' : '#2e9bff'), { metalness: 0.4, roughness: 0.4 });
    const r = isSuv ? 0.4 : 0.35, ww = 0.28;
    const mkWheel = (x, z, front) => {
      const sg = new THREE.Group(); sg.position.set(x, r, z);
      const rg = new THREE.Group();
      const tire = cyl(r, r, ww, 18, tireMat); tire.rotation.z = Math.PI / 2; rg.add(tire);
      const rim = cyl(r * 0.62, r * 0.62, ww + 0.02, wheelStyle === 'std' ? 10 : 12, rimMat);
      rim.rotation.z = Math.PI / 2; rg.add(rim);
      // Visible spokes so wheel rotation reads clearly!
      const spokeCount = wheelStyle === 'turbo' ? 5 : wheelStyle === 'alloy' ? 4 : 2;
      for (let i = 0; i < spokeCount; i++) {
        const sp = box(ww + 0.045, r * 1.15, 0.045, dark);
        sp.rotation.x = (i / spokeCount) * Math.PI;
        rg.add(sp);
      }
      if (wheelStyle !== 'std') {
        const cal = box(0.14, 0.16, 0.14, calMat);
        cal.position.set(x < 0 ? -0.05 : 0.05, 0.05, -0.08);
        sg.add(cal);
      }
      sg.add(rg); g.add(sg);
      rollGroups.push(rg);
      if (front) steerGroups.push(sg);
    };
    const wx = W * 0.5 - 0.06, wz = L * 0.31;
    mkWheel(-wx, -wz, true);  mkWheel(wx, -wz, true);
    mkWheel(-wx,  wz, false); mkWheel(wx,  wz, false);

    g.traverse((o) => { if (o.isMesh && !o.material.transparent) { o.castShadow = quality !== 'low'; } });
    return { group: g, rollGroups, steerGroups, tailMat, flames, radius: r };
  }

  function setPlayerCar(carId) {
    const car = carById(carId);
    const cust = (Save.data.custom && Save.data.custom[carId]) || {};
    const color = cust.paint || car.color;
    const finish = cust.finish && Save.data.unlockedFinishes.includes(cust.finish) ? cust.finish : 'glossy';
    const wheel = cust.wheels && Save.data.unlockedWheels.includes(cust.wheels) ? cust.wheels : car.model.wheels;
    const prevPos = player ? player.group.position.clone() : new THREE.Vector3(0, 0, 0);
    const prevSpeed = player ? player.speed : 0;
    if (player) scene.remove(player.group);
    const b = buildCar(car.model, color, finish, wheel, true);
    b.group.position.copy(prevPos);
    player = {
      group: b.group, rollGroups: b.rollGroups, steerGroups: b.steerGroups,
      tailMat: b.tailMat, flames: b.flames, radius: b.radius,
      car, heading: 0, speed: prevSpeed, nitro: 100
    };
    scene.add(b.group);
    applyTimeLightingToMats();
  }

  function makeTree() {
    const t = new THREE.Group();
    const trunk = cyl(0.13, 0.2, 1.35, 6, std(0x5b3c23, { roughness: 0.9 }));
    trunk.position.y = 0.67; t.add(trunk);
    const shade = pick([0x2d7d4e, 0x3b8c58, 0x2a6943, 0x458f55]);
    if (Math.random() > 0.45) {
      const f1 = new THREE.Mesh(new THREE.ConeGeometry(1.05, 2.0, 7), std(shade, { roughness: 0.85 }));
      f1.position.y = 2.0; f1.castShadow = quality !== 'low'; t.add(f1);
      const f2 = new THREE.Mesh(new THREE.ConeGeometry(0.76, 1.6, 7), std(shade, { roughness: 0.85 }));
      f2.position.y = 3.0; f2.castShadow = quality !== 'low'; t.add(f2);
    } else {
      const crown = new THREE.Mesh(new THREE.DodecahedronGeometry(1.05, 0), std(shade, { roughness: 0.85 }));
      crown.position.y = 2.35; crown.scale.y = 1.15; crown.castShadow = quality !== 'low'; t.add(crown);
    }
    return t;
  }

  function makeStreetlight() {
    const g = new THREE.Group();
    const poleMat = std(0x283242, { metalness: 0.65, roughness: 0.45 });
    const pole = cyl(0.08, 0.11, 4.8, 6, poleMat); pole.position.y = 2.4; g.add(pole);
    const arm = box(1.5, 0.08, 0.09, poleMat); arm.position.set(-0.7, 4.72, 0); g.add(arm);
    const bulbMat = std(0xfff4d0, { emissive: new THREE.Color('#ffebb0'), emissiveIntensity: 0.4, roughness: 0.3 });
    bulbMats.push(bulbMat);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 10), bulbMat); bulb.position.set(-1.35, 4.62, 0); g.add(bulb);
    return g;
  }

  function makeBuilding() {
    const w = rand(7, 15), d = rand(7, 15), h = rand(12, 46);
    const tex = pick(windowTexes);
    const mat = std(new THREE.Color(pick(['#2d3a57', '#354363', '#27354f', '#3d3352', '#2b4059'])),
      { roughness: 0.82, metalness: 0.2, map: tex, emissive: new THREE.Color('#ffcf7a'), emissiveMap: tex, emissiveIntensity: 0.2 });
    buildingMats.push(mat);
    const grp = new THREE.Group();
    const m = box(w, h, d, mat); m.position.y = h / 2; grp.add(m);
    // Rooftop neon accent strip (pops at Sunset/Night!)
    if (Math.random() > 0.4) {
      const nc = pick([0x2e9bff, 0x00d1ff, 0xffc94d, 0xff5a8a, 0x3ed598]);
      const nm = std(nc, { emissive: new THREE.Color(nc), emissiveIntensity: 0.3, roughness: 0.3 });
      neonMats.push(nm);
      const strip = box(w + 0.14, 0.28, d + 0.14, nm);
      strip.position.y = h - 0.35;
      grp.add(strip);
    }
    return grp;
  }

  function makeGantry() {
    const g = new THREE.Group();
    const pMat = std(0x283448, { metalness: 0.7, roughness: 0.4 });
    const p1 = box(0.45, 7.2, 0.45, pMat); p1.position.set(-ROAD_HALF - 0.9, 3.6, 0); g.add(p1);
    const p2 = box(0.45, 7.2, 0.45, pMat); p2.position.set( ROAD_HALF + 0.9, 3.6, 0); g.add(p2);
    const beam = box(ROAD_HALF * 2 + 2.2, 1.45, 0.35, std(0x0b2545, { metalness: 0.3, roughness: 0.5 }));
    beam.position.set(0, 6.9, 0); g.add(beam);
    const signTex = makeSignTexture('▲  PRINCE HIGHWAY  ▲', '#0b2d56', '#ffe49a', '#2e9bff');
    const board = new THREE.Mesh(new THREE.PlaneGeometry(14, 1.3), new THREE.MeshBasicMaterial({ map: signTex }));
    board.position.set(0, 6.9, 0.2); g.add(board);
    return g;
  }

  function makeCoin() {
    const g = new THREE.Group();
    const disc = cyl(0.44, 0.44, 0.1, 20, std(0xFFC94D, { metalness: 0.95, roughness: 0.18, emissive: new THREE.Color(0x6e4a00), emissiveIntensity: 0.5 }));
    disc.rotation.x = Math.PI / 2; g.add(disc);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.44, 0.065, 8, 20), std(0xFFE699, { metalness: 0.95, roughness: 0.2 }));
    g.add(rim);
    const glowM = new THREE.SpriteMaterial({ map: glowTex, transparent: true, opacity: 0.72, blending: THREE.AdditiveBlending, depthWrite: false });
    glowMats.push(glowM);
    const glow = new THREE.Sprite(glowM); glow.scale.set(1.65, 1.65, 1); g.add(glow);
    g.userData = { active: true, t: 0, baseY: 0.78 };
    scene.add(g);
    return g;
  }

  function makeTrafficCar() {
    const presets = [
      { type: 'sedan', len: 4.3, wid: 1.82, hgt: 1.4, roof: 0.58, spoiler: false, colors: ['#8a93a5','#5a6b85','#7a4a4a','#4a7a5a','#c2cad6'] },
      { type: 'hatch', len: 3.7, wid: 1.75, hgt: 1.36, roof: 0.6, spoiler: false, colors: ['#6c82a0','#9d4e5a','#4f8f7a','#a68d60'] },
      { type: 'suv',   len: 4.6, wid: 1.94, hgt: 1.72, roof: 0.76, spoiler: false, colors: ['#4a5568','#3d5a52','#6b5344','#2e3b4e'] },
      { type: 'van',   len: 4.9, wid: 1.95, hgt: 1.95, roof: 0.92, spoiler: false, colors: ['#dce2eb','#7a899e','#b89f6b'] },
      { type: 'sedan', len: 4.3, wid: 1.82, hgt: 1.4, roof: 0.58, spoiler: false, taxi: true, colors: ['#f2c14e'] }
    ];
    const p = pick(presets);
    const color = pick(p.colors);
    const b = buildCar(p, color, 'glossy', 'std', false);
    b.group.visible = false;
    scene.add(b.group);
    return {
      group: b.group, rollGroups: b.rollGroups, radius: b.radius,
      lane: 0, speed: 12, x: 0, active: false, hitCd: 0, nearMissed: false
    };
  }

  function buildChunk(idx) {
    const g = new THREE.Group();
    const road = new THREE.Mesh(
      new THREE.PlaneGeometry(ROAD_HALF * 2, CHUNK),
      new THREE.MeshStandardMaterial({ map: roadTex, roughness: 0.92, metalness: 0.04 })
    );
    road.rotation.x = -Math.PI / 2; road.position.set(0, 0.02, -CHUNK / 2); road.receiveShadow = true;
    g.add(road);

    const walkMat = std(0x6e7788, { roughness: 0.92 });
    const curbMat = new THREE.MeshStandardMaterial({ map: curbTex, roughness: 0.85 });
    for (const s of [-1, 1]) {
      const sw = box(3.8, 0.28, CHUNK, walkMat); sw.position.set(s * (ROAD_HALF + 2.0), 0.14, -CHUNK / 2); sw.receiveShadow = true; g.add(sw);
      const curb = box(0.45, 0.34, CHUNK, curbMat); curb.position.set(s * (ROAD_HALF + 0.15), 0.16, -CHUNK / 2); g.add(curb);
    }

    const deco = new THREE.Group(); g.add(deco); g.userData.deco = deco;
    for (let i = 0; i < 3; i++) {
      for (const s of [-1, 1]) {
        const b = makeBuilding();
        b.position.set(s * rand(ROAD_HALF + 10, ROAD_HALF + 23), 0, -((i + 0.5) / 3) * CHUNK + rand(-3, 3));
        deco.add(b);
      }
    }
    for (let i = 0; i < 3; i++) {
      for (const s of [-1, 1]) {
        const tr = makeTree(); tr.position.set(s * (ROAD_HALF + 2.6), 0, -((i + 0.25) / 3) * CHUNK); deco.add(tr);
        const sl = makeStreetlight(); sl.position.set(s * (ROAD_HALF + 0.7), 0, -((i + 0.65) / 3) * CHUNK);
        if (s < 0) sl.rotation.y = Math.PI;
        deco.add(sl);
      }
    }
    if (idx % 3 === 1) {
      const gan = makeGantry(); gan.position.set(0, 0, -CHUNK * 0.5); deco.add(gan);
    }
    return g;
  }

  function initChunks() {
    chunks = [];
    for (let i = 0; i < NUM_CHUNKS; i++) {
      const c = buildChunk(i);
      c.position.z = CHUNK - i * CHUNK;
      scene.add(c);
      chunks.push(c);
    }
  }
  function resetChunks() {
    chunks.forEach((c, i) => { c.position.z = CHUNK - i * CHUNK; });
  }
  function recycleChunks() {
    let minZ = Infinity;
    for (const c of chunks) if (c.position.z < minZ) minZ = c.position.z;
    for (const c of chunks) {
      if (c.position.z > player.group.position.z + CHUNK * 1.5) {
        c.position.z = minZ - CHUNK;
        minZ = c.position.z;
      }
    }
  }

  function makeGate() {
    const g = new THREE.Group();
    const pMat = std(0xFFC94D, { metalness: 0.75, roughness: 0.28, emissive: new THREE.Color(0x5a3d00), emissiveIntensity: 0.6 });
    const p1 = box(0.65, 6.8, 0.65, pMat); p1.position.set(-7.5, 3.4, 0); g.add(p1);
    const p2 = box(0.65, 6.8, 0.65, pMat); p2.position.set( 7.5, 3.4, 0); g.add(p2);
    const beam = box(16.0, 1.8, 0.55, pMat); beam.position.set(0, 6.6, 0); g.add(beam);
    const tex = makeSignTexture('🏁  FINISH · 3000m  🏁', '#102038', '#ffe28a', '#ffc94d');
    const face = new THREE.Mesh(new THREE.PlaneGeometry(15.2, 1.6), new THREE.MeshBasicMaterial({ map: tex }));
    face.position.set(0, 6.6, 0.3); g.add(face);
    // Checkered road line
    const fl = box(16, 0.05, 1.4, std(0xffffff, { emissive: new THREE.Color('#ffe082'), emissiveIntensity: 0.45 }));
    fl.position.set(0, 0.05, 0); g.add(fl);
    return g;
  }

  function makeBay() {
    const g = new THREE.Group();
    const lineMat = std(0x3ed598, { emissive: new THREE.Color(0x28c780), emissiveIntensity: 1.1 });
    const line = (w, d, x, z) => { const m = box(w, 0.05, d, lineMat); m.position.set(x, 0.06, z); g.add(m); };
    line(3.2, 0.22, 0, -2.8); line(3.2, 0.22, 0, 2.8);
    line(0.22, 5.8, -1.6, 0);  line(0.22, 5.8, 1.6, 0);
    // Subtle glowing pad
    const pad = new THREE.Mesh(
      new THREE.PlaneGeometry(3.0, 5.4),
      new THREE.MeshBasicMaterial({ color: 0x3ed598, transparent: true, opacity: 0.16, depthWrite: false })
    );
    pad.rotation.x = -Math.PI / 2; pad.position.y = 0.05; g.add(pad);
    // Pole + P sign
    const pole = cyl(0.11, 0.11, 3.6, 8, std(0x2b3340)); pole.position.set(2.4, 1.8, -2.6); g.add(pole);
    const pTex = makeSignTexture('P', '#167a45', '#ffffff', '#8cf5c8');
    const sign = box(1.5, 1.5, 0.12, new THREE.MeshBasicMaterial({ map: pTex }));
    sign.position.set(2.4, 3.7, -2.6); g.add(sign);
    // Floating pulsing diamond arrow above the bay
    const arrow = new THREE.Mesh(
      new THREE.ConeGeometry(0.6, 1.2, 4),
      new THREE.MeshBasicMaterial({ color: 0xffd166 })
    );
    arrow.rotation.x = Math.PI; arrow.position.set(0, 3.8, 0);
    g.add(arrow);
    g.userData = { arrow, pad, lineMat, hold: 0 };
    return g;
  }

  /* ── PARTICLES ── */
  function spawnBurst(pos, color, count, speed = 5, life = 0.45, size = 0.18) {
    if (quality === 'low') count = Math.ceil(count * 0.4);
    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(
        new THREE.BoxGeometry(size, size, size),
        new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 1 })
      );
      m.position.set(pos.x + rand(-0.25, 0.25), pos.y + rand(0.1, 0.4), pos.z + rand(-0.25, 0.25));
      scene.add(m);
      particles.push({
        mesh: m,
        vx: rand(-speed, speed), vy: rand(1.2, speed * 0.8), vz: rand(-speed, speed),
        life, maxLife: life
      });
    }
  }
  function stepParticles(dt) {
    for (let i = particles.length - 1; i >= 0; i--) {
      const pt = particles[i];
      pt.life -= dt;
      if (pt.life <= 0) {
        scene.remove(pt.mesh);
        pt.mesh.geometry.dispose();
        pt.mesh.material.dispose();
        particles.splice(i, 1);
        continue;
      }
      pt.mesh.position.x += pt.vx * dt;
      pt.mesh.position.y += pt.vy * dt;
      pt.mesh.position.z += pt.vz * dt;
      pt.vy -= 9 * dt;
      const s = pt.life / pt.maxLife;
      pt.mesh.scale.setScalar(s);
      pt.mesh.material.opacity = s;
    }
  }

  function applyTimeLightingToMats() {
    const night = timeMode === 'night';
    const sunset = timeMode === 'sunset';
    const b = night ? 2.6 : sunset ? 1.5 : 0.35;
    const he = night ? 2.4 : sunset ? 1.6 : 0.9;
    const te = night ? 2.1 : sunset ? 1.4 : 0.75;
    const bm = night ? 0.65 : sunset ? 0.38 : 0.0;
    for (const m of bulbMats) m.emissiveIntensity = b;
    for (const m of headMats) m.emissiveIntensity = he;
    for (const m of tailMats) m.emissiveIntensity = te;
    for (const m of beamMats) m.opacity = bm;
    for (const m of neonMats) m.emissiveIntensity = night ? 2.0 : sunset ? 1.1 : 0.25;
    for (const m of buildingMats) m.emissiveIntensity = night ? 0.95 : sunset ? 0.45 : 0.16;
    for (const m of glowMats) m.opacity = night ? 0.95 : sunset ? 0.8 : 0.62;
  }

  function applyTime() {
    const night = timeMode === 'night';
    const sunset = timeMode === 'sunset';
    if (skyDome) skyDome.material.map = skyTexes[timeMode] || skyTexes.day;
    const fogHex = night ? 0x070d1e : sunset ? 0x6c3e4d : 0xb6d6ff;
    scene.background = new THREE.Color(fogHex);
    fog.color.setHex(fogHex);
    fog.near = night ? 26 : 36;
    fog.far = night ? 185 : sunset ? 235 : 310;
    hemi.intensity = night ? 0.42 : sunset ? 0.7 : 0.98;
    hemi.color.setHex(night ? 0x7da4e6 : sunset ? 0xffc699 : 0xe4f2ff);
    hemi.groundColor.setHex(night ? 0x101420 : sunset ? 0x3b2428 : 0x34382c);
    sun.intensity = night ? 0.42 : sunset ? 1.05 : 1.18;
    sun.color.setHex(night ? 0x8fb8ff : sunset ? 0xff9a5a : 0xfff3db);
    ground.material.color.setHex(night ? 0x0d1522 : sunset ? 0x262028 : 0x2d3b27);
    applyTimeLightingToMats();
  }

  function applyQuality() {
    const dpr = Math.min(window.devicePixelRatio || 1, quality === 'ultra' ? 2.5 : quality === 'high' ? 2 : quality === 'medium' ? 1.5 : 1);
    renderer.setPixelRatio(dpr);
    const shadowsOn = quality !== 'low';
    renderer.shadowMap.enabled = shadowsOn;
    if (sun) {
      const sz = quality === 'ultra' ? 2048 : quality === 'high' ? 2048 : quality === 'medium' ? 1024 : 512;
      sun.castShadow = shadowsOn;
      if (sun.shadow.mapSize.x !== sz) {
        sun.shadow.mapSize.set(sz, sz);
        if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; }
      }
    }
    if (player) player.group.traverse((o) => { if (o.isMesh && !o.material.transparent) o.castShadow = shadowsOn; });
    renderer.toneMappingExposure = quality === 'ultra' ? 1.15 : 1.05;
  }

  function init(canvas) {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    scene = new THREE.Scene();
    fog = new THREE.Fog(0xb6d6ff, 36, 310);
    scene.fog = fog;

    camera = new THREE.PerspectiveCamera(62, window.innerWidth / window.innerHeight, 0.4, 720);
    camera.position.set(5, 3, 7);

    // Sky dome
    skyTexes = {
      day:    makeSkyTexture('#3b82d6', '#8ec5fc', '#d9ebff', false),
      sunset: makeSkyTexture('#1e1f4b', '#8d3b5c', '#ff9b54', false),
      night:  makeSkyTexture('#03060f', '#0a162c', '#182848', true)
    };
    skyDome = new THREE.Mesh(
      new THREE.SphereGeometry(420, 24, 16),
      new THREE.MeshBasicMaterial({ map: skyTexes.day, side: THREE.BackSide, fog: false })
    );
    scene.add(skyDome);

    hemi = new THREE.HemisphereLight(0xe4f2ff, 0x34382c, 0.98); scene.add(hemi);
    sun = new THREE.DirectionalLight(0xfff3db, 1.18);
    sun.position.set(16, 28, 12); sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.camera.near = 2; sun.shadow.camera.far = 140;
    sun.shadow.camera.left = -36; sun.shadow.camera.right = 36;
    sun.shadow.camera.top = 36; sun.shadow.camera.bottom = -36;
    sun.shadow.bias = -0.0005;
    scene.add(sun); scene.add(sun.target);

    ground = new THREE.Mesh(new THREE.PlaneGeometry(700, 900), std(0x2d3b27, { roughness: 1, metalness: 0 }));
    ground.rotation.x = -Math.PI / 2; ground.position.y = 0; ground.receiveShadow = true;
    scene.add(ground);

    roadTex = makeRoadTexture(); roadTex.repeat.set(1, CHUNK / 14);
    curbTex = makeCurbTexture();
    glowTex = makeGlowTexture();
    shadowTex = makeShadowTexture();
    headBeamTex = makeHeadBeamTexture();
    windowTexes = [makeWindowTexture('#25334d'), makeWindowTexture('#322645'), makeWindowTexture('#1f2d40')];

    quality = Save.data.settings.quality;
    timeMode = Save.data.settings.timeOfDay;

    initChunks();
    setPlayerCar(Save.data.selectedCar);
    for (let i = 0; i < 28; i++) coinPool.push(makeCoin());
    for (let i = 0; i < 10; i++) trafficPool.push(makeTrafficCar());

    applyQuality();
    applyTime();
    scatterCoins();
    setTraffic(4);

    clock = new THREE.Clock();
    resize();
    window.addEventListener('resize', resize);
    loop();
  }

  function resize() {
    if (!renderer) return;
    renderer.setSize(window.innerWidth, window.innerHeight);
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
  }

  function spawnCoinLine(startZ) {
    const lane = pick(LANE_X);
    const inactive = coinPool.filter((c) => !c.userData.active);
    const count = Math.min(inactive.length, randi(3, 5));
    for (let i = 0; i < count; i++) {
      const c = inactive[i];
      c.position.set(lane, 0.78, startZ - i * 4.8);
      c.visible = true;
      c.scale.set(1, 1, 1);
      c.userData.active = true;
      c.userData.t = 0;
    }
    return startZ - count * 4.8 - rand(18, 34);
  }

  function scatterCoins() {
    for (const c of coinPool) { c.userData.active = false; c.visible = false; }
    let z = player.group.position.z - 22;
    for (let i = 0; i < 6; i++) z = spawnCoinLine(z);
    coinSpawnZ = z;
  }

  function placeTrafficCarSafe(t, minZ, maxZ) {
    // Keep at least one lane free & prevent cars overlapping (minZ > maxZ, both negative ahead in -Z)
    const nearZ = Math.max(minZ, maxZ);
    const farZ  = Math.min(minZ, maxZ);
    for (let attempt = 0; attempt < 12; attempt++) {
      const lane = randi(0, 3);
      const x = LANE_X[lane];
      const z = farZ + Math.random() * (nearZ - farZ);
      let ok = true;
      for (const o of trafficPool) {
        if (o === t || !o.active) continue;
        if (Math.abs(o.x - x) < 2.2 && Math.abs(o.group.position.z - z) < 16) { ok = false; break; }
      }
      if (ok) {
        t.lane = lane; t.x = x;
        t.speed = rand(9, 21);
        t.group.position.set(x, 0, z);
        t.nearMissed = false;
        t.hitCd = 0;
        return;
      }
    }
    t.lane = randi(0, 3); t.x = LANE_X[t.lane];
    t.speed = rand(9, 19);
    t.group.position.set(t.x, 0, farZ - rand(15, 45));
    t.nearMissed = false; t.hitCd = 0;
  }

  function setTraffic(n) {
    const baseZ = player ? player.group.position.z : 0;
    trafficPool.forEach((t, i) => {
      t.active = i < n;
      t.group.visible = t.active;
      if (t.active) placeTrafficCarSafe(t, baseZ - 42, baseZ - 210);
    });
  }

  function clearMissionProps() {
    if (bay) { scene.remove(bay); bay = null; }
    if (gate) { scene.remove(gate); gate = null; }
  }

  function startRun(mode) {
    Game.mode = mode;
    Game.running = true;
    Game.paused = false;
    viewMode = 'game';
    nitroActive = false;
    Game.input.gas = Game.input.brake = Game.input.left = Game.input.right = Game.input.hb = Game.input.nitro = false;

    setPlayerCar(Save.data.selectedCar);
    player.group.position.set(0, 0, 0);
    player.group.rotation.set(0, 0, 0);
    player.heading = 0;
    player.speed = 0;
    player.nitro = 100;

    resetChunks();
    ground.position.z = 0;
    skyDome.position.set(0, 0, 0);

    clearMissionProps();
    if (mode.goal && mode.goal.park) {
      bay = makeBay();
      bay.position.set(6, 0, -52);
      scene.add(bay);
      setTraffic(2);
      // Keep parking lane clear
      trafficPool.forEach((t) => { if (t.active && Math.abs(t.x - 6) < 2.2) t.group.position.z = -140 - rand(20, 60); });
    } else if (mode.id === 'm4') {
      gate = makeGate();
      gate.position.set(0, 0, -3000);
      scene.add(gate);
      setTraffic(8);
    } else {
      setTraffic(mode.id === 'city' ? 9 : mode.id === 'free' ? 6 : 8);
    }

    scatterCoins();
    particles.forEach((pt) => scene.remove(pt.mesh));
    particles = [];

    const cm = CAM_MODES[Save.data.settings.camMode] || CAM_MODES[0];
    camera.position.set(0, cm.dy, cm.dz);
    camera.lookAt(0, cm.ly, cm.lz);

    Game.run = {
      dist: 0, coins: 0, crashes: 0, nearMisses: 0, combo: 0, comboTimer: 0,
      park: false, parkHold: 0, time: 0, maxSpeed: 0, nearBonusCoins: 0
    };
    AUDIO.go();
  }

  function endRun(aborted = false) {
    if (!Game.running) return;
    Game.running = false;
    nitroActive = false;
    AUDIO.stopEngine();
    const r = Game.run, goal = (Game.mode && Game.mode.goal) || {};
    const noCrash = r.crashes === 0;
    let complete = !aborted;
    if (goal.dist && r.dist < goal.dist) complete = false;
    if (goal.coins && r.coins < goal.coins) complete = false;
    if (goal.noCrash && !noCrash) complete = false;
    if (goal.park && !r.park) complete = false;
    if (!goal.dist && !goal.coins && !goal.park && !goal.time) complete = r.dist >= 50 || r.coins >= 1;

    const reward = (complete && Game.mode && Game.mode.reward) ? Game.mode.reward : 0;
    const score = Math.round(r.coins * 10 + r.dist * 0.5 + r.nearMisses * 50 + (noCrash && r.dist > 150 ? 500 : 0) + reward);
    if (complete && reward) Save.earnCoins(reward);

    const summary = {
      mode: Game.mode, dist: r.dist, coins: r.coins, crashes: r.crashes,
      nearMisses: r.nearMisses, nearBonusCoins: r.nearBonusCoins, maxSpeed: r.maxSpeed,
      time: r.time, park: r.park, complete, reward, score, carId: Game.car.id
    };
    clearMissionProps();
    viewMode = 'menu';
    if (Game.onRunComplete) Game.onRunComplete(summary);
  }

  function stepPhysics(dt) {
    const p = player.group.position;
    const st = Game.car.stats;
    const baseMax = st.speed * 0.62;
    const inp = Game.input;

    nitroActive = !!(inp.nitro && player.nitro > 1 && inp.gas && player.speed > 4);
    if (nitroActive) player.nitro = Math.max(0, player.nitro - 28 * dt);
    else player.nitro = Math.min(100, player.nitro + 6.5 * dt);

    const maxSpeed = nitroActive ? baseMax * 1.28 : baseMax;
    const acc = st.acc * (nitroActive ? 1.85 : 1.0);
    let speed = player.speed;

    if (inp.gas) speed += acc * dt * (Save.data.settings.ctrl || 1);
    if (inp.brake) {
      if (speed > 0.5) speed -= 32 * dt;
      else speed -= 10 * dt;
    }
    if (inp.hb) speed -= Math.sign(speed) * Math.min(Math.abs(speed), 38 * dt);
    if (!inp.gas && !inp.brake && !inp.hb) {
      const drag = Math.abs(speed) * 0.14 + 2.2;
      speed -= Math.sign(speed) * Math.min(Math.abs(speed), drag * dt);
    }
    speed = clamp(speed, -14, maxSpeed);
    player.speed = speed;
    p.z -= speed * dt;
    p.y = 0;

    // Responsive lane steering
    const steer = (inp.left ? -1 : 0) + (inp.right ? 1 : 0);
    const speedFactor = clamp(Math.abs(speed) / 9, 0.08, 1);
    const driftBoost = inp.hb ? 1.35 : 1.0;
    const steerSpeed = (8.5 + st.hand * 0.95) * speedFactor * driftBoost * (Save.data.settings.steer || 1);
    p.x += steer * steerSpeed * (speed < -0.5 ? -1 : 1) * dt;
    p.x = clamp(p.x, -BOUND, BOUND);

    // Smooth visual yaw, roll, pitch
    const targetYaw = -steer * (inp.hb ? 0.24 : 0.13) * speedFactor;
    const targetRoll = steer * 0.036 * speedFactor;
    const targetPitch = (inp.gas ? 0.022 : 0) + (nitroActive ? 0.018 : 0) - (inp.brake && speed > 2 ? 0.035 : 0) - (inp.hb && speed > 2 ? 0.028 : 0);
    player.heading = lerp(player.heading, targetYaw, Math.min(1, dt * 9));
    player.group.rotation.y = player.heading;
    player.group.rotation.z = lerp(player.group.rotation.z, targetRoll, Math.min(1, dt * 8));
    player.group.rotation.x = lerp(player.group.rotation.x, targetPitch, Math.min(1, dt * 7));

    // Wheel spin (forward -Z => negative rotation.x) & front steer
    const spin = (speed / player.radius) * dt;
    for (const rg of player.rollGroups) rg.rotation.x -= spin;
    for (const sg of player.steerGroups) sg.rotation.y = lerp(sg.rotation.y, -steer * 0.36, Math.min(1, dt * 11));

    // Brake light boost
    const braking = inp.brake || inp.hb;
    const nightBoost = timeMode === 'night' ? 2.1 : timeMode === 'sunset' ? 1.4 : 0.8;
    player.tailMat.emissiveIntensity = braking ? 3.8 : nightBoost;

    // Nitro exhaust flames
    if (player.flames) {
      player.flames.forEach((fm) => {
        fm.visible = nitroActive;
        if (nitroActive) fm.scale.set(rand(0.85, 1.15), rand(0.9, 1.65), rand(0.85, 1.15));
      });
    }

    // Tire smoke / nitro particles
    particleCooldown -= dt;
    if (particleCooldown <= 0) {
      if ((inp.hb && Math.abs(speed) > 8) || (inp.brake && speed > 18)) {
        spawnBurst({ x: p.x - 0.7, y: 0.15, z: p.z + 1.5 }, 0xdde5ef, 1, 1.2, 0.35, 0.22);
        spawnBurst({ x: p.x + 0.7, y: 0.15, z: p.z + 1.5 }, 0xdde5ef, 1, 1.2, 0.35, 0.22);
        particleCooldown = 0.06;
      } else if (nitroActive) {
        spawnBurst({ x: p.x, y: 0.28, z: p.z + 2.3 }, 0x00d9ff, 2, 1.6, 0.25, 0.18);
        particleCooldown = 0.04;
      }
    }

    const screech = (inp.hb && Math.abs(speed) > 7) || (Math.abs(steer) > 0 && inp.brake && speed > 16);
    AUDIO.setEngine(clamp(Math.abs(speed) / baseMax, 0, 1.2), inp.gas ? 1 : 0, nitroActive, screech);

    if (Game.running) {
      const r = Game.run;
      r.dist += Math.max(0, speed) * dt;
      r.time += dt;
      r.maxSpeed = Math.max(r.maxSpeed, Math.abs(speed) * 3.6);
      if (r.comboTimer > 0) {
        r.comboTimer -= dt;
        if (r.comboTimer <= 0) r.combo = 0;
      }
      // Parking bay hold check
      if (Game.mode && Game.mode.goal && Game.mode.goal.park && !r.park && bay) {
        const inside = Math.abs(p.x - bay.position.x) < 1.55 && Math.abs(p.z - bay.position.z) < 2.9;
        const slow = Math.abs(speed) < 2.4;
        if (inside && slow) {
          r.parkHold = Math.min(0.65, r.parkHold + dt);
          bay.userData.lineMat.emissive.setHex(0xffd166);
          if (r.parkHold >= 0.65) { r.park = true; spawnBurst(p, 0x3ed598, 18, 6, 0.7, 0.22); }
        } else {
          r.parkHold = Math.max(0, r.parkHold - dt * 1.5);
          bay.userData.lineMat.emissive.setHex(inside ? 0x00d1ff : 0x28c780);
        }
        // Animate floating bay arrow
        const t = r.time;
        bay.userData.arrow.position.y = 3.6 + Math.sin(t * 4) * 0.4;
        bay.userData.arrow.rotation.y += dt * 2.2;
      }
    }

    ground.position.z = p.z;
    skyDome.position.set(p.x, 0, p.z);
    sun.position.set(p.x + 16, 28, p.z + 12);
    sun.target.position.set(p.x, 0, p.z - 8);
  }

  function stepCoins(dt) {
    const p = player.group.position;
    let activeCount = 0;
    for (const c of coinPool) {
      if (!c.userData.active) continue;
      activeCount++;
      c.rotation.y += dt * 3.2;
      c.position.y = c.userData.baseY + Math.sin(performance.now() * 0.005 + c.position.z * 0.25) * 0.1;
      const dx = c.position.x - p.x, dz = c.position.z - p.z;
      if (dx * dx + dz * dz < 2.45 * 2.45) {
        c.userData.active = false;
        c.visible = false;
        spawnBurst(c.position, 0xffd166, 7, 4.2, 0.35, 0.16);
        if (Game.running) {
          Game.run.coins++;
          Game.run.combo = Math.min(10, Game.run.combo + 1);
          Game.run.comboTimer = 2.6;
          player.nitro = Math.min(100, player.nitro + 3.5);
          if (Game.onCoin) Game.onCoin(Game.run.combo);
        }
      } else if (c.position.z > p.z + 16) {
        c.userData.active = false;
        c.visible = false;
      }
    }
    if (coinSpawnZ > p.z - 140 || activeCount < 8) {
      const start = Math.min(coinSpawnZ, p.z - 65);
      coinSpawnZ = spawnCoinLine(start);
    }
  }

  function stepTraffic(dt) {
    const p = player.group.position;
    for (const t of trafficPool) {
      if (!t.active) continue;
      t.group.position.z -= t.speed * dt;
      t.group.position.x = t.x;
      for (const rg of t.rollGroups) rg.rotation.x -= (t.speed / t.radius) * dt;

      if (t.hitCd > 0) t.hitCd -= dt;
      const dx = t.group.position.x - p.x;
      const dz = t.group.position.z - p.z;

      // Rectangular collision (realistic car footprint)
      if (Math.abs(dx) < 1.88 && Math.abs(dz) < 3.95) {
        if (t.hitCd <= 0) {
          t.hitCd = 1.1;
          const pushDir = dx >= 0 ? -1 : 1;
          p.x = clamp(p.x + pushDir * 1.15, -BOUND, BOUND);
          player.speed = Math.max(-5, Math.min(player.speed * 0.25, 8));
          shake = 1.0;
          spawnBurst({ x: (p.x + t.group.position.x) * 0.5, y: 0.7, z: (p.z + t.group.position.z) * 0.5 }, 0xffa63d, 14, 7, 0.45, 0.18);
          if (Game.running) Game.run.crashes++;
          if (Game.onCrash) Game.onCrash();
          AUDIO.crash();
        }
      } else if (!t.nearMissed && Math.abs(dz) < 2.2 && Math.abs(dx) >= 1.88 && Math.abs(dx) < 3.5 && player.speed > 17) {
        // Thrilling near-miss bonus!
        t.nearMissed = true;
        if (Game.running) {
          Game.run.nearMisses++;
          Game.run.nearBonusCoins += NEAR_MISS_BONUS;
          player.nitro = Math.min(100, player.nitro + 16);
          Save.earnCoins(NEAR_MISS_BONUS);
          AUDIO.nearMiss();
          if (Game.onNearMiss) Game.onNearMiss(NEAR_MISS_BONUS);
        }
      }

      if (t.group.position.z > p.z + 22 || t.group.position.z < p.z - 260) {
        placeTrafficCarSafe(t, p.z - 95, p.z - 230);
      }
    }
  }

  function stepCamera(dt) {
    const p = player.group.position;
    if (viewMode === 'menu' || viewMode === 'garage') {
      showroomAngle += dt * (viewMode === 'garage' ? 0.34 : 0.22);
      const dist = viewMode === 'garage' ? 6.4 : 6.8;
      const offsetX = viewMode === 'garage' ? 1.45 : 0; // push car left of right-side Garage panel
      const cx = p.x + Math.sin(showroomAngle) * dist;
      const cz = p.z + Math.cos(showroomAngle) * dist;
      camera.position.x = lerp(camera.position.x, cx + offsetX * 0.45, Math.min(1, dt * 3));
      camera.position.y = lerp(camera.position.y, viewMode === 'garage' ? 2.25 : 2.1, Math.min(1, dt * 3));
      camera.position.z = lerp(camera.position.z, cz, Math.min(1, dt * 3));
      camera.lookAt(p.x + offsetX * 0.65, 0.85, p.z - 0.15);
      if (Math.abs(camera.fov - 52) > 0.05) {
        camera.fov = lerp(camera.fov, 52, Math.min(1, dt * 3));
        camera.updateProjectionMatrix();
      }
      return;
    }

    const cm = CAM_MODES[Save.data.settings.camMode] || CAM_MODES[0];
    const sens = Save.data.settings.cam || 1;
    const speed = player.speed;
    const sr = clamp(Math.abs(speed) / (Game.car.stats.speed * 0.62), 0, 1.3);
    const steer = (Game.input.left ? -1 : 0) + (Game.input.right ? 1 : 0);

    const tx = p.x + (cm.dz < 0 ? 0 : steer * 0.7 * sens);
    const ty = cm.dy + (cm.dz < 0 ? 0 : sr * 0.38);
    const tz = p.z + (cm.dz < 0 ? cm.dz : cm.dz * sens + (nitroActive ? 0.8 : 0));

    const stiff = cm.dz < 0 ? 22 : 7.5;
    camera.position.x = lerp(camera.position.x, tx, Math.min(1, dt * stiff));
    camera.position.y = lerp(camera.position.y, ty, Math.min(1, dt * stiff));
    camera.position.z = lerp(camera.position.z, tz, Math.min(1, dt * (cm.dz < 0 ? 30 : 12)));

    if (shake > 0) {
      camera.position.x += rand(-1, 1) * shake * 0.42;
      camera.position.y += rand(-1, 1) * shake * 0.3;
      shake = Math.max(0, shake - dt * 2.4);
    }

    camera.lookAt(p.x + steer * (cm.dz < 0 ? 1.5 : 0.9), cm.ly, p.z + cm.lz);
    const targetFov = cm.fov + sr * 9 + (nitroActive ? 8 : 0);
    if (Math.abs(targetFov - camera.fov) > 0.05) {
      camera.fov = lerp(camera.fov, targetFov, Math.min(1, dt * 4));
      camera.updateProjectionMatrix();
    }
  }

  function loop() {
    requestAnimationFrame(loop);
    const dt = Math.min(clock.getDelta(), 0.05);
    const active = Game.running && !Game.paused;

    if (active) {
      stepPhysics(dt);
      stepCoins(dt);
      stepTraffic(dt);
      stepParticles(dt);
      recycleChunks();
      const goal = Game.mode.goal || {};
      if (goal.dist && Game.run.dist >= goal.dist && !(goal.coins || goal.park)) endRun();
      else if (goal.coins && Game.run.coins >= goal.coins) endRun();
      else if (goal.park && Game.run.park) endRun();
      else if (goal.time && Game.run.time >= goal.time) endRun();
    } else if (viewMode === 'menu' || viewMode === 'garage') {
      // Gentle idle animation for coins on menu screen
      for (const c of coinPool) if (c.userData.active) c.rotation.y += dt * 1.8;
    }

    stepCamera(dt);
    if (Game.onFrame) Game.onFrame(dt);
    renderer.render(scene, camera);
  }

  return {
    init, resize,
    setCar(id) { Game.car = carById(id); setPlayerCar(id); },
    setQuality(q) { quality = q; applyQuality(); },
    setTimeOfDay(t) { timeMode = t; applyTime(); },
    setView(v) { viewMode = v; },
    startRun, endRun,
    setPaused(v) {
      Game.paused = v;
      if (v) AUDIO.stopEngine();
      else if (Game.running) AUDIO.startEngine();
    },
    isRunning() { return Game.running; },
    getSpeed() { return player ? Math.max(0, player.speed) : 0; },
    getNitro() { return player ? player.nitro : 100; },
    isNitroActive() { return nitroActive; },
    getBayDist() { return (bay && player) ? Math.max(0, Math.round(Math.hypot(player.group.position.x - bay.position.x, player.group.position.z - bay.position.z))) : 0; }
  };
})();

/* ══════════════════════════ 6. UI & CONTROLS ══════════════════════════ */
let currentScreen = null;
let lastMode = null;
let inGame = false;
let garageSel = 'hatch';
let pfDraft = null;
let popupTimer = null;

function showPopup(text, cls = '') {
  const el = $('#popup-float');
  if (!el) return;
  el.textContent = text;
  el.className = 'popup-float' + (cls ? ' ' + cls : '');
  el.hidden = false;
  el.style.animation = 'none';
  void el.offsetWidth;
  el.style.animation = '';
  clearTimeout(popupTimer);
  popupTimer = setTimeout(() => { el.hidden = true; }, 1050);
}

const Toast = (() => {
  let busy = false, queue = [];
  function show(ico, name, desc) {
    if (busy) { queue.push([ico, name, desc]); return; }
    busy = true;
    $('#ach-ico').textContent = ico;
    $('#ach-name').textContent = name;
    $('#ach-desc').textContent = desc || '';
    const t = $('#ach-toast');
    t.hidden = false;
    setTimeout(() => {
      t.hidden = true;
      busy = false;
      if (queue.length) show(...queue.shift());
    }, 2800);
  }
  return { show };
})();

function showScreen(name) {
  currentScreen = name;
  $$('.screen').forEach((s) => s.classList.remove('active'));
  if (name) $('#screen-' + name).classList.add('active');
  if (name === 'garage' || name === 'mycars') Engine.setView('garage');
  else if (!inGame) {
    Engine.setView('menu');
    // Restore equipped car if user left Garage without selecting a previewed car
    if (Game.car.id !== Save.data.selectedCar) Engine.setCar(Save.data.selectedCar);
  }
}

function refreshMenu() {
  $('#menu-coins').textContent = fmtN(Save.data.coins);
  $('#menu-car-name').textContent = carById(Save.data.selectedCar).name;
  const pc = $('#menu-player-chip');
  if (Save.data.profile) {
    pc.textContent = Save.data.profile.avatar + ' ' + Save.data.profile.name;
    pc.hidden = false;
  } else pc.hidden = true;
}

function renderModes() {
  $('#missions-coins').textContent = fmtN(Save.data.coins);
  const list = $('#mode-list');
  list.innerHTML = '';
  MODES.forEach((m) => {
    const done = !!Save.data.completedMissions[m.id];
    const el = document.createElement('button');
    el.className = 'mode-card' + (done ? ' done' : '');
    el.innerHTML =
      '<span class="mode-ico">' + m.ico + '</span>' +
      '<span class="mode-txt"><b>' + (done ? '✓ ' : '') + m.name + '</b><small>' + m.desc + '</small></span>' +
      '<span class="mode-reward ' + (done ? 'mode-done' : '') + '">' + (done ? 'DONE' : (m.reward ? '🪙 +' + fmtN(m.reward) : '∞')) + '</span>';
    el.onclick = () => { AUDIO.select(); beginRun(m); };
    list.appendChild(el);
  });
}

function beginRun(mode) {
  if (typeof THREE === 'undefined') { Toast.show('⚠️', '3D ENGINE READY NAHI', 'Internet check karo ya prince-drive.html kholo'); return; }
  lastMode = mode;
  inGame = true;
  Game.paused = false;
  showScreen(null);
  $('#hud').hidden = false;
  $('#touch').hidden = !IS_TOUCH;
  $('#summary').hidden = true;
  $('#pause-menu').hidden = true;
  $('#hud-car').textContent = carById(Save.data.selectedCar).name;
  $('#btn-hud-mute').textContent = Save.data.settings.sound ? '🔊' : '🔇';
  updateHUDMode(mode);
  Engine.startRun(mode);
  AUDIO.startEngine();
  showPopup(mode.goal && mode.goal.park ? '🅿️ PARK IN BAY!' : 'GO! 🚀', 'cyan');
}

function exitToMenu() {
  if (Game.running) Engine.endRun(true);
  inGame = false;
  Game.paused = false;
  Game.input.gas = Game.input.brake = Game.input.left = Game.input.right = Game.input.hb = Game.input.nitro = false;
  Engine.setPaused(false);
  Engine.setView('menu');
  $('#hud').hidden = true;
  $('#touch').hidden = true;
  $('#summary').hidden = true;
  $('#pause-menu').hidden = true;
  $('#speed-lines').classList.remove('on');
  $('#nitro-flash').classList.remove('on');
  refreshMenu();
  updateDailyToast();
  showScreen('menu');
}

function updateHUDMode(m) {
  $('#hud-mode').textContent = m.name;
  const g = m.goal || {};
  const o = $('#hud-objective');
  if (g.coins && g.time) o.textContent = g.coins + ' coins in ' + g.time + ' sec';
  else if (g.coins) o.textContent = g.coins + ' coins collect karo';
  else if (g.dist && g.noCrash) o.textContent = g.dist.toLocaleString() + ' m, zero crash';
  else if (g.dist) o.textContent = g.dist.toLocaleString() + ' m tak pahuncho';
  else if (g.park) o.textContent = 'Glowing green bay me ruk kar park karo';
  else o.textContent = 'Coins pakdo, near-miss bonus kamao!';
  $('#hud-timer').hidden = !g.time;
  $('#hud-shield').hidden = !g.noCrash;
  $('#hud-shield').className = 'hud-pill ok';
  $('#hud-shield').textContent = '🛡️ CLEAN';
  $('#hud-combo').hidden = true;
  const hasProg = !!(g.coins || g.dist || g.park);
  $('#hud-prog-wrap').hidden = !hasProg;
  $('#hud-prog-label').hidden = !hasProg;
}

function finishRun(s) {
  const d = Save.data;
  d.stats.distance += s.dist;
  d.stats.sessions++;
  d.stats.crashes += s.crashes;
  d.stats.nearMisses = (d.stats.nearMisses || 0) + (s.nearMisses || 0);
  if (s.park) d.stats.parks++;
  d.stats.bestScore = Math.max(d.stats.bestScore, s.score);
  if (s.complete && s.mode && s.mode.id !== 'free') d.completedMissions[s.mode.id] = true;
  const day = todayStr();
  if (d.daily.date !== day) d.daily = { date: day, claimed: false, coins: 0, dist: 0, crashed: false };
  d.daily.coins += s.coins;
  d.daily.dist += s.dist;
  if (s.crashes > 0) d.daily.crashed = true;
  Save.historyPush({
    car: s.carId, dist: Math.round(s.dist), coins: s.coins, crashes: s.crashes,
    nearMisses: s.nearMisses || 0, mode: s.mode.name, complete: s.complete,
    score: s.score, date: new Date().toISOString()
  });
  Save.saveNow();
  checkAchievements();
  updateDailyToast();
}

function checkAchievements() {
  const d = Save.data;
  const tryU = (id) => {
    if (Save.unlockAch(id)) {
      const a = achById(id);
      Toast.show(a.ico, 'ACHIEVEMENT · ' + a.name, a.desc);
      AUDIO.achieve();
    }
  };
  if (d.stats.sessions >= 1) tryU('first_drive');
  if (d.lifetimeCoins >= 100) tryU('coin_100');
  if (d.lifetimeCoins >= 1000) tryU('coin_1000');
  if (d.stats.parks >= 1) tryU('perfect_park');
  for (const m of MODES) if (m.goal && m.goal.noCrash && d.completedMissions[m.id]) { tryU('safe_driver'); break; }
  if (d.stats.distance >= 10000) tryU('long_distance');
  if (Object.keys(d.completedMissions).length >= 4) tryU('mission_master');
  if (d.stats.bestScore >= 5000) tryU('super_driver');
  if (d.ownedCars.length >= 4) tryU('garage_baron');
}

function showSummary(s) {
  inGame = false;
  Game.input.gas = Game.input.brake = Game.input.left = Game.input.right = Game.input.hb = Game.input.nitro = false;
  $('#hud').hidden = true;
  $('#touch').hidden = true;
  $('#pause-menu').hidden = true;
  $('#speed-lines').classList.remove('on');
  $('#nitro-flash').classList.remove('on');
  const m = s.mode;
  $('#sum-title').textContent = s.complete ? ('🏆 ' + m.name + ' — COMPLETE') : ('🏁 ' + m.name + ' — ENDED');
  const rows = [
    ['Distance', fmtDist(s.dist), ''],
    ['Top Speed', Math.round(s.maxSpeed || 0) + ' km/h', ''],
    ['Coins collected', '🪙 ' + s.coins + ' (+' + fmtN(s.coins * COIN_VALUE) + ')', 'ok'],
    ['Near Misses', s.nearMisses + (s.nearMisses ? ' (+' + fmtN(s.nearBonusCoins) + 'c)' : ''), s.nearMisses ? 'ok' : ''],
    ['Crashes', s.crashes + (s.crashes === 0 ? ' 🛡️ Clean!' : ''), s.crashes === 0 ? 'ok' : 'no'],
    ['Time', fmtTime(s.time), '']
  ];
  if (m.goal && m.goal.park) rows.push(['Parking', s.park ? '✅ Perfect Park' : '❌ Not Parked', s.park ? 'ok' : 'no']);
  if (s.complete && s.reward) rows.push(['Mission Reward', '🪙 +' + fmtN(s.reward), 'ok']);
  $('#sum-rows').innerHTML = rows.map(
    (r) => '<div class="srow ' + r[2] + '"><span>' + r[0] + '</span><b>' + r[1] + '</b></div>'
  ).join('');
  $('#sum-score').textContent = fmtN(s.score);
  $('#summary').hidden = false;
  AUDIO.go();
}

function dailyGoalMet(p, g) {
  return (!g.coins || p.coins >= g.coins) && (!g.dist || p.dist >= g.dist) && (!g.noCrash || !p.crashed);
}
function updateDailyToast() {
  const d = Save.data;
  const day = todayStr();
  if (d.daily.date !== day) {
    d.daily = { date: day, claimed: false, coins: 0, dist: 0, crashed: false };
    Save.save();
    $('#daily-toast').hidden = true;
    return;
  }
  if (d.daily.claimed) { $('#daily-toast').hidden = true; return; }
  const dc = DAILY_CHALLENGES.find((c) => dailyGoalMet(d.daily, c.goal));
  if (!dc) { $('#daily-toast').hidden = true; return; }
  $('#daily-desc').textContent = dc.desc + '  →  🪙 +' + dc.reward;
  $('#daily-toast').hidden = false;
}

function renderGarage() {
  $('#garage-coins').textContent = fmtN(Save.data.coins);
  const list = $('#garage-list');
  list.innerHTML = '';
  CAR_DATA.forEach((c) => {
    const owned = Save.data.ownedCars.includes(c.id);
    const eq = Save.data.selectedCar === c.id;
    const el = document.createElement('button');
    el.className = 'car-item' + (c.id === garageSel ? ' sel' : '');
    el.innerHTML =
      '<span class="car-dot" style="background:' + getCarPaint(c.id) + '"></span>' +
      '<span class="ci-txt"><b>' + c.name + '</b><small>' + c.blurb + '</small></span>' +
      '<span class="ci-tag ' + (eq ? 'eq' : owned ? 'free' : 'price') + '">' + (eq ? 'EQUIPPED' : owned ? 'OWNED' : '🪙 ' + fmtN(c.price)) + '</span>';
    el.onclick = () => {
      AUDIO.select();
      garageSel = c.id;
      Engine.setCar(c.id); // Live 3D showroom preview!
      renderGarage();
    };
    list.appendChild(el);
  });
  updateGarageDetail();
}

function updateGarageDetail() {
  const c = carById(garageSel);
  const d = Save.data;
  const owned = d.ownedCars.includes(c.id);
  $('#garage-name').textContent = c.name;
  $('#garage-blurb').textContent = c.blurb;
  const st = $('#garage-status');
  st.className = 'badge ' + (d.selectedCar === c.id ? 'gold' : owned ? 'ok' : 'no');
  st.textContent = d.selectedCar === c.id ? 'EQUIPPED' : owned ? 'OWNED' : 'LOCKED';
  $('#st-speed').style.width = (c.stats.speed / 155 * 100) + '%';
  $('#st-speed-v').textContent = Math.round(c.stats.speed * 2.23) + ' km/h';
  $('#st-acc').style.width = (c.stats.acc / 30 * 100) + '%';
  $('#st-acc-v').textContent = c.stats.acc + '';
  $('#st-hand').style.width = (c.stats.hand / 10 * 100) + '%';
  $('#st-hand-v').textContent = c.stats.hand + '/10';
  const buy = $('#btn-garage-buy');
  buy.disabled = owned || c.price === 0;
  buy.textContent = owned ? 'OWNED' : '🪙 ' + fmtN(c.price) + ' — BUY';
  const selBtn = $('#btn-garage-select');
  selBtn.disabled = !owned || d.selectedCar === c.id;
  selBtn.textContent = d.selectedCar === c.id ? '✓ EQUIPPED' : 'SELECT';
  renderCust(c, owned);
}

function renderCust(c, owned) {
  const d = Save.data;
  const existing = d.custom[c.id] || {};
  const ensureCust = () => (d.custom[c.id] || (d.custom[c.id] = { paint: null, finish: 'glossy', wheels: c.model.wheels }));
  $('#cust-lock').hidden = owned;

  const paints = $('#cust-paints');
  paints.innerHTML = '';
  PAINTS.forEach(([hex, name]) => {
    const sw = document.createElement('button');
    sw.className = 'sw' + ((existing.paint || c.color) === hex ? ' sel' : '') + (owned ? '' : ' locked');
    sw.style.background = hex;
    sw.title = name;
    sw.onclick = () => {
      if (!owned) return;
      ensureCust().paint = hex; Save.save();
      Engine.setCar(c.id); AUDIO.select();
      renderGarage();
    };
    paints.appendChild(sw);
  });

  const fins = $('#cust-finishes');
  fins.innerHTML = '';
  FINISHES.forEach((f) => {
    const has = d.unlockedFinishes.includes(f.id);
    const b = document.createElement('button');
    b.className = 'ts' + ((existing.finish || 'glossy') === f.id ? ' sel' : '') + (!has ? ' locked' : '');
    b.textContent = f.name + (has ? '' : ' 🔒');
    b.onclick = () => {
      if (!owned) return;
      if (!has) {
        if (Save.spendCoins(FINISH_PRICE)) {
          d.unlockedFinishes.push(f.id); Save.save(); AUDIO.purchase();
          Toast.show('🎨', f.name.toUpperCase() + ' UNLOCKED', 'Ab har car par use kar sakte ho');
        } else {
          AUDIO.click(); Toast.show('😅', 'COINS NAHI', 'Unlock ke liye ' + FINISH_PRICE + ' coins chahiye'); return;
        }
      }
      ensureCust().finish = f.id; Save.save();
      Engine.setCar(c.id); AUDIO.select();
      renderGarage();
    };
    fins.appendChild(b);
  });

  const wheels = $('#cust-wheels');
  wheels.innerHTML = '';
  WHEEL_STYLES.forEach((w) => {
    const has = d.unlockedWheels.includes(w.id);
    const curW = existing.wheels || c.model.wheels;
    const b = document.createElement('button');
    b.className = 'ts' + (curW === w.id ? ' sel' : '') + (!has ? ' locked' : '');
    b.textContent = w.name + (has ? '' : ' 🔒');
    b.onclick = () => {
      if (!owned) return;
      if (!has) {
        if (Save.spendCoins(WHEEL_PRICE)) {
          d.unlockedWheels.push(w.id); Save.save(); AUDIO.purchase();
          Toast.show('🛞', w.name.toUpperCase() + ' UNLOCKED', 'Ab har car par use kar sakte ho');
        } else {
          AUDIO.click(); Toast.show('😅', 'COINS NAHI', 'Unlock ke liye ' + WHEEL_PRICE + ' coins chahiye'); return;
        }
      }
      ensureCust().wheels = w.id; Save.save();
      Engine.setCar(c.id); AUDIO.select();
      renderGarage();
    };
    wheels.appendChild(b);
  });
}

function renderMyCars() {
  $('#mycars-coins').textContent = fmtN(Save.data.coins);
  const list = $('#mycars-list');
  list.innerHTML = '';
  CAR_DATA.filter((c) => Save.data.ownedCars.includes(c.id)).forEach((c) => {
    const eq = Save.data.selectedCar === c.id;
    const el = document.createElement('button');
    el.className = 'car-item' + (eq ? ' sel' : '');
    el.innerHTML =
      '<span class="car-dot" style="background:' + getCarPaint(c.id) + '"></span>' +
      '<span class="ci-txt"><b>' + c.name + '</b><small>' + c.blurb + '</small></span>' +
      '<span class="ci-tag ' + (eq ? 'eq' : 'free') + '">' + (eq ? 'EQUIPPED' : 'USE') + '</span>';
    el.onclick = () => {
      Save.data.selectedCar = c.id; Save.save();
      Engine.setCar(c.id); AUDIO.select(); refreshMenu(); renderMyCars();
    };
    list.appendChild(el);
  });
}

function totCell(ico, val, label, gold) {
  return '<div class="tot' + (gold ? ' gold' : '') + '"><b>' + ico + ' ' + val + '</b><span>' + label + '</span></div>';
}
function renderHistory() {
  const d = Save.data;
  $('#hist-totals').innerHTML =
    totCell('🪙', fmtN(d.lifetimeCoins), 'LIFETIME COINS', true) +
    totCell('🛣️', fmtDist(d.stats.distance), 'TOTAL DISTANCE') +
    totCell('🏁', d.stats.sessions, 'SESSIONS') +
    totCell('🏆', fmtN(d.stats.bestScore), 'BEST SCORE', true) +
    totCell('⚡', fmtN(d.stats.nearMisses || 0), 'NEAR MISSES') +
    totCell('🚗', d.ownedCars.length + '/' + CAR_DATA.length, 'CARS OWNED');
  const list = $('#hist-list');
  if (!d.history.length) {
    list.innerHTML = '<p class="hist-empty">Abhi koi session save nahi hua. Pehla drive karo! 🏁</p>';
    return;
  }
  list.innerHTML = d.history.map((h) => {
    const dt = new Date(h.date);
    return '<div class="hitem">' +
      '<span class="h-ico">' + (h.complete ? '🏆' : '🚗') + '</span>' +
      '<span class="h-main"><b>' + h.mode + '</b><small>' + carById(h.car).name + ' · ' + h.crashes + ' crash' + (h.crashes === 1 ? '' : 'es') + (h.nearMisses ? ' · ' + h.nearMisses + ' near-miss' : '') + '</small></span>' +
      '<span class="h-val">🪙 ' + h.coins + '<br>' + fmtN(h.score) + ' pts</span>' +
      '<span class="h-date">' + fmtDist(h.dist) + '<br>' + dt.toLocaleDateString() + ' ' + dt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) + '</span>' +
      '</div>';
  }).join('');
}

function renderProfile() {
  const hasP = !!Save.data.profile;
  $('#profile-guest').hidden = hasP;
  $('#profile-dash').hidden = !hasP;
  $('#profile-form').hidden = true;
  if (hasP) fillProfileDash();
}
function fillProfileDash() {
  const d = Save.data, p = d.profile;
  $('#pf-name').textContent = p.name;
  $('#pf-id').textContent = p.pid + '  ·  fav: ' + carById(p.favCar).name;
  $('#pf-avatar').textContent = p.avatar;
  $('#pf-banner').style.background = BANNERS[p.banner] || BANNERS[0];
  const xp = d.stats.sessions * 100 + Math.round(d.stats.distance / 100) + Math.round(d.lifetimeCoins / 10) + Object.keys(d.completedMissions).length * 250;
  const lvlFloat = Math.sqrt(xp / 50);
  const lvl = 1 + Math.floor(lvlFloat);
  const lvlProg = (lvlFloat - Math.floor(lvlFloat)) * 100;
  $('#pf-level').textContent = 'LVL ' + lvl;
  $('#pf-xp-fill').style.width = lvlProg.toFixed(1) + '%';
  $('#pf-stats').innerHTML =
    totCell('🪙', fmtN(d.lifetimeCoins), 'TOTAL COINS', true) +
    totCell('🛣️', fmtDist(d.stats.distance), 'DISTANCE') +
    totCell('🏁', d.stats.sessions, 'SESSIONS') +
    totCell('✅', Object.keys(d.completedMissions).length + '/' + (MODES.length - 1), 'MISSIONS') +
    totCell('🏆', fmtN(d.stats.bestScore), 'BEST SCORE', true) +
    totCell('🚗', d.ownedCars.length, 'CARS');
  $('#pf-achs').innerHTML = ACH.map((a) => {
    const on = Save.hasAch(a.id);
    return '<div class="ach-item' + (on ? ' on' : '') + '" title="' + a.desc + '"><b>' + a.ico + '</b><span>' + a.name.toUpperCase() + '</span></div>';
  }).join('');
}
function openProfileForm(edit) {
  pfDraft = edit && Save.data.profile
    ? Object.assign({}, Save.data.profile)
    : { name: '', pid: genPlayerId(), avatar: AVATARS[0], banner: 0, favCar: Save.data.selectedCar, favColor: PAINTS[0][0] };
  $('#pf-form-title').textContent = edit ? '✏️ EDIT PROFILE' : 'CREATE PROFILE';
  $('#pf-name-in').value = pfDraft.name;
  $('#profile-guest').hidden = true;
  $('#profile-dash').hidden = true;
  $('#profile-form').hidden = false;
  renderPFForm();
}
function renderPFForm() {
  const grid = $('#pf-avatar-grid'); grid.innerHTML = '';
  AVATARS.forEach((a) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'av' + (a === pfDraft.avatar ? ' sel' : '');
    b.textContent = a;
    b.onclick = () => { pfDraft.avatar = a; renderPFForm(); AUDIO.select(); };
    grid.appendChild(b);
  });
  const bg = $('#pf-banner-grid'); bg.innerHTML = '';
  BANNERS.forEach((b, i) => {
    const s = document.createElement('div');
    s.className = 'bn' + (i === pfDraft.banner ? ' sel' : '');
    s.style.background = b;
    s.onclick = () => { pfDraft.banner = i; renderPFForm(); AUDIO.select(); };
    bg.appendChild(s);
  });
  const fc = $('#pf-favcar');
  fc.innerHTML = CAR_DATA.map((c) => '<option value="' + c.id + '"' + (c.id === pfDraft.favCar ? ' selected' : '') + '>' + c.name + '</option>').join('');
  fc.onchange = () => { pfDraft.favCar = fc.value; AUDIO.click(); };
  const fco = $('#pf-favcolor'); fco.innerHTML = '';
  PAINTS.forEach(([hex, name]) => {
    const s = document.createElement('button');
    s.type = 'button';
    s.className = 'sw' + (pfDraft.favColor === hex ? ' sel' : '');
    s.style.background = hex; s.title = name;
    s.onclick = () => { pfDraft.favColor = hex; renderPFForm(); AUDIO.select(); };
    fco.appendChild(s);
  });
}

function updateSettingLabels() {
  const s = Save.data.settings;
  $('#val-volume').textContent = Math.round(s.volume * 100) + '%';
  $('#val-cam').textContent = s.cam.toFixed(2) + 'x';
  $('#val-ctrl').textContent = s.ctrl.toFixed(2) + 'x';
  $('#val-steer').textContent = s.steer.toFixed(2) + 'x';
}
function loadSettings() {
  const s = Save.data.settings;
  $('#set-quality').value = s.quality;
  $('#set-time').value = s.timeOfDay;
  $('#set-cammode').value = String(s.camMode || 0);
  $('#set-sound').checked = s.sound;
  $('#set-volume').value = s.volume;
  $('#set-cam').value = s.cam;
  $('#set-ctrl').value = s.ctrl;
  $('#set-steer').value = s.steer;
  updateSettingLabels();
}
const setDebouncedSave = debounce(() => { Save.save(); refreshMenu(); }, 250);

const H = {};
function bindHUD() {
  H.coins = $('#hud-coins'); H.speed = $('#hud-speed'); H.bar = $('#hud-speed-bar');
  H.nitro = $('#hud-nitro-bar'); H.dist = $('#hud-dist'); H.timer = $('#hud-timer');
  H.prog = $('#hud-prog'); H.plabel = $('#hud-prog-label');
  H.shield = $('#hud-shield'); H.combo = $('#hud-combo');
  H.sl = $('#speed-lines'); H.nf = $('#nitro-flash');

  Game.onCoin = (combo) => {
    Save.earnCoins(COIN_VALUE);
    AUDIO.coin(combo);
  };
  Game.onNearMiss = (bonus) => {
    showPopup('⚡ NEAR MISS! +' + bonus + 'c', 'mint');
  };
  Game.onCrash = () => {
    const f = $('#crash-flash');
    f.classList.remove('on'); void f.offsetWidth; f.classList.add('on');
    showPopup('💥 CRASH!', 'danger');
    if (Game.mode && Game.mode.goal && Game.mode.goal.noCrash) {
      H.shield.className = 'hud-pill bad';
      H.shield.textContent = '💔 CRASHED';
    }
  };
  Game.onRunComplete = (s) => { finishRun(s); showSummary(s); };

  Game.onFrame = () => {
    if (!Game.running) return;
    const r = Game.run, m = Game.mode, g = m.goal || {};
    const speed = Engine.getSpeed();
    const kmh = Math.round(speed * 3.6);
    const maxS = Game.car.stats.speed * 0.62;
    const nitroOn = Engine.isNitroActive();

    H.coins.textContent = fmtN(Save.data.coins);
    H.speed.textContent = kmh;
    H.bar.style.width = clamp((speed / (maxS * 1.25)) * 100, 0, 100) + '%';
    H.nitro.style.width = clamp(Engine.getNitro(), 0, 100) + '%';
    H.dist.textContent = fmtDist(r.dist);

    H.sl.classList.toggle('on', nitroOn || kmh > 195);
    H.nf.classList.toggle('on', nitroOn);

    if (r.combo >= 3) {
      H.combo.hidden = false;
      H.combo.textContent = '🔥 COMBO x' + r.combo;
    } else H.combo.hidden = true;

    if (g.time) {
      const left = Math.max(0, Math.ceil(g.time - r.time));
      H.timer.textContent = left;
      H.timer.classList.toggle('warn', left <= 10);
    }

    if (g.coins) {
      H.prog.style.width = clamp((r.coins / g.coins) * 100, 0, 100) + '%';
      H.plabel.textContent = r.coins + ' / ' + g.coins + ' 🪙';
    } else if (g.dist) {
      H.prog.style.width = clamp((r.dist / g.dist) * 100, 0, 100) + '%';
      H.plabel.textContent = fmtDist(r.dist) + ' / ' + fmtDist(g.dist);
    } else if (g.park) {
      const d = Engine.getBayDist();
      if (r.parkHold > 0.02) {
        H.prog.style.width = clamp((r.parkHold / 0.65) * 100, 0, 100) + '%';
        H.plabel.textContent = 'HOLDING... 🅿️';
      } else {
        H.prog.style.width = clamp((1 - d / 55) * 100, 0, 100) + '%';
        H.plabel.textContent = 'BAY: ' + d + ' m';
      }
    }
  };
}

function togglePause() {
  if (!inGame || !Game.running) return;
  Game.paused = !Game.paused;
  Engine.setPaused(Game.paused);
  $('#pause-mode-info').textContent = Game.mode ? Game.mode.name + ' · ' + fmtDist(Game.run.dist) : '';
  $('#pause-menu').hidden = !Game.paused;
}

function cycleCamera() {
  Save.data.settings.camMode = ((Save.data.settings.camMode || 0) + 1) % CAM_MODES.length;
  Save.save();
  showPopup('🎥 ' + CAM_MODES[Save.data.settings.camMode].name.toUpperCase() + ' CAM', 'cyan');
  AUDIO.click();
}

function bindControls() {
  const keyMap = {
    w: 'gas', arrowup: 'gas',
    s: 'brake', arrowdown: 'brake',
    a: 'left', arrowleft: 'left',
    d: 'right', arrowright: 'right',
    ' ': 'hb',
    shift: 'nitro', n: 'nitro'
  };
  window.addEventListener('keydown', (e) => {
    AUDIO.unlock();
    const k = e.key.toLowerCase();
    if (keyMap[k] !== undefined) {
      if (inGame && !Game.paused) Game.input[keyMap[k]] = true;
      if (k === ' ' || k.startsWith('arrow')) e.preventDefault();
    }
    if (k === 'escape' || k === 'p') togglePause();
    if (k === 'c' && inGame && !Game.paused) cycleCamera();
  });
  window.addEventListener('keyup', (e) => {
    const k = e.key.toLowerCase();
    if (keyMap[k] !== undefined) Game.input[keyMap[k]] = false;
  });

  $$('.tbtn').forEach((b) => {
    const a = b.dataset.a;
    const on = (e) => {
      e.preventDefault(); AUDIO.unlock();
      if (inGame && !Game.paused) Game.input[a] = true;
      b.classList.add('holding');
    };
    const off = () => { Game.input[a] = false; b.classList.remove('holding'); };
    b.addEventListener('pointerdown', on);
    b.addEventListener('pointerup', off);
    b.addEventListener('pointercancel', off);
    b.addEventListener('pointerleave', off);
  });

  window.addEventListener('blur', () => {
    Game.input.gas = Game.input.brake = Game.input.left = Game.input.right = Game.input.hb = Game.input.nitro = false;
    if (inGame && !Game.paused && Game.running) togglePause();
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && inGame && !Game.paused && Game.running) togglePause();
  });
}

function bindUI() {
  $$('.pbtn').forEach((b) => b.addEventListener('click', () => AUDIO.click()));

  $('#btn-start').onclick = () => { renderModes(); showScreen('missions'); };
  $('#btn-missions-back').onclick = () => showScreen('menu');
  $('#btn-garage').onclick = () => {
    garageSel = Save.data.selectedCar;
    renderGarage();
    showScreen('garage');
  };
  $('#btn-garage-back').onclick = () => showScreen('menu');
  $('#btn-mycars').onclick = () => { renderMyCars(); showScreen('mycars'); };
  $('#btn-mycars-back').onclick = () => showScreen('menu');
  $('#btn-mycars-garage').onclick = () => { garageSel = Save.data.selectedCar; renderGarage(); showScreen('garage'); };
  $('#btn-history').onclick = () => { renderHistory(); showScreen('history'); };
  $('#btn-history-back').onclick = () => showScreen('menu');
  $('#btn-profile').onclick = () => { renderProfile(); showScreen('profile'); };
  $('#btn-settings').onclick = () => { loadSettings(); showScreen('settings'); };
  $('#btn-settings-back').onclick = () => showScreen('menu');
  $('#btn-about').onclick = () => showScreen('about');
  $('#btn-about-back').onclick = () => showScreen('menu');

  $('#btn-hud-cam').onclick = cycleCamera;
  $('#btn-hud-mute').onclick = () => {
    Save.data.settings.sound = !Save.data.settings.sound;
    AUDIO.applyMaster(); Save.save();
    $('#btn-hud-mute').textContent = Save.data.settings.sound ? '🔊' : '🔇';
  };
  $('#btn-hud-pause').onclick = togglePause;

  $('#btn-daily-claim').onclick = () => {
    const d = Save.data;
    const dc = DAILY_CHALLENGES.find((c) => dailyGoalMet(d.daily, c.goal));
    if (!dc || d.daily.claimed) return;
    d.daily.claimed = true;
    Save.earnCoins(dc.reward);
    Save.saveNow();
    AUDIO.purchase();
    Toast.show('📅', 'DAILY CLAIMED', '+' + dc.reward + ' coins. Kal naya challenge milega!');
    $('#daily-toast').hidden = true;
    refreshMenu();
  };

  $('#btn-garage-buy').onclick = () => {
    const c = carById(garageSel);
    if (c.price === 0 || Save.data.ownedCars.includes(c.id)) return;
    if (Save.spendCoins(c.price)) {
      Save.data.ownedCars.push(c.id);
      Save.data.selectedCar = c.id;
      Save.saveNow();
      Engine.setCar(c.id);
      AUDIO.purchase();
      Toast.show('🏭', 'PURCHASED · ' + c.name, 'Equipped & ready to drive!');
      checkAchievements();
      renderGarage();
      refreshMenu();
    } else {
      Toast.show('😅', 'NOT ENOUGH COINS', 'Chahiye: ' + fmtN(c.price) + ' · Paise: ' + fmtN(Save.data.coins));
    }
  };
  $('#btn-garage-select').onclick = () => {
    const c = carById(garageSel);
    if (!Save.data.ownedCars.includes(c.id)) return;
    Save.data.selectedCar = c.id; Save.save();
    Engine.setCar(c.id);
    AUDIO.select();
    Toast.show('🚗', c.name.toUpperCase(), 'Equipped. Ab isi me drive karo!');
    renderGarage(); refreshMenu();
  };

  $('#btn-reset-data').onclick = () => {
    if (!confirm('Pura game data reset karein? Coins, cars, history — SAB delete. Ye undo nahi ho sakta.')) return;
    Save.reset();
    garageSel = 'hatch';
    Engine.setCar('hatch');
    renderHistory(); refreshMenu(); updateDailyToast();
    Toast.show('🗑️', 'DATA RESET', 'Nayi shuruaat. All the best!');
  };

  $('#btn-pf-create-open').onclick = () => openProfileForm(false);
  $('#btn-pf-back-guest').onclick = () => showScreen('menu');
  $('#btn-pf-back').onclick = () => showScreen('menu');
  $('#btn-pf-edit').onclick = () => openProfileForm(true);
  $('#btn-pf-form-cancel').onclick = () => renderProfile();
  $('#btn-pf-delete').onclick = () => {
    if (!confirm('Profile delete karein? Game progress (coins/cars/history) rahega, sirf profile naam/avatar hatega.')) return;
    Save.data.profile = null; Save.save();
    renderProfile(); refreshMenu();
    Toast.show('👤', 'PROFILE DELETED', 'Wapas guest mode.');
  };
  $('#btn-pf-form-submit').onclick = () => {
    const name = $('#pf-name-in').value.trim();
    if (name.length < 2) { Toast.show('✏️', 'NAME CHHOTA HAI', 'Kam se kam 2 characters'); return; }
    pfDraft.name = name;
    const isNew = !Save.data.profile;
    Save.data.profile = pfDraft; Save.save();
    AUDIO.purchase();
    Toast.show('👤', isNew ? 'PROFILE CREATED' : 'PROFILE UPDATED', name + ' · ' + pfDraft.pid);
    renderProfile(); refreshMenu();
  };

  $('#set-quality').onchange = (e) => {
    Save.data.settings.quality = e.target.value;
    Engine.setQuality(e.target.value); Save.save();
    Toast.show('🎨', 'GRAPHICS: ' + e.target.value.toUpperCase(), 'Instantly apply ho gaya');
  };
  $('#set-time').onchange = (e) => {
    Save.data.settings.timeOfDay = e.target.value;
    Engine.setTimeOfDay(e.target.value); Save.save();
  };
  $('#set-cammode').onchange = (e) => {
    Save.data.settings.camMode = parseInt(e.target.value, 10) || 0; Save.save();
  };
  $('#set-sound').onchange = (e) => {
    Save.data.settings.sound = e.target.checked; AUDIO.applyMaster(); Save.save();
  };
  $('#set-volume').oninput = (e) => { Save.data.settings.volume = +e.target.value; AUDIO.applyMaster(); updateSettingLabels(); setDebouncedSave(); };
  $('#set-cam').oninput = (e) => { Save.data.settings.cam = +e.target.value; updateSettingLabels(); setDebouncedSave(); };
  $('#set-ctrl').oninput = (e) => { Save.data.settings.ctrl = +e.target.value; updateSettingLabels(); setDebouncedSave(); };
  $('#set-steer').oninput = (e) => { Save.data.settings.steer = +e.target.value; updateSettingLabels(); setDebouncedSave(); };

  $('#btn-resume').onclick = togglePause;
  $('#btn-restart').onclick = () => {
    if (lastMode) beginRun(lastMode);
  };
  $('#btn-end-run').onclick = () => {
    Game.paused = false; Engine.setPaused(false);
    $('#pause-menu').hidden = true;
    Engine.endRun(false);
  };
  $('#btn-pause-menu').onclick = exitToMenu;
  $('#btn-sum-again').onclick = () => { $('#summary').hidden = true; if (lastMode) beginRun(lastMode); };
  $('#btn-sum-modes').onclick = () => { $('#summary').hidden = true; exitToMenu(); renderModes(); showScreen('missions'); };
  $('#btn-sum-menu').onclick = exitToMenu;
}

function init() {
  Save.load();
  garageSel = Save.data.selectedCar;
  if (typeof THREE !== 'undefined') {
    Engine.init($('canvas#gl'));
    setTimeout(() => {
      const l = $('#loading');
      if (l) { l.classList.add('hide'); setTimeout(() => l.remove(), 550); }
    }, 650);
  } else {
    const err = $('#load-error'); if (err) err.hidden = false;
  }
  bindUI();
  bindHUD();
  bindControls();
  refreshMenu();
  updateDailyToast();
  showScreen('menu');
}
window.addEventListener('load', init);
