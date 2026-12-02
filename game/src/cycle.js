// GUA JAMUR BERCAHAYA — cycle.js
// Satu pekerjaan: kalender siklus gua — fase mana hari ini, hari ke berapa
// dalam siklus, dan kapan siklus berganti. Tidak menyentuh petak atau koin.

import { CYCLE } from './config.js';

/** Jumlah hari dalam satu siklus penuh (4 fase x hari per fase). */
export function cycleLength() {
  return CYCLE.phases.length * CYCLE.daysPerPhase;
}

/** Fase pada hari ke-`day` (hari mulai dari 1). */
export function phaseForDay(day) {
  const index = Math.floor((day - 1) / CYCLE.daysPerPhase) % CYCLE.phases.length;
  return CYCLE.phases[index];
}

/** Nomor siklus (mulai 1) pada hari ke-`day`. */
export function cycleNumber(day) {
  return Math.floor((day - 1) / cycleLength()) + 1;
}

/** Hari ke berapa di dalam siklus berjalan (1..panjang siklus). */
export function dayInCycle(day) {
  return ((day - 1) % cycleLength()) + 1;
}

/** Indeks fase (0..3) pada hari ke-`day`. */
export function phaseIndexForDay(day) {
  return Math.floor((day - 1) / CYCLE.daysPerPhase) % CYCLE.phases.length;
}

/** Nama fase berikutnya setelah hari ke-`day` (untuk panel "besok"). */
export function nextPhaseName(day) {
  return phaseForDay(day + 1).name;
}
