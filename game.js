"use strict";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const W = canvas.width;
const H = canvas.height;
const TAU = Math.PI * 2;
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const lerp = (a, b, t) => a + (b - a) * t;

const COLORS = {
  navy: "#071827", deep: "#06111c", ocean: "#0b3a57", cyan: "#66d9ef",
  gold: "#f6c85f", amber: "#f9a826", red: "#ff6b6b", green: "#71e6b1",
  white: "#f5f1dc"
};

const state = {
  screen: "menu", level: 1, score: 0, lives: 3, time: 90, paused: false,
  muted: false, music: true, pitch: 440, selectedNode: null, particles: [],
  keys: {}, pointer: { x: 0, y: 0, down: false }, hitCooldown: 0,
  adjustments: 0, elapsed: 0, won: false, lost: false, noise: 0
};

const progress = loadProgress();

function loadProgress() {
  try {
    const saved = JSON.parse(localStorage.getItem("marimbaSextantProgress"));
    if (saved && Array.isArray(saved.scores) && saved.scores.length === 5) return saved;
  } catch (_) {
  }
  return { unlocked: 1, scores: [0, 0, 0, 0, 0], completed: [] };
}

function saveProgress() {
  localStorage.setItem("marimbaSextantProgress", JSON.stringify(progress));
}

const LEVELS = [
  {
    name: "First Resonance", subtitle: "Learn the sextant",
    par: 90, lives: 3, adjustments: 999,
    player: { x: 145, y: 520 },
    nodes: [
      { x: 310, y: 430, pitch: 440, target: 0.15, angle: 0.15, radius: 34, label: "A" },
      { x: 590, y: 300, pitch: 480, target: 1.72, angle: 1.72, radius: 34, label: "B" }
    ],
    goal: { x: 930, y: 190, r: 48 },
    shoals: [], dampeners: [], sentries: [],
    lane: [[145,520],[310,430],[590,300],[930,190]],
    tutorial: "Move with WASD. Click a node, press Q/E to tune, then drag or click to rotate its mirror."
  },
  {
    name: "Shifting Shoals", subtitle: "Cross the moving reef",
    par: 75, lives: 3, adjustments: 20,
    player: { x: 120, y: 560 },
    nodes: [
      { x: 300, y: 470, pitch: 420, target: 0.35, angle: 0.35, radius: 32, label: "A" },
      { x: 520, y: 350, pitch: 470, target: 1.0, angle: 1.0, radius: 32, label: "B" },
      { x: 780, y: 250, pitch: 520, target: 2.5, angle: 2.5, radius: 32, label: "C" }
    ],
    goal: { x: 1040, y: 160, r: 44 },
    shoals: [
      { x: 430, y: 540, r: 28, ax: 430, ay: 540, sx: 0, sy: 80, speed: 1.2 },
      { x: 700, y: 420, r: 32, ax: 700, ay: 420, sx: 80, sy: 35, speed: 1.0 }
    ],
    dampeners: [], sentries: [],
    lane: [[120,560],[300,470],[520,350],[780,250],[1040,160]],
    tutorial: "Tune every mirror and avoid the moving shoals. A collision costs one life."
  },
  {
    name: "Harmonic Navigation", subtitle: "Complete the three-node route",
    par: 80, lives: 3, adjustments: 14,
    player: { x: 120, y: 540 },
    nodes: [
      { x: 250, y: 420, pitch: 400, target: 5.2, angle: 5.2, radius: 31, label: "A" },
      { x: 470, y: 530, pitch: 450, target: 0.8, angle: 0.8, radius: 31, label: "B" },
      { x: 690, y: 290, pitch: 500, target: 4.1, angle: 4.1, radius: 31, label: "C" },
      { x: 910, y: 380, pitch: 550, target: 2.1, angle: 2.1, radius: 31, label: "D" }
    ],
    goal: { x: 1080, y: 210, r: 44 },
    shoals: [
      { x: 360, y: 320, r: 26, ax: 360, ay: 320, sx: 55, sy: 100, speed: 1.5 },
      { x: 600, y: 470, r: 30, ax: 600, ay: 470, sx: 100, sy: 25, speed: 1.2 },
      { x: 820, y: 500, r: 27, ax: 820, ay: 500, sx: 45, sy: 100, speed: 1.7 }
    ],
    dampeners: [], sentries: [],
    lane: [[120,540],[250,420],[470,530],[690,290],[910,380],[1080,210]],
    tutorial: "A limited adjustment budget is active. Use pitch combinations and mirror angles to complete all nodes."
  },
  {
    name: "Silent Sentinels", subtitle: "Navigate under the watch",
    par: 70, lives: 3, adjustments: 16,
    player: { x: 120, y: 560 },
    nodes: [
      { x: 270, y: 430, pitch: 420, target: 5.7, angle: 5.7, radius: 32, label: "A" },
      { x: 520, y: 300, pitch: 460, target: 1.6, angle: 1.6, radius: 32, label: "B" },
      { x: 760, y: 470, pitch: 510, target: 3.5, angle: 3.5, radius: 32, label: "C" },
      { x: 990, y: 270, pitch: 560, target: 5.0, angle: 5.0, radius: 32, label: "D" }
    ],
    goal: { x: 1120, y: 180, r: 44 },
    shoals: [
      { x: 410, y: 520, r: 27, ax: 410, ay: 520, sx: 70, sy: 40, speed: 1.4 },
      { x: 870, y: 330, r: 31, ax: 870, ay: 330, sx: 55, sy: 95, speed: 1.6 }
    ],
    dampeners: [
      { x: 620, y: 190, r: 34, period: 5, offset: 0 },
      { x: 950, y: 490, r: 34, period: 6, offset: 2 }
    ],
    sentries: [
      { x: 650, y: 430, y1: 430, y2: 600, speed: 58, phase: 0, wake: 0, angle: 0 }
    ],
    lane: [[120,560],[270,430],[520,300],[760,470],[990,270],[1120,180]],
    tutorial: "Wait for dampener windows. Loud or incorrect pitch adjustments wake patrolling sentries."
  },
  {
    name: "Marimba Master", subtitle: "Chart the master sea lane",
    par: 65, lives: 2, adjustments: 12,
    player: { x: 100, y: 575 },
    nodes: [
      { x: 220, y: 430, pitch: 410, target: 5.8, angle: 5.8, radius: 30, label: "A" },
      { x: 390, y: 540, pitch: 450, target: 0.5, angle: 0.5, radius: 30, label: "B" },
      { x: 560, y: 320, pitch: 490, target: 2.9, angle: 2.9, radius: 30, label: "C" },
      { x: 730, y: 500, pitch: 530, target: 4.4, angle: 4.4, radius: 30, label: "D" },
      { x: 900, y: 250, pitch: 570, target: 1.7, angle: 1.7, radius: 30, label: "E" },
      { x: 1080, y: 380, pitch: 610, target: 3.4, angle: 3.4, radius: 30, label: "F" }
    ],
    goal: { x: 1160, y: 150, r: 44 },
    shoals: [
      { x: 310, y: 300, r: 27, ax: 310, ay: 300, sx: 75, sy: 130, speed: 2.0 },
      { x: 500, y: 500, r: 29, ax: 500, ay: 500, sx: 120, sy: 45, speed: 1.8 },
      { x: 820, y: 390, r: 32, ax: 820, ay: 390, sx: 90, sy: 120, speed: 2.2 },
      { x: 1020, y: 530, r: 28, ax: 1020, ay: 530, sx: 65, sy: 100, speed: 2.4 }
    ],
    dampeners: [
      { x: 430, y: 210, r: 34, period: 4, offset: 0 },
      { x: 680, y: 340, r: 34, period: 5, offset: 1.5 },
      { x: 990, y: 180, r: 34, period: 4.5, offset: 2.5 }
    ],
    sentries: [
      { x: 570, y: 430, y1: 290, y2: 610, speed: 78, phase: 0, wake: 0, angle: 0 },
      { x: 920, y: 520, y1: 350, y2: 620, speed: 92, phase: 1.8, wake: 0, angle: 0 }
    ],
    lane: [[100,575],[220,430],[390,540],[560,320],[730,500],[900,250],[1080,380],[1160,150]],
    tutorial: "Master the complete system: limited adjustments, fast shoals, timed dampeners and awakened sentries."
  }
];

let level = null;
let audioCtx = null;

function initAudio() {
  if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  if (audioCtx.state === "suspended") audioCtx.resume();
  if (!window.__marimbaAmbience) {
    window.__marimbaAmbience = setInterval(() => {
      if (state.screen === "play" && !state.paused && state.music && !state.muted) {
        tone([220, 261, 293, 329][Math.floor(state.elapsed) % 4], 0.42, 0.018, "sine");
      }
    }, 1800);
  }
}

function tone(frequency, duration = 0.12, volume = 0.08, type = "sine") {
  if (state.muted || !audioCtx) return;
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.type = type;
  osc.frequency.value = frequency;
  gain.gain.setValueAtTime(volume, audioCtx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + duration);
  osc.connect(gain).connect(audioCtx.destination);
  osc.start();
  osc.stop(audioCtx.currentTime + duration);
}

function resizePointer(e) {
  const rect = canvas.getBoundingClientRect();
  state.pointer.x = (e.clientX - rect.left) * (W / rect.width);
  state.pointer.y = (e.clientY - rect.top) * (H / rect.height);
}

canvas.addEventListener("mousemove", resizePointer);
canvas.addEventListener("mousedown", e => {
  resizePointer(e);
  state.pointer.down = true;
  initAudio();
  handleClick();
});
canvas.addEventListener("mouseup", () => { state.pointer.down = false; });
canvas.addEventListener("wheel", e => {
  if (state.screen === "play") {
    e.preventDefault();
    adjustPitch(e.deltaY < 0 ? 20 : -20);
  }
}, { passive: false });
canvas.addEventListener("touchstart", e => {
  e.preventDefault();
  const touch = e.changedTouches[0];
  resizePointer(touch);
  state.pointer.down = true;
  initAudio();
  handleClick();
}, { passive: false });

window.addEventListener("keydown", e => {
  const k = e.key.toLowerCase();
  state.keys[k] = true;
  if ([" ", "arrowup", "arrowdown", "arrowleft", "arrowright"].includes(k)) e.preventDefault();
  if (k === "p") togglePause();
  if (k === "r" && state.screen === "play") startLevel(state.level);
  if (k === "escape") {
    if (state.screen === "play") state.screen = "menu";
    else if (state.screen === "level") state.screen = "menu";
  }
  if (state.screen === "play") {
    if (k === "q" || k === "e") adjustPitch(k === "q" ? -20 : 20);
    if (k === " ") interact();
  }
});

window.addEventListener("keyup", e => { state.keys[e.key.toLowerCase()] = false; });

function startLevel(number) {
  state.level = number;
  state.screen = "play";
  state.paused = false;
  state.won = false;
  state.lost = false;
  state.score = 0;
  state.elapsed = 0;
  state.adjustments = 0;
  state.hitCooldown = 0;
  state.noise = 0;
  state.selectedNode = null;
  state.pitch = 440;
  level = structuredClone(LEVELS[number - 1]);
  const pitchTargets = [
    [440, 520],
    [440, 500, 560],
    [420, 470, 520, 570],
    [440, 490, 530, 580],
    [430, 480, 520, 570, 610, 640]
  ];
  level.nodes.forEach((node, i) => { node.targetPitch = pitchTargets[number - 1][i]; });
  level.time = level.par;
  state.lives = level.lives;
  level.player = { ...level.player };
  initAudio();
  tone(330, 0.16);
  tone(440, 0.16);
}

function togglePause() {
  if (state.screen !== "play" || state.won || state.lost) return;
  state.paused = !state.paused;
  tone(state.paused ? 220 : 440, 0.08);
}

function adjustPitch(delta) {
  if (state.adjustments >= level.adjustments && level.adjustments < 999) {
    flashText("Adjustment limit reached", "#ff6b6b");
    return;
  }
  state.pitch = clamp(state.pitch + delta, 380, 640);
  state.adjustments++;
  state.noise = clamp(state.noise + 0.5, 0, 2);
  if (state.selectedNode) {
    state.selectedNode.pitch = state.pitch;
  }
  tone(state.pitch, 0.10, 0.07, "triangle");
  flashText(`${Math.round(state.pitch)} Hz`, COLORS.gold);
}

function interact() {
  if (!level) return;
  for (const node of level.nodes) {
    if (dist(level.player, node) < node.radius + 48) {
      state.selectedNode = node;
      state.pitch = node.pitch;
      tone(node.pitch, 0.18);
      return;
    }
  }
}

function handleClick() {
  const p = state.pointer;
  if (state.screen === "menu") {
    if (pointInBox(p, 470, 285, 340, 58)) startLevel(1);
    if (pointInBox(p, 470, 355, 340, 58)) state.screen = "instructions";
    if (pointInBox(p, 470, 425, 340, 58)) state.screen = "level";
    if (pointInBox(p, 470, 495, 340, 58)) state.muted = !state.muted;
  } else if (state.screen === "instructions") {
    if (pointInBox(p, 470, 640, 340, 54)) state.screen = "menu";
  } else if (state.screen === "level") {
    if (pointInBox(p, 470, 640, 340, 54)) state.screen = "menu";
    for (let i = 0; i < 5; i++) {
      const x = 300 + (i % 3) * 340;
      const y = 260 + Math.floor(i / 3) * 150;
      if (i + 1 <= progress.unlocked && pointInBox(p, x, y, 220, 96)) startLevel(i + 1);
    }
  } else if (state.screen === "play") {
    if (state.paused) {
      if (pointInBox(p, 470, 390, 340, 54)) state.paused = false;
      if (pointInBox(p, 470, 454, 340, 54)) startLevel(state.level);
      if (pointInBox(p, 470, 518, 340, 54)) state.screen = "menu";
      return;
    }
    if (state.won) {
      if (pointInBox(p, 410, 520, 210, 54)) {
        state.level < 5 ? startLevel(state.level + 1) : state.screen = "menu";
      }
      if (pointInBox(p, 660, 520, 210, 54)) state.screen = "menu";
      return;
    }
    if (state.lost) {
      if (pointInBox(p, 470, 500, 340, 54)) startLevel(state.level);
      if (pointInBox(p, 470, 564, 340, 54)) state.screen = "menu";
      return;
    }
    for (const node of level.nodes) {
      if (dist(p, node) < node.radius + 12) {
        state.selectedNode = node;
        state.pitch = node.pitch;
        tone(node.pitch, 0.12);
        return;
      }
    }
  }
}

function pointInBox(p, x, y, w, h) {
  return p.x >= x && p.x <= x + w && p.y >= y && p.y <= y + h;
}

canvas.addEventListener("dblclick", e => {
  resizePointer(e);
  if (state.screen === "play" && state.selectedNode) {
    state.selectedNode.angle = (state.selectedNode.angle + Math.PI / 8) % TAU;
  }
});

function update(dt) {
  if (state.screen !== "play" || state.paused || state.won || state.lost) return;
  state.elapsed += dt;
  level.time -= dt;
  state.hitCooldown = Math.max(0, state.hitCooldown - dt);
  state.noise = Math.max(0, state.noise - dt * 0.35);

  for (const dampener of level.dampeners) {
    if (dampenerActive(dampener) && dist(level.player, dampener) < dampener.r + 24) {
      state.noise = Math.max(0, state.noise - dt * 1.8);
    }
  }

  const speed = 190;
  let dx = 0, dy = 0;
  if (state.keys.arrowleft || state.keys.a) dx--;
  if (state.keys.arrowright || state.keys.d) dx++;
  if (state.keys.arrowup || state.keys.w) dy--;
  if (state.keys.arrowdown || state.keys.s) dy++;
  if (dx && dy) { dx *= .707; dy *= .707; }
  level.player.x = clamp(level.player.x + dx * speed * dt, 40, W - 40);
  level.player.y = clamp(level.player.y + dy * speed * dt, 100, H - 50);

  for (const shoal of level.shoals) {
    shoal.x = shoal.ax + Math.sin(state.elapsed * shoal.speed) * shoal.sx;
    shoal.y = shoal.ay + Math.cos(state.elapsed * shoal.speed) * shoal.sy;
    if (state.hitCooldown <= 0 && dist(level.player, shoal) < 40 + shoal.r) {
      loseLife("Shoal collision");
      for (let i = 0; i < 12; i++) {
        state.particles.push({ x: shoal.x, y: shoal.y, vx: (Math.random() - .5) * 180, vy: (Math.random() - .5) * 180, life: 1, color: COLORS.red });
      }
      state.hitCooldown = 1.5;
    }
  }

  for (const sentry of level.sentries) {
    sentry.y = sentry.y1 + (Math.sin(state.elapsed * sentry.speed / 100 + sentry.phase) + 1) * .5 * (sentry.y2 - sentry.y1);
    sentry.angle = state.elapsed * 1.4 + sentry.phase;
    if (dist(level.player, sentry) < 95 && state.noise > 0.35) sentry.wake = clamp(sentry.wake + dt * 1.8, 0, 1);
    else sentry.wake = Math.max(0, sentry.wake - dt * .35);
    if (sentry.wake >= 1) loseLife("Sentry awakened");
  }

  if (level.time <= 0) loseLife("The charting window closed");

  if (state.selectedNode) {
    const angleToPointer = Math.atan2(state.pointer.y - state.selectedNode.y, state.pointer.x - state.selectedNode.x);
    if (state.pointer.down) {
      state.selectedNode.angle = angleToPointer;
    }
  }

  const aligned = networkAligned();
  if (aligned) {
    state.score += dt * 20;
    if (state.level === 3) state.score += dt * 5;
    if (dist(level.player, level.goal) < level.goal.r + 24) winLevel();
  }
}

function networkAligned() {
  if (!level) return false;
  if (state.adjustments > level.adjustments && level.adjustments < 999) return false;
  return level.nodes.every(node =>
    Math.abs(node.pitch - node.targetPitch) < 25
  ) && level.nodes.every(node =>
    Math.abs(normalizeAngle(node.angle - node.target)) < 0.23
  );
}

function normalizeAngle(a) {
  while (a > Math.PI) a -= TAU;
  while (a < -Math.PI) a += TAU;
  return a;
}

function loseLife(reason) {
  if (state.hitCooldown > 0 || state.won || state.lost) return;
  state.lives--;
  state.hitCooldown = 2;
  tone(110, 0.35, 0.12, "sawtooth");
  flashText(reason, COLORS.red);
  level.player.x = LEVELS[state.level - 1].player.x;
  level.player.y = LEVELS[state.level - 1].player.y;
  if (state.lives <= 0) state.lost = true;
}

function winLevel() {
  if (state.won) return;
  state.won = true;
  const timeBonus = Math.ceil(Math.max(0, level.time) * 10);
  const lifeBonus = state.lives * 500;
  const accuracyBonus = level.adjustments < 999 ? Math.max(0, level.adjustments - state.adjustments) * 100 : 500;
  state.score += timeBonus + lifeBonus + accuracyBonus;
  progress.completed = [...new Set([...progress.completed, state.level])];
  progress.unlocked = Math.max(progress.unlocked, Math.min(5, state.level + 1));
  progress.scores[state.level - 1] = Math.max(progress.scores[state.level - 1], Math.floor(state.score));
  saveProgress();
  for (let i = 0; i < 30; i++) {
    state.particles.push({ x: level.goal.x, y: level.goal.y, vx: (Math.random() - .5) * 240, vy: (Math.random() - .5) * 240, life: 1.5, color: i % 2 ? COLORS.gold : COLORS.cyan });
  }
  tone(523, .18, .08); setTimeout(() => tone(659, .18, .08), 120); setTimeout(() => tone(784, .35, .08), 240);
}

function flashText(text, color) {
  state.particles.push({ text, color, x: 640, y: 125, vx: 0, vy: -18, life: 1.4, flash: true });
}

function draw() {
  ctx.clearRect(0, 0, W, H);
  if (state.screen === "menu") drawMenu();
  else if (state.screen === "instructions") drawInstructions();
  else if (state.screen === "level") drawLevelSelect();
  else if (state.screen === "play") drawGame();
}

function roundRect(x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function text(str, x, y, size = 24, color = COLORS.white, align = "center") {
  ctx.save();
  ctx.fillStyle = color;
  ctx.font = `700 ${size}px Segoe UI, Arial`;
  ctx.textAlign = align;
  ctx.textBaseline = "middle";
  ctx.fillText(str, x, y);
  ctx.restore();
}

function button(x, y, w, h, label, accent = COLORS.gold) {
  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,.35)";
  ctx.shadowBlur = 12;
  ctx.fillStyle = "rgba(8, 32, 50, .94)";
  roundRect(x, y, w, h, 12);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = accent;
  ctx.globalAlpha = .75;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.globalAlpha = 1;
  text(label, x + w / 2, y + h / 2, 21, accent);
  ctx.restore();
}

function drawBackdrop() {
  const grad = ctx.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, "#123f5c");
  grad.addColorStop(.55, "#0b2e46");
  grad.addColorStop(.56, "#092236");
  grad.addColorStop(1, "#061722");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  ctx.fillStyle = "rgba(255,255,255,.06)";
  for (let i = 0; i < 12; i++) {
    ctx.beginPath();
    ctx.arc(900 + i * 42, 70 + (i % 3) * 18, 120, 0, TAU);
    ctx.fill();
  }
  ctx.strokeStyle = "rgba(102,217,239,.12)";
  ctx.lineWidth = 2;
  for (let y = 170; y < 620; y += 58) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(320, y - 18, 620, y + 18, 1280, y - 4);
    ctx.stroke();
  }

  ctx.fillStyle = "rgba(246,200,95,.08)";
  ctx.beginPath();
  ctx.moveTo(0, 620);
  ctx.quadraticCurveTo(640, 540, 1280, 620);
  ctx.lineTo(1280, 720);
  ctx.lineTo(0, 720);
  ctx.fill();
}

function drawMenu() {
  drawBackdrop();
  ctx.save();
  ctx.translate(640, 155);
  ctx.rotate(-.015);
  ctx.fillStyle = "rgba(246,200,95,.12)";
  ctx.beginPath();
  ctx.arc(0, 0, 95, 0, TAU);
  ctx.fill();
  ctx.restore();
  text("G1561", 640, 92, 28, COLORS.cyan);
  text("MARIMBA SEXTANT", 640, 150, 58, COLORS.gold);
  text("Chart the sea lane by sound", 640, 205, 21, "rgba(245,241,220,.75)");
  button(470, 285, 340, 58, "PLAY");
  button(470, 355, 340, 58, "INSTRUCTIONS");
  button(470, 425, 340, 58, "LEVEL SELECTION");
  button(470, 495, 340, 58, state.muted ? "SOUND: OFF" : "SOUND: ON");
  text(`Best progress: ${progress.unlocked}/5 levels`, 640, 592, 18, "rgba(245,241,220,.6)");
}

function drawInstructions() {
  drawBackdrop();
  text("CHARTING MANUAL", 640, 95, 42, COLORS.gold);
  const lines = [
    "WASD / Arrow Keys - Move the mallet",
    "Q / E - Lower or raise pitch",
    "Mouse - Click nodes and drag to rotate mirrors",
    "Space - Interact with a nearby node",
    "P - Pause  |  R - Restart  |  Escape - Menu",
    "Align every pitch and mirror, then reach the glowing goal.",
    "Avoid shoals. In later levels, wait for dampener windows.",
    "A sentry wakes if it hears your noisy adjustments."
  ];
  lines.forEach((line, i) => text(line, 640, 175 + i * 54, i < 5 ? 22 : 20, i < 5 ? COLORS.white : COLORS.cyan));
  button(470, 640, 340, 54, "BACK TO MENU");
}

function drawLevelSelect() {
  drawBackdrop();
  text("SELECT LEVEL", 640, 90, 42, COLORS.gold);
  for (let i = 0; i < 5; i++) {
    const x = 300 + (i % 3) * 340;
    const y = 260 + Math.floor(i / 3) * 150;
    const unlocked = i + 1 <= progress.unlocked;
    ctx.save();
    ctx.globalAlpha = unlocked ? 1 : .38;
    roundRect(x, y, 220, 96, 14);
    ctx.fillStyle = unlocked ? "rgba(8,32,50,.94)" : "rgba(20,25,30,.92)";
    ctx.fill();
    ctx.strokeStyle = unlocked ? COLORS.gold : "#60727a";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
    text(unlocked ? `0${i + 1}` : "LOCK", x + 110, y + 27, 17, unlocked ? COLORS.cyan : "#90a0a5");
    text(LEVELS[i].name, x + 110, y + 58, 18, unlocked ? COLORS.white : "#90a0a5");
    if (progress.scores[i]) text(`${progress.scores[i]} pts`, x + 110, y + 82, 14, COLORS.gold);
  }
  button(470, 640, 340, 54, "BACK TO MENU");
}

function drawGame() {
  drawBackdrop();
  drawLane();
  drawDampeners();
  drawShoals();
  drawSentries();
  drawNodes();
  drawGoal();
  drawPlayer();
  drawBeam();
  drawParticles();
  drawHUD();
  if (state.paused) drawPause();
  if (state.won) drawWin();
  if (state.lost) drawLoss();
  if (state.level === 1 && state.elapsed < 8) drawFirstResonanceCallout();
  if (state.level === 4 && state.elapsed < 8) drawSentinelCallout();
  if (state.level === 5 && state.elapsed < 8) drawMasterCallout();
}

function drawMasterCallout() {
  ctx.save();
  ctx.fillStyle = "rgba(4,16,25,.86)";
  roundRect(390, 620, 500, 48, 12);
  ctx.fill();
  text("Master route: align all six nodes without waking the sentries.", 640, 644, 15, COLORS.gold);
  ctx.restore();
}

function drawSentinelCallout() {
  ctx.save();
  ctx.fillStyle = "rgba(4,16,25,.86)";
  roundRect(390, 620, 500, 48, 12);
  ctx.fill();
  text("Stay quiet near dampeners. Watch the sentry patrol cones.", 640, 644, 15, COLORS.cyan);
  ctx.restore();
}

function drawFirstResonanceCallout() {
  ctx.save();
  ctx.fillStyle = "rgba(4,16,25,.82)";
  roundRect(390, 620, 500, 48, 12);
  ctx.fill();
  ctx.strokeStyle = "rgba(246,200,95,.55)";
  ctx.stroke();
  text("Tune B to 520 Hz, then align its mirror with the goal.", 640, 644, 16, COLORS.gold);
  ctx.restore();
}

function drawLane() {
  ctx.save();
  ctx.setLineDash([10, 14]);
  ctx.strokeStyle = "rgba(245,241,220,.14)";
  ctx.lineWidth = 3;
  ctx.beginPath();
  level.lane.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]));
  ctx.stroke();
  ctx.restore();
}

function drawNodes() {
  for (const node of level.nodes) {
    const selected = state.selectedNode === node;
    ctx.save();
    ctx.translate(node.x, node.y);
    ctx.shadowColor = selected ? COLORS.cyan : "rgba(246,200,95,.5)";
    ctx.shadowBlur = selected ? 28 : 14;
    ctx.fillStyle = "#173f55";
    ctx.beginPath();
    ctx.arc(0, 0, node.radius, 0, TAU);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = selected ? COLORS.cyan : COLORS.gold;
    ctx.lineWidth = selected ? 4 : 3;
    ctx.stroke();
    ctx.rotate(node.angle);
    ctx.strokeStyle = COLORS.white;
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(-node.radius - 8, 0);
    ctx.lineTo(node.radius + 16, 0);
    ctx.stroke();
    ctx.fillStyle = COLORS.gold;
    ctx.beginPath();
    ctx.moveTo(node.radius + 16, 0);
    ctx.lineTo(node.radius + 4, -9);
    ctx.lineTo(node.radius + 4, 9);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    text(node.label, node.x, node.y, 18, COLORS.white);
    const pitchOk = Math.abs(node.pitch - node.targetPitch) < 25;
    text(`${node.pitch} Hz ${pitchOk ? "✓" : ""}`, node.x, node.y + node.radius + 18, 13, pitchOk ? COLORS.green : "rgba(245,241,220,.75)");
  }
}

function drawGoal() {
  const g = level.goal;
  const pulse = 1 + Math.sin(state.elapsed * 3) * .08;
  ctx.save();
  ctx.translate(g.x, g.y);
  ctx.scale(pulse, pulse);
  ctx.shadowColor = COLORS.gold;
  ctx.shadowBlur = 30;
  ctx.fillStyle = "rgba(246,200,95,.18)";
  ctx.beginPath();
  ctx.arc(0, 0, g.r, 0, TAU);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = COLORS.gold;
  ctx.lineWidth = 4;
  ctx.setLineDash([8, 8]);
  ctx.beginPath();
  ctx.arc(0, 0, g.r, 0, TAU);
  ctx.stroke();
  ctx.restore();
  text("GOAL", g.x, g.y, 18, COLORS.gold);
}

function drawPlayer() {
  const p = level.player;
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.shadowColor = "rgba(246,200,95,.4)";
  ctx.shadowBlur = 14;
  ctx.fillStyle = COLORS.gold;
  ctx.beginPath();
  ctx.arc(0, 0, 14, 0, TAU);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = "#fff2bd";
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(-25, 18);
  ctx.lineTo(25, 18);
  ctx.stroke();
  ctx.strokeStyle = COLORS.white;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, 14);
  ctx.lineTo(0, -25);
  ctx.stroke();
  ctx.restore();
}

function drawBeam() {
  const aligned = networkAligned();
  if (!aligned) return;
  ctx.save();
  ctx.lineCap = "round";
  ctx.shadowColor = COLORS.cyan;
  ctx.shadowBlur = 24;
  ctx.strokeStyle = "rgba(102,217,239,.75)";
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(level.player.x, level.player.y);
  level.nodes.forEach(n => ctx.lineTo(n.x, n.y));
  ctx.lineTo(level.goal.x, level.goal.y);
  ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = "rgba(255,255,255,.8)";
  ctx.lineWidth = 2;
  ctx.setLineDash([14, 10]);
  ctx.lineDashOffset = -state.elapsed * 40;
  ctx.stroke();
  ctx.restore();
}

function drawShoals() {
  for (const s of level.shoals) {
    ctx.save();
    ctx.translate(s.x, s.y);
    ctx.fillStyle = "rgba(31,18,10,.75)";
    ctx.beginPath();
    ctx.moveTo(-s.r * 1.2, s.r * .7);
    ctx.quadraticCurveTo(-s.r, -s.r, -s.r * .35, -s.r * .3);
    ctx.quadraticCurveTo(0, -s.r * 1.2, s.r * .45, -s.r * .45);
    ctx.quadraticCurveTo(s.r * 1.1, -s.r * .2, s.r * 1.2, s.r * .7);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "rgba(246,200,95,.35)";
    ctx.stroke();
    ctx.restore();
  }
}

function drawDampeners() {
  for (const d of level.dampeners) {
    const active = dampenerActive(d);
    ctx.save();
    ctx.translate(d.x, d.y);
    ctx.shadowColor = active ? COLORS.red : COLORS.cyan;
    ctx.shadowBlur = active ? 28 : 10;
    ctx.fillStyle = active ? "rgba(255,107,107,.22)" : "rgba(102,217,239,.12)";
    ctx.beginPath();
    ctx.arc(0, 0, d.r, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = active ? COLORS.red : COLORS.cyan;
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.restore();
    text(active ? "DAMPENING" : "SAFE", d.x, d.y + d.r + 16, 12, active ? COLORS.red : COLORS.cyan);
  }
}

function dampenerActive(d) {
  return ((state.elapsed + d.offset) % d.period) > d.period * .55;
}

function drawSentries() {
  for (const s of level.sentries) {
    ctx.save();
    ctx.globalAlpha = .10 + s.wake * .20;
    ctx.fillStyle = s.wake > .35 ? COLORS.red : COLORS.cyan;
    ctx.beginPath();
    ctx.moveTo(s.x, s.y);
    ctx.arc(s.x, s.y, 95, s.angle - .30, s.angle + .30);
    ctx.closePath();
    ctx.fill();
    ctx.translate(s.x, s.y);
    ctx.rotate(s.angle);
    ctx.fillStyle = s.wake > .35 ? COLORS.red : "#d8c28a";
    ctx.shadowColor = s.wake > .35 ? COLORS.red : "transparent";
    ctx.shadowBlur = s.wake * 25;
    ctx.beginPath();
    ctx.arc(0, 0, 19, 0, TAU);
    ctx.fill();
    ctx.fillStyle = "#071827";
    ctx.beginPath();
    ctx.arc(-7, -5, 3, 0, TAU);
    ctx.arc(7, -5, 3, 0, TAU);
    ctx.fill();
    ctx.restore();
    ctx.strokeStyle = `rgba(255,107,107,${.10 + s.wake * .45})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(s.x, s.y, 75, 0, TAU);
    ctx.stroke();
  }
}

function drawParticles() {
  for (let i = state.particles.length - 1; i >= 0; i--) {
    const p = state.particles[i];
    p.life -= 1 / 60;
    p.x += p.vx / 60;
    p.y += p.vy / 60;
    if (p.life <= 0) { state.particles.splice(i, 1); continue; }
    ctx.save();
    ctx.globalAlpha = clamp(p.life, 0, 1);
    if (p.flash) text(p.text, p.x, p.y, 19, p.color);
    else {
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 3, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  }
}

function drawHUD() {
  ctx.fillStyle = "rgba(4,16,25,.88)";
  ctx.fillRect(0, 0, W, 86);
  ctx.fillStyle = "rgba(246,200,95,.15)";
  ctx.fillRect(0, 83, W, 3);
  text(`LEVEL ${state.level}: ${level.name}`, 145, 28, 18, COLORS.gold, "left");
  text(`Pitch ${state.pitch} Hz`, 145, 58, 16, COLORS.cyan, "left");
  text(`Score ${Math.floor(state.score)}`, 480, 28, 18, COLORS.white);
  text(`Lives ${"◆".repeat(state.lives)}`, 480, 58, 18, COLORS.red);
  text(`Time ${Math.max(0, Math.ceil(level.time))}s`, 690, 28, 18, COLORS.white);
  text(`Adjust ${level.adjustments < 999 ? `${state.adjustments}/${level.adjustments}` : "∞"}`, 690, 58, 16, COLORS.cyan);
  const alignedNodes = level.nodes.filter(node =>
    Math.abs(node.pitch - node.targetPitch) < 25 &&
    Math.abs(normalizeAngle(node.angle - node.target)) < 0.23
  ).length;
  text(`Nodes ${alignedNodes}/${level.nodes.length}`, 830, 58, 16, COLORS.cyan);
  text(networkAligned() ? "Route aligned" : "Alignment incomplete", 930, 28, 17, networkAligned() ? COLORS.green : "rgba(245,241,220,.55)");
  text(level.tutorial, 930, 58, 13, "rgba(245,241,220,.75)");

  ctx.fillStyle = "rgba(245,241,220,.12)";
  ctx.fillRect(24, 680, 1232, 18);
  const progressWidth = clamp((state.elapsed / level.par) * 1232, 0, 1232);
  ctx.fillStyle = networkAligned() ? COLORS.green : COLORS.gold;
  ctx.fillRect(24, 680, progressWidth, 18);
}

function drawOverlay() {
  ctx.save();
  ctx.fillStyle = "rgba(2,10,16,.78)";
  ctx.fillRect(0, 0, W, H);
  ctx.restore();
}

function drawPause() {
  drawOverlay();
  text("PAUSED", 640, 235, 48, COLORS.gold);
  text("The sea lane is holding", 640, 300, 20, COLORS.white);
  button(470, 390, 340, 54, "RESUME");
  button(470, 454, 340, 54, "RESTART");
  button(470, 518, 340, 54, "MAIN MENU");
}

function drawWin() {
  drawOverlay();
  text(state.level === 5 ? "MARIMBA MASTER" : "SEA LANE CHARTED", 640, 210, 48, COLORS.gold);
  text(state.level === 5 ? "The final amphitheater is victorious." : `${LEVELS[state.level - 1].name} complete`, 640, 275, 22, COLORS.white);
  text(`Score ${Math.floor(state.score)}  |  Lives ${state.lives}  |  Time ${Math.max(0, Math.ceil(level.time))}s`, 640, 330, 20, COLORS.cyan);
  button(410, 520, 210, 54, state.level < 5 ? "NEXT LEVEL" : "VICTORY");
  button(660, 520, 210, 54, "MAIN MENU");
}

function drawLoss() {
  drawOverlay();
  text("VOYAGE LOST", 640, 260, 48, COLORS.red);
  text("The safe lane could not be charted.", 640, 325, 22, COLORS.white);
  button(470, 500, 340, 54, "TRY AGAIN");
  button(470, 564, 340, 54, "MAIN MENU");
}

let lastTime = performance.now();
function loop(now) {
  const dt = Math.min(.033, (now - lastTime) / 1000);
  lastTime = now;
  update(dt);
  draw();
  requestAnimationFrame(loop);
}

requestAnimationFrame(loop);
