// GUA JAMUR BERCAHAYA — state.js
// Satu pekerjaan: state permainan + semua aturan (tanam, siram, panen, akhiri
// hari, nilai panen). Render dan input tidak tinggal di sini.

import {
  CYCLE, MARKET, MUSHROOM_ORDER, MUSHROOMS, PLOTS, SPORES_PER_CYCLE,
  STAGE_BERSINAR, STAGE_PECAH, STAGE_PUNCAK, STAGE_THRESHOLDS, STAGES,
  START_COINS, WATER_EVAPORATE_PER_DAY, WATER_MAX, WATER_PER_SPRAY,
} from './config.js';
import { cycleLength, phaseForDay } from './cycle.js';

export function emptyPlot() {
  return { kind: null, age: 0, growth: 0, water: 0, stage: 0, plantedDay: 0 };
}

/** State awal permainan: 12 petak kosong, kantong spora penuh, keranjang kosong. */
export function newGame() {
  const plots = [];
  for (let i = 0; i < PLOTS.shelves * PLOTS.perShelf; i += 1) plots.push(emptyPlot());
  const spores = {};
  for (const id of MUSHROOM_ORDER) spores[id] = MUSHROOMS[id].sporeStart;
  return {
    day: 1,
    coins: START_COINS,
    plots,
    spores,
    basket: { bulan: 0, bara: 0, kabut: 0, emas: 0 },
    basketValue: 0,
    harvestedThisCycle: 0,
    harvestedTotal: 0,
    message: 'Tanam spora, siram, dan tunggu PUNCAK CAHAYA.',
    lastHarvest: null,
  };
}

/** Tahap tumbuh dari umur pecahan (hari) dan jenis jamur. */
export function stageFor(kind, age) {
  const def = MUSHROOMS[kind];
  if (age > def.peakDays + 1) return STAGE_PECAH;
  const ratio = age / def.peakDays;
  if (ratio >= STAGE_THRESHOLDS[4]) return STAGE_PUNCAK;
  if (ratio >= STAGE_THRESHOLDS[3]) return STAGE_BERSINAR;
  if (ratio >= STAGE_THRESHOLDS[2]) return 2;
  if (ratio >= STAGE_THRESHOLDS[1]) return 1;
  return 0;
}

/** Nilai panen satu petak sekarang (Rp), atau 0 bila kosong / masih spora. */
export function plotValue(state, plot) {
  if (!plot.kind || plot.stage < 2) return 0;
  const def = MUSHROOMS[plot.kind];
  const phase = phaseForDay(state.day);
  const market = MARKET[phase.id][plot.kind];
  return Math.round(def.baseValue * STAGES[plot.stage].lightMult * market * phase.bonus);
}

/** Total nilai bila semua yang bisa dipanen dipanen sekarang. Angka cover. */
export function harvestableTotal(state) {
  let total = 0;
  for (const plot of state.plots) total += plotValue(state, plot);
  return total;
}

/** Total koin yang sudah masuk keranjang + yang masih di petak. */
export function cycleHarvestValue(state) {
  return state.basketValue + harvestableTotal(state);
}

/** Menanam spora jenis `kind` di petak `index`. Gagal bila petak terisi / spora habis. */
export function plant(state, index, kind) {
  const plot = state.plots[index];
  if (!plot || plot.kind) return false;
  if ((state.spores[kind] ?? 0) <= 0) {
    state.message = `Spora ${MUSHROOMS[kind].name} habis — tunggu siklus baru.`;
    return false;
  }
  state.spores[kind] -= 1;
  state.plots[index] = { kind, age: 0, growth: 0, water: 55, stage: 0, plantedDay: state.day };
  state.message = `${MUSHROOMS[kind].name} ditanam. Siram tiap hari sampai bersinar.`;
  return true;
}

/** Menyiram petak `index` dengan kaleng: air naik, tetesan dicatat untuk render. */
export function water(state, index) {
  const plot = state.plots[index];
  if (!plot || !plot.kind) return false;
  plot.water = Math.min(WATER_MAX, plot.water + WATER_PER_SPRAY);
  plot.justWatered = 1;
  return true;
}

/** Memanen petak `index`. Mengembalikan nilai Rp atau 0 bila tidak bisa. */
export function harvest(state, index) {
  const plot = state.plots[index];
  if (!plot || !plot.kind || plot.stage < 2) return 0;
  const value = plotValue(state, plot);
  const kind = plot.kind;
  const wasPeak = plot.stage === STAGE_PUNCAK;
  state.coins += value;
  state.basket[kind] += 1;
  state.basketValue += value;
  state.harvestedThisCycle += 1;
  state.harvestedTotal += 1;
  state.lastHarvest = { kind, value, peak: wasPeak };
  state.message = wasPeak
    ? `PUNCAK CAHAYA! ${MUSHROOMS[kind].name} panen Rp${value}.`
    : `${MUSHROOMS[kind].name} panen Rp${value}.`;
  state.plots[index] = emptyPlot();
  return value;
}

/** Melewatkan satu hari: tumbuh, air menguap, fase bisa berganti, spora baru tiap siklus. */
export function endDay(state) {
  const phase = phaseForDay(state.day);
  for (const plot of state.plots) {
    if (!plot.kind) continue;
    plot.justWatered = 0;
    const hydrated = plot.water >= 30;
    const speed = phase.growth * (hydrated ? 1 : 0.35);
    plot.age += speed;
    plot.growth = Math.min(1.25, plot.age / MUSHROOMS[plot.kind].peakDays);
    plot.water = Math.max(0, plot.water - WATER_EVAPORATE_PER_DAY);
    plot.stage = stageFor(plot.kind, plot.age);
  }
  state.day += 1;
  const newPhase = phaseForDay(state.day);
  if (newPhase.id !== phase.id) {
    state.message = `Fase ${newPhase.name} dimulai — harga ${newPhase.id === 'panen' ? 'panen naik!' : 'berubah.'}`;
  } else {
    state.message = `Hari ${state.day}. Air menguap — siram yang kering.`;
  }
  if ((state.day - 1) % cycleLength() === 0) {
    for (const id of MUSHROOM_ORDER) state.spores[id] += SPORES_PER_CYCLE[id];
    state.harvestedThisCycle = 0;
    state.message = `Siklus baru! Kantong spora diisi ulang.`;
  }
  return state;
}

/** Apakah petak `index` bisa dipanen sekarang. */
export function canHarvest(plot) {
  return Boolean(plot && plot.kind && plot.stage >= 2);
}

/** Jumlah petak yang sedang ditanami. */
export function plantedCount(state) {
  return state.plots.filter((p) => p.kind).length;
}

/** Jumlah petak di PUNCAK CAHAYA sekarang. */
export function peakCount(state) {
  return state.plots.filter((p) => p.stage === STAGE_PUNCAK).length;
}
