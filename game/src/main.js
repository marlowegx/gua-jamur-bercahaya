// GUA JAMUR BERCAHAYA — main.js
// Satu pekerjaan: bootstrap permainan — membaca ?shot untuk scene screenshot,
// menjalankan loop gambar, dan memasang input. Tidak ada aturan permainan di sini.

import { VIEW } from './config.js';
import { newGame } from './state.js';
import { render } from './render.js';
import { attachInput, defaultUi } from './input.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const state = newGame();
const ui = defaultUi();

let staged = false;
if (shotName) {
  const stagedUi = stageShot(shotName, state);
  ui.tool = stagedUi.tool;
  ui.spray = stagedUi.spray;
  ui.mouse = stagedUi.mouse;
  ui.mouseDown = stagedUi.mouseDown;
  staged = true;
}

attachInput(canvas, state, ui, () => {
  status.textContent = state.message;
});

let start = null;
function frame(now) {
  if (start === null) start = now;
  const time = staged ? 1200 : now - start;
  render(ctx, state, ui, time);
  if (!staged) requestAnimationFrame(frame);
}
if (staged) {
  // Scene screenshot: satu frame tetap (waktu beku) supaya hasilnya deterministik.
  render(ctx, state, ui, 1200);
} else {
  requestAnimationFrame(frame);
}
status.textContent = state.message;
