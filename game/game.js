// game.js — Twin Tales game logic: levels, timer, hints, scoring, sound.
'use strict';

const $ = id => document.getElementById(id);
const leftCv = $('left'), rightCv = $('right');
const params = new URLSearchParams(location.search);

const state = {
  level: 0, scene: null, diffs: [], found: new Set(),
  timeLeft: 0, hints: 0, hintsUsed: 0, mistakes: 0, score: 0, totalScore: 0,
  playing: false, sound: true, marks: [], hintMark: null, wrongMark: null,
  lastTick: 0, raf: 0,
  // combo chain: finds within COMBO_WINDOW of each other multiply the reward
  combo: 0, bestCombo: 0, lastFindAt: 0, levelStartAt: 0,
  particles: [], floaters: [], confetti: [],
  magnifier: false, mouse: null, // {cv, x, y} in scene coordinates
  cursor: null, // keyboard reticle {x, y} on the twin picture
  freezes: 1, frozenUntil: 0, // time-freeze item: clock pauses, frost frame shows
  stars: JSON.parse(localStorage.getItem('twinTalesStars') || '[0,0,0,0]'),
  unlocked: Number(localStorage.getItem('twinTalesUnlocked') || 0),
};
const COMBO_WINDOW = 9000;

// ---------- sound (WebAudio synth, no files) ----------
let actx = null;
function tone(freq, t0, dur, type, vol) {
  if (!state.sound) return;
  actx = actx || new (window.AudioContext || window.webkitAudioContext)();
  const o = actx.createOscillator(), g = actx.createGain();
  o.type = type || 'sine'; o.frequency.value = freq;
  g.gain.setValueAtTime(vol || 0.16, actx.currentTime + t0);
  g.gain.exponentialRampToValueAtTime(0.001, actx.currentTime + t0 + dur);
  o.connect(g).connect(actx.destination);
  o.start(actx.currentTime + t0); o.stop(actx.currentTime + t0 + dur);
}
const sfx = {
  // pitch climbs with the combo so a hot streak literally sounds hotter
  found(combo) {
    const base = 587 * Math.pow(2, Math.min(combo || 1, 8) / 12);
    [1, 1.335, 2].forEach((m, i) => tone(base * m, i * 0.06, 0.24, 'triangle', 0.17));
    tone(base * 3, 0.14, 0.18, 'sine', 0.07);
  },
  wrong() { tone(174, 0, 0.16, 'sawtooth', 0.06); tone(131, 0.05, 0.2, 'sawtooth', 0.06); },
  hint() { [1046, 1318, 1568].forEach((f, i) => tone(f, i * 0.08, 0.3, 'sine', 0.1)); },
  zoom() { tone(880, 0, 0.1, 'sine', 0.08); tone(1175, 0.07, 0.14, 'sine', 0.08); },
  win() {
    [523, 659, 784, 1046].forEach((f, i) => tone(f, i * 0.1, 0.42, 'triangle', 0.17));
    [784, 1046, 1318, 1568].forEach((f, i) => tone(f, 0.42 + i * 0.09, 0.5, 'triangle', 0.15));
    tone(2093, 0.8, 0.6, 'sine', 0.1);
  },
  lose() { [392, 330, 262].forEach((f, i) => tone(f, i * 0.16, 0.35, 'triangle', 0.14)); },
  tick() { tone(1200, 0, 0.05, 'square', 0.035); },
};

// ---------- scene rendering ----------
function paint(cv, mutatedIds, now) {
  const c = cv.getContext('2d');
  const sc = state.scene;
  c.save();
  // wrong-click shake: brief damped jitter on both pictures
  if (state.wrongMark && !params.has('shot')) {
    const age = (now - state.wrongMark.t) / 380;
    if (age < 1) c.translate(Math.sin(age * 28) * 7 * (1 - age), Math.cos(age * 24) * 4 * (1 - age));
  }
  const g = c.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, sc.sky[0]); g.addColorStop(1, sc.sky[1]);
  c.fillStyle = g; c.fillRect(-12, -12, W + 24, H + 24);
  if (sc.ground) { c.fillStyle = sc.ground; c.fillRect(-12, sc.groundY, W + 24, H - sc.groundY + 12); }
  sc.paintBase(c);
  for (const el of sc.elements) el.draw(c, mutatedIds.has(el.id) ? 1 : 0);
  ambient(c, now);
  grade(c, sc.warm);
  c.restore();
  return c;
}

// Living-scene layer: identical on both twins (same clock), so it adds
// atmosphere and search difficulty without ever being a difference itself.
function ambient(c, now) {
  const t = params.has('shot') ? 4200 : now;
  const name = state.scene.name;
  if (name === 'Snow Village') {
    c.fillStyle = 'rgba(255,255,255,.85)';
    for (let i = 0; i < 46; i++) {
      const r = rng(900 + i)();
      const x = (r * W + Math.sin(t / 1600 + i) * 14 + W) % W;
      const y = (r * 977 + t / (26 + (i % 5) * 7)) % (H + 20) - 10;
      c.beginPath(); c.arc(x, y, 1.6 + (i % 3), 0, Math.PI * 2); c.fill();
    }
  } else if (name === 'Forest Camp') {
    for (let i = 0; i < 16; i++) {
      const r = rng(700 + i)();
      const x = r * W + Math.sin(t / 1300 + i * 2.1) * 26;
      const y = 240 + r * 260 + Math.cos(t / 1700 + i * 1.7) * 18;
      const glow = 0.35 + 0.65 * Math.abs(Math.sin(t / 900 + i * 1.3));
      circ(c, x, y, 9, `rgba(255,233,168,${0.16 * glow})`);
      circ(c, x, y, 2.6, `rgba(255,240,190,${0.9 * glow})`);
    }
  } else if (name === 'Night Market') {
    for (let i = 0; i < 22; i++) {
      const r = rng(500 + i)();
      const x = r * W, y = 120 + r * 330 - ((t / 60 + i * 37) % 60);
      const tw = 0.4 + 0.6 * Math.abs(Math.sin(t / 700 + i));
      star(c, x, y, 3.4, `rgba(255,225,160,${0.55 * tw})`);
    }
  } else { // Harbor: drifting sparkle on the water + slow cloud shadows
    for (let i = 0; i < 18; i++) {
      const r = rng(300 + i)();
      const x = (r * W + t / 90) % W, y = 448 + r * 104;
      const tw = 0.35 + 0.65 * Math.abs(Math.sin(t / 800 + i * 1.9));
      c.strokeStyle = `rgba(255,255,255,${0.75 * tw})`; c.lineWidth = 2.5; c.lineCap = 'round';
      c.beginPath(); c.moveTo(x - 9, y); c.lineTo(x + 9, y); c.stroke();
    }
  }
}

// ---------- particles & floating score text ----------
function burst(x, y, n, cols, speed) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, v = (0.4 + Math.random()) * (speed || 150);
    state.particles.push({
      x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60,
      t: performance.now(), life: 620 + Math.random() * 420,
      r: 2.4 + Math.random() * 3.4, col: cols[i % cols.length],
    });
  }
}
function drawParticles(c, now) {
  for (const p of state.particles) {
    const age = (now - p.t) / 1000, k = 1 - (now - p.t) / p.life;
    if (k <= 0) continue;
    c.globalAlpha = Math.max(0, k);
    circ(c, p.x + p.vx * age, p.y + p.vy * age + 190 * age * age, p.r * (0.5 + k * 0.5), p.col);
  }
  c.globalAlpha = 1;
}
function drawFloaters(c, now) {
  for (const f of state.floaters) {
    const age = (now - f.t) / 1100;
    if (age >= 1) continue;
    c.globalAlpha = 1 - age * age;
    c.font = '800 27px system-ui'; c.textAlign = 'center';
    c.lineWidth = 5; c.strokeStyle = 'rgba(16,60,36,.75)';
    const y = f.y - age * 58;
    c.strokeText(f.text, f.x, y);
    c.fillStyle = f.col || '#7CFC9A'; c.fillText(f.text, f.x, y);
  }
  c.globalAlpha = 1;
}
function drawConfetti(c, now) {
  for (const p of state.confetti) {
    const age = (now - p.t) / 1000;
    if (age > 2.6) continue;
    c.save();
    c.translate(p.x + p.vx * age, p.y + p.vy * age + 260 * age * age);
    c.rotate(p.rot + age * p.spin);
    c.globalAlpha = Math.max(0, 1 - age / 2.6);
    c.fillStyle = p.col; c.fillRect(-6, -3.5, 12, 7);
    c.restore();
  }
  c.globalAlpha = 1;
}

function drawMarks(c, now) {
  for (const m of state.marks) {
    const age = Math.min(1, (now - m.t) / 450);
    const r = Math.min(m.r, 64) * (0.4 + 0.6 * (1 - Math.pow(1 - age, 3)));
    // expanding ripple rings in the first moments after a find
    const rip = (now - m.t) / 750;
    if (rip < 1) {
      for (let i = 0; i < 2; i++) {
        const k = Math.max(0, rip - i * 0.22);
        if (k <= 0) continue;
        c.beginPath(); c.arc(m.x, m.y, r + k * 52, 0, Math.PI * 2);
        c.strokeStyle = `rgba(74,222,128,${0.75 * (1 - k)})`; c.lineWidth = 4; c.stroke();
      }
    }
    c.beginPath(); c.arc(m.x, m.y, r, 0, Math.PI * 2);
    c.strokeStyle = 'rgba(34,197,94,.16)'; c.lineWidth = 13; c.stroke();
    c.beginPath(); c.arc(m.x, m.y, r, 0, Math.PI * 2);
    c.strokeStyle = '#22c55e'; c.lineWidth = 6; c.stroke();
    c.beginPath(); c.arc(m.x, m.y, r + 7, 0, Math.PI * 2);
    c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = 3; c.stroke();
    // check badge
    circ(c, m.x + r * 0.72, m.y - r * 0.72, 15, '#22c55e');
    c.strokeStyle = '#fff'; c.lineWidth = 4; c.lineCap = 'round'; c.lineJoin = 'round';
    c.beginPath();
    c.moveTo(m.x + r * 0.72 - 7, m.y - r * 0.72);
    c.lineTo(m.x + r * 0.72 - 2, m.y - r * 0.72 + 6);
    c.lineTo(m.x + r * 0.72 + 8, m.y - r * 0.72 - 6);
    c.stroke();
  }
  if (state.hintMark) {
    const age = (now - state.hintMark.t) / 1600;
    if (age < 1) {
      const r = state.hintMark.r + Math.sin(age * Math.PI * 5) * 9;
      c.beginPath(); c.arc(state.hintMark.x, state.hintMark.y, r, 0, Math.PI * 2);
      c.strokeStyle = `rgba(255,180,0,${1 - age * 0.5})`; c.lineWidth = 6;
      c.setLineDash([12, 9]); c.stroke(); c.setLineDash([]);
    } else state.hintMark = null;
  }
  if (state.wrongMark) {
    const age = (now - state.wrongMark.t) / 600;
    if (age < 1) {
      const { x, y } = state.wrongMark, s = 17;
      c.strokeStyle = `rgba(239,68,68,${1 - age})`; c.lineWidth = 7; c.lineCap = 'round';
      c.beginPath();
      c.moveTo(x - s, y - s); c.lineTo(x + s, y + s);
      c.moveTo(x + s, y - s); c.lineTo(x - s, y + s);
      c.stroke();
    } else state.wrongMark = null;
  }
}

// magnifier loupe: 2.1x circular inset following the pointer
function drawLoupe(cv, c) {
  if (!state.magnifier || !state.mouse || state.mouse.cv !== cv) return;
  const { x, y } = state.mouse, R = 118, zoom = 2.1, src = R / zoom;
  c.save();
  c.beginPath(); c.arc(x, y, R, 0, Math.PI * 2); c.clip();
  c.drawImage(cv, x - src, y - src, src * 2, src * 2, x - R, y - R, R * 2, R * 2);
  c.restore();
  c.beginPath(); c.arc(x, y, R, 0, Math.PI * 2);
  c.strokeStyle = '#ffd76a'; c.lineWidth = 6; c.stroke();
  c.beginPath(); c.arc(x, y, R + 5, 0, Math.PI * 2);
  c.strokeStyle = 'rgba(20,27,51,.65)'; c.lineWidth = 3; c.stroke();
  // handle + crosshair
  line(c, x + R * 0.72, y + R * 0.72, x + R * 1.12, y + R * 1.12, '#ffd76a', 15);
  c.strokeStyle = 'rgba(255,89,100,.9)'; c.lineWidth = 2.5;
  c.beginPath(); c.moveTo(x - 13, y); c.lineTo(x + 13, y);
  c.moveTo(x, y - 13); c.lineTo(x, y + 13); c.stroke();
}
function drawCursor(c, now) {
  if (!state.cursor) return;
  const { x, y } = state.cursor, r = 30 + Math.sin(now / 240) * 3;
  c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2);
  c.strokeStyle = '#ff5964'; c.lineWidth = 4; c.setLineDash([10, 7]); c.stroke(); c.setLineDash([]);
  circ(c, x, y, 4, '#ff5964');
}
function drawFrost(c, now) {
  if (now >= state.frozenUntil) return;
  const g = c.createRadialGradient(W / 2, H / 2, H * 0.34, W / 2, H / 2, H * 0.78);
  g.addColorStop(0, 'rgba(190,235,255,0)'); g.addColorStop(1, 'rgba(160,220,255,.5)');
  c.fillStyle = g; c.fillRect(0, 0, W, H);
  c.strokeStyle = 'rgba(230,250,255,.9)'; c.lineWidth = 7;
  c.strokeRect(4, 4, W - 8, H - 8);
  c.font = '800 25px system-ui'; c.textAlign = 'center';
  c.fillStyle = '#eaf7ff';
  c.fillText('❄ TIME FROZEN ' + Math.ceil((state.frozenUntil - now) / 1000) + 's', W / 2, 40);
}

function render(now) {
  const diffIds = new Set(state.diffs.map(d => d.id));
  for (const [cv, ids] of [[leftCv, new Set()], [rightCv, diffIds]]) {
    const c = paint(cv, ids, now);
    drawLoupe(cv, c);
    drawMarks(c, now);
    drawParticles(c, now);
    drawFloaters(c, now);
    drawConfetti(c, now);
    if (cv === rightCv) drawCursor(c, now);
    drawFrost(c, now);
  }
  state.particles = state.particles.filter(p => now - p.t < p.life);
  state.floaters = state.floaters.filter(f => now - f.t < 1100);
}

// ---------- HUD ----------
function fmt(s) { return Math.floor(s / 60) + ':' + String(Math.ceil(s % 60) % 60).padStart(2, '0'); }
function hud() {
  const total = state.diffs.length, found = state.found.size;
  $('remaining').textContent = total - found;
  $('foundCount').textContent = found + '/' + total;
  $('timer').textContent = fmt(Math.max(0, state.timeLeft));
  $('timer').classList.toggle('low', state.timeLeft <= 20 && state.playing);
  $('score').textContent = state.totalScore + state.score;
  $('mistakes').textContent = state.mistakes;
  $('hintCount').textContent = state.hints;
  $('hintBtn').disabled = state.hints <= 0 || !state.playing;
  $('freezeCount').textContent = state.freezes;
  $('freezeBtn').disabled = state.freezes <= 0 || !state.playing;
  const comboEl = $('combo');
  comboEl.textContent = '×' + Math.max(1, state.combo);
  $('comboStat').classList.toggle('hot', state.combo >= 3);
  $('progress').innerHTML = state.diffs.map((_, i) =>
    `<i class="${i < found ? 'on' : ''}"></i>`).join('');
}

// ---------- level flow ----------
// Difference taxonomy (the classic eight kinds): each element is tagged so a
// level mixes kinds instead of stacking five colour swaps in a row.
const DIFF_KIND = {
  sun: 'size', sunS: 'size', cloud1: 'move', cloudS: 'move', cloud2: 'vanish',
  birds: 'count', birdsS: 'count', lighthouse: 'color', houseA: 'color',
  houseB: 'color', houseC: 'detail', flagA: 'flip', treeA: 'size', treeB: 'color',
  lampA: 'detail', boatA: 'color', boatB: 'vanish', buoy: 'color', cat: 'vanish',
  flowers: 'color', sign: 'text', kite: 'color', barrels: 'count', gull: 'color',
  moon: 'detail', stars: 'count', owl: 'color', tentA: 'color', tentB: 'color',
  fire: 'vanish', mug: 'symbol', backpack: 'color', mushrooms: 'color',
  lantern: 'detail', pineL: 'size', pineR: 'vanish', fox: 'vanish',
  signpost: 'text', fireflies: 'count', stump: 'detail', berryBush: 'color',
  kettle: 'color', lanterns: 'count', stallFruit: 'color', stallToy: 'count',
  stallCake: 'detail', signNoodle: 'text', signTea: 'text', catRoof: 'vanish',
  balloons: 'color', scooter: 'color', crates: 'count', plant: 'count',
  moonM: 'flip', starsM: 'count', dog: 'detail', fanSign: 'text', priceTags: 'text',
  houseS1: 'detail', houseS2: 'color', snowman: 'detail', pineS1: 'detail',
  pineS2: 'vanish', pineS3: 'size', sled: 'detail', lampS: 'detail',
  reindeer: 'vanish', wreath: 'color', footprints: 'count', giftPile: 'count',
  icicles: 'size', snowballs: 'count', windowCat: 'vanish', skis: 'detail',
};

function pickDiffs(scene, count, seed) {
  const r = rng(seed);
  const pool = [...scene.elements];
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  // Greedy pick scoring three things at once: spatial spread across the
  // picture (foreground/background/every layer), difference-kind variety,
  // and a gentle size gradient — early finds obvious, later ones subtle.
  const picked = [], kinds = new Map();
  while (picked.length < count && pool.length) {
    let best = null, bestScore = -1;
    for (const el of pool) {
      const minDist = picked.length
        ? Math.min(...picked.map(p => Math.hypot(p.x - el.x, p.y - el.y))) : 320;
      if (minDist < 78) continue;
      const kindSeen = kinds.get(DIFF_KIND[el.id] || 'detail') || 0;
      const score = Math.min(minDist, 300) / 300 * 2.2
        + (kindSeen === 0 ? 1.5 : kindSeen === 1 ? 0.35 : -0.6)
        + r() * 0.9;
      if (score > bestScore) { bestScore = score; best = el; }
    }
    if (!best) break;
    picked.push(best);
    pool.splice(pool.indexOf(best), 1);
    const k = DIFF_KIND[best.id] || 'detail';
    kinds.set(k, (kinds.get(k) || 0) + 1);
  }
  for (const el of pool) { // top up if spacing filter was too strict
    if (picked.length >= count) break;
    picked.push(el);
  }
  return picked;
}

function startLevel(idx, keepScore) {
  state.level = idx;
  state.scene = SCENES[idx]();
  const cfg = LEVELS[idx];
  state.diffs = pickDiffs(state.scene, cfg.diffs, 1000 + idx * 777 + (params.has('shot') ? 42 : Math.floor(Math.random() * 1e6)));
  state.found = new Set(); state.marks = [];
  state.hintMark = state.wrongMark = null;
  state.timeLeft = cfg.time; state.hints = cfg.hints; state.hintsUsed = 0;
  state.mistakes = 0; state.score = 0; state.playing = true;
  state.combo = 0; state.bestCombo = 0; state.lastFindAt = 0;
  state.particles = []; state.floaters = []; state.confetti = [];
  state.freezes = 1; state.frozenUntil = 0; state.cursor = null;
  state.levelStartAt = performance.now();
  if (!keepScore) state.totalScore = 0;
  $('levelLabel').textContent = state.scene.name + ' · ' + state.scene.sub;
  $('overlay').hidden = true;
  document.querySelectorAll('#levelNav button').forEach((b, i) =>
    b.classList.toggle('active', i === idx));
  hud(); render(performance.now());
}

function endLevel(won) {
  state.playing = false;
  const bonus = won ? Math.ceil(state.timeLeft) * 2 : 0;
  const flawless = won && state.mistakes === 0 && state.hintsUsed === 0;
  if (flawless) state.score += 300;
  state.score += bonus;
  state.totalScore += state.score;
  const last = state.level === SCENES.length - 1;
  // three-star rating: finish = 1, clean play = 2, fast + clean = 3
  let stars = 0;
  if (won) {
    stars = 1;
    if (state.mistakes <= 2 && state.hintsUsed <= 1) stars = 2;
    if (state.mistakes === 0 && state.hintsUsed === 0 &&
        state.timeLeft > LEVELS[state.level].time * 0.3) stars = 3;
    state.stars[state.level] = Math.max(state.stars[state.level], stars);
    state.unlocked = Math.max(state.unlocked, Math.min(SCENES.length - 1, state.level + 1));
    localStorage.setItem('twinTalesStars', JSON.stringify(state.stars));
    localStorage.setItem('twinTalesUnlocked', String(state.unlocked));
    const best = Number(localStorage.getItem('twinTalesBest') || 0);
    if (state.totalScore > best) localStorage.setItem('twinTalesBest', String(state.totalScore));
    // celebration confetti raining over both twins
    const cols = ['#ffd76a', '#ff5964', '#6bf178', '#35a7ff', '#c77dff', '#ff9f1c'];
    for (let i = 0; i < 130; i++) {
      state.confetti.push({
        x: Math.random() * W, y: -30 - Math.random() * 190,
        vx: (Math.random() - 0.5) * 90, vy: 40 + Math.random() * 90,
        rot: Math.random() * Math.PI, spin: (Math.random() - 0.5) * 9,
        t: performance.now(), col: cols[i % cols.length],
      });
    }
    buildLevelNav();
  }
  const starRow = won
    ? `<span class="stars">${'★'.repeat(stars)}<i>${'★'.repeat(3 - stars)}</i></span><br>` : '';
  $('overlayTitle').textContent = won ? (last ? '🏆 You beat Twin Tales!' : '🎉 Level complete!') : '⏰ Time up!';
  $('overlayText').innerHTML = won
    ? starRow +
      `Found all ${state.diffs.length} differences with ${fmt(state.timeLeft)} to spare` +
      (state.bestCombo >= 3 ? ` · best combo <b>×${state.bestCombo}</b>` : '') + '.<br>' +
      (flawless ? 'Flawless — no mistakes, no hints <b>+300</b> · ' : '') +
      `Time bonus <b>+${bonus}</b> · Level score <b>${state.score}</b> · Total <b>${state.totalScore}</b>`
    : `${state.diffs.length - state.found.size} difference(s) stayed hidden. The twins win this round — try again!`;
  $('overlayBtn').textContent = won ? (last ? 'Play again ↻' : 'Next level →') : 'Retry level ↻';
  // let the last ripple + confetti breathe before the card lands
  setTimeout(() => { $('overlay').hidden = false; }, won ? 1150 : 350);
  won ? sfx.win() : sfx.lose();
  hud();
}

// ---------- input ----------
function guess(x, y) {
  if (!state.playing) return;
  const now = performance.now();
  const hit = state.diffs.find(d => !state.found.has(d.id) &&
    Math.hypot(d.x - x, d.y - y) <= Math.max(d.r, 34));
  if (hit) {
    state.found.add(hit.id);
    state.marks.push({ x: hit.x, y: hit.y, r: Math.max(hit.r, 34), t: now });
    // combo chain: quick successive finds stack a growing bonus
    state.combo = (now - state.lastFindAt <= COMBO_WINDOW) ? state.combo + 1 : 1;
    state.lastFindAt = now;
    state.bestCombo = Math.max(state.bestCombo, state.combo);
    const gained = 100 + (state.combo - 1) * 50;
    state.score += gained;
    burst(hit.x, hit.y, 26, ['#4ade80', '#ffd76a', '#ffffff', '#35d0a5'], 175);
    state.floaters.push({
      x: hit.x, y: hit.y - Math.max(hit.r, 34) - 12, t: now,
      text: '+' + gained + (state.combo >= 2 ? '  ×' + state.combo : ''),
      col: state.combo >= 3 ? '#ffd76a' : '#7CFC9A',
    });
    sfx.found(state.combo); hud();
    if (state.found.size === state.diffs.length) setTimeout(() => endLevel(true), 700);
  } else {
    state.mistakes++;
    state.combo = 0; // a wrong click breaks the chain
    state.timeLeft = Math.max(0, state.timeLeft - 5);
    state.score = Math.max(0, state.score - 25);
    state.wrongMark = { x, y, t: now };
    state.floaters.push({ x, y: y - 26, t: now, text: '−5s', col: '#ff8fa3' });
    sfx.wrong(); hud();
    if (state.timeLeft <= 0) endLevel(false);
  }
}
function onClick(cv, ev) {
  const rect = cv.getBoundingClientRect();
  guess((ev.clientX - rect.left) / rect.width * W,
        (ev.clientY - rect.top) / rect.height * H);
}
leftCv.addEventListener('click', e => onClick(leftCv, e));
rightCv.addEventListener('click', e => onClick(rightCv, e));
for (const cv of [leftCv, rightCv]) {
  cv.addEventListener('pointermove', e => {
    const rect = cv.getBoundingClientRect();
    state.mouse = {
      cv,
      x: (e.clientX - rect.left) / rect.width * W,
      y: (e.clientY - rect.top) / rect.height * H,
    };
  });
  cv.addEventListener('pointerleave', () => { if (state.mouse?.cv === cv) state.mouse = null; });
}

function useHint() {
  if (!state.playing || state.hints <= 0) return;
  const left = state.diffs.filter(d => !state.found.has(d.id));
  if (!left.length) return;
  const d = left[Math.floor(Math.random() * left.length)];
  state.hints--; state.hintsUsed++;
  state.combo = 0;
  state.score = Math.max(0, state.score - 50);
  state.hintMark = { x: d.x, y: d.y, r: Math.max(d.r, 36), t: performance.now() };
  burst(d.x, d.y, 14, ['#ffd76a', '#ffffff'], 90);
  sfx.hint(); hud();
}
$('hintBtn').addEventListener('click', useHint);

function useFreeze() {
  if (!state.playing || state.freezes <= 0) return;
  state.freezes--;
  state.frozenUntil = performance.now() + 10000;
  tone(1568, 0, 0.4, 'sine', 0.1); tone(2093, 0.12, 0.5, 'sine', 0.08);
  hud();
}
$('freezeBtn').addEventListener('click', useFreeze);

function toggleZoom() {
  state.magnifier = !state.magnifier;
  $('zoomBtn').classList.toggle('on', state.magnifier);
  sfx.zoom();
}
$('zoomBtn').addEventListener('click', toggleZoom);
$('restartBtn').addEventListener('click', () => startLevel(state.level, true));
$('soundBtn').addEventListener('click', () => {
  state.sound = !state.sound;
  $('soundBtn').textContent = state.sound ? 'Sound on' : 'Muted';
});
$('overlayBtn').addEventListener('click', () => {
  const won = state.found.size === state.diffs.length;
  if (won && state.level < SCENES.length - 1) startLevel(state.level + 1, true);
  else if (won) startLevel(0, false);
  else startLevel(state.level, true);
});
document.addEventListener('keydown', e => {
  const k = e.key.toLowerCase();
  if (k === 'h') useHint();
  else if (k === 'f') useFreeze();
  else if (k === 'z') toggleZoom();
  else if (k === 'r') startLevel(state.level, true);
  else if (k === 'm') $('soundBtn').click();
  else if (k >= '1' && k <= '4') startLevel(Number(k) - 1, true);
  else if (k.startsWith('arrow')) {
    // keyboard aiming reticle on the twin picture; Enter guesses
    e.preventDefault();
    state.cursor = state.cursor || { x: W / 2, y: H / 2 };
    const step = e.shiftKey ? 8 : 26;
    if (k === 'arrowleft') state.cursor.x = Math.max(0, state.cursor.x - step);
    if (k === 'arrowright') state.cursor.x = Math.min(W, state.cursor.x + step);
    if (k === 'arrowup') state.cursor.y = Math.max(0, state.cursor.y - step);
    if (k === 'arrowdown') state.cursor.y = Math.min(H, state.cursor.y + step);
  } else if (k === 'enter' && state.cursor) guess(state.cursor.x, state.cursor.y);
});

// level nav with unlock state + earned stars (progress you can see)
function buildLevelNav() {
  $('levelNav').innerHTML = SCENES.map((s, i) => {
    const locked = i > state.unlocked && !params.has('shot');
    const stars = state.stars[i] ? ' ' + '★'.repeat(state.stars[i]) : '';
    return `<button data-lv="${i}" ${locked ? 'disabled title="Finish the previous level to unlock"' : ''}>` +
      `${locked ? '🔒 ' : ''}${i + 1}. ${s().name}${stars}</button>`;
  }).join('');
  document.querySelectorAll('#levelNav button').forEach((b, i) =>
    b.classList.toggle('active', i === state.level));
}
buildLevelNav();
$('levelNav').addEventListener('click', e => {
  const b = e.target.closest('button');
  if (b) startLevel(Number(b.dataset.lv), true);
});

// ---------- main loop ----------
let lastWholeSec = -1;
function loop(now) {
  if (state.playing && !params.has('shot')) {
    const frozen = now < state.frozenUntil;
    const dt = frozen ? 0 : Math.min(0.1, (now - state.lastTick) / 1000 || 0);
    state.timeLeft -= dt;
    // combo chain cools off if you go quiet too long
    if (state.combo > 0 && now - state.lastFindAt > COMBO_WINDOW) {
      state.combo = 0; hud();
    }
    const whole = Math.ceil(state.timeLeft);
    if (whole !== lastWholeSec) {
      lastWholeSec = whole;
      if (whole <= 10 && whole > 0) sfx.tick();
      hud();
    }
    if (state.timeLeft <= 0) { state.timeLeft = 0; endLevel(false); }
  }
  state.lastTick = now;
  render(now);
  state.raf = requestAnimationFrame(loop);
}

// ---------- boot (screenshot mode pre-finds some differences) ----------
const shotLevel = Math.min(3, Math.max(0, Number(params.get('level') || 0)));
startLevel(shotLevel, false);
if (params.has('shot')) {
  const n = Math.min(state.diffs.length - 2, Number(params.get('found') || 3));
  const now = performance.now();
  state.diffs.slice(0, n).forEach((d, i) => {
    state.found.add(d.id);
    // most recent find still rippling; earlier ones settled
    state.marks.push({ x: d.x, y: d.y, r: Math.max(d.r, 34), t: now - (i === n - 1 ? 260 : 1600) });
  });
  // a live combo chain with its score floater, exactly as mid-game looks
  state.combo = Math.min(n, 4); state.bestCombo = state.combo;
  state.lastFindAt = now;
  state.score = n * 100 + (state.combo - 1) * 50;
  const last = state.diffs[n - 1];
  if (last) {
    state.floaters.push({
      x: last.x, y: last.y - Math.max(last.r, 34) - 16, t: now - 300,
      text: '+' + (100 + (state.combo - 1) * 50) + '  ×' + state.combo, col: '#ffd76a',
    });
    for (let i = 0; i < 22; i++) {
      const a = i / 22 * Math.PI * 2;
      state.particles.push({
        x: last.x, y: last.y, vx: Math.cos(a) * 130, vy: Math.sin(a) * 130 - 50,
        t: now - 240, life: 900, r: 3.4, col: ['#4ade80', '#ffd76a', '#ffffff'][i % 3],
      });
    }
  }
  state.timeLeft = LEVELS[shotLevel].time - 47;
  hud(); render(now);
}
requestAnimationFrame(loop);
