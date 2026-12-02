// GUA JAMUR BERCAHAYA — shots.js
// Satu pekerjaan: menata 4 scene screenshot deterministik (?shot=cover|play|
// harvest|cycle) dari state nyata — bukan gambar tempelan. Scene yang sama
// selalu menghasilkan frame yang sama, jadi cover bisa diuji thumbnail.

import { MUSHROOMS } from './config.js';
import { endDay, harvest, newGame, plant, water } from './state.js';
import { plotRect } from './render.js';

function setPlot(state, index, kind, age, waterLevel) {
  const plot = state.plots[index];
  plot.kind = kind;
  plot.age = age;
  plot.water = waterLevel;
  plot.growth = Math.min(1.25, age / MUSHROOMS[kind].peakDays);
  plot.plantedDay = 1;
  plot.stage = stageForKind(kind, age);
}

function stageForKind(kind, age) {
  const def = MUSHROOMS[kind];
  if (age > def.peakDays + 1) return 5;
  const ratio = age / def.peakDays;
  if (ratio >= 0.97) return 4;
  if (ratio >= 0.68) return 3;
  if (ratio >= 0.42) return 2;
  if (ratio >= 0.18) return 1;
  return 0;
}

/** Mengisi petak dengan komposisi campuran tahap tumbuh untuk cover. */
function mixedGarden(state) {
  // Rak 1: spora kiri, tunas, tudung, bersinar.
  setPlot(state, 0, 'bara', 0.2, 80);
  setPlot(state, 1, 'kabut', 0.7, 70);
  setPlot(state, 2, 'bulan', 1.8, 65);
  setPlot(state, 3, 'bara', 1.7, 75);
  // Rak 2: bersinar tengah, PUNCAK emas kanan.
  setPlot(state, 4, 'kabut', 2.4, 60);
  setPlot(state, 5, 'bulan', 3.4, 70);
  setPlot(state, 6, 'emas', 4.2, 85);
  setPlot(state, 7, 'emas', 5.0, 90);
  // Rak 3: tudung, bersinar, puncak bara, spora.
  setPlot(state, 8, 'bulan', 2.0, 55);
  setPlot(state, 9, 'kabut', 2.8, 65);
  setPlot(state, 10, 'bara', 2.0, 80);
  setPlot(state, 11, 'bara', 0.1, 85);
}

function canAtPlot(index) {
  const shelf = Math.floor(index / 4);
  const col = index % 4;
  const r = plotRect(shelf, col);
  // Kaleng di kiri petak, moncong mengarah ke jamur: tidak menutupi angka nilai.
  return { x: r.x + 52, y: r.y + 32 };
}

/**
 * Menata scene bernama dan mengembalikan UI staged (alat + posisi kaleng).
 * Nama selain yang dikenal = cover.
 */
export function stageShot(name, state) {
  if (name === 'play') {
    state.day = 3;
    setPlot(state, 0, 'bara', 0.6, 70);
    setPlot(state, 1, 'kabut', 1.1, 60);
    setPlot(state, 2, 'bulan', 1.2, 75);
    setPlot(state, 4, 'bara', 1.9, 65);
    setPlot(state, 5, 'kabut', 2.2, 55);
    setPlot(state, 8, 'bulan', 2.6, 70);
    setPlot(state, 9, 'emas', 1.5, 80);
    state.message = 'Hari 3 — siram yang kering sebelum fase MEKAR.';
    return { tool: 'can', spray: canAtPlot(5), mouse: canAtPlot(5), mouseDown: true };
  }
  if (name === 'harvest') {
    state.day = 5;
    mixedGarden(state);
    // Panen dua petak lebih dulu supaya keranjang terisi angka nyata.
    state.coins = 0;
    harvest(state, 10);
    harvest(state, 4);
    // Tanam lagi di petak yang baru dipanen supaya rak tetap penuh.
    setPlot(state, 10, 'kabut', 0.3, 80);
    setPlot(state, 4, 'bulan', 0.4, 75);
    state.message = 'PUNCAK CAHAYA! Panen sekarang sebelum tudung pecah.';
    return { tool: 'harvest', spray: null, mouse: canAtPlot(7), mouseDown: false };
  }
  if (name === 'cycle') {
    state.day = 7;
    setPlot(state, 0, 'emas', 5.0, 90);
    setPlot(state, 1, 'bulan', 4.0, 80);
    setPlot(state, 2, 'kabut', 3.0, 70);
    setPlot(state, 3, 'bara', 2.0, 85);
    setPlot(state, 5, 'bulan', 4.1, 75);
    setPlot(state, 6, 'emas', 4.9, 88);
    setPlot(state, 9, 'kabut', 2.9, 65);
    state.coins = 1240;
    state.basketValue = 1240;
    state.basket = { bulan: 3, bara: 4, kabut: 2, emas: 1 };
    state.harvestedTotal = 10;
    state.message = 'Fase PANEN — harga naik x1,40. Panen semua yang bersinar!';
    return { tool: 'harvest', spray: null, mouse: canAtPlot(6), mouseDown: false };
  }
  // cover: siklus 2, fase MEKAR, rak penuh tahap berbeda, kaleng menyemprot tengah.
  state.day = 13;
  mixedGarden(state);
  state.message = 'PUNCAK CAHAYA! Panen sekarang sebelum tudung pecah.';
  return { tool: 'can', spray: canAtPlot(6), mouse: canAtPlot(6), mouseDown: true };
}
