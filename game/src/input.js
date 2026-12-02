// GUA JAMUR BERCAHAYA — input.js
// Satu pekerjaan: mouse + keyboard. Mengubah klik/ketik menjadi aksi permainan
// (pilih alat, tanam, siram, panen, akhiri hari) lewat state.js dan sounds.js.

import { MUSHROOM_ORDER, PLOTS } from './config.js';
import { BOTTOM, PANEL, plotRect, shelfIndexAt } from './render.js';
import { endDay, harvest, plant, water } from './state.js';
import { ensureAudio, playClick, playDrip, playDay, playHarvest, playPlant, toggleMute } from './sounds.js';

export function defaultUi() {
  return {
    tool: 'can',
    mouse: { x: 640, y: 300 },
    mouseDown: false,
    spray: null,
    muted: false,
  };
}

function sporeCardAt(px, py) {
  const cardW = 236;
  const cardH = 62;
  const top = BOTTOM.top + 16;
  for (let i = 0; i < MUSHROOM_ORDER.length; i += 1) {
    const x = 24 + i * (cardW + 12);
    if (px >= x && px <= x + cardW && py >= top && py <= top + cardH) return MUSHROOM_ORDER[i];
  }
  return null;
}

function endDayButtonAt(px, py) {
  const bx = 1016;
  const by = BOTTOM.top + 92;
  return px >= bx && px <= bx + 240 && py >= by && py <= by + 44;
}

function muteButtonAt(px, py) {
  const bx = 1016;
  const by = BOTTOM.top + 92 + 54;
  return px >= bx && px <= bx + 240 && py >= by && py <= by + 30;
}

/** Memasang semua listener pada canvas. Mengembalikan fungsi lepas. */
export function attachInput(canvas, state, ui, onChange) {
  const toGame = (event) => {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * 1280,
      y: ((event.clientY - rect.top) / rect.height) * 720,
    };
  };

  const applyTool = (pos) => {
    ensureAudio();
    const index = shelfIndexAt(pos.x, pos.y);
    if (index >= 0) {
      if (ui.tool === 'can') {
        if (water(state, index)) {
          ui.spray = { x: pos.x - 10, y: pos.y - 30 };
          playDrip();
        }
      } else if (ui.tool === 'harvest') {
        const value = harvest(state, index);
        if (value > 0) playHarvest(state.lastHarvest && state.lastHarvest.peak);
      } else if (ui.tool.startsWith('plant:')) {
        if (plant(state, index, ui.tool.slice(6))) playPlant();
      }
      onChange();
      return;
    }
    const spore = sporeCardAt(pos.x, pos.y);
    if (spore) {
      ui.tool = 'plant:' + spore;
      playClick();
      onChange();
      return;
    }
    if (endDayButtonAt(pos.x, pos.y)) {
      endDay(state);
      playDay();
      onChange();
      return;
    }
    if (muteButtonAt(pos.x, pos.y)) {
      ui.muted = toggleMute();
      playClick();
      onChange();
    }
  };

  const onMouseMove = (event) => {
    ui.mouse = toGame(event);
    if (ui.mouseDown && ui.tool === 'can') {
      const index = shelfIndexAt(ui.mouse.x, ui.mouse.y);
      if (index >= 0) {
        ensureAudio();
        if (water(state, index)) playDrip();
        ui.spray = { x: ui.mouse.x - 10, y: ui.mouse.y - 30 };
        onChange();
      }
    }
  };
  const onMouseDown = (event) => {
    ui.mouse = toGame(event);
    ui.mouseDown = true;
    applyTool(ui.mouse);
  };
  const onMouseUp = () => {
    ui.mouseDown = false;
    ui.spray = null;
  };
  const onKey = (event) => {
    const key = event.key.toLowerCase();
    if (key >= '1' && key <= '4') {
      ui.tool = 'plant:' + MUSHROOM_ORDER[Number(key) - 1];
      playClick();
      onChange();
    } else if (key === 'c') {
      ui.tool = 'can';
      playClick();
      onChange();
    } else if (key === 'h') {
      ui.tool = 'harvest';
      playClick();
      onChange();
    } else if (key === 'm') {
      ui.muted = toggleMute();
      playClick();
      onChange();
    } else if (key === ' ') {
      event.preventDefault();
      ensureAudio();
      endDay(state);
      playDay();
      onChange();
    }
  };

  canvas.addEventListener('mousemove', onMouseMove);
  canvas.addEventListener('mousedown', onMouseDown);
  window.addEventListener('mouseup', onMouseUp);
  window.addEventListener('keydown', onKey);
  return () => {
    canvas.removeEventListener('mousemove', onMouseMove);
    canvas.removeEventListener('mousedown', onMouseDown);
    window.removeEventListener('mouseup', onMouseUp);
    window.removeEventListener('keydown', onKey);
  };
}
