// GUA JAMUR BERCAHAYA — config.js
// Satu pekerjaan: semua angka dan definisi permainan (jenis jamur, fase siklus,
// harga pasar, ukuran layar). Tidak ada logika di sini, hanya data.

export const VIEW = { width: 1280, height: 720 };

// Empat jenis jamur. peakDays = hari sampai PUNCAK CAHAYA (dari tanam, air cukup).
// baseValue = nilai dasar dalam Rupiah saat panen di pengali cahaya 1,0.
export const MUSHROOMS = {
  bulan: {
    id: 'bulan', name: 'Jamur Bulan', short: 'BULAN',
    cap: '#bfe9ff', stem: '#dfe9ff', glow: '#7fd4ff',
    baseValue: 120, peakDays: 4, sporeStart: 4,
    blurb: 'Cahaya biru pucat, lambat, nilai tinggi.',
  },
  bara: {
    id: 'bara', name: 'Jamur Bara', short: 'BARA',
    cap: '#ff8a3d', stem: '#ffe1c2', glow: '#ff6a1a',
    baseValue: 60, peakDays: 2, sporeStart: 6,
    blurb: 'Oranye bara, cepat panen, nilai sedang.',
  },
  kabut: {
    id: 'kabut', name: 'Jamur Kabut', short: 'KABUT',
    cap: '#c99aff', stem: '#e9dcff', glow: '#a55cff',
    baseValue: 90, peakDays: 3, sporeStart: 5,
    blurb: 'Ungu kabut, sedang, nilai sedang-tinggi.',
  },
  emas: {
    id: 'emas', name: 'Jamur Emas', short: 'EMAS',
    cap: '#ffd166', stem: '#fff3c4', glow: '#ffb400',
    baseValue: 200, peakDays: 5, sporeStart: 2,
    blurb: 'Emas langka, paling lambat, nilai tertinggi.',
  },
};
export const MUSHROOM_ORDER = ['bulan', 'bara', 'kabut', 'emas'];

// Tahap tumbuh. lightMult = pengali nilai panen pada tahap itu.
export const STAGES = [
  { id: 'spora', name: 'Spora', lightMult: 0.2 },
  { id: 'tunas', name: 'Tunas', lightMult: 0.4 },
  { id: 'tudung', name: 'Tudung', lightMult: 0.7 },
  { id: 'bersinar', name: 'Bersinar', lightMult: 1.2 },
  { id: 'puncak', name: 'PUNCAK CAHAYA', lightMult: 2.2 },
  { id: 'pecah', name: 'Pecah', lightMult: 0.3 },
];
export const STAGE_SPORA = 0;
export const STAGE_TUNAS = 1;
export const STAGE_TUDUNG = 2;
export const STAGE_BERSINAR = 3;
export const STAGE_PUNCAK = 4;
export const STAGE_PECAH = 5;

// Kalender siklus gua: 4 fase, masing-masing 2 hari. growth = kecepatan tumbuh,
// bonus = pengali harga pasar saat panen di fase itu.
export const CYCLE = {
  daysPerPhase: 2,
  phases: [
    { id: 'lembap', name: 'LEMBAP', growth: 0.8, bonus: 1.0, tint: '#5ec8e8' },
    { id: 'tumbuh', name: 'TUMBUH', growth: 1.2, bonus: 1.0, tint: '#7fe0a8' },
    { id: 'mekar', name: 'MEKAR', growth: 1.0, bonus: 1.15, tint: '#c99aff' },
    { id: 'panen', name: 'PANEN', growth: 0.7, bonus: 1.4, tint: '#ffd166' },
  ],
};

// Harga pasar per jenis per fase: pengali atas nilai dasar (sebelum pengali cahaya).
// Jamur yang "dicari" di suatu fase harganya naik — alasan menunggu fase yang tepat.
export const MARKET = {
  lembap: { bulan: 1.0, bara: 1.1, kabut: 1.2, emas: 0.9 },
  tumbuh: { bulan: 1.1, bara: 1.0, kabut: 1.0, emas: 1.0 },
  mekar: { bulan: 1.3, bara: 0.9, kabut: 1.2, emas: 1.1 },
  panen: { bulan: 1.2, bara: 1.3, kabut: 1.1, emas: 1.5 },
};

export const PLOTS = { shelves: 3, perShelf: 4 };
export const WATER_PER_SPRAY = 34;
export const WATER_EVAPORATE_PER_DAY = 16;
export const WATER_MAX = 100;
export const START_COINS = 0;
export const SPORES_PER_CYCLE = { bulan: 2, bara: 3, kabut: 2, emas: 1 };

// Ambang pertumbuhan (0..1) tempat tahap naik, dihitung dari umur / peakDays.
export const STAGE_THRESHOLDS = [0, 0.18, 0.42, 0.68, 0.97];
