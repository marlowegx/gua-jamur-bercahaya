// GUA JAMUR BERCAHAYA — random.js
// Satu pekerjaan: angka acak deterministik (mulberry32). Satu seed yang sama
// selalu memberi urutan yang sama, jadi dua run main.ts byte-identik dan
// screenshot staged selalu sama.

/** Membuat generator angka acak dari seed bilangan bulat 32-bit. */
export function makeRng(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Bilangan bulat acak dalam [min, max] dari generator yang diberi. */
export function randInt(rng, min, max) {
  return min + Math.floor(rng() * (max - min + 1));
}

/** Memilih satu elemen array secara acak dari generator yang diberi. */
export function pick(rng, items) {
  return items[Math.floor(rng() * items.length)];
}
