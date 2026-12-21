"use strict";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");

const W = canvas.width;
const H = canvas.height;
const TAU = Math.PI * 2;

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const lerp = (a, b, t) => a + (b - a) * t;

const state = {
  screen: "menu",
  level: 1,
  score: 0,
  lives: 3,
  time: 0,
  paused: false,
  muted: false,
  music: true,
  pitch: 440,
  selectedNode: null,
  rotatingMirror: null,
  particles: [],
  keys: {},
  pointer: { x: 0, y: 0, down: false },
};

const progress = loadProgress();

function loadProgress() {
  try {
    return JSON.parse(localStorage.getItem("marimbaSextantProgress")) || {
      unlocked: 1, scores: [0, 0, 0, 0, 0], completed: []
    };
  } catch (_) {
    return { unlocked: 1, scores: [0, 0, 0, 0, 0], completed: [] };
  }
}

function saveProgress() {
  localStorage.setItem("marimbaSextantProgress", JSON.stringify(progress));
}

function resizePointer(e) {
  const rect = canvas.getBoundingRect();
  state.pointer.x = (e.clientX - rect.left) * (W / rect.width);
  state.pointer.y = (e.clientY - rect.top) * (H / rect.height);
}
