// GUA JAMUR BERCAHAYA — render.js
// Satu pekerjaan: menggambar seluruh permainan di canvas 1280x720 — gua,
// rak batu, jamur bercahaya tiap tahap, HUD, dial siklus, strip harga pasar,
// inventory spora, keranjang panen, dan kaleng penyiram di kursor.

import { CYCLE, MARKET, MUSHROOM_ORDER, MUSHROOMS, PLOTS, STAGES, VIEW } from './config.js';
import { cycleNumber, dayInCycle, phaseForDay, phaseIndexForDay } from './cycle.js';
import { canHarvest, cycleHarvestValue, harvestableTotal, peakCount, plantedCount, plotValue } from './state.js';
import { makeRng } from './random.js';

const FONT = '"Segoe UI", "Trebuchet MS", Verdana, sans-serif';
const DISPLAY = '"Trebuchet MS", "Segoe UI", Verdana, sans-serif';

// Bintik cahaya ambient + stalaktit, digambar sekali dari seed tetap.
const caveRng = makeRng(20261202);
const MOTES = [];
for (let i = 0; i < 46; i += 1) {
  MOTES.push({
    x: 20 + caveRng() * (VIEW.width - 40),
    y: 90 + caveRng() * (VIEW.height - 110),
    r: 1 + caveRng() * 2.4,
    hue: caveRng(),
    phase: caveRng() * Math.PI * 2,
  });
}
const STALACTITES = [];
for (let i = 0; i < 14; i += 1) {
  STALACTITES.push({ x: 30 + caveRng() * (VIEW.width - 60), len: 14 + caveRng() * 34, w: 8 + caveRng() * 14 });
}

export const SHELF = { x: 24, width: 976, top: 100, height: 128, gap: 14 };
export const PLOT = { width: 224, height: 104, gapX: 20 };
export const PANEL = { x: 1016, width: 240, top: 100, bottom: 512 };
export const BOTTOM = { top: 524, height: 176 };

export function plotRect(shelf, col) {
  const y = SHELF.top + shelf * (SHELF.height + SHELF.gap);
  const x = SHELF.x + 12 + col * (PLOT.width + PLOT.gapX);
  return { x, y: y + 8, w: PLOT.width, h: PLOT.height };
}

export function shelfIndexAt(px, py) {
  for (let s = 0; s < PLOTS.shelves; s += 1) {
    for (let c = 0; c < PLOTS.perShelf; c += 1) {
      const r = plotRect(s, c);
      if (px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h) return s * PLOTS.perShelf + c;
    }
  }
  return -1;
}

function money(n) {
  return 'Rp' + n.toLocaleString('id-ID');
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawCave(ctx, time) {
  const g = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  g.addColorStop(0, '#0a0d1f');
  g.addColorStop(0.55, '#10142e');
  g.addColorStop(1, '#0b1024');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  // Stalaktit di langit-langit gua.
  ctx.fillStyle = '#1b2142';
  for (const s of STALACTITES) {
    ctx.beginPath();
    ctx.moveTo(s.x - s.w / 2, 0);
    ctx.lineTo(s.x + s.w / 2, 0);
    ctx.lineTo(s.x, s.len);
    ctx.closePath();
    ctx.fill();
  }
  // Bintik cahaya ambient yang berdenyut pelan.
  for (const m of MOTES) {
    const a = 0.12 + 0.1 * Math.sin(time / 900 + m.phase);
    ctx.fillStyle = m.hue > 0.66 ? `rgba(127,212,255,${a})` : m.hue > 0.33 ? `rgba(201,154,255,${a})` : `rgba(255,209,102,${a})`;
    ctx.beginPath();
    ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
    ctx.fill();
  }
  // Lantai gua.
  ctx.fillStyle = '#141830';
  ctx.beginPath();
  ctx.moveTo(0, VIEW.height - 8);
  ctx.lineTo(0, VIEW.height);
  ctx.lineTo(VIEW.width, VIEW.height);
  ctx.lineTo(VIEW.width, VIEW.height - 8);
  ctx.closePath();
  ctx.fill();
}

function drawMushroom(ctx, plot, cx, baseY, time) {
  const def = MUSHROOMS[plot.kind];
  const stage = plot.stage;
  const pulse = 1 + 0.06 * Math.sin(time / 500 + cx);
  if (stage === 0) {
    // Spora: tiga titik cahaya kecil di tanah petak.
    ctx.fillStyle = def.glow;
    ctx.globalAlpha = 0.85;
    for (const [dx, dy] of [[-14, -2], [0, -6], [14, -2]]) {
      ctx.beginPath();
      ctx.arc(cx + dx, baseY + dy, 3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    return;
  }
  const sizes = [0, 0.42, 0.62, 0.85, 1.05, 0.8];
  const s = sizes[stage] * pulse;
  const stemH = 26 * s;
  const capR = 22 * s;
  const capY = baseY - stemH - capR * 0.55;
  const dim = stage === 5;
  ctx.save();
  if (dim) ctx.globalAlpha = 0.55;
  // Cahaya: makin tinggi tahap, makin besar halo.
  const glowR = stage >= 3 ? 34 + stage * 8 : 10;
  ctx.shadowColor = def.glow;
  ctx.shadowBlur = glowR;
  // Batang.
  ctx.fillStyle = def.stem;
  ctx.beginPath();
  ctx.moveTo(cx - 5 * s, baseY);
  ctx.quadraticCurveTo(cx - 6 * s, baseY - stemH, cx, capY + capR * 0.5);
  ctx.quadraticCurveTo(cx + 6 * s, baseY - stemH, cx + 5 * s, baseY);
  ctx.closePath();
  ctx.fill();
  // Tudung.
  ctx.fillStyle = def.cap;
  ctx.beginPath();
  ctx.arc(cx, capY, capR, Math.PI, 0);
  ctx.quadraticCurveTo(cx + capR, capY + capR * 0.5, cx, capY + capR * 0.45);
  ctx.quadraticCurveTo(cx - capR, capY + capR * 0.5, cx - capR, capY);
  ctx.closePath();
  ctx.fill();
  ctx.shadowBlur = 0;
  // Bintik tudung.
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  for (const [dx, dy, r] of [[-capR * 0.45, -capR * 0.45, 2.6], [capR * 0.3, -capR * 0.6, 2.2], [capR * 0.55, -capR * 0.2, 2.0]]) {
    ctx.beginPath();
    ctx.arc(cx + dx, capY + dy, r * s + 0.6, 0, Math.PI * 2);
    ctx.fill();
  }
  if (stage === 4) {
    // PUNCAK CAHAYA: cincin emas + percik.
    ctx.strokeStyle = 'rgba(255,209,102,0.95)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(cx, capY, capR + 9 + 2 * Math.sin(time / 300), 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,240,180,0.9)';
    for (let i = 0; i < 5; i += 1) {
      const a = time / 700 + (i * Math.PI * 2) / 5;
      ctx.beginPath();
      ctx.arc(cx + Math.cos(a) * (capR + 16), capY + Math.sin(a) * (capR + 12) - 6, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  if (stage === 5) {
    // Pecah: tudung miring dan redup.
    ctx.strokeStyle = 'rgba(154,163,199,0.8)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx - capR * 0.7, capY - capR * 0.2);
    ctx.lineTo(cx + capR * 0.5, capY + capR * 0.5);
    ctx.stroke();
  }
  ctx.restore();
}

function drawPlot(ctx, state, index, time) {
  const shelf = Math.floor(index / PLOTS.perShelf);
  const col = index % PLOTS.perShelf;
  const r = plotRect(shelf, col);
  const plot = state.plots[index];
  // Tanah petak: batu gelap dengan tepi bercahaya tipis.
  ctx.fillStyle = '#1a1f3d';
  roundRect(ctx, r.x, r.y, r.w, r.h, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(127,212,255,0.18)';
  ctx.lineWidth = 1;
  ctx.stroke();
  const cx = r.x + r.w / 2;
  const baseY = r.y + r.h - 26;
  if (plot.kind) {
    drawMushroom(ctx, plot, cx, baseY, time);
    // Nama tahap + nilai panen (label puncak dipendekkan supaya tak menabrak cincin).
    ctx.textAlign = 'left';
    ctx.font = `600 11px ${FONT}`;
    ctx.fillStyle = '#9aa3c7';
    ctx.fillText(plot.stage === 4 ? 'PUNCAK' : STAGES[plot.stage].name, r.x + 10, r.y + 16);
    if (plot.stage >= 2) {
      const value = plotValue(state, plot);
      ctx.textAlign = 'right';
      ctx.font = `700 15px ${FONT}`;
      ctx.fillStyle = plot.stage === 4 ? '#ffd166' : '#e8ecff';
      ctx.fillText(money(value), r.x + r.w - 10, r.y + 18);
    }
    // Bar air (biru) dan cahaya (emas) di bawah petak.
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    roundRect(ctx, r.x + 10, r.y + r.h - 16, r.w - 20, 5, 2.5);
    ctx.fill();
    ctx.fillStyle = '#5ec8e8';
    roundRect(ctx, r.x + 10, r.y + r.h - 16, (r.w - 20) * (plot.water / 100), 5, 2.5);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    roundRect(ctx, r.x + 10, r.y + r.h - 8, r.w - 20, 3, 1.5);
    ctx.fill();
    ctx.fillStyle = '#ffd166';
    roundRect(ctx, r.x + 10, r.y + r.h - 8, (r.w - 20) * Math.min(1, plot.growth), 3, 1.5);
    ctx.fill();
    ctx.textAlign = 'left';
    ctx.font = `600 9px ${FONT}`;
    ctx.fillStyle = '#7c86ad';
    ctx.fillText(`AIR ${Math.round(plot.water)}%`, r.x + 10, r.y + r.h - 20);
  } else {
    ctx.textAlign = 'center';
    ctx.font = `700 12px ${FONT}`;
    ctx.fillStyle = '#5a6390';
    ctx.fillText('Petak kosong', cx, r.y + r.h / 2 - 2);
    ctx.font = `600 10px ${FONT}`;
    ctx.fillStyle = '#454e75';
    ctx.fillText('pilih spora, klik tanam', cx, r.y + r.h / 2 + 14);
  }
}

function drawShelves(ctx, state, time) {
  for (let s = 0; s < PLOTS.shelves; s += 1) {
    const y = SHELF.top + s * (SHELF.height + SHELF.gap);
    // Rak batu.
    const g = ctx.createLinearGradient(0, y, 0, y + SHELF.height);
    g.addColorStop(0, '#232a4d');
    g.addColorStop(1, '#171b33');
    ctx.fillStyle = g;
    roundRect(ctx, SHELF.x, y, SHELF.width, SHELF.height, 12);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,209,102,0.14)';
    ctx.lineWidth = 1;
    ctx.stroke();
    // Lentera kecil di ujung rak.
    ctx.fillStyle = '#ffd166';
    ctx.shadowColor = '#ffb400';
    ctx.shadowBlur = 16;
    ctx.beginPath();
    ctx.arc(SHELF.x + SHELF.width - 14, y + 16, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.font = `700 11px ${FONT}`;
    ctx.fillStyle = '#9aa3c7';
    ctx.textAlign = 'left';
    ctx.fillText(`RAK ${s + 1}`, SHELF.x + 12, y + 20);
    for (let c = 0; c < PLOTS.perShelf; c += 1) drawPlot(ctx, state, s * PLOTS.perShelf + c, time);
  }
}

function drawDial(ctx, state) {
  const cx = PANEL.x + 46;
  const cy = PANEL.top + 52;
  const r = 38;
  // Lingkaran dial dengan 4 busur fase.
  ctx.lineWidth = 9;
  for (let i = 0; i < 4; i += 1) {
    const a0 = -Math.PI / 2 + (i * Math.PI) / 2;
    const a1 = a0 + Math.PI / 2 - 0.08;
    ctx.strokeStyle = i === phaseIndexForDay(state.day) ? CYCLE.phases[i].tint : 'rgba(255,255,255,0.12)';
    ctx.beginPath();
    ctx.arc(cx, cy, r, a0, a1);
    ctx.stroke();
  }
  ctx.fillStyle = '#10142e';
  ctx.beginPath();
  ctx.arc(cx, cy, r - 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.textAlign = 'center';
  ctx.font = `700 11px ${FONT}`;
  ctx.fillStyle = '#e8ecff';
  ctx.fillText(`HARI ${state.day}`, cx, cy - 2);
  ctx.font = `600 10px ${FONT}`;
  ctx.fillStyle = '#9aa3c7';
  ctx.fillText(`SIKLUS ${cycleNumber(state.day)}`, cx, cy + 12);
  const phase = phaseForDay(state.day);
  ctx.textAlign = 'left';
  ctx.font = `700 15px ${FONT}`;
  ctx.fillStyle = phase.tint;
  ctx.fillText(phase.name, PANEL.x + 100, PANEL.top + 38);
  ctx.font = `600 11px ${FONT}`;
  ctx.fillStyle = '#9aa3c7';
  ctx.fillText(`Hari ${dayInCycle(state.day)} dari 8`, PANEL.x + 100, PANEL.top + 56);
  ctx.fillText('Harga panen x' + phase.bonus.toFixed(2), PANEL.x + 100, PANEL.top + 72);
  // Empat chip fase.
  for (let i = 0; i < 4; i += 1) {
    const p = CYCLE.phases[i];
    const x = PANEL.x + 8 + i * 58;
    const y = PANEL.top + 104;
    ctx.fillStyle = i === phaseIndexForDay(state.day) ? p.tint : 'rgba(255,255,255,0.07)';
    roundRect(ctx, x, y, 52, 22, 6);
    ctx.fill();
    ctx.font = `700 10px ${FONT}`;
    ctx.fillStyle = i === phaseIndexForDay(state.day) ? '#0b0e1e' : '#9aa3c7';
    ctx.textAlign = 'center';
    ctx.fillText(p.name, x + 26, y + 15);
  }
}

function drawMarket(ctx, state) {
  const top = PANEL.top + 146;
  ctx.textAlign = 'left';
  ctx.font = `700 13px ${FONT}`;
  ctx.fillStyle = '#e8ecff';
  ctx.fillText('Harga pasar — fase ' + phaseForDay(state.day).name, PANEL.x + 8, top);
  ctx.font = `600 10px ${FONT}`;
  ctx.fillStyle = '#7c86ad';
  ctx.fillText('Panen di fase PANEN dapat bonus x1,40', PANEL.x + 8, top + 15);
  const phase = phaseForDay(state.day);
  MUSHROOM_ORDER.forEach((id, i) => {
    const def = MUSHROOMS[id];
    const y = top + 30 + i * 30;
    ctx.fillStyle = 'rgba(255,255,255,0.05)';
    roundRect(ctx, PANEL.x + 8, y, PANEL.width - 16, 24, 6);
    ctx.fill();
    ctx.fillStyle = def.glow;
    ctx.beginPath();
    ctx.arc(PANEL.x + 22, y + 12, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.font = `700 11px ${FONT}`;
    ctx.fillStyle = '#e8ecff';
    ctx.textAlign = 'left';
    ctx.fillText(def.name, PANEL.x + 34, y + 15);
    ctx.textAlign = 'right';
    ctx.font = `700 12px ${FONT}`;
    ctx.fillStyle = '#ffd166';
    const price = Math.round(def.baseValue * MARKET[phase.id][id] * phase.bonus);
    ctx.fillText(`x${MARKET[phase.id][id].toFixed(1)} · ${money(price)}`, PANEL.x + PANEL.width - 16, y + 15);
  });
}

function drawBasket(ctx, state) {
  const top = PANEL.top + 146 + 30 + 4 * 30 + 18;
  ctx.textAlign = 'left';
  ctx.font = `700 13px ${FONT}`;
  ctx.fillStyle = '#e8ecff';
  ctx.fillText('Keranjang panen', PANEL.x + 8, top);
  ctx.font = `600 11px ${FONT}`;
  ctx.fillStyle = '#9aa3c7';
  let line = MUSHROOM_ORDER.map((id) => `${MUSHROOMS[id].short} ${state.basket[id]}`).join('  ·  ');
  ctx.fillText(line || 'Belum ada panen', PANEL.x + 8, top + 18);
  ctx.font = `700 14px ${FONT}`;
  ctx.fillStyle = '#ffd166';
  ctx.fillText(`Nilai keranjang ${money(state.basketValue)}`, PANEL.x + 8, top + 38);
  ctx.font = `600 10px ${FONT}`;
  ctx.fillStyle = '#7c86ad';
  ctx.fillText(`${state.harvestedTotal} jamur dipanen sejauh ini`, PANEL.x + 8, top + 54);
}

function drawTopBar(ctx, state) {
  // Judul kiri.
  ctx.textAlign = 'left';
  ctx.font = `800 26px ${DISPLAY}`;
  ctx.fillStyle = '#e8ecff';
  ctx.fillText('GUA JAMUR BERCAHAYA', 24, 36);
  ctx.font = `600 12px ${FONT}`;
  ctx.fillStyle = '#9aa3c7';
  ctx.fillText('Panen sekarang, atau tunggu PUNCAK CAHAYA?', 24, 56);
  // Angka raksasa di tengah: nilai panen siklus ini (nyata dari state).
  const total = cycleHarvestValue(state);
  ctx.textAlign = 'center';
  ctx.font = `600 12px ${FONT}`;
  ctx.fillStyle = '#ffd166';
  ctx.fillText('NILAI PANEN SIKLUS INI', 640, 30);
  ctx.font = `800 46px ${DISPLAY}`;
  ctx.fillStyle = '#ffd166';
  ctx.shadowColor = 'rgba(255,180,0,0.55)';
  ctx.shadowBlur = 18;
  ctx.fillText(money(total), 640, 70);
  ctx.shadowBlur = 0;
  // Koin + hari kanan.
  ctx.textAlign = 'right';
  ctx.font = `700 16px ${FONT}`;
  ctx.fillStyle = '#e8ecff';
  ctx.fillText(`KOIN ${money(state.coins)}`, 1256, 34);
  ctx.font = `600 12px ${FONT}`;
  ctx.fillStyle = '#9aa3c7';
  const peaks = peakCount(state);
  ctx.fillText(
    `${plantedCount(state)} petak ditanam · ${peaks} di PUNCAK`,
    1256, 54,
  );
}

export function drawSporeCard(ctx, id, x, y, w, h, selected, count) {
  const def = MUSHROOMS[id];
  ctx.fillStyle = selected ? 'rgba(127,212,255,0.16)' : 'rgba(255,255,255,0.05)';
  roundRect(ctx, x, y, w, h, 10);
  ctx.fill();
  ctx.strokeStyle = selected ? def.glow : 'rgba(255,255,255,0.10)';
  ctx.lineWidth = selected ? 2 : 1;
  ctx.stroke();
  // Ikon jamur mini.
  ctx.fillStyle = def.cap;
  ctx.shadowColor = def.glow;
  ctx.shadowBlur = selected ? 12 : 6;
  ctx.beginPath();
  ctx.arc(x + 26, y + 26, 12, Math.PI, 0);
  ctx.closePath();
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = def.stem;
  ctx.fillRect(x + 22, y + 26, 8, 10);
  ctx.textAlign = 'left';
  ctx.font = `700 13px ${FONT}`;
  ctx.fillStyle = '#e8ecff';
  ctx.fillText(def.name, x + 48, y + 22);
  ctx.font = `600 11px ${FONT}`;
  ctx.fillStyle = '#9aa3c7';
  ctx.fillText(`${def.peakDays} hari ke puncak`, x + 48, y + 40);
  ctx.textAlign = 'right';
  ctx.font = `800 22px ${DISPLAY}`;
  ctx.fillStyle = count > 0 ? '#e8ecff' : '#5a6390';
  ctx.fillText(`x${count}`, x + w - 14, y + 32);
  ctx.font = `600 10px ${FONT}`;
  ctx.fillStyle = '#7c86ad';
  ctx.fillText(`dasar ${money(def.baseValue)}`, x + w - 14, y + 48);
}

function drawBottom(ctx, state, ui) {
  const top = BOTTOM.top;
  ctx.textAlign = 'left';
  ctx.font = `700 13px ${FONT}`;
  ctx.fillStyle = '#e8ecff';
  ctx.fillText('Kantong spora — klik untuk memilih, lalu klik petak kosong', 24, top + 4);
  const cardW = 236;
  const cardH = 62;
  MUSHROOM_ORDER.forEach((id, i) => {
    const x = 24 + i * (cardW + 12);
    drawSporeCard(ctx, id, x, top + 16, cardW, cardH, ui.tool === 'plant:' + id, state.spores[id]);
  });
  // Pesan permainan + petunjuk alat.
  ctx.textAlign = 'left';
  ctx.font = `600 13px ${FONT}`;
  ctx.fillStyle = '#c9d2f2';
  ctx.fillText(state.message, 24, top + 108);
  ctx.font = `600 11px ${FONT}`;
  ctx.fillStyle = '#7c86ad';
  ctx.fillText('Tombol: 1–4 pilih spora · C kaleng · H panen · Spasi akhiri hari · M suara', 24, top + 130);
  // Tombol Akhiri Hari + Suara.
  const bx = 1016;
  const by = top + 92;
  ctx.fillStyle = '#ffd166';
  roundRect(ctx, bx, by, 240, 44, 10);
  ctx.fill();
  ctx.font = `800 16px ${DISPLAY}`;
  ctx.fillStyle = '#0b0e1e';
  ctx.textAlign = 'center';
  ctx.fillText('AKHIRI HARI →', bx + 120, by + 28);
  ctx.fillStyle = 'rgba(255,255,255,0.07)';
  roundRect(ctx, bx, by + 54, 240, 30, 8);
  ctx.fill();
  ctx.font = `600 12px ${FONT}`;
  ctx.fillStyle = '#c9d2f2';
  ctx.fillText(ui.muted ? 'Suara: mati (M)' : 'Suara: hidup (M)', bx + 120, by + 74);
  // Kaleng penyiram (alat aktif) di kiri bawah.
  ctx.textAlign = 'left';
  ctx.font = `700 12px ${FONT}`;
  ctx.fillStyle = ui.tool === 'can' ? '#7fd4ff' : '#7c86ad';
  ctx.fillText(ui.tool === 'can' ? 'Kaleng: klik petak untuk menyiram' : 'Kaleng: tekan C', 24, top + 158);
}

function drawCan(ctx, x, y, spraying, time) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1.35, 1.35);
  // Badan kaleng.
  ctx.fillStyle = '#3d6fb4';
  ctx.beginPath();
  ctx.moveTo(-26, -8);
  ctx.lineTo(14, -8);
  ctx.lineTo(20, 14);
  ctx.lineTo(-20, 14);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#2c548c';
  ctx.fillRect(-26, -12, 40, 6);
  // Moncong.
  ctx.strokeStyle = '#5b8fd0';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(14, -4);
  ctx.lineTo(38, -22);
  ctx.stroke();
  // Gagang.
  ctx.strokeStyle = '#7fa8dd';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(-28, 2, 10, Math.PI / 2, (Math.PI * 3) / 2);
  ctx.stroke();
  if (spraying) {
    // Tetesan dari moncong.
    for (let i = 0; i < 9; i += 1) {
      const t = ((time / 90 + i * 0.35) % 1);
      const dx = 38 + t * 26;
      const dy = -22 + t * t * 46;
      ctx.fillStyle = `rgba(94,200,232,${0.9 - t * 0.6})`;
      ctx.beginPath();
      ctx.arc(dx, dy, 2.6, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

/** Menggambar satu frame penuh permainan. `ui` membawa alat aktif, posisi mouse, tetesan. */
export function render(ctx, state, ui, time) {
  ctx.clearRect(0, 0, VIEW.width, VIEW.height);
  drawCave(ctx, time);
  drawTopBar(ctx, state);
  drawShelves(ctx, state, time);
  drawDial(ctx, state);
  drawMarket(ctx, state);
  drawBasket(ctx, state);
  drawBottom(ctx, state, ui);
  // Kaleng mengikuti kursor saat alat kaleng aktif (atau saat staged spray).
  if (ui.tool === 'can' || ui.spray) {
    const mx = ui.spray ? ui.spray.x : ui.mouse.x;
    const my = ui.spray ? ui.spray.y : ui.mouse.y;
    drawCan(ctx, mx, my, Boolean(ui.spray) || ui.mouseDown, time);
  }
  // Kilau panen terakhir.
  if (state.lastHarvest) {
    ctx.textAlign = 'center';
    ctx.font = `700 13px ${FONT}`;
    ctx.fillStyle = state.lastHarvest.peak ? '#ffd166' : '#c9d2f2';
    ctx.fillText(
      state.lastHarvest.peak ? 'PUNCAK CAHAYA DIPANEN!' : 'Panen berhasil',
      640, 96,
    );
  }
}
