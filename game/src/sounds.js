// GUA JAMUR BERCAHAYA — sounds.js
// Satu pekerjaan: semua suara sintetis lewat WebAudio, tanpa file eksternal.
// AudioContext dibuat saat gestur pertama; semua bunyi pendek dan lembut.

let ctx = null;
let muted = false;

/** Mengaktifkan audio (dipanggil dari gestur pertama pengguna). */
export function ensureAudio() {
  if (!ctx) {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      ctx = new AC();
    } catch {
      ctx = null;
    }
  }
  if (ctx && ctx.state === 'suspended') void ctx.resume();
  return ctx;
}

export function isMuted() {
  return muted;
}

export function toggleMute() {
  muted = !muted;
  return muted;
}

function tone(freq, startAt, dur, type, gainValue) {
  if (!ctx || muted) return;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, ctx.currentTime + startAt);
  gain.gain.setValueAtTime(0.0001, ctx.currentTime + startAt);
  gain.gain.exponentialRampToValueAtTime(gainValue, ctx.currentTime + startAt + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + startAt + dur);
  osc.connect(gain).connect(ctx.destination);
  osc.start(ctx.currentTime + startAt);
  osc.stop(ctx.currentTime + startAt + dur + 0.05);
}

/** Tetesan air saat menyiram: blip turun bernada tinggi. */
export function playDrip() {
  if (!ctx || muted) return;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sine';
  const t = ctx.currentTime;
  osc.frequency.setValueAtTime(920, t);
  osc.frequency.exponentialRampToValueAtTime(320, t + 0.09);
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(0.12, t + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.11);
  osc.connect(gain).connect(ctx.destination);
  osc.start(t);
  osc.stop(t + 0.14);
}

/** Denting lembut saat panen; dua nada bila panen di PUNCAK CAHAYA. */
export function playHarvest(peak) {
  tone(660, 0, 0.16, 'triangle', 0.14);
  tone(880, 0.07, 0.2, 'triangle', 0.12);
  if (peak) tone(1320, 0.14, 0.3, 'sine', 0.1);
}

/** Pop lembut saat menanam spora. */
export function playPlant() {
  tone(420, 0, 0.1, 'sine', 0.1);
  tone(560, 0.05, 0.12, 'sine', 0.08);
}

/** Gong pendek saat hari berganti. */
export function playDay() {
  tone(196, 0, 0.5, 'sine', 0.12);
  tone(294, 0.08, 0.45, 'sine', 0.07);
}

/** Klik antarmuka yang ringan. */
export function playClick() {
  tone(520, 0, 0.06, 'square', 0.05);
}
