// scenes.js — original procedural scene painters for Twin Tales.
// Every scene is a list of elements. An element draws itself in variant 0
// (original) or variant 1 (mutated). The game picks some elements to mutate
// on the right-hand picture; those become the differences to spot.
'use strict';

const W = 760, H = 570;

// ---------- tiny drawing helpers ----------
function rr(c, x, y, w, h, r) {
  c.beginPath();
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r);
  c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r);
  c.arcTo(x, y, x + w, y, r);
  c.closePath();
}
function circ(c, x, y, r, fill) {
  c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2);
  if (fill) { c.fillStyle = fill; c.fill(); }
}
function tri(c, x1, y1, x2, y2, x3, y3, fill) {
  c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.lineTo(x3, y3); c.closePath();
  c.fillStyle = fill; c.fill();
}
function line(c, x1, y1, x2, y2, stroke, w) {
  c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2);
  c.strokeStyle = stroke; c.lineWidth = w || 3; c.lineCap = 'round'; c.stroke();
}
function cloud(c, x, y, s, fill) {
  // shaded underside first, then the lit body — reads as volume, not a blob
  c.fillStyle = 'rgba(140,170,210,.35)';
  [[0, 7, 34], [36, 13, 26], [-36, 15, 24]].forEach(([dx, dy, r]) => {
    c.beginPath(); c.arc(x + dx * s, y + dy * s, r * s, 0, Math.PI * 2); c.fill();
  });
  c.fillStyle = fill;
  [[0, 0, 34], [36, 6, 26], [-36, 8, 24], [8, -14, 26], [-14, -8, 20]].forEach(([dx, dy, r]) => {
    c.beginPath(); c.arc(x + dx * s, y + dy * s, r * s, 0, Math.PI * 2); c.fill();
  });
  c.fillStyle = 'rgba(255,255,255,.55)';
  c.beginPath(); c.ellipse(x - 6 * s, y - 16 * s, 22 * s, 10 * s, -0.2, 0, Math.PI * 2); c.fill();
}
function bird(c, x, y, s, col) {
  c.strokeStyle = col; c.lineWidth = 3; c.lineCap = 'round';
  c.beginPath(); c.arc(x - 10 * s, y, 10 * s, Math.PI * 1.15, Math.PI * 1.95); c.stroke();
  c.beginPath(); c.arc(x + 10 * s, y, 10 * s, Math.PI * 1.05, Math.PI * 1.85); c.stroke();
}
function pine(c, x, y, s, dark, light, snow) {
  shadow(c, x, y + 3 * s, 40 * s, 8 * s, 0.15);
  c.fillStyle = '#6b4632'; c.fillRect(x - 5 * s, y - 26 * s, 10 * s, 28 * s);
  c.fillStyle = 'rgba(255,220,180,.35)'; c.fillRect(x - 5 * s, y - 26 * s, 3.5 * s, 28 * s);
  [[0, -118, 34], [0, -88, 46], [0, -52, 58]].forEach(([dx, dy, w], i) => {
    tri(c, x + dx * s - w * s, y + dy * s + 44 * s, x + dx * s + w * s, y + dy * s + 44 * s,
      x + dx * s, y + dy * s, i % 2 ? light : dark);
    // sunlit left facet + needle speckle
    tri(c, x - w * s, y + (dy + 44) * s, x, y + (dy + 44) * s, x, y + dy * s, 'rgba(255,255,255,.13)');
    tri(c, x, y + (dy + 44) * s, x + w * s, y + (dy + 44) * s, x, y + dy * s, 'rgba(0,40,20,.14)');
    if (snow) tri(c, x - w * 0.45 * s, y + (dy + 24) * s, x + w * 0.45 * s, y + (dy + 24) * s,
      x, y + dy * s, 'rgba(255,255,255,.85)');
  });
  circ(c, x, y - 120 * s, 4 * s, snow ? '#ffffff' : 'rgba(255,255,255,.35)');
}
function house(c, x, y, w, h, wall, roof, litWindows) {
  shadow(c, x + w / 2, y + 5, w * 0.58, 10, 0.16);
  c.fillStyle = wall; c.fillRect(x, y - h, w, h);
  // wall shading: lit left edge, shaded right third, base skirting
  c.fillStyle = 'rgba(255,255,255,.20)'; c.fillRect(x, y - h, 7, h);
  c.fillStyle = 'rgba(60,40,90,.13)'; c.fillRect(x + w * 0.72, y - h, w * 0.28, h);
  c.fillStyle = 'rgba(90,60,40,.28)'; c.fillRect(x, y - 9, w, 9);
  tri(c, x - 10, y - h, x + w + 10, y - h, x + w / 2, y - h - w * 0.42, roof);
  tri(c, x - 10, y - h, x + w / 2, y - h, x + w / 2, y - h - w * 0.42, 'rgba(255,255,255,.16)');
  tri(c, x + w / 2, y - h, x + w + 10, y - h, x + w / 2, y - h - w * 0.42, 'rgba(0,0,40,.16)');
  line(c, x - 10, y - h + 1, x + w + 10, y - h + 1, 'rgba(60,35,25,.45)', 4);
  circ(c, x + w / 2, y - h - w * 0.42, 4, 'rgba(255,255,255,.5)');
  c.fillStyle = '#5b3a29'; rr(c, x + w / 2 - 13, y - 52, 26, 52, 6); c.fill();
  c.strokeStyle = 'rgba(255,220,180,.4)'; c.lineWidth = 2;
  rr(c, x + w / 2 - 9, y - 47, 18, 20, 4); c.stroke();
  circ(c, x + w / 2 + 7, y - 26, 3, '#ffd76a');
  // step + tiny path stones
  c.fillStyle = 'rgba(120,110,100,.8)'; rr(c, x + w / 2 - 18, y - 3, 36, 7, 3); c.fill();
  const cols = Math.max(2, Math.round(w / 44));
  for (let i = 0; i < cols; i++) {
    for (let j = 0; j < Math.max(1, Math.round(h / 58)); j++) {
      const wx = x + 14 + i * ((w - 28) / Math.max(1, cols - 1 || 1)) - 9;
      const wy = y - h + 18 + j * 52;
      if (Math.abs(wx + 9 - (x + w / 2)) < 24 && wy > y - 70) continue;
      if (litWindows) { // warm halo spilling from lit windows
        const g = c.createRadialGradient(wx + 9, wy + 12, 2, wx + 9, wy + 12, 30);
        g.addColorStop(0, 'rgba(255,205,100,.5)'); g.addColorStop(1, 'rgba(255,205,100,0)');
        c.fillStyle = g; c.beginPath(); c.arc(wx + 9, wy + 12, 30, 0, Math.PI * 2); c.fill();
      }
      c.fillStyle = litWindows ? '#ffd76a' : '#bfe3f2';
      rr(c, wx, wy, 18, 24, 3); c.fill();
      tri(c, wx + 3, wy + 20, wx + 10, wy + 3, wx + 14, wy + 3, 'rgba(255,255,255,.32)');
      c.strokeStyle = 'rgba(90,60,40,.55)'; c.lineWidth = 2; c.stroke();
      line(c, wx + 9, wy, wx + 9, wy + 24, 'rgba(90,60,40,.55)', 2);
      // flower box under ground-floor windows
      if (wy > y - 78) {
        c.fillStyle = '#8a5a3b'; rr(c, wx - 2, wy + 25, 22, 7, 2); c.fill();
        circ(c, wx + 3, wy + 24, 3.4, '#ff7bac'); circ(c, wx + 10, wy + 22, 3.4, '#ff5964');
        circ(c, wx + 16, wy + 24, 3.4, '#ffa94d');
      }
    }
  }
}
function lamp(c, x, y, s, on, col) {
  line(c, x, y, x, y - 92 * s, '#33414f', 6 * s);
  line(c, x, y - 92 * s, x + 26 * s, y - 92 * s, '#33414f', 5 * s);
  if (on) {
    const g = c.createRadialGradient(x + 28 * s, y - 82 * s, 2, x + 28 * s, y - 82 * s, 52 * s);
    g.addColorStop(0, 'rgba(255,214,110,.75)'); g.addColorStop(1, 'rgba(255,214,110,0)');
    c.fillStyle = g; c.beginPath(); c.arc(x + 28 * s, y - 82 * s, 52 * s, 0, Math.PI * 2); c.fill();
  }
  circ(c, x + 28 * s, y - 82 * s, 11 * s, on ? (col || '#ffd76a') : '#8fa3b0');
  c.strokeStyle = '#33414f'; c.lineWidth = 3 * s;
  c.beginPath(); c.arc(x + 28 * s, y - 82 * s, 11 * s, 0, Math.PI * 2); c.stroke();
}
function flag(c, x, y, s, col, flip) {
  line(c, x, y, x, y - 74 * s, '#7a5a3d', 4 * s);
  const d = flip ? -1 : 1;
  tri(c, x, y - 74 * s, x, y - 50 * s, x + 42 * s * d, y - 62 * s, col);
}
function flower(c, x, y, s, petal) {
  line(c, x, y, x, y - 22 * s, '#3e8e4f', 3 * s);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    circ(c, x + Math.cos(a) * 8 * s, y - 26 * s + Math.sin(a) * 8 * s, 7 * s, petal);
  }
  circ(c, x, y - 26 * s, 5 * s, '#ffd76a');
}
function star(c, x, y, r, col) {
  c.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + i * Math.PI / 5, rad = i % 2 ? r * 0.45 : r;
    const px = x + Math.cos(a) * rad, py = y + Math.sin(a) * rad;
    i ? c.lineTo(px, py) : c.moveTo(px, py);
  }
  c.closePath(); c.fillStyle = col; c.fill();
}

// soft contact shadow under objects — grounds everything in the scene
function shadow(c, x, y, rx, ry, alpha) {
  c.beginPath(); c.ellipse(x, y, rx, ry || rx * 0.22, 0, 0, Math.PI * 2);
  c.fillStyle = `rgba(30,40,70,${alpha || 0.16})`; c.fill();
}
// vertical two-stop gradient fill for a rect (walls, water, ground)
function gradRect(c, x, y, w, h, top, bottom) {
  const g = c.createLinearGradient(0, y, 0, y + h);
  g.addColorStop(0, top); g.addColorStop(1, bottom);
  c.fillStyle = g; c.fillRect(x, y, w, h);
}
// scattered texture speckles (sand, grass, snow sparkle, plaza stone)
function speckle(c, seed, n, x0, y0, x1, y1, col, rMax) {
  const r = rng(seed);
  c.fillStyle = col;
  for (let i = 0; i < n; i++) {
    c.beginPath();
    c.arc(x0 + r() * (x1 - x0), y0 + r() * (y1 - y0), 0.8 + r() * (rMax || 2), 0, Math.PI * 2);
    c.fill();
  }
}
// rounded bush with highlight blobs
function bush(c, x, y, s, dark, light) {
  shadow(c, x, y + 4 * s, 34 * s, 7 * s, 0.14);
  [[-22, 0, 20], [0, -12, 26], [22, 0, 20], [-8, -22, 18], [12, -20, 16]].forEach(([dx, dy, r], i) => {
    circ(c, x + dx * s, y + dy * s, r * s, i % 2 ? light : dark);
  });
  circ(c, x - 10 * s, y - 24 * s, 5 * s, 'rgba(255,255,255,.28)');
  circ(c, x + 14 * s, y - 16 * s, 4 * s, 'rgba(255,255,255,.22)');
}
// distant layered hills/mountains silhouette
function hills(c, baseY, colFar, colNear, seed, amp) {
  const r = rng(seed);
  for (const [col, a, off] of [[colFar, amp, 0], [colNear, amp * 0.62, 26]]) {
    c.fillStyle = col; c.beginPath(); c.moveTo(0, baseY);
    let x = 0;
    while (x < W) {
      const wSeg = 110 + r() * 130;
      c.quadraticCurveTo(x + wSeg / 2, baseY - a - r() * a * 0.7 + off, x + wSeg, baseY - off * 0.4);
      x += wSeg;
    }
    c.lineTo(W, baseY); c.closePath(); c.fill();
  }
}
// gentle top-light + vignette so both twins share one photographic grade
function grade(c, warm) {
  const g = c.createRadialGradient(W / 2, H * 0.42, H * 0.36, W / 2, H * 0.55, H * 0.95);
  g.addColorStop(0, 'rgba(255,255,255,0)');
  g.addColorStop(1, warm ? 'rgba(60,30,60,.20)' : 'rgba(20,30,70,.18)');
  c.fillStyle = g; c.fillRect(0, 0, W, H);
  const t = c.createLinearGradient(0, 0, 0, H);
  t.addColorStop(0, 'rgba(255,255,255,.10)'); t.addColorStop(0.35, 'rgba(255,255,255,0)');
  c.fillStyle = t; c.fillRect(0, 0, W, H);
}

// deterministic pseudo-random for decoration that must match on both sides
function rng(seed) {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}

// ---------- Scene 1: Harbor Morning ----------
function harborScene() {
  const els = [];
  const add = (id, x, y, r, draw) => els.push({ id, x, y, r, draw });
  add('sun', 640, 92, 46, (c, v) => {
    const g = c.createRadialGradient(640, 92, 10, 640, 92, 110);
    g.addColorStop(0, 'rgba(255,225,140,.85)'); g.addColorStop(0.45, 'rgba(255,215,106,.32)');
    g.addColorStop(1, 'rgba(255,215,106,0)');
    c.fillStyle = g; c.beginPath(); c.arc(640, 92, 110, 0, Math.PI * 2); c.fill();
    c.strokeStyle = 'rgba(255,205,90,.55)'; c.lineWidth = 5; c.lineCap = 'round';
    for (let i = 0; i < 8; i++) {
      const a = i / 8 * Math.PI * 2 + 0.4, r0 = (v ? 44 : 54), r1 = r0 + 16;
      c.beginPath();
      c.moveTo(640 + Math.cos(a) * r0, 92 + Math.sin(a) * r0);
      c.lineTo(640 + Math.cos(a) * r1, 92 + Math.sin(a) * r1); c.stroke();
    }
    circ(c, 640, 92, v ? 34 : 44, '#ffd76a');
    circ(c, 626, 78, v ? 11 : 15, 'rgba(255,255,255,.55)');
  });
  add('cloud1', 150, 84, 52, (c, v) => cloud(c, v ? 205 : 150, 84, 1, 'rgba(255,255,255,.95)'));
  add('cloud2', 430, 58, 44, (c, v) => { if (!v) cloud(c, 430, 58, 0.8, 'rgba(255,255,255,.9)'); });
  add('birds', 300, 130, 40, (c, v) => {
    bird(c, 275, 128, 1, '#3d5a73'); bird(c, 322, 108, 0.8, '#3d5a73');
    if (!v) bird(c, 345, 140, 0.7, '#3d5a73');
  });
  add('lighthouse', 96, 330, 58, (c, v) => {
    c.fillStyle = '#f4f1ea';
    c.beginPath(); c.moveTo(72, 348); c.lineTo(84, 208); c.lineTo(108, 208); c.lineTo(120, 348); c.closePath(); c.fill();
    c.fillStyle = v ? '#2e7fb8' : '#e4572e';
    c.fillRect(79, 252, 34, 26); c.fillRect(75, 306, 42, 26);
    c.fillStyle = '#33414f'; c.fillRect(80, 186, 32, 24);
    circ(c, 96, 198, 8, '#ffd76a');
    tri(c, 76, 186, 116, 186, 96, 162, '#33414f');
    c.fillStyle = '#5b3a29'; rr(c, 88, 316, 16, 32, 6); c.fill();
  });
  add('houseA', 255, 352, 66, (c, v) => house(c, 200, 352, 110, 118, '#ffe3c2', v ? '#2e7fb8' : '#c94f38', false));
  add('houseB', 410, 352, 62, (c, v) => house(c, 360, 352, 100, 96, v ? '#cfe8d8' : '#ffd9d9', '#7a4a8c', false));
  add('houseC', 545, 352, 58, (c, v) => house(c, 500, 352, 92, 128, '#d9ecff', '#33658a', v));
  add('flagA', 255, 215, 34, (c, v) => flag(c, 255, 234, 0.8, v ? '#2e7fb8' : '#e4572e', v));
  add('treeA', 150, 368, 48, (c, v) => pine(c, 150, 368, v ? 0.72 : 0.95, '#2f7d4f', '#3e9e63'));
  add('treeB', 640, 368, 48, (c, v) => pine(c, 640, 368, 0.9, v ? '#7d5ba6' : '#2f7d4f', v ? '#9b7ec4' : '#3e9e63'));
  add('lampA', 330, 392, 40, (c, v) => lamp(c, 318, 392, 0.9, !v));
  add('boatA', 215, 470, 62, (c, v) => {
    shadow(c, 220, 504, 58, 9, 0.2);
    c.strokeStyle = 'rgba(255,255,255,.65)'; c.lineWidth = 3;
    c.beginPath(); c.ellipse(220, 502, 62, 10, 0, 0.15, Math.PI - 0.15); c.stroke();
    line(c, 215, 468, 215, 392, '#7a5a3d', 5);
    line(c, 215, 396, 268, 466, 'rgba(90,70,50,.55)', 2);
    line(c, 215, 396, 172, 466, 'rgba(90,70,50,.55)', 2);
    tri(c, 220, 398, 220, 462, 268, 462, v ? '#ffd76a' : '#ffffff');
    tri(c, 210, 410, 210, 462, 176, 462, '#ffe9b8');
    c.fillStyle = v ? '#2e7fb8' : '#c94f38';
    c.beginPath(); c.moveTo(168, 468); c.lineTo(272, 468); c.lineTo(252, 496); c.lineTo(188, 496); c.closePath(); c.fill();
  });
  add('boatB', 520, 492, 58, (c, v) => {
    if (v) return;
    shadow(c, 525, 520, 52, 8, 0.2);
    c.strokeStyle = 'rgba(255,255,255,.6)'; c.lineWidth = 3;
    c.beginPath(); c.ellipse(525, 518, 56, 9, 0, 0.15, Math.PI - 0.15); c.stroke();
    line(c, 520, 490, 520, 424, '#7a5a3d', 5);
    line(c, 520, 428, 566, 488, 'rgba(90,70,50,.55)', 2);
    tri(c, 525, 430, 525, 484, 566, 484, '#ffffff');
    c.fillStyle = '#33658a';
    c.beginPath(); c.moveTo(478, 490); c.lineTo(572, 490); c.lineTo(554, 514); c.lineTo(496, 514); c.closePath(); c.fill();
  });
  add('buoy', 660, 478, 34, (c, v) => {
    circ(c, 660, 478, 17, v ? '#3e9e63' : '#e4572e');
    c.fillStyle = '#fff'; c.fillRect(643, 472, 34, 9);
    line(c, 660, 461, 660, 446, '#33414f', 4); circ(c, 660, 442, 6, '#ffd76a');
  });
  add('cat', 452, 402, 30, (c, v) => {
    if (v) return;
    c.fillStyle = '#3a3a44';
    c.beginPath(); c.ellipse(452, 404, 22, 13, 0, 0, Math.PI * 2); c.fill();
    circ(c, 472, 394, 11, '#3a3a44');
    tri(c, 464, 388, 468, 376, 472, 388, '#3a3a44');
    tri(c, 474, 388, 480, 377, 482, 389, '#3a3a44');
    c.strokeStyle = '#3a3a44'; c.lineWidth = 5; c.lineCap = 'round';
    c.beginPath(); c.arc(428, 398, 13, Math.PI * 0.9, Math.PI * 1.9); c.stroke();
    circ(c, 476, 393, 2, '#ffd76a');
  });
  add('flowers', 90, 430, 40, (c, v) => {
    flower(c, 70, 436, 1, '#ff7bac'); flower(c, 96, 442, 0.9, v ? '#2e7fb8' : '#ff7bac');
    flower(c, 118, 434, 1, '#ffa94d');
  });
  add('sign', 700, 392, 38, (c, v) => {
    line(c, 700, 420, 700, 356, '#7a5a3d', 6);
    c.fillStyle = '#a9744f'; rr(c, 664, 348, 74, 30, 6); c.fill();
    c.fillStyle = '#fff'; c.font = 'bold 17px system-ui'; c.textAlign = 'center';
    c.fillText(v ? 'CAFE' : 'FISH', 701, 370);
  });
  add('kite', 520, 120, 40, (c, v) => {
    const col = v ? '#35a7ff' : '#ff5964';
    tri(c, 520, 84, 552, 120, 520, 156, col);
    tri(c, 520, 84, 488, 120, 520, 156, v ? '#6bf178' : '#ffd76a');
    line(c, 520, 84, 520, 156, 'rgba(255,255,255,.7)', 2);
    c.strokeStyle = 'rgba(70,90,120,.6)'; c.lineWidth = 2;
    c.beginPath(); c.moveTo(520, 156); c.quadraticCurveTo(500, 196, 528, 232); c.stroke();
    tri(c, 508, 184, 524, 190, 510, 198, '#ff9f1c');
    tri(c, 516, 212, 532, 218, 518, 226, '#35a7ff');
  });
  add('barrels', 612, 408, 36, (c, v) => {
    [[592, 408], [628, 408]].forEach(([x, y], i) => {
      if (v && i === 1) return;
      c.fillStyle = '#a9744f'; rr(c, x - 17, y - 34, 34, 36, 7); c.fill();
      c.fillStyle = 'rgba(255,255,255,.16)'; c.fillRect(x - 17, y - 34, 9, 36);
      line(c, x - 17, y - 24, x + 17, y - 24, '#6b4632', 4);
      line(c, x - 17, y - 8, x + 17, y - 8, '#6b4632', 4);
    });
    if (!v) { circ(c, 610, 366, 9, '#ffd76a'); circ(c, 610, 366, 4, '#ff9f1c'); }
  });
  add('gull', 46, 404, 28, (c, v) => {
    c.fillStyle = '#ffffff';
    c.beginPath(); c.ellipse(46, 402, 19, 12, -0.15, 0, Math.PI * 2); c.fill();
    circ(c, 62, 392, 9, '#ffffff');
    tri(c, 69, 392, 84, 396, 69, 399, '#ff9f1c');
    circ(c, 64, 390, 2.2, '#222');
    c.fillStyle = v ? '#ffd76a' : '#c9d6e2';
    c.beginPath(); c.ellipse(42, 400, 13, 7, -0.35, 0, Math.PI * 2); c.fill();
    line(c, 42, 413, 42, 424, '#ff9f1c', 3); line(c, 52, 413, 52, 424, '#ff9f1c', 3);
  });
  return {
    name: 'Harbor Morning', sub: 'Level 1 · warm-up',
    sky: ['#aee3ff', '#e8f7ff'], groundY: 352, ground: '#f2d8a7', waterY: 428,
    paintBase(c) {
      const r = rng(11);
      hills(c, 356, 'rgba(120,180,215,.55)', 'rgba(90,160,140,.5)', 7, 120);
      // sun glitter path on the horizon side
      gradRect(c, 0, 352, W, 76, '#f6dfae', '#eccd8f');
      speckle(c, 13, 130, 0, 356, W, 424, 'rgba(190,150,90,.35)', 1.8);
      // cobbled promenade
      c.fillStyle = 'rgba(170,140,105,.5)';
      for (let x = 6; x < W; x += 34) { rr(c, x, 398, 26, 9, 4); c.fill(); }
      bush(c, 168, 396, 0.62, '#2f7d4f', '#46a86a');
      bush(c, 486, 398, 0.55, '#2f7d4f', '#46a86a');
      bush(c, 618, 396, 0.6, '#35855a', '#4db377');
      // water with depth gradient + sparkle
      const wg = c.createLinearGradient(0, 428, 0, H);
      wg.addColorStop(0, '#a5ddf2'); wg.addColorStop(0.45, '#7cc6e6'); wg.addColorStop(1, '#4f9fd0');
      c.fillStyle = wg;
      c.beginPath(); c.moveTo(0, 428);
      for (let x = 0; x <= W; x += 38) c.quadraticCurveTo(x + 19, 420 + r() * 8, x + 38, 428);
      c.lineTo(W, H); c.lineTo(0, H); c.closePath(); c.fill();
      // golden reflection column under the sun
      const rg = c.createLinearGradient(560, 428, 720, 428);
      rg.addColorStop(0, 'rgba(255,215,106,0)'); rg.addColorStop(0.5, 'rgba(255,215,106,.4)');
      rg.addColorStop(1, 'rgba(255,215,106,0)');
      c.fillStyle = rg; c.fillRect(560, 428, 160, H - 428);
      c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = 3; c.lineCap = 'round';
      for (let i = 0; i < 26; i++) {
        const x = r() * W, y = 444 + r() * 112, len = 16 + r() * 26;
        c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + len / 2, y - 6, x + len, y); c.stroke();
      }
      speckle(c, 17, 60, 0, 434, W, H, 'rgba(255,255,255,.5)', 1.6);
      // wooden dock edge with posts
      c.fillStyle = '#b08a5e'; c.fillRect(0, 414, W, 16);
      c.fillStyle = 'rgba(90,60,35,.5)';
      for (let x = 0; x < W; x += 46) c.fillRect(x, 414, 3, 16);
      c.fillStyle = '#8a6a44';
      for (let x = 22; x < W; x += 92) { rr(c, x, 408, 10, 30, 3); c.fill(); }
    },
    elements: els,
  };
}

// ---------- Scene 2: Forest Camp ----------
function forestScene() {
  const els = [];
  const add = (id, x, y, r, draw) => els.push({ id, x, y, r, draw });
  add('moon', 668, 84, 42, (c, v) => {
    circ(c, 668, 84, 36, '#f7ead0');
    if (v) circ(c, 686, 74, 30, '#1d3557');
    circ(c, 656, 76, 6, 'rgba(200,180,150,.6)'); circ(c, 678, 96, 4, 'rgba(200,180,150,.6)');
  });
  add('stars', 200, 90, 90, (c, v) => {
    const pts = [[70, 60], [140, 110], [210, 52], [300, 88], [380, 46], [455, 100], [540, 60], [250, 140], [480, 150]];
    pts.forEach(([x, y], i) => { if (!(v && i % 2 === 0)) star(c, x, y, i % 3 ? 6 : 9, '#ffe9a8'); });
  });
  add('owl', 128, 208, 36, (c, v) => {
    line(c, 60, 238, 200, 228, '#5b3a29', 9);
    c.fillStyle = v ? '#7a4a8c' : '#a9744f';
    c.beginPath(); c.ellipse(128, 204, 24, 30, 0, 0, Math.PI * 2); c.fill();
    circ(c, 118, 192, 10, '#fff'); circ(c, 138, 192, 10, '#fff');
    circ(c, 118, 192, 4.5, '#222'); circ(c, 138, 192, 4.5, '#222');
    tri(c, 122, 202, 134, 202, 128, 210, '#ffa94d');
    tri(c, 108, 180, 116, 166, 122, 180, v ? '#7a4a8c' : '#a9744f');
    tri(c, 136, 180, 144, 166, 150, 180, v ? '#7a4a8c' : '#a9744f');
  });
  add('tentA', 300, 440, 84, (c, v) => {
    tri(c, 205, 452, 395, 452, 300, 318, v ? '#2e7fb8' : '#e4572e');
    tri(c, 258, 452, 342, 452, 300, 368, '#8a3b26');
    tri(c, 282, 452, 318, 452, 300, 392, '#5b2a1a');
    line(c, 300, 318, 300, 292, '#7a5a3d', 4);
    tri(c, 300, 292, 300, 308, 330, 300, '#ffd76a');
  });
  add('tentB', 585, 448, 70, (c, v) => {
    tri(c, 505, 456, 665, 456, 585, 348, v ? '#e4572e' : '#3e9e63');
    tri(c, 548, 456, 622, 456, 585, 388, '#245c3a');
    if (!v) { circ(c, 585, 430, 9, '#ffd76a'); }
  });
  add('fire', 448, 478, 48, (c, v) => {
    c.fillStyle = '#8d99ae';
    [[-38, 14], [-14, 20], [12, 20], [36, 14]].forEach(([dx, dy]) => circ(c, 448 + dx, 478 + dy, 11, '#8d99ae'));
    line(c, 420, 492, 476, 478, '#6b4632', 9); line(c, 420, 478, 476, 492, '#7a5238', 9);
    if (!v) {
      const g = c.createRadialGradient(448, 462, 4, 448, 462, 66);
      g.addColorStop(0, 'rgba(255,180,80,.8)'); g.addColorStop(1, 'rgba(255,180,80,0)');
      c.fillStyle = g; c.beginPath(); c.arc(448, 462, 66, 0, Math.PI * 2); c.fill();
      tri(c, 428, 484, 468, 484, 448, 420, '#ff8c42');
      tri(c, 438, 484, 458, 484, 448, 442, '#ffd76a');
    } else {
      c.strokeStyle = 'rgba(200,210,220,.7)'; c.lineWidth = 4;
      c.beginPath(); c.moveTo(448, 470); c.quadraticCurveTo(436, 440, 452, 414); c.stroke();
    }
  });
  add('mug', 512, 512, 26, (c, v) => {
    c.fillStyle = v ? '#2e7fb8' : '#e4572e'; rr(c, 496, 494, 30, 32, 5); c.fill();
    c.strokeStyle = v ? '#2e7fb8' : '#e4572e'; c.lineWidth = 5;
    c.beginPath(); c.arc(532, 510, 10, -1.2, 1.2); c.stroke();
    c.fillStyle = '#fff'; c.font = 'bold 15px system-ui'; c.textAlign = 'center';
    c.fillText(v ? '★' : '♥', 511, 517);
  });
  add('backpack', 168, 492, 40, (c, v) => {
    c.fillStyle = v ? '#e4572e' : '#33658a'; rr(c, 140, 448, 56, 72, 16); c.fill();
    c.fillStyle = v ? '#c94f38' : '#2a5470'; rr(c, 152, 484, 32, 28, 8); c.fill();
    c.strokeStyle = '#ffd76a'; c.lineWidth = 5;
    c.beginPath(); c.arc(168, 448, 16, Math.PI, 0); c.stroke();
    circ(c, 168, 466, 7, '#ffd76a');
  });
  add('mushrooms', 96, 522, 42, (c, v) => {
    [[76, 522, 1], [106, 530, 0.8], [128, 520, 0.65]].forEach(([x, y, s], i) => {
      c.fillStyle = '#f4ead8'; c.fillRect(x - 5 * s, y - 18 * s, 10 * s, 18 * s);
      c.beginPath(); c.arc(x, y - 18 * s, 17 * s, Math.PI, 0); c.closePath();
      c.fillStyle = v && i === 0 ? '#2e7fb8' : '#d64550'; c.fill();
      circ(c, x - 7 * s, y - 26 * s, 3.4 * s, '#fff'); circ(c, x + 6 * s, y - 30 * s, 2.6 * s, '#fff');
    });
  });
  add('lantern', 660, 330, 40, (c, v) => lamp(c, 632, 402, 1, !v, '#ffb35c'));
  add('pineL', 52, 420, 56, (c, v) => pine(c, 52, 452, v ? 1.5 : 1.25, '#1f5c40', '#2f7d4f'));
  add('pineR', 716, 430, 54, (c, v) => { if (!v) pine(c, 716, 456, 1.15, '#1f5c40', '#2f7d4f'); });
  add('fox', 360, 528, 38, (c, v) => {
    if (v) return;
    c.fillStyle = '#e07b39';
    c.beginPath(); c.ellipse(356, 530, 30, 16, 0, 0, Math.PI * 2); c.fill();
    circ(c, 386, 518, 15, '#e07b39');
    tri(c, 376, 508, 380, 492, 386, 506, '#e07b39');
    tri(c, 390, 506, 398, 493, 400, 508, '#e07b39');
    tri(c, 392, 524, 404, 522, 392, 532, '#fff');
    c.beginPath(); c.ellipse(322, 524, 20, 10, -0.5, 0, Math.PI * 2); c.fillStyle = '#e07b39'; c.fill();
    circ(c, 308, 516, 8, '#fff'); circ(c, 390, 516, 2.6, '#222');
  });
  add('signpost', 238, 352, 36, (c, v) => {
    line(c, 238, 392, 238, 318, '#7a5a3d', 7);
    c.fillStyle = '#a9744f'; rr(c, 196, 312, 86, 26, 6); c.fill();
    c.fillStyle = '#fff'; c.font = 'bold 15px system-ui'; c.textAlign = 'center';
    c.fillText(v ? 'LAKE →' : '← LAKE', 239, 330);
  });
  add('fireflies', 520, 300, 70, (c, v) => {
    const pts = [[478, 282], [520, 318], [562, 276], [505, 252], [590, 322]];
    pts.forEach(([x, y], i) => {
      if (v && i > 1) return;
      circ(c, x, y, 10, 'rgba(255,233,168,.35)'); circ(c, x, y, 3.6, '#ffe9a8');
    });
  });
  add('stump', 640, 512, 38, (c, v) => {
    shadow(c, 640, 536, 40, 8, 0.2);
    c.fillStyle = '#8a5a3b'; rr(c, 608, 492, 64, 42, 8); c.fill();
    c.fillStyle = '#d9b98c'; c.beginPath(); c.ellipse(640, 494, 32, 11, 0, 0, Math.PI * 2); c.fill();
    c.strokeStyle = '#b08a5e'; c.lineWidth = 2.5;
    c.beginPath(); c.ellipse(640, 494, 20, 7, 0, 0, Math.PI * 2); c.stroke();
    c.beginPath(); c.ellipse(640, 494, 10, 3.6, 0, 0, Math.PI * 2); c.stroke();
    if (!v) { // axe stuck in the stump
      line(c, 646, 490, 676, 448, '#a9744f', 7);
      tri(c, 640, 492, 662, 478, 648, 502, '#b9c6d4');
    }
  });
  add('berryBush', 262, 512, 42, (c, v) => {
    bush(c, 262, 514, 0.95, '#1f5c40', '#2f7d4f');
    const pts = [[238, 500], [258, 486], [282, 498], [248, 516], [274, 514], [262, 502]];
    pts.forEach(([x, y], i) => { if (!(v && i % 2)) circ(c, x, y, 5, v ? '#35a7ff' : '#ff5964'); });
  });
  add('kettle', 398, 520, 28, (c, v) => {
    shadow(c, 398, 540, 26, 6, 0.2);
    c.fillStyle = v ? '#c77dff' : '#8d99ae';
    c.beginPath(); c.ellipse(398, 520, 21, 18, 0, 0, Math.PI * 2); c.fill();
    c.fillStyle = 'rgba(255,255,255,.35)';
    c.beginPath(); c.ellipse(390, 512, 8, 11, -0.4, 0, Math.PI * 2); c.fill();
    tri(c, 416, 514, 434, 504, 418, 526, v ? '#c77dff' : '#8d99ae');
    c.strokeStyle = '#5b6b7d'; c.lineWidth = 4;
    c.beginPath(); c.arc(398, 506, 13, Math.PI, 0); c.stroke();
    circ(c, 398, 502, 4, '#33414f');
  });
  return {
    name: 'Forest Camp', sub: 'Level 2 · dusk falls', warm: true,
    sky: ['#1d3557', '#3a5a80'], groundY: 452, ground: '#2c5f46',
    paintBase(c) {
      const r = rng(23);
      hills(c, 458, 'rgba(38,70,110,.75)', 'rgba(28,66,58,.85)', 29, 190);
      // drifting mist bands between tree layers
      for (const [y, a] of [[330, 0.13], [398, 0.17]]) {
        const g = c.createLinearGradient(0, y - 26, 0, y + 26);
        g.addColorStop(0, 'rgba(200,220,245,0)');
        g.addColorStop(0.5, `rgba(200,220,245,${a})`);
        g.addColorStop(1, 'rgba(200,220,245,0)');
        c.fillStyle = g; c.fillRect(0, y - 26, W, 52);
      }
      c.fillStyle = '#26503c';
      for (let i = 0; i < 9; i++) pine(c, 30 + i * 88 + r() * 30, 462, 0.85 + r() * 0.5, '#1a4630', '#21543a');
      gradRect(c, 0, 452, W, H - 452, '#3a7a55', '#26503c');
      // worn dirt path through camp
      c.fillStyle = 'rgba(190,155,105,.4)';
      c.beginPath(); c.moveTo(300, H); c.quadraticCurveTo(400, 500, 448, 492);
      c.quadraticCurveTo(520, 500, 610, H); c.closePath(); c.fill();
      speckle(c, 31, 90, 0, 456, W, H, 'rgba(20,60,40,.35)', 2);
      speckle(c, 33, 50, 0, 456, W, H, 'rgba(150,220,170,.3)', 1.6);
      c.strokeStyle = '#4c9a68'; c.lineWidth = 3;
      for (let i = 0; i < 56; i++) {
        const x = r() * W, y = 468 + r() * 92;
        line(c, x, y, x - 3, y - 11, '#4c9a68', 3); line(c, x + 6, y, x + 9, y - 9, '#4c9a68', 3);
      }
      bush(c, 120, 462, 0.7, '#1f5c40', '#2f7d4f');
      bush(c, 700, 466, 0.65, '#1f5c40', '#2f7d4f');
      // scattered stones
      for (let i = 0; i < 8; i++) {
        const x = r() * W, y = 478 + r() * 76;
        c.fillStyle = 'rgba(160,175,190,.75)';
        c.beginPath(); c.ellipse(x, y, 9 + r() * 9, 5 + r() * 4, 0, 0, Math.PI * 2); c.fill();
      }
    },
    elements: els,
  };
}

// ---------- Scene 3: Night Market ----------
function marketScene() {
  const els = [];
  const add = (id, x, y, r, draw) => els.push({ id, x, y, r, draw });
  function stall(c, x, y, w, awnA, awnB, goods) {
    shadow(c, x + w / 2, y + 6, w * 0.58, 11, 0.3);
    // warm interior glow behind the goods
    const g = c.createRadialGradient(x + w / 2, y - 84, 8, x + w / 2, y - 84, w * 0.72);
    g.addColorStop(0, 'rgba(255,205,120,.42)'); g.addColorStop(1, 'rgba(255,205,120,0)');
    c.fillStyle = g; c.fillRect(x - 16, y - 150, w + 32, 156);
    c.fillStyle = '#6b4632'; c.fillRect(x, y - 96, 8, 96); c.fillRect(x + w - 8, y - 96, 8, 96);
    gradRect(c, x - 6, y - 58, w + 12, 58, '#96683f', '#74492a');
    c.fillStyle = 'rgba(255,255,255,.14)'; c.fillRect(x - 6, y - 58, w + 12, 5);
    c.fillStyle = '#a9744f'; c.fillRect(x - 6, y - 66, w + 12, 12);
    // plank seams on the counter front
    c.fillStyle = 'rgba(60,35,20,.35)';
    for (let px = x + 14; px < x + w; px += 28) c.fillRect(px, y - 54, 3, 50);
    for (let i = 0; i < 6; i++) {
      c.fillStyle = i % 2 ? awnB : awnA;
      c.beginPath();
      c.moveTo(x - 14 + i * ((w + 28) / 6), y - 96);
      c.lineTo(x - 14 + (i + 1) * ((w + 28) / 6), y - 96);
      c.lineTo(x + 6 + (i + 1) * ((w - 12) / 6), y - 138);
      c.lineTo(x + 6 + i * ((w - 12) / 6), y - 138);
      c.closePath(); c.fill();
    }
    // scalloped awning hem + bulb string along the front edge
    for (let i = 0; i < 9; i++) {
      const bx = x - 8 + i * ((w + 16) / 8);
      c.beginPath(); c.arc(bx, y - 94, 11, 0, Math.PI); c.fillStyle = i % 2 ? awnB : awnA; c.fill();
      circ(c, bx, y - 82, 7, 'rgba(255,220,150,.30)');
      circ(c, bx, y - 82, 3.2, '#ffe9a8');
    }
    goods(c, x, y, w);
  }
  add('lanterns', 380, 92, 120, (c, v) => {
    c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = 2.5;
    c.beginPath(); c.moveTo(0, 60); c.quadraticCurveTo(380, 130, W, 60); c.stroke();
    const cols = ['#ff5964', '#ffd76a', '#6bf178', '#35a7ff', '#ff9f1c', '#c77dff', '#ff5964', '#ffd76a'];
    for (let i = 0; i < 8; i++) {
      if (v && i === 3) continue;
      const t = (i + 0.5) / 8, x = t * W, y = 60 + Math.sin(t * Math.PI) * 44;
      line(c, x, y, x, y + 14, 'rgba(255,255,255,.5)', 2);
      c.beginPath(); c.ellipse(x, y + 32, 17, 20, 0, 0, Math.PI * 2);
      c.fillStyle = cols[i]; c.fill();
      circ(c, x, y + 32, 26, 'rgba(255,220,150,.18)');
      line(c, x, y + 52, x, y + 64, '#ffd76a', 3);
    }
  });
  add('stallFruit', 150, 452, 92, (c, v) => stall(c, 62, 452, 176, v ? '#35a7ff' : '#ff5964', '#ffffff', (cc, x, y, w) => {
    const cols = ['#ff8c42', '#ffd76a', '#d64550', '#6bf178'];
    for (let row = 0; row < 2; row++) for (let i = 0; i < 7; i++)
      circ(cc, x + 22 + i * 22, y - 78 + row * 20 - (i % 2) * 4, 10, cols[(i + row) % 4]);
  }));
  add('stallToy', 392, 452, 92, (c, v) => stall(c, 304, 452, 176, '#6bf178', '#ffffff', (cc, x, y) => {
    // teddy bears on the counter
    [0, 1, 2].forEach(i => {
      if (v && i === 1) return;
      const bx = x + 40 + i * 52, by = y - 84;
      circ(cc, bx - 13, by - 20, 8, '#b07d4f'); circ(cc, bx + 13, by - 20, 8, '#b07d4f');
      circ(cc, bx, by - 12, 16, '#c98f5f');
      cc.beginPath(); cc.ellipse(bx, by + 14, 15, 17, 0, 0, Math.PI * 2); cc.fillStyle = '#c98f5f'; cc.fill();
      circ(cc, bx - 5, by - 14, 2.4, '#222'); circ(cc, bx + 5, by - 14, 2.4, '#222');
      cc.beginPath(); cc.ellipse(bx, by - 6, 6, 4.5, 0, 0, Math.PI * 2); cc.fillStyle = '#f4ead8'; cc.fill();
    });
  }));
  add('stallCake', 626, 452, 92, (c, v) => stall(c, 538, 452, 176, '#c77dff', '#ffffff', (cc, x, y) => {
    [0, 1, 2].forEach(i => {
      const bx = x + 36 + i * 54;
      cc.fillStyle = ['#ff9fb2', '#a0e7e5', '#fbe7c6'][i]; rr(cc, bx - 20, y - 92, 40, 26, 5); cc.fill();
      cc.fillStyle = '#ffffff'; rr(cc, bx - 20, y - 92, 40, 9, 4); cc.fill();
      circ(cc, bx, y - 98, 6, v && i === 0 ? '#35a7ff' : '#d64550');
    });
  }));
  add('signNoodle', 150, 262, 44, (c, v) => {
    c.fillStyle = '#22223b'; rr(c, 84, 238, 132, 46, 10); c.fill();
    c.strokeStyle = v ? '#35a7ff' : '#ff5964'; c.lineWidth = 3; rr(c, 84, 238, 132, 46, 10); c.stroke();
    c.fillStyle = v ? '#35a7ff' : '#ffb3ba'; c.font = 'bold 24px system-ui'; c.textAlign = 'center';
    c.fillText(v ? 'SUSHI' : 'RAMEN', 150, 270);
  });
  add('signTea', 626, 262, 44, (c, v) => {
    c.fillStyle = '#22223b'; rr(c, 562, 238, 128, 46, 10); c.fill();
    c.strokeStyle = '#ffd76a'; c.lineWidth = 3; rr(c, 562, 238, 128, 46, 10); c.stroke();
    c.fillStyle = '#ffe9a8'; c.font = 'bold 24px system-ui'; c.textAlign = 'center';
    c.fillText(v ? 'TEA 50' : 'TEA 30', 626, 270);
  });
  add('catRoof', 392, 262, 40, (c, v) => {
    if (v) return;
    c.fillStyle = '#f2f2f2';
    c.beginPath(); c.ellipse(392, 272, 26, 15, 0, 0, Math.PI * 2); c.fill();
    circ(c, 416, 260, 13, '#f2f2f2');
    tri(c, 407, 252, 411, 238, 416, 252, '#f2f2f2');
    tri(c, 419, 252, 426, 239, 428, 253, '#f2f2f2');
    circ(c, 420, 259, 2.4, '#222');
    c.strokeStyle = '#f2f2f2'; c.lineWidth = 6; c.lineCap = 'round';
    c.beginPath(); c.arc(364, 264, 14, Math.PI * 0.8, Math.PI * 1.9); c.stroke();
  });
  add('balloons', 700, 360, 44, (c, v) => {
    const cols = v ? ['#35a7ff', '#35a7ff', '#ffd76a'] : ['#ff5964', '#ffd76a', '#6bf178'];
    cols.forEach((col, i) => {
      const x = 676 + i * 26, y = 322 - (i % 2) * 22;
      c.beginPath(); c.ellipse(x, y, 17, 21, 0, 0, Math.PI * 2); c.fillStyle = col; c.fill();
      c.strokeStyle = 'rgba(255,255,255,.6)'; c.lineWidth = 2;
      c.beginPath(); c.moveTo(x, y + 21); c.quadraticCurveTo(x - 6, y + 48, 700, 408); c.stroke();
    });
  });
  add('scooter', 110, 522, 52, (c, v) => {
    circ(c, 74, 532, 17, '#222'); circ(c, 74, 532, 7, '#8d99ae');
    circ(c, 150, 532, 17, '#222'); circ(c, 150, 532, 7, '#8d99ae');
    c.strokeStyle = v ? '#35a7ff' : '#ff5964'; c.lineWidth = 10; c.lineCap = 'round';
    c.beginPath(); c.moveTo(74, 532); c.quadraticCurveTo(104, 500, 132, 506); c.stroke();
    c.beginPath(); c.moveTo(150, 532); c.quadraticCurveTo(146, 494, 138, 478); c.stroke();
    line(c, 124, 476, 152, 476, '#222', 7);
    c.fillStyle = '#222'; rr(c, 88, 488, 44, 12, 6); c.fill();
    circ(c, 142, 490, 7, '#ffd76a');
  });
  add('crates', 330, 522, 48, (c, v) => {
    [[292, 500], [340, 500], [316, 462]].forEach(([x, y], i) => {
      if (v && i === 2) return;
      c.fillStyle = '#a9744f'; c.fillRect(x, y, 46, 38);
      c.strokeStyle = '#7a5238'; c.lineWidth = 3; c.strokeRect(x, y, 46, 38);
      line(c, x, y, x + 46, y + 38, '#7a5238', 3); line(c, x + 46, y, x, y + 38, '#7a5238', 3);
    });
  });
  add('plant', 478, 522, 36, (c, v) => {
    c.fillStyle = '#c94f38';
    c.beginPath(); c.moveTo(458, 500); c.lineTo(498, 500); c.lineTo(490, 540); c.lineTo(466, 540); c.closePath(); c.fill();
    for (let i = 0; i < (v ? 3 : 6); i++) {
      const a = -Math.PI / 2 + (i - 2.5) * 0.42;
      c.strokeStyle = '#3e9e63'; c.lineWidth = 6; c.lineCap = 'round';
      c.beginPath(); c.moveTo(478, 502);
      c.quadraticCurveTo(478 + Math.cos(a) * 26, 502 + Math.sin(a) * 30,
        478 + Math.cos(a) * 40, 502 + Math.sin(a) * 46); c.stroke();
    }
  });
  add('moonM', 84, 84, 36, (c, v) => {
    circ(c, 84, 84, 30, '#f7ead0');
    circ(c, v ? 72 : 100, 76, 26, '#191938');
  });
  add('starsM', 560, 70, 80, (c, v) => {
    [[470, 52], [540, 84], [610, 44], [680, 96], [505, 120]].forEach(([x, y], i) => {
      if (!(v && i === 2)) star(c, x, y, 7, '#ffe9a8');
    });
  });
  add('dog', 560, 524, 40, (c, v) => {
    shadow(c, 560, 544, 40, 7, 0.25);
    c.fillStyle = '#e8c39a';
    c.beginPath(); c.ellipse(556, 522, 32, 18, 0, 0, Math.PI * 2); c.fill();
    circ(c, 588, 508, 16, '#e8c39a');
    c.beginPath(); c.ellipse(580, 496, 7, 13, 0.5, 0, Math.PI * 2); c.fillStyle = '#b07d4f'; c.fill();
    circ(c, 592, 505, 3, '#222'); circ(c, 602, 512, 4, '#222');
    c.fillStyle = v ? '#35a7ff' : '#ff5964'; c.fillRect(574, 518, 22, 8);
    circ(c, 585, 530, 4.5, '#ffd76a');
    c.strokeStyle = '#e8c39a'; c.lineWidth = 7; c.lineCap = 'round';
    c.beginPath(); c.moveTo(526, 514); c.quadraticCurveTo(506, 498, 512, 484); c.stroke();
    line(c, 540, 536, 538, 550, '#e8c39a', 8); line(c, 572, 536, 574, 550, '#e8c39a', 8);
    if (!v) circ(c, 548, 516, 8, '#b07d4f');
  });
  add('fanSign', 392, 146, 42, (c, v) => {
    for (let i = 0; i < 7; i++) {
      const a = Math.PI + i / 6 * Math.PI;
      tri(c, 392, 166, 392 + Math.cos(a) * 52, 166 + Math.sin(a) * 52,
        392 + Math.cos(a + 0.5) * 52, 166 + Math.sin(a + 0.5) * 52,
        i % 2 ? (v ? '#35a7ff' : '#ffd76a') : '#ff5964');
    }
    circ(c, 392, 166, 10, '#8a5a3b');
    c.fillStyle = '#fff'; c.font = 'bold 15px system-ui'; c.textAlign = 'center';
    c.fillText(v ? 'SALE' : 'OPEN', 392, 192);
  });
  add('priceTags', 238, 392, 36, (c, v) => {
    line(c, 196, 360, 282, 360, 'rgba(255,255,255,.55)', 2.5);
    [['$3', 212], ['$5', 240], [v ? '$9' : '$4', 268]].forEach(([t, x], i) => {
      c.fillStyle = ['#ffd76a', '#6bf178', '#ff9fb2'][i];
      rr(c, x - 15, 362, 30, 22, 4); c.fill();
      c.fillStyle = '#33304d'; c.font = 'bold 13px system-ui'; c.textAlign = 'center';
      c.fillText(t, x, 378);
    });
  });
  return {
    name: 'Night Market', sub: 'Level 3 · neon & noodles', warm: true,
    sky: ['#191938', '#3b2d5c'], groundY: 452, ground: '#4a3b63',
    paintBase(c) {
      const r = rng(37);
      c.fillStyle = '#241f42';
      for (let i = 0; i < 7; i++) {
        const bw = 90 + r() * 60, bh = 130 + r() * 110, x = i * 112 - 10;
        c.fillRect(x, 452 - bh, bw, bh);
        for (let wy = 452 - bh + 16; wy < 436; wy += 30)
          for (let wx = x + 12; wx < x + bw - 14; wx += 26)
            if (r() > 0.45) { c.fillStyle = 'rgba(255,215,106,.75)'; c.fillRect(wx, wy, 12, 16); c.fillStyle = '#241f42'; }
      }
      gradRect(c, 0, 452, W, H - 452, '#57456f', '#3c2f52');
      c.strokeStyle = 'rgba(255,255,255,.14)'; c.lineWidth = 3;
      for (let x = -40; x < W; x += 76) { c.beginPath(); c.moveTo(x, H); c.lineTo(x + 90, 452); c.stroke(); }
      for (let y = 478; y < H; y += 30) line(c, 0, y, W, y, 'rgba(255,255,255,.08)', 2.5);
      // wet-plaza neon reflections under the stalls
      for (const [x, col] of [[150, '255,89,100'], [392, '107,241,120'], [626, '199,125,255']]) {
        const g = c.createRadialGradient(x, 478, 6, x, 478, 130);
        g.addColorStop(0, `rgba(${col},.30)`); g.addColorStop(1, `rgba(${col},0)`);
        c.fillStyle = g;
        c.beginPath(); c.ellipse(x, 492, 130, 42, 0, 0, Math.PI * 2); c.fill();
      }
      // second, higher string of festoon bulbs
      c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 2;
      c.beginPath(); c.moveTo(0, 168); c.quadraticCurveTo(380, 216, W, 168); c.stroke();
      const bulbCols = ['#ffd76a', '#ff9fb2', '#a0e7e5', '#ffe9a8'];
      for (let i = 0; i < 13; i++) {
        const t = (i + 0.5) / 13, x = t * W, y = 168 + Math.sin(t * Math.PI) * 34;
        circ(c, x, y + 9, 11, 'rgba(255,220,150,.20)');
        circ(c, x, y + 9, 4.6, bulbCols[i % 4]);
      }
      speckle(c, 41, 46, 0, 458, W, H, 'rgba(255,220,170,.28)', 1.7);
    },
    elements: els,
  };
}

// ---------- Scene 4: Snow Village ----------
function snowScene() {
  const els = [];
  const add = (id, x, y, r, draw) => els.push({ id, x, y, r, draw });
  add('sunS', 110, 88, 42, (c, v) => { circ(c, 110, 88, v ? 26 : 36, '#fff3c4'); circ(c, 110, 88, 48, 'rgba(255,243,196,.3)'); });
  add('cloudS', 430, 76, 52, (c, v) => cloud(c, 430, v ? 108 : 76, 1, 'rgba(255,255,255,.95)'));
  add('houseS1', 210, 400, 72, (c, v) => {
    house(c, 148, 400, 124, 122, '#ffe3c2', '#8a4b3a', true);
    c.fillStyle = '#fff';
    tri(c, 138, 278, 282, 278, 210, 226, 'rgba(255,255,255,.92)');
    c.fillStyle = '#7a7a85'; c.fillRect(238, 232, 20, 40);
    if (!v) {
      c.fillStyle = 'rgba(255,255,255,.8)';
      circ(c, 252, 214, 10, 'rgba(255,255,255,.8)'); circ(c, 264, 192, 14, 'rgba(255,255,255,.65)');
      circ(c, 282, 166, 18, 'rgba(255,255,255,.5)');
    }
  });
  add('houseS2', 520, 400, 68, (c, v) => {
    house(c, 462, 400, 116, 104, v ? '#d9ecff' : '#f6d7b8', '#5b4a8c', !v);
    tri(c, 458, 292, 582, 292, 520, 250, 'rgba(255,255,255,.55)');
  });
  add('snowman', 660, 452, 52, (c, v) => {
    circ(c, 660, 478, 40, '#ffffff'); circ(c, 660, 414, 28, '#ffffff'); circ(c, 660, 366, 20, '#ffffff');
    circ(c, 653, 362, 3, '#222'); circ(c, 667, 362, 3, '#222');
    tri(c, 660, 368, 660, 374, v ? 636 : 684, 371, '#ff8c42');
    c.fillStyle = v ? '#35a7ff' : '#d64550'; c.fillRect(640, 382, 40, 10);
    c.fillRect(668, 390, 12, 30);
    circ(c, 660, 408, 3.6, '#222'); circ(c, 660, 426, 3.6, '#222');
    if (!v) circ(c, 660, 444, 3.6, '#222');
    line(c, 634, 414, 602, 392, '#7a5238', 5); line(c, 686, 414, 718, 398, '#7a5238', 5);
    c.fillStyle = '#22223b'; c.fillRect(642, 340, 36, 8); c.fillRect(648, 314, 24, 28);
  });
  add('pineS1', 84, 452, 54, (c, v) => pine(c, 84, 452, 1.2, '#2f6d4f', '#3e8e63', true));
  add('pineS2', 356, 452, 50, (c, v) => { if (!v) pine(c, 356, 452, 1.0, '#2f6d4f', '#3e8e63', true); });
  add('pineS3', 726, 452, 48, (c, v) => pine(c, 726, 452, v ? 0.8 : 1.05, '#2f6d4f', '#3e8e63', true));
  add('sled', 300, 516, 54, (c, v) => {
    c.strokeStyle = '#8a5a3b'; c.lineWidth = 6; c.lineCap = 'round';
    c.beginPath(); c.moveTo(248, 532); c.lineTo(348, 532); c.quadraticCurveTo(366, 532, 364, 514); c.stroke();
    line(c, 262, 532, 262, 514, '#8a5a3b', 5); line(c, 330, 532, 330, 514, '#8a5a3b', 5);
    c.fillStyle = v ? '#35a7ff' : '#d64550'; rr(c, 252, 500, 104, 15, 7); c.fill();
    if (!v) { c.fillStyle = '#ffd76a'; rr(c, 284, 470, 40, 32, 6); c.fill();
      line(c, 304, 470, 304, 502, '#d64550', 5); line(c, 284, 486, 324, 486, '#d64550', 5); }
  });
  add('lampS', 430, 452, 42, (c, v) => lamp(c, 404, 452, 1, !v));
  add('reindeer', 540, 510, 48, (c, v) => {
    if (v) return;
    c.fillStyle = '#a9744f';
    c.beginPath(); c.ellipse(536, 508, 38, 22, 0, 0, Math.PI * 2); c.fill();
    line(c, 566, 494, 584, 464, '#a9744f', 15);
    circ(c, 590, 458, 16, '#a9744f');
    circ(c, 604, 462, 6, '#d64550'); circ(c, 592, 454, 3, '#222');
    c.strokeStyle = '#7a5238'; c.lineWidth = 4; c.lineCap = 'round';
    [[584, 444, 570, 420], [596, 442, 600, 416]].forEach(([x1, y1, x2, y2]) => {
      c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke();
      c.beginPath(); c.moveTo((x1 + x2) / 2, (y1 + y2) / 2); c.lineTo((x1 + x2) / 2 - 12, (y1 + y2) / 2 - 10); c.stroke();
    });
    line(c, 512, 524, 508, 550, '#a9744f', 8); line(c, 556, 524, 560, 550, '#a9744f', 8);
    c.fillStyle = '#d64550'; c.fillRect(568, 472, 20, 9);
    circ(c, 578, 486, 5, '#ffd76a');
  });
  add('wreath', 210, 352, 30, (c, v) => {
    c.strokeStyle = '#2f7d4f'; c.lineWidth = 11;
    c.beginPath(); c.arc(210, 352, 19, 0, Math.PI * 2); c.stroke();
    const cols = v ? ['#35a7ff', '#ffd76a'] : ['#d64550', '#ffd76a'];
    for (let i = 0; i < 8; i++) {
      const a = i / 8 * Math.PI * 2;
      circ(c, 210 + Math.cos(a) * 19, 352 + Math.sin(a) * 19, 4, cols[i % 2]);
    }
    tri(c, 210, 378, 196, 392, 210, 388, '#d64550'); tri(c, 210, 378, 224, 392, 210, 388, '#d64550');
  });
  add('birdsS', 600, 130, 42, (c, v) => {
    bird(c, 575, 128, 1, '#5b7a99'); bird(c, 622, 106, 0.85, '#5b7a99');
    if (v) bird(c, 648, 140, 0.75, '#5b7a99');
  });
  add('footprints', 150, 520, 60, (c, v) => {
    c.fillStyle = 'rgba(170,200,225,.8)';
    const n = v ? 3 : 6;
    for (let i = 0; i < n; i++) {
      c.beginPath();
      c.ellipse(108 + i * 26, 512 + (i % 2) * 16, 9, 5.5, 0.5, 0, Math.PI * 2); c.fill();
    }
  });
  add('giftPile', 640, 532, 44, (c, v) => {
    [[606, 506, '#d64550'], [648, 506, '#35a7ff'], [627, 472, '#3e9e63']].forEach(([x, y, col], i) => {
      if (v && i === 2) return;
      c.fillStyle = col; rr(c, x, y, 38, 32, 4); c.fill();
      line(c, x + 19, y, x + 19, y + 32, '#ffd76a', 5);
      line(c, x, y + 16, x + 38, y + 16, '#ffd76a', 5);
    });
  });
  add('icicles', 520, 300, 52, (c, v) => {
    const lens = v ? [26, 14, 30, 16, 24] : [26, 40, 30, 16, 24];
    lens.forEach((len, i) => {
      const x = 478 + i * 21;
      tri(c, x - 6, 298, x + 6, 298, x, 298 + len, 'rgba(205,235,255,.92)');
      line(c, x - 2, 300, x - 1, 298 + len * 0.7, 'rgba(255,255,255,.8)', 2);
    });
  });
  add('snowballs', 96, 528, 40, (c, v) => {
    shadow(c, 96, 546, 44, 8, 0.14);
    circ(c, 74, 530, 17, '#ffffff'); circ(c, 108, 534, 14, '#ffffff');
    if (!v) circ(c, 92, 508, 13, '#ffffff');
    circ(c, 68, 524, 5, 'rgba(190,215,240,.8)');
    circ(c, 103, 528, 4, 'rgba(190,215,240,.8)');
  });
  add('windowCat', 520, 352, 30, (c, v) => {
    if (v) return;
    c.fillStyle = '#3a3a44';
    c.beginPath(); c.ellipse(520, 360, 15, 10, 0, 0, Math.PI * 2); c.fill();
    circ(c, 532, 350, 8.5, '#3a3a44');
    tri(c, 526, 345, 529, 336, 533, 345, '#3a3a44');
    tri(c, 534, 345, 539, 337, 540, 346, '#3a3a44');
    circ(c, 535, 349, 1.8, '#ffd76a');
    c.strokeStyle = '#3a3a44'; c.lineWidth = 4; c.lineCap = 'round';
    c.beginPath(); c.arc(503, 356, 9, Math.PI * 0.9, Math.PI * 1.9); c.stroke();
  });
  add('skis', 392, 500, 40, (c, v) => {
    const col = v ? '#35a7ff' : '#d64550';
    line(c, 372, 548, 398, 452, col, 8);
    line(c, 394, 548, 420, 452, col, 8);
    line(c, 398, 452, 406, 440, col, 8);
    line(c, 420, 452, 428, 440, col, 8);
    line(c, 384, 500, 406, 500, '#33414f', 5);
    line(c, 406, 500, 428, 500, '#33414f', 5);
    if (!v) { circ(c, 385, 476, 5, '#ffd76a'); circ(c, 407, 476, 5, '#ffd76a'); }
  });
  return {
    name: 'Snow Village', sub: 'Level 4 · final flurry',
    sky: ['#bfe0f5', '#eef7ff'], groundY: 452, ground: '#ffffff',
    paintBase(c) {
      hills(c, 456, 'rgba(170,205,235,.8)', 'rgba(200,226,248,.9)', 59, 210);
      // snow caps catching light on the far ridge
      const r0 = rng(61);
      c.fillStyle = 'rgba(255,255,255,.85)';
      for (let i = 0; i < 7; i++) {
        const x = 40 + i * 108 + r0() * 30, y = 268 + r0() * 60;
        tri(c, x - 26, y + 26, x + 26, y + 26, x, y, 'rgba(255,255,255,.85)');
      }
      const sg = c.createLinearGradient(0, 420, 0, H);
      sg.addColorStop(0, '#eef7ff'); sg.addColorStop(1, '#d3e7f8');
      c.fillStyle = sg;
      c.beginPath(); c.moveTo(0, 452);
      c.quadraticCurveTo(190, 408, 380, 446); c.quadraticCurveTo(570, 484, W, 438);
      c.lineTo(W, H); c.lineTo(0, H); c.closePath(); c.fill();
      // frozen pond with skate sheen
      const pg = c.createRadialGradient(210, 522, 8, 210, 522, 120);
      pg.addColorStop(0, 'rgba(190,230,250,.95)'); pg.addColorStop(1, 'rgba(160,210,240,.55)');
      c.fillStyle = pg;
      c.beginPath(); c.ellipse(210, 526, 118, 30, 0, 0, Math.PI * 2); c.fill();
      c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = 2.5;
      c.beginPath(); c.ellipse(210, 526, 84, 19, 0, 0.3, Math.PI * 1.25); c.stroke();
      c.beginPath(); c.ellipse(226, 530, 52, 12, 0, Math.PI * 0.9, Math.PI * 1.9); c.stroke();
      const r = rng(53);
      c.fillStyle = 'rgba(255,255,255,.9)';
      for (let i = 0; i < 90; i++) circ(c, r() * W, r() * 430, 2 + r() * 2.6, 'rgba(255,255,255,.9)');
      c.fillStyle = 'rgba(190,215,240,.55)';
      for (let i = 0; i < 12; i++) {
        c.beginPath(); c.ellipse(r() * W, 478 + r() * 78, 42 + r() * 40, 9, 0, 0, Math.PI * 2); c.fill();
      }
      speckle(c, 67, 80, 0, 452, W, H, 'rgba(255,255,255,.95)', 1.8);
      bush(c, 452, 446, 0.55, '#2f6d4f', '#ffffff');
      bush(c, 120, 450, 0.5, '#2f6d4f', '#ffffff');
    },
    elements: els,
  };
}

const SCENES = [harborScene, forestScene, marketScene, snowScene];
// differences per level, time budget seconds, hints
const LEVELS = [
  { diffs: 5, time: 150, hints: 3 },
  { diffs: 7, time: 180, hints: 3 },
  { diffs: 9, time: 210, hints: 2 },
  { diffs: 11, time: 240, hints: 2 },
];
