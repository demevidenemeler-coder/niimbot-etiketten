{
const NB = window.niimbluelib;
const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const load = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v ?? d; } catch { return d; } };
const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };

/* ---------- Einstellungen & Zustand ---------- */
const S = Object.assign({dpi:203, head:96, density:2, task:'auto', flip:false, copies:1, roll:'40x12'}, load('nb.settings', {}));
const saveS = () => save('nb.settings', S);
let favs = new Set(load('nb.favs', []));
let mine = load('nb.mine', []);
const F = (min, max, def, grp, ws) => ({min, max, def, grp, ws});
const FONTS = {
  'Archivo':F(100,900,800,'Klar'), 'Inter':F(100,900,700,'Klar'), 'Montserrat':F(100,900,700,'Klar'), 'Lexend':F(100,900,600,'Klar'), 'Space Mono':F(400,700,700,'Klar',[400,700]),
  'Oswald':F(200,700,600,'Schmal'), 'Roboto Condensed':F(100,900,700,'Schmal'), 'Bebas Neue':F(400,400,400,'Schmal',[400]),
  'Fredoka':F(300,700,600,'Rund & süß'), 'Nunito':F(200,1000,800,'Rund & süß'), 'Quicksand':F(300,700,700,'Rund & süß'), 'Comfortaa':F(300,700,700,'Rund & süß'), 'Baloo 2':F(400,800,700,'Rund & süß'),
  'Caveat':F(400,700,700,'Handschrift'), 'Patrick Hand':F(400,400,400,'Handschrift',[400]), 'Permanent Marker':F(400,400,400,'Handschrift',[400]), 'Dancing Script':F(400,700,700,'Handschrift'), 'Pacifico':F(400,400,400,'Handschrift',[400]), 'Lobster':F(400,400,400,'Handschrift',[400]),
  'Roboto Slab':F(100,900,700,'Klassisch'), 'Playfair Display':F(400,900,800,'Klassisch'), 'Abril Fatface':F(400,400,400,'Klassisch',[400])};
const WN = {100:'Hauchdünn',200:'Sehr dünn',300:'Dünn',400:'Normal',500:'Mittel',600:'Halbfett',700:'Fett',800:'Extrafett',900:'Schwarz',1000:'Ultra'};
function weights(f) { const d = FONTS[f] || FONTS.Archivo; if (d.ws) return d.ws; const r = []; for (let w = Math.ceil(d.min / 100) * 100; w <= d.max; w += 100) r.push(w); return r; }
function fitWt(f, w) { const ws = weights(f); return ws.reduce((a, b) => Math.abs(b - w) < Math.abs(a - w) ? b : a, ws[0]); }
const ROLLKEY = 'nb.roll';
const LAYOUTS = [
  ['big','Groß'],['sub','2 Zeilen'],['underline','Unterstrichen'],['icon','Symbol links'],['iconr','Symbol rechts'],['badge','Symbol im Kreis'],['band','Block + Text'],['header','Kopfzeile'],['deco','Verziert'],['divider','Mit Trennlinie'],
  ['info','Datum-Info'],['lines','3 Zeilen'],['price','Preis'],['repeat','Kabel (wiederholt)'],
  ['qr','QR-Code'],['wifi','WLAN-QR'],['bar','Barcode']];
const FRAMES = [['none','Ohne'],['line','Linie'],['thick','Dick'],['round','Rund'],['pill','Kapsel'],['bold','Kräftig rund'],['double','Doppelt'],['dround','Doppelt rund'],['dashed','Gestrichelt'],['dotted','Punkte'],['stitch','Naht'],['corners','Ecken'],['brackets','Klammern'],['ticket','Ticket'],['scallop','Wellen'],['tag','Anhänger'],['banner','Banner'],['shadow','Schatten']];
const LAYF = { // welche Felder ein Layout braucht
  big:['t1'], sub:['t1','t2'], underline:['t1','t2'], iconr:['t1','t2','icon'], badge:['t1','t2','icon'], header:['t1','t2','icon'], divider:['t1','t2','t3'], icon:['t1','t2','icon'], band:['t1','t2','icon'], deco:['t1','icon'],
  info:['t1','t2','t3','icon'], lines:['t1','t2','t3'], price:['t1','t2'], repeat:['t1'],
  qr:['t1','t2','qr'], wifi:['t3','qr','t1','t2'], bar:['t1','qr']};
const LABELS = {wifi:{t3:'WLAN-Name (SSID)', qr:'WLAN-Passwort', t1:'Überschrift', t2:'Untertext'},
  qr:{qr:'QR-Inhalt (Link, Text …)'}, bar:{qr:'Barcode-Inhalt'}, info:{t2:'Zeile 2', t3:'Zeile 3'},
  lines:{t2:'Zeile 2', t3:'Zeile 3'}, price:{t1:'Preis / große Zahl', t2:'Kleiner Text'}, header:{t2:'Kopfzeile (weiß auf schwarz)'}, divider:{t2:'Rechts oben', t3:'Rechts unten'}};

/* ---------- Vorlagen aufbauen ---------- */
const TPL = [];
for (const c of CATS) c.items.forEach((it, i) => {
  const st = c.styles[i % c.styles.length];
  let o = typeof it === 'string' ? {t1: it} : Array.isArray(it) ? {t1: it[0], t2: it[1] ?? undefined, icon: it[2] || undefined, t3: it[3] ?? undefined} : {...it};
  for (const k in o) if (o[k] === undefined || o[k] === '' && k === 'icon') delete o[k];
  const t = Object.assign({lay:'big', font:'Archivo', frame:'none', inv:false, icon:c.ic, t1:'', t2:'', t3:'', qr:'', size:c.size, align:'c', fs:100},
    c.def || {}, st, o, {id: c.id + i, cat: c.id});
  if (Array.isArray(it) && it[1] === '' && !st.t2) t.t2 = '';
  if (Array.isArray(it) && it[2]) t.icon = it[2];
  TPL.push(t);
});

/* ---------- Platzhalter ---------- */
const pad = n => String(n).padStart(2, '0');
const fmt = d => `${pad(d.getDate())}.${pad(d.getMonth() + 1)}.${String(d.getFullYear()).slice(2)}`;
function expand(s, nr) {
  return String(s ?? '').replace(/\{datum(?:([+-]\d+)([TMJ]?))?\}/gi, (_, n, u) => {
    const d = new Date(); n = +(n || 0); u = (u || 'T').toUpperCase();
    if (u === 'M') d.setMonth(d.getMonth() + n); else if (u === 'J') d.setFullYear(d.getFullYear() + n); else d.setDate(d.getDate() + n);
    return fmt(d);
  }).replace(/\{nr\}/gi, nr ?? 1);
}

/* ---------- Zeichnen ---------- */
const ICONS = window.NB_ICONS, IGROUPS = window.NB_IGROUPS, IMG = {};
let igroup = 0;
function loadIcons() {
  return Promise.all(Object.entries(ICONS).map(([n, svg]) => new Promise(r => {
    const i = new Image(); i.onload = () => { IMG[n] = i; r(); }; i.onerror = () => r();
    i.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg.replace(/currentColor/g, '#000'));
  })));
}
function drawIcon(c, name, x, y, s) {
  const i = IMG[name] || IMG.label; if (!i) return;
  const white = String(c.fillStyle).toLowerCase() === '#ffffff';
  s = Math.round(s); x = Math.round(x); y = Math.round(y);
  if (!white) { c.drawImage(i, x, y, s, s); return; }
  const t = document.createElement('canvas'); t.width = t.height = s; const k = t.getContext('2d');
  k.drawImage(i, 0, 0, s, s); k.globalCompositeOperation = 'source-in'; k.fillStyle = '#fff'; k.fillRect(0, 0, s, s);
  c.drawImage(t, x, y);
}
const metr = {};
function ratio(fam, wt) {
  const k = fam + wt; if (metr[k]) return metr[k];
  const cv = document.createElement('canvas').getContext('2d'); cv.font = `${wt} 100px "${fam}"`;
  const a = cv.measureText('ÄÖÜHdl'), b = cv.measureText('gjpqy');
  return metr[k] = {asc: a.actualBoundingBoxAscent / 100, desc: Math.max(b.actualBoundingBoxDescent, 0) / 100, cap: cv.measureText('H').actualBoundingBoxAscent / 100};
}
function text(c, str, b, o = {}) {
  let lines = String(str).split('\n'); if (!lines.join('').trim()) return 0;
  const fam = FONTS[o.font] ? o.font : 'Archivo', wt = o.wt ? fitWt(fam, o.wt) : FONTS[fam].def, m = ratio(fam, wt), gap = 0.12, bo = o.boost || 0;
  const hasDesc = /[gjpqy,;]/.test(str), hasAcc = /[ÄÖÜ]/.test(str);
  const asc = hasAcc ? m.asc : m.cap * 1.02, desc = hasDesc ? m.desc : 0.02;
  const lineH = asc + desc;
  let s = b.h / (lines.length * lineH + (lines.length - 1) * gap);
  c.font = `${wt} 100px "${fam}"`;
  const wmax = Math.max(...lines.map(l => c.measureText(l).width)) / 100;
  s = Math.min(s, b.w / wmax, o.max || 1e9) * (o.scale || 1) / (1 + bo * 0.06);
  c.font = `${wt} ${s}px "${fam}"`; c.textBaseline = 'alphabetic';
  const total = s * (lines.length * lineH + (lines.length - 1) * gap);
  let y = b.y + (b.h - total) / 2 + asc * s;
  const al = o.align || 'c';
  c.textAlign = al === 'l' ? 'left' : al === 'r' ? 'right' : 'center';
  const x = al === 'l' ? b.x : al === 'r' ? b.x + b.w : b.x + b.w / 2;
  if (bo) { c.lineWidth = s * 0.032 * bo; c.lineJoin = 'round'; c.strokeStyle = c.fillStyle; }
  for (const l of lines) { c.fillText(l, x, y); if (bo) c.strokeText(l, x, y); y += s * (lineH + gap); }
  return Math.max(...lines.map(l => c.measureText(l).width));
}
function qrMatrix(str) {
  const q = qrcode(0, str.length > 60 ? 'L' : 'M'); q.addData(str, 'Byte'); q.make();
  const n = q.getModuleCount(); return {n, dark: (r, col) => q.isDark(r, col)};
}
function drawQR(c, str, b) {
  if (!str) return 0;
  let m; try { m = qrMatrix(str); } catch { return 0; }
  const px = Math.floor(Math.min(b.w, b.h) / m.n); if (px < 1) return 0;
  const sz = px * m.n, x0 = Math.round(b.x), y0 = Math.round(b.y + (b.h - sz) / 2);
  for (let r = 0; r < m.n; r++) for (let k = 0; k < m.n; k++) if (m.dark(r, k)) c.fillRect(x0 + k * px, y0 + r * px, px, px);
  return sz;
}
const C128 = '212222 222122 222221 121223 121322 131222 122213 122312 132212 221213 221312 231212 112232 122132 122231 113222 123122 123221 223211 221132 221231 213212 223112 312131 311222 321122 321221 312212 322112 322211 212123 212321 232121 111323 131123 131321 112313 132113 132311 211313 231113 231311 112133 112331 132131 113123 113321 133121 313121 211331 231131 213113 213311 213131 311123 311321 331121 312113 312311 332111 314111 221411 431111 111224 111422 121124 121421 141122 141221 112214 112412 122114 122411 142112 142211 241211 221114 413111 241112 134111 111242 121142 121241 114212 124112 124211 411212 421112 421211 212141 214121 412121 111143 111341 131141 114113 114311 411113 411311 113141 114131 311141 411131 211412 211214 211232 2331112'.split(' ');
function code128(str) {
  const codes = [104]; for (const ch of str) { const v = ch.charCodeAt(0) - 32; if (v < 0 || v > 94) continue; codes.push(v); }
  let sum = 104; codes.slice(1).forEach((v, i) => sum += v * (i + 1)); codes.push(sum % 103, 106);
  return codes.map(v => C128[v]).join('');
}
function drawBar(c, str, b) {
  if (!str) return false;
  const pat = code128(str), mods = [...pat].reduce((a, d) => a + +d, 0);
  const px = Math.max(1, Math.floor(b.w / mods)); let x = Math.round(b.x + (b.w - px * mods) / 2);
  [...pat].forEach((d, i) => { const w = +d * px; if (i % 2 === 0) c.fillRect(x, b.y, w, b.h); x += w; });
  return px * mods <= b.w + 1;
}
function frame(c, f, W, H, lw) {
  const Z = {l: 0, r: 0, t: 0, b: 0}; if (!f || f === 'none') return Z;
  const L = lw, i = Math.round(lw * 0.8), P = Math.PI;
  const box = (t, r, dash, cap) => { c.lineWidth = t; c.setLineDash(dash || []); c.lineCap = cap || 'butt';
    c.beginPath(); c.roundRect(i + t / 2, i + t / 2, W - 2 * i - t, H - 2 * i - t, r); c.stroke(); c.setLineDash([]); c.lineCap = 'butt'; };
  const all = (v, side = 0) => ({l: v + side, r: v + side, t: v, b: v});
  switch (f) {
    case 'line': box(L, 0); return all(i + L * 1.8);
    case 'thick': box(L * 2, 0); return all(i + L * 3);
    case 'round': box(L, H * 0.22); return all(i + L * 1.8, H * 0.07);
    case 'pill': box(L, H / 2); return all(i + L * 1.8, H * 0.22);
    case 'bold': box(L * 3, H * 0.28); return all(i + L * 4, H * 0.06);
    case 'dashed': box(L, H * 0.1, [L * 3, L * 2]); return all(i + L * 1.8, H * 0.03);
    case 'dotted': box(L * 1.4, H * 0.16, [0.01, L * 2.6], 'round'); return all(i + L * 2.2, H * 0.05);
    case 'double': { box(L, 0); const o = i + L * 2.4; c.lineWidth = Math.max(1, L / 2); c.beginPath(); c.rect(o, o, W - 2 * o, H - 2 * o); c.stroke(); return all(o + L * 1.5); }
    case 'dround': { box(L, H * 0.25); const o = i + L * 2.4; c.lineWidth = Math.max(1, L / 2); c.beginPath(); c.roundRect(o, o, W - 2 * o, H - 2 * o, H * 0.18); c.stroke(); return all(o + L * 1.5, H * 0.06); }
    case 'stitch': { c.lineWidth = L * 2; c.beginPath(); c.roundRect(i + L, i + L, W - 2 * i - 2 * L, H - 2 * i - 2 * L, H * 0.22); c.stroke();
      c.strokeStyle = c.fillStyle === '#000000' ? '#fff' : '#000'; c.lineWidth = Math.max(1, L * 0.6); c.setLineDash([L * 1.6, L * 1.2]); c.stroke(); c.setLineDash([]); c.strokeStyle = c.fillStyle;
      return all(i + L * 3, H * 0.06); }
    case 'corners': { const k = H * 0.3, t = L * 1.6, x0 = i + t / 2, y0 = i + t / 2, x1 = W - x0, y1 = H - y0; c.lineWidth = t; c.lineCap = 'square'; c.beginPath();
      c.moveTo(x0, y0 + k); c.lineTo(x0, y0); c.lineTo(x0 + k, y0); c.moveTo(x1 - k, y0); c.lineTo(x1, y0); c.lineTo(x1, y0 + k);
      c.moveTo(x1, y1 - k); c.lineTo(x1, y1); c.lineTo(x1 - k, y1); c.moveTo(x0 + k, y1); c.lineTo(x0, y1); c.lineTo(x0, y1 - k); c.stroke(); c.lineCap = 'butt';
      return all(i + t * 2, H * 0.04); }
    case 'brackets': { const k = H * 0.16, t = L * 1.6, x0 = i + t / 2, y0 = i + t / 2, x1 = W - x0, y1 = H - y0; c.lineWidth = t; c.beginPath();
      c.moveTo(x0 + k, y0); c.lineTo(x0, y0); c.lineTo(x0, y1); c.lineTo(x0 + k, y1); c.moveTo(x1 - k, y0); c.lineTo(x1, y0); c.lineTo(x1, y1); c.lineTo(x1 - k, y1); c.stroke();
      return {l: i + t * 2.5, r: i + t * 2.5, t: i + t * 0.6, b: i + t * 0.6}; }
    case 'ticket': { const r = H * 0.2, x = i + L / 2, y = x, w = W - 2 * x, h = H - 2 * y; c.lineWidth = L; c.beginPath();
      c.moveTo(x + r, y); c.lineTo(x + w - r, y); c.arc(x + w, y, r, P, P / 2, true); c.lineTo(x + w, y + h - r); c.arc(x + w, y + h, r, 1.5 * P, P, true);
      c.lineTo(x + r, y + h); c.arc(x, y + h, r, 0, -P / 2, true); c.lineTo(x, y + r); c.arc(x, y, r, P / 2, 0, true); c.closePath(); c.stroke();
      return all(i + L * 2, r * 0.7); }
    case 'scallop': { const d0 = H * 0.16, x = i + d0 / 2, w = W - 2 * x, n = Math.max(3, Math.round(w / d0)), d = w / n, yt = i + d / 2, yb = H - i - d / 2;
      c.lineWidth = L; c.beginPath(); c.moveTo(x, yt);
      for (let k = 0; k < n; k++) c.arc(x + d * (k + 0.5), yt, d / 2, P, 2 * P, false);
      c.lineTo(x + w, yb);
      for (let k = n - 1; k >= 0; k--) c.arc(x + d * (k + 0.5), yb, d / 2, 0, P, false);
      c.closePath(); c.stroke(); return all(yt + L * 1.4, L); }
    case 'tag': { const a = H * 0.34, x = i + L / 2, y = x, w = W - 2 * x, h = H - 2 * y; c.lineWidth = L; c.lineJoin = 'round'; c.beginPath();
      c.moveTo(x + a, y); c.lineTo(x + w, y); c.lineTo(x + w, y + h); c.lineTo(x + a, y + h); c.lineTo(x, y + h / 2); c.closePath(); c.stroke();
      c.beginPath(); c.arc(x + a * 0.8, y + h / 2, H * 0.07, 0, 2 * P); c.stroke(); c.lineJoin = 'miter';
      return {l: x + a * 0.8 + H * 0.12, r: i + L * 2, t: i + L * 1.8, b: i + L * 1.8}; }
    case 'banner': { const n = H * 0.26, x = i + L / 2, y = x, w = W - 2 * x, h = H - 2 * y; c.lineWidth = L; c.lineJoin = 'round'; c.beginPath();
      c.moveTo(x, y); c.lineTo(x + w, y); c.lineTo(x + w - n, y + h / 2); c.lineTo(x + w, y + h); c.lineTo(x, y + h); c.lineTo(x + n, y + h / 2); c.closePath(); c.stroke(); c.lineJoin = 'miter';
      return {l: x + n + L * 1.5, r: x + n + L * 1.5, t: i + L * 1.8, b: i + L * 1.8}; }
    case 'shadow': { const sh = Math.round(L * 1.6); c.lineWidth = L; c.beginPath(); c.rect(i + L / 2, i + L / 2, W - 2 * i - L - sh, H - 2 * i - L - sh); c.stroke();
      c.fillRect(i + sh, H - i - sh, W - 2 * i - sh, sh); c.fillRect(W - i - sh, i + sh, sh, H - 2 * i - sh);
      return {l: i + L * 2, r: i + sh + L * 2, t: i + L * 2, b: i + sh + L * 2}; }
  }
  return Z;
}
function split(b, ratioTop, gap) { const h1 = (b.h - gap) * ratioTop; return [{...b, h: h1}, {...b, y: b.y + h1 + gap, h: b.h - h1 - gap}]; }

function render(st, W, H, nr) {
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const c = cv.getContext('2d');
  const fg = st.inv ? '#fff' : '#000';
  c.fillStyle = st.inv ? '#000' : '#fff'; c.fillRect(0, 0, W, H);
  c.fillStyle = c.strokeStyle = fg;
  const lw = Math.max(2, Math.round(H / 40));
  const fr = frame(c, st.frame, W, H, lw), m0 = Math.round(H * 0.08);
  const m = Math.max(m0, fr.t), gap = Math.round(H * 0.07);
  const bl = Math.max(m0, fr.l), br = Math.max(m0, fr.r), bt = Math.max(m0, fr.t), bb = Math.max(m0, fr.b);
  const B = {x: bl, y: bt, w: W - bl - br, h: H - bt - bb};
  const o = {font: st.font, wt: st.wt, boost: st.boost || 0, align: st.align, scale: (st.fs || 100) / 100};
  const t1 = expand(st.t1, nr), t2 = expand(st.t2, nr), t3 = expand(st.t3, nr), q = expand(st.qr, nr);
  const two = (b, a, z, r = 0.62) => { if (z.trim()) { const [u, d] = split(b, r, gap * 0.5); text(c, a, u, o); text(c, z, d, o); } else text(c, a, b, o); };
  const L = st.lay;
  if (L === 'big') text(c, t1, B, o);
  else if (L === 'sub') two(B, t1, t2);
  else if (L === 'icon' || L === 'info') {
    const s = Math.min(B.h, B.w * 0.3); drawIcon(c, st.icon, B.x, B.y + (B.h - s) / 2, s);
    const r = {x: B.x + s + gap, y: B.y, w: B.w - s - gap, h: B.h};
    if (L === 'icon') two(r, t1, t2);
    else { const rows = [t1, t2, t3].filter(x => x.trim()); if (rows.length < 2) text(c, t1, r, o);
      else { const [u, d] = split(r, 0.58, gap * 0.4); text(c, t1, u, o); text(c, rows.slice(1).join('  '), d, o); } }
  } else if (L === 'band') {
    const bw = Math.round(H * 1.0); c.fillRect(0, 0, bw, H); c.fillStyle = st.inv ? '#000' : '#fff';
    const s = H * 0.66; drawIcon(c, st.icon, (bw - s) / 2, (H - s) / 2, s); c.fillStyle = fg;
    two({x: bw + gap, y: B.y, w: W - bw - gap - m, h: B.h}, t1, t2);
  } else if (L === 'iconr') {
    const s = Math.min(B.h, B.w * 0.3); drawIcon(c, st.icon, B.x + B.w - s, B.y + (B.h - s) / 2, s);
    two({x: B.x, y: B.y, w: B.w - s - gap, h: B.h}, t1, t2);
  } else if (L === 'badge') {
    const d = B.h; c.beginPath(); c.arc(B.x + d / 2, B.y + d / 2, d / 2, 0, Math.PI * 2); c.fill();
    c.fillStyle = st.inv ? '#000' : '#fff'; const s = d * 0.64; drawIcon(c, st.icon, B.x + (d - s) / 2, B.y + (d - s) / 2, s); c.fillStyle = fg;
    two({x: B.x + d + gap, y: B.y, w: B.w - d - gap, h: B.h}, t1, t2);
  } else if (L === 'header') {
    const hh = Math.round(B.h * 0.44), x0 = Math.max(fr.l, Math.round(lw * 0.8)) , w0 = W - x0 - Math.max(fr.r, Math.round(lw * 0.8));
    c.beginPath(); c.roundRect(B.x - gap * 0.6, B.y, B.w + gap * 1.2, hh, hh * 0.3); c.fill();
    c.fillStyle = st.inv ? '#000' : '#fff';
    const s = hh * 0.92, hb = {x: B.x, y: B.y + hh * 0.12, w: B.w, h: hh * 0.76};
    if (t2.trim()) { drawIcon(c, st.icon, B.x, B.y + (hh - s) / 2, s); text(c, t2, {...hb, x: B.x + s + gap * 0.6, w: B.w - s - gap * 0.6}, o); }
    else drawIcon(c, st.icon, B.x + (B.w - s) / 2, B.y + (hh - s) / 2, s);
    c.fillStyle = fg;
    text(c, t1, {x: B.x, y: B.y + hh + gap * 0.6, w: B.w, h: B.h - hh - gap * 0.6}, o);
  } else if (L === 'divider') {
    if (!(t2 + t3).trim()) text(c, t1, B, o);
    else { const wl = B.w * 0.6; text(c, t1, {...B, w: wl - gap}, o);
      c.lineWidth = Math.max(1, lw * 0.75); c.beginPath(); c.moveTo(B.x + wl, B.y + B.h * 0.08); c.lineTo(B.x + wl, B.y + B.h * 0.92); c.stroke();
      text(c, [t2, t3].filter(x => x.trim()).join('\n'), {x: B.x + wl + gap, y: B.y, w: B.w - wl - gap, h: B.h}, o); }
  } else if (L === 'underline') {
    if (!t2.trim()) { text(c, t1, B, o); const y = B.y + B.h - lw; c.fillRect(B.x + B.w * 0.2, y, B.w * 0.6, lw); }
    else { const [u, d] = split(B, 0.6, gap); text(c, t1, u, o); c.fillRect(B.x + B.w * 0.15, u.y + u.h + gap / 2 - lw / 2, B.w * 0.7, Math.max(1, lw * 0.7)); text(c, t2, d, o); }
  } else if (L === 'deco') {
    const s = Math.min(B.h * 0.7, B.w * 0.18);
    drawIcon(c, st.icon, B.x, B.y + (B.h - s) / 2, s); drawIcon(c, st.icon, B.x + B.w - s, B.y + (B.h - s) / 2, s);
    text(c, t1, {x: B.x + s + gap, y: B.y, w: B.w - 2 * (s + gap), h: B.h}, o);
  } else if (L === 'lines') {
    const rows = [t1, t2, t3].filter(x => x.trim());
    if (rows.length === 1) text(c, t1, B, o);
    else { const [u, d] = split(B, rows.length === 2 ? 0.55 : 0.42, gap * 0.4); text(c, rows[0], u, o); text(c, rows.slice(1).join('\n'), d, o); }
  } else if (L === 'price') {
    if (t2.trim()) { const [u, d] = split(B, 0.3, gap * 0.3); text(c, t2, u, {...o, align: 'l'}); text(c, t1, d, {...o, align: 'r'}); }
    else text(c, t1, B, o);
  } else if (L === 'repeat') {
    const k = Math.max(2, Math.round(W / H / 1.8)), sw = W / k;
    for (let i = 0; i < k; i++) {
      text(c, t1, {x: i * sw + m, y: B.y, w: sw - 2 * m, h: B.h}, {...o, align: 'c'});
      if (i) { c.setLineDash([lw, lw * 2]); c.lineWidth = Math.max(1, lw / 2); c.beginPath(); c.moveTo(i * sw, 0); c.lineTo(i * sw, H); c.stroke(); c.setLineDash([]); }
    }
  } else if (L === 'qr' || L === 'wifi') {
    const data = L === 'wifi' ? `WIFI:T:WPA;S:${st.t3.replace(/([\\;,:"])/g, '\\$1')};P:${q.replace(/([\\;,:"])/g, '\\$1')};;` : (q || t1);
    const used = drawQR(c, data, {x: Math.max(2, m * 0.4), y: Math.round(H * 0.04), w: H * 0.92, h: H * 0.92});
    const x = (used || H * 0.9) + m * 1.2;
    let a = t1, z = t2;
    if (L === 'wifi') { a = t1 || 'WLAN'; z = [t3 && 'Netz: ' + t3, q && 'PW: ' + q].filter(Boolean).join('\n'); }
    two({x, y: B.y, w: W - x - m, h: B.h}, a, z, L === 'wifi' ? 0.45 : 0.62);
  } else if (L === 'bar') {
    const [u, d] = t1.trim() ? split(B, 0.7, gap * 0.4) : [B, null];
    drawBar(c, q || t1, {x: B.x, y: u.y, w: B.w, h: u.h});
    if (d) text(c, t1, d, o);
  }
  return cv;
}
// 1-Bit-Umwandlung: was du siehst, wird gedruckt
function mono(cv) {
  const c = cv.getContext('2d'), d = c.getImageData(0, 0, cv.width, cv.height), p = d.data;
  for (let i = 0; i < p.length; i += 4) { const v = (p[i] * 0.3 + p[i + 1] * 0.59 + p[i + 2] * 0.11) < 150 ? 0 : 255; p[i] = p[i + 1] = p[i + 2] = v; p[i + 3] = 255; }
  c.putImageData(d, 0, 0); return cv;
}
function dims(size) {
  const [l, h] = size.split('x').map(Number), ppm = S.dpi / 25.4;
  return {l, h, W: Math.round(l * ppm), H: Math.min(Math.round(h * ppm), S.head), cut: Math.round(h * ppm) > S.head};
}
const renderMono = (st, nr) => { const d = dims(st.size); return mono(render(st, d.W, d.H, nr)); };
const eff = t => S.roll ? {...t, size: S.roll} : t;
const sizeName = z => { const [l, h] = z.split('x'); return `${h} × ${l} mm`; };

/* ---------- Galerie ---------- */
let cat = 'all', query = '';
function catChips() {
  const list = [['all', 'Alle', 'apps'], ['fav', 'Favoriten', 'star'], ['mine', 'Meine', 'person'], ...CATS.map(c => [c.id, c.n, c.ic])];
  $('#cats').innerHTML = list.map(([id, n, ic]) => `<button class="chip${id === cat ? ' on' : ''}" data-cat="${id}">${ICONS[ic] || ''}${esc(n)}</button>`).join('');
}
function visible() {
  let l = cat === 'mine' ? mine : cat === 'fav' ? [...mine, ...TPL].filter(t => favs.has(t.id)) : cat === 'all' ? [...mine, ...TPL] : TPL.filter(t => t.cat === cat);
  if (query) { const q = query.toLowerCase(); l = l.filter(t => [t.t1, t.t2, t.t3, (CATS.find(c => c.id === t.cat) || {}).n].join(' ').toLowerCase().includes(q)); }
  return l;
}
const io = new IntersectionObserver(es => es.forEach(e => {
  if (!e.isIntersecting) return; io.unobserve(e.target);
  const t = byId(e.target.dataset.id); if (!t) return;
  const cv = renderMono(eff(t)); cv.className = 'thumb'; e.target.querySelector('.pv').replaceChildren(cv);
}), {rootMargin: '300px'});
function byId(id) { return mine.find(t => t.id === id) || TPL.find(t => t.id === id); }
function gallery() {
  catChips();
  $('#rollbtn').textContent = S.roll ? `Rolle: ${sizeName(S.roll)}` : 'Rollengröße wählen';
  const l = visible();
  $('#count').textContent = `${l.length} Vorlage${l.length === 1 ? '' : 'n'}`;
  const g = $('#grid');
  g.innerHTML = l.length ? l.map(t => {
    const d = dims(eff(t).size);
    return `<div class="card" data-id="${esc(t.id)}" tabindex="0" role="button" aria-label="${esc(expand(t.t1))}">
      <div class="pv" style="aspect-ratio:${d.W}/${d.H}"></div>
      <div class="meta"><span>${esc(expand(t.t1).split('\n')[0])}</span><small>${d.h}×${d.l}</small>
      <button class="fav${favs.has(t.id) ? ' on' : ''}" data-fav="${esc(t.id)}" aria-label="Favorit">★</button>
      ${t.mine ? `<button class="del" data-del="${esc(t.id)}" aria-label="Löschen">✕</button>` : ''}</div></div>`;
  }).join('') : `<p class="empty">${cat === 'mine' ? 'Noch keine eigenen Vorlagen. Im Editor „Als Vorlage speichern“ tippen.' : cat === 'fav' ? 'Tippe auf ★ bei einer Vorlage, um sie hier zu sammeln.' : 'Nichts gefunden.'}</p>`;
  g.querySelectorAll('.card').forEach(el => io.observe(el));
}
$('#cats').addEventListener('click', e => { const b = e.target.closest('[data-cat]'); if (!b) return; cat = b.dataset.cat; gallery(); });
$('#search').addEventListener('input', e => { query = e.target.value.trim(); gallery(); });
$('#grid').addEventListener('click', e => {
  const f = e.target.closest('[data-fav]'), d = e.target.closest('[data-del]');
  if (f) { const id = f.dataset.fav; favs.has(id) ? favs.delete(id) : favs.add(id); save('nb.favs', [...favs]); f.classList.toggle('on'); return; }
  if (d) { const old = mine.slice(); mine = mine.filter(t => t.id !== d.dataset.del); save('nb.mine', mine); gallery();
    toast('Vorlage gelöscht', 5000, ['Rückgängig', () => { mine = old; save('nb.mine', mine); gallery(); }]); return; }
  const c = e.target.closest('.card'); if (c) openEditor(byId(c.dataset.id));
});
$('#grid').addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.classList.contains('card')) openEditor(byId(e.target.dataset.id)); });

/* ---------- Editor ---------- */
let cur = null, lastField = null, hist = [];
function openEditor(t) {
  cur = JSON.parse(JSON.stringify(eff(t))); cur.wt = cur.wt || FONTS[cur.font]?.def || 700; cur.boost = cur.boost || 0; cur.copies = cur.copies || 1; cur.seq = /\{nr\}/i.test(cur.t1 + cur.t2 + cur.t3 + cur.qr); cur.nFrom = 1; cur.nTo = cur.seq ? 5 : 1;
  hist = []; tab('text'); buildEditor(); show('edit'); save('nb.last', cur);
}
function show(v) { document.body.dataset.view = v; window.scrollTo(0, 0); }
function push() { hist.push(JSON.stringify(cur)); if (hist.length > 50) hist.shift(); }
function fieldsHtml() {
  const need = LAYF[cur.lay] || ['t1'], lab = LABELS[cur.lay] || {};
  const def = {t1: 'Text', t2: 'Untertext', t3: 'Zeile 3', qr: 'Inhalt'};
  return need.filter(k => k !== 'icon').map(k => `<label class="fld"><span>${lab[k] || def[k]}</span>
    <textarea id="f-${k}" data-k="${k}" rows="${k === 'qr' && cur.lay === 'qr' ? 2 : 1}">${esc(cur[k] || '')}</textarea></label>`).join('');
}
function buildEditor() {
  $('#fields').innerHTML = fieldsHtml();
  $('#lay').innerHTML = LAYOUTS.map(([id, n]) => `<button class="opt${cur.lay === id ? ' on' : ''}" data-lay="${id}"><span class="mini" data-mini="lay:${id}"></span>${n}</button>`).join('');
  const sample = esc((expand(cur.t1).split('\n')[0] || 'Abc').slice(0, 16));
  const groups = [...new Set(Object.values(FONTS).map(f => f.grp))];
  $('#fonts').innerHTML = groups.map(g => `<div class="fgrp"><h4>${g}</h4><div class="fgrid">${Object.keys(FONTS).filter(f => FONTS[f].grp === g).map(f =>
    `<button class="fbtn${cur.font === f ? ' on' : ''}" data-font="${f}"><b style="font-family:'${f}';font-weight:${cur.font === f ? fitWt(f, cur.wt) : FONTS[f].def}">${sample}</b><small>${f}${weights(f).length > 1 ? '' : ' · nur eine Dicke'}</small></button>`).join('')}</div></div>`).join('');
  wtUi();
  $('#frames').innerHTML = FRAMES.map(([id, n]) => `<button class="opt${cur.frame === id ? ' on' : ''}" data-frame="${id}"><span class="mini" data-mini="frame:${id}"></span>${n}</button>`).join('');
  if (curTab === 'lay' || curTab === 'frame') minis();
  $('#size').innerHTML = SIZES.concat(SIZES.includes(cur.size) ? [] : [cur.size]).map(s => { const [l, h] = s.split('x'); return `<option value="${s}"${s === cur.size ? ' selected' : ''}>${h} × ${l} mm</option>`; }).join('');
  $('#inv').checked = !!cur.inv; $('#fs').value = cur.fs || 100; $('#copies').value = cur.copies;
  $('#seq').checked = !!cur.seq; $('#nfrom').value = cur.nFrom; $('#nto').value = cur.nTo;
  $('#align').innerHTML = [['l', 'Links'], ['c', 'Mitte'], ['r', 'Rechts']].map(([a, n]) => `<button class="${(cur.align || 'c') === a ? 'on' : ''}" data-align="${a}">${n}</button>`).join('');
  $('#fsname').textContent = (cur.fs || 100) + ' %';
  const needIcon = (LAYF[cur.lay] || []).includes('icon');
  $('#iconbox').hidden = !needIcon; $('#noicon').hidden = needIcon;
  if (needIcon) {
    const gi = IGROUPS.findIndex(g => g[1].includes(cur.icon)); if (gi >= 0 && !buildEditor.keepGroup) igroup = gi; buildEditor.keepGroup = false;
    $('#igroups').innerHTML = IGROUPS.map(([g], i) => `<button class="chip${i === igroup ? ' on' : ''}" data-ig="${i}">${esc(g)}</button>`).join('');
    $('#icons').innerHTML = IGROUPS[igroup][1].map(n => `<button class="ic${cur.icon === n ? ' on' : ''}" data-icon="${n}" aria-label="${n}">${ICONS[n]}</button>`).join('');
  }
  $('#seqbox').hidden = !cur.seq;
  $('#favbtn').textContent = favs.has(cur.id) ? '★ Favorit' : '☆ Favorit';
  preview();
}
function minis() {
  document.querySelectorAll(`.pane.on [data-mini]`).forEach(el => {
    const [k, v] = el.dataset.mini.split(':'), t = {...cur, [k]: v};
    if (k === 'lay' && (v === 'qr' || v === 'wifi' || v === 'bar') && !t.qr) t.qr = t.t1 || '123';
    const cv = renderMono(t, cur.seq ? cur.nFrom : 1); el.replaceChildren(cv);
  });
}
let mt; const minisSoon = () => { clearTimeout(mt); mt = setTimeout(minis, 350); };
let curTab = 'text';
function tab(t) {
  curTab = t;
  document.querySelectorAll('[data-tab]').forEach(b => { b.classList.toggle('on', b.dataset.tab === t); b.setAttribute('aria-selected', b.dataset.tab === t); });
  document.querySelectorAll('[data-pane]').forEach(p => p.classList.toggle('on', p.dataset.pane === t));
  if (cur && (t === 'lay' || t === 'frame')) minis();
}
$('#tabs').addEventListener('click', e => { const b = e.target.closest('[data-tab]'); if (b) { tab(b.dataset.tab); b.scrollIntoView({inline: 'nearest', block: 'nearest'}); } });
$('#pv').addEventListener('click', () => { tab('text'); const f = $('#fields textarea'); if (f) { f.focus(); f.select(); } });
$('#addicon').addEventListener('click', () => { set('lay', 'icon', true); });
function wtList() { return [...weights(cur.font).map(w => [w, 0]), [weights(cur.font).at(-1), 1], [weights(cur.font).at(-1), 2]]; }
function wtUi() {
  const L = wtList(), w = fitWt(cur.font, cur.wt), i = Math.max(0, L.findIndex(([a, b]) => a === w && b === (cur.boost || 0)));
  $('#wt').max = L.length - 1; $('#wt').value = i;
  const [a, b] = L[i];
  $('#wtname').textContent = b ? (b === 1 ? 'Extra fett' : 'Super fett') : `${WN[a] || a}`;
  $('#wthint').textContent = !b && a <= 300 ? 'Sehr dünne Schrift kann auf Thermopapier blass werden – zum Drucken lieber etwas dicker.' : weights(cur.font).length === 1 ? 'Diese Schrift gibt es nur in einer Dicke – mit dem Regler wird sie per Kontur dicker.' : '';
}
$('#wt').addEventListener('input', e => { const [a, b] = wtList()[+e.target.value]; if (!$('#wt').dataset.pushed) { push(); $('#wt').dataset.pushed = 1; } cur.wt = a; cur.boost = b; wtUi(); preview(); minisSoon();
  document.querySelectorAll('.fbtn.on b').forEach(x => x.style.fontWeight = a); save('nb.last', cur); });
$('#wt').addEventListener('change', () => delete $('#wt').dataset.pushed);
function preview() {
  const d = dims(cur.size), nr = cur.seq ? cur.nFrom : 1;
  const cv = renderMono(cur, nr); cv.id = 'pvc';
  $('#pv').style.aspectRatio = `${d.l}/${d.h}`;
  $('#pv').replaceChildren(cv);
  cv.style.height = (d.H / Math.round(d.h * S.dpi / 25.4) * 100) + '%';
  const notes = [];
  if (d.cut) notes.push(`Dein Druckkopf schafft nur ${(S.head / S.dpi * 25.4).toFixed(0)} mm Breite – der Rest bleibt weiß.`);
  if (cur.lay === 'bar') { const pat = code128(expand(cur.qr || cur.t1, nr)); const mods = [...pat].reduce((a, x) => a + +x, 0); if (mods * 2 > d.W) notes.push('Barcode ist sehr dicht – evtl. schlecht lesbar. Kürzerer Inhalt oder längeres Etikett hilft.'); }
  const n = pages().length * cur.copies;
  $('#pvnote').textContent = notes.join(' ');
  const con = client?.isConnected?.();
  $('#printbtn').textContent = (con ? '' : 'Verbinden & ') + (n > 1 ? `${n} Etiketten drucken` : 'drucken').replace(/^d/, con ? 'D' : 'd');
  $('#pvdim').textContent = `${d.h} × ${d.l} mm · ${d.W}×${d.H} px`;
}
function pages() { if (!cur.seq) return [1]; const a = Math.max(0, +cur.nFrom || 0), b = Math.min(a + 499, Math.max(a, +cur.nTo || a)); return Array.from({length: b - a + 1}, (_, i) => a + i); }
function set(k, v, rebuild) { push(); cur[k] = v; save('nb.last', cur); rebuild ? buildEditor() : preview(); }

$('#fields').addEventListener('input', e => { const k = e.target.dataset.k; if (!k) return; cur[k] = e.target.value; minisSoon(); cur.seq = /\{nr\}/i.test(cur.t1 + cur.t2 + cur.t3 + cur.qr) || cur.seq; $('#seq').checked = cur.seq; $('#seqbox').hidden = !cur.seq; preview(); save('nb.last', cur); });
$('#fields').addEventListener('focusin', e => { if (e.target.dataset.k) { lastField = e.target; push(); } });
$('#tokens').addEventListener('click', e => {
  const b = e.target.closest('[data-tok]'); if (!b) return;
  const f = lastField && document.body.contains(lastField) ? lastField : $('#fields textarea'); if (!f) return;
  push(); const s = f.selectionStart ?? f.value.length, tok = b.dataset.tok;
  f.value = f.value.slice(0, s) + tok + f.value.slice(f.selectionEnd ?? s); f.focus(); f.selectionStart = f.selectionEnd = s + tok.length;
  f.dispatchEvent(new Event('input', {bubbles: true}));
});
$('#lay').addEventListener('click', e => { const b = e.target.closest('[data-lay]'); if (b) set('lay', b.dataset.lay, true); });
$('#fonts').addEventListener('click', e => { const b = e.target.closest('[data-font]'); if (!b) return; push(); cur.font = b.dataset.font; cur.wt = FONTS[cur.font].def; cur.boost = 0; save('nb.last', cur); buildEditor(); });
$('#frames').addEventListener('click', e => { const b = e.target.closest('[data-frame]'); if (b) set('frame', b.dataset.frame, true); });
$('#align').addEventListener('click', e => { const b = e.target.closest('[data-align]'); if (b) set('align', b.dataset.align, true); });
$('#igroups').addEventListener('click', e => { const b = e.target.closest('[data-ig]'); if (!b) return; igroup = +b.dataset.ig; buildEditor.keepGroup = true; buildEditor(); });
$('#icons').addEventListener('click', e => { const b = e.target.closest('[data-icon]'); if (b) set('icon', b.dataset.icon, true); });
$('#size').addEventListener('change', e => { set('size', e.target.value); S.roll = e.target.value; saveS(); settingsUi(); toast(`Rollengröße gemerkt: ${sizeName(S.roll)}`); });
$('#inv').addEventListener('change', e => set('inv', e.target.checked));
$('#fs').addEventListener('input', e => { cur.fs = +e.target.value; $('#fsname').textContent = cur.fs + ' %'; preview(); minisSoon(); });
$('#copies').addEventListener('input', e => { cur.copies = Math.max(1, Math.min(99, +e.target.value || 1)); preview(); });
$('#seq').addEventListener('change', e => { cur.seq = e.target.checked; $('#seqbox').hidden = !cur.seq; preview(); });
$('#nfrom').addEventListener('input', e => { cur.nFrom = +e.target.value; preview(); });
$('#nto').addEventListener('input', e => { cur.nTo = +e.target.value; preview(); });
$('#undo').addEventListener('click', () => { const h = hist.pop(); if (h) { cur = JSON.parse(h); buildEditor(); } });
$('#back').addEventListener('click', () => { show('gallery'); gallery(); $('#lastbtn').hidden = false; });
$('#favbtn').addEventListener('click', () => { favs.has(cur.id) ? favs.delete(cur.id) : favs.add(cur.id); save('nb.favs', [...favs]); buildEditor(); });
$('#savebtn').addEventListener('click', () => {
  const t = JSON.parse(JSON.stringify(cur)); t.id = 'm' + Date.now(); t.mine = true; t.cat = 'mine';
  mine.unshift(t); save('nb.mine', mine); cur.id = t.id; cur.mine = true; toast('Gespeichert unter „Meine“', 4000, ['Anzeigen', () => { cat = 'mine'; show('gallery'); gallery(); }]);
});
$('#pngbtn').addEventListener('click', async () => {
  const src = renderMono(cur, cur.seq ? cur.nFrom : 1), k = 4, cv = document.createElement('canvas');
  cv.width = src.width * k; cv.height = src.height * k; const c = cv.getContext('2d'); c.imageSmoothingEnabled = false; c.drawImage(src, 0, 0, cv.width, cv.height);
  const blob = await new Promise(r => cv.toBlob(r, 'image/png')), name = (expand(cur.t1).split('\n')[0] || 'etikett').replace(/[^\wäöüÄÖÜß-]+/g, '_') + '.png';
  try {
    const dl = window.claude ? await Promise.race([window.claude.use('downloads'), new Promise(r => setTimeout(() => r(null), 3000))]) : null;
    if (dl) { await dl.save({filename: name, data: blob}); return; }
  } catch (e) { toast('Speichern abgelehnt'); return; }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
});

/* ---------- Drucker ---------- */
let client = null, busy = false;
const btOk = () => !!(navigator.bluetooth && NB);
function status(msg, kind) { if (cur) setTimeout(preview); $('#pstat').textContent = msg; $('#pdot').dataset.s = kind || ''; $('#pchip').dataset.s = kind || ''; $('#pchipt').textContent = kind === 'ok' ? (client?.getModelMetadata()?.model || 'Verbunden') : 'Drucker'; }
async function connect() {
  if (!btOk()) { sheet(true); status('Bluetooth ist hier nicht verfügbar. Öffne die App in Chrome auf Android (über https).', 'err'); return false; }
  try {
    status('Suche Drucker …', 'busy');
    client = client || new NB.NiimbotBluetoothClient();
    client.removeAllListeners?.();
    client.on('disconnect', () => status('Getrennt', ''));
    client.on('printprogress', e => $('#prog').textContent = `Seite ${e.page}/${e.pagesTotal} · ${e.pagePrintProgress}%`);
    await client.connect();
    const meta = client.getModelMetadata(), info = client.getPrinterInfo();
    if (meta?.dpi) S.dpi = meta.dpi;
    if (info?.printheadWidth) S.head = info.printheadWidth;
    if (meta) { S.dmin = meta.densityMin; S.dmax = meta.densityMax; if (S.density > meta.densityMax) S.density = meta.densityDefault; }
    saveS(); settingsUi();
    status(`Verbunden: ${meta?.model || 'unbekanntes Modell'}${info?.printheadWidth ? ` · Kopf ${info.printheadWidth} px` : ''}`, 'ok');
    rollFromPrinter();
    client.on('rfidinfofetched', rollFromPrinter);
    client.on('heartbeat', e => { const b = e.data?.batteryPercents; if (b != null) $('#pchipt').textContent = `${client.getModelMetadata()?.model || 'Drucker'} · ${b}%`; });
    if (cur) preview();
    return true;
  } catch (e) {
    const m = String(e?.message || e);
    status(/user cancel|cancelled|canceled/i.test(m) ? 'Abgebrochen' : /SecurityError|permission|not allowed|disallowed|feature policy/i.test(m + e?.name) ? 'Bluetooth ist in dieser Ansicht gesperrt. Öffne die App direkt in Chrome.' : 'Verbindung fehlgeschlagen: ' + m, 'err');
    return false;
  }
}
function rollFromPrinter() {
  try {
    const r = client.getRfidInfo?.() || {}, p = r.paperInfo, lab = r.labelRfidInfo;
    let msg = '';
    if (p?.valid && p.paperWidthPixel && p.paperHeightPixel) {
      const ppm = S.dpi / 25.4, a = Math.round(p.paperWidthPixel / ppm), b = Math.round(p.paperHeightPixel / ppm);
      const z = `${Math.max(a, b)}x${Math.min(a, b)}`;
      if (Math.min(a, b) >= 8 && Math.max(a, b) <= 200) { S.roll = z; saveS(); settingsUi(); gallery(); if (cur) { cur.size = z; buildEditor(); } msg = `Rolle erkannt: ${sizeName(z)}`; }
    }
    if (lab?.tagPresent && lab.allPaper) { const left = lab.allPaper - lab.usedPaper; msg += (msg ? ' · ' : '') + `noch ca. ${left} Etiketten`; }
    if (msg) { $('#rollhint').textContent = msg; toast(msg); }
  } catch {}
}
async function doPrint() {
  if (busy) return;
  if (!client?.isConnected()) { if (!(await connect())) { sheet(true); return; } }
  busy = true; $('#printbtn').disabled = true; $('#prog').textContent = 'Starte …';
  const pg = pages(), qty = Math.max(1, cur.copies);
  let task;
  try {
    const name = S.task !== 'auto' ? S.task : (client.getPrintTaskType() || 'D110');
    task = client.protocol.newPrintTask(name, {totalPages: pg.length * qty, density: S.density, labelType: NB.LabelType.WithGaps});
    const dir = client.getModelMetadata()?.printDirection || 'left';
    await task.printInit();
    for (const nr of pg) {
      let cv = renderMono(cur, nr);
      if (S.flip) { const r = document.createElement('canvas'); r.width = cv.width; r.height = cv.height; const c = r.getContext('2d'); c.translate(r.width, r.height); c.rotate(Math.PI); c.drawImage(cv, 0, 0); cv = r; }
      const enc = NB.ImageEncoder.encodeCanvas(cv, NB.PageColorType.SingleColor, dir);
      await task.printPage(enc, qty);
      await task.waitForPageFinished();
    }
    await task.waitForFinished();
    $('#prog').textContent = ''; toast(`Fertig: ${pg.length * qty} Etikett${pg.length * qty > 1 ? 'en' : ''}`);
  } catch (e) {
    $('#prog').textContent = ''; toast('Druckfehler: ' + (e?.message || e), 6000);
  } finally {
    try { await task?.printEnd(); } catch {}
    busy = false; $('#printbtn').disabled = false;
  }
}
$('#printbtn').addEventListener('click', doPrint);
$('#pchip').addEventListener('click', () => sheet(true));
$('#closesheet').addEventListener('click', () => sheet(false));
$('#scrim').addEventListener('click', () => sheet(false));
$('#connect').addEventListener('click', connect);
$('#disconnect').addEventListener('click', async () => { try { await client?.disconnect(); } catch {} status('Getrennt', ''); });
function sheet(o) { document.body.classList.toggle('sheet', o); }
function settingsUi() {
  $('#roll').innerHTML = `<option value="">Je nach Vorlage</option>` + SIZES.concat(S.roll && !SIZES.includes(S.roll) ? [S.roll] : []).map(z => `<option value="${z}"${S.roll === z ? ' selected' : ''}>${sizeName(z)}</option>`).join('');
  const mn = S.dmin || 1, mx = S.dmax || 5;
  $('#density').min = mn; $('#density').max = mx; $('#density').value = S.density; $('#dval').textContent = `${S.density} (von ${mn}–${mx})`;
  $('#flip').checked = S.flip;
  const names = NB?.printTaskNames || [];
  $('#task').innerHTML = ['auto', ...names].map(n => `<option value="${n}"${S.task === n ? ' selected' : ''}>${n === 'auto' ? 'Automatisch (empfohlen)' : n}</option>`).join('');
  $('#head').value = S.head; $('#dpi').value = S.dpi;
}
$('#roll').addEventListener('change', e => { S.roll = e.target.value || null; saveS(); gallery(); if (cur) { cur.size = S.roll || cur.size; buildEditor(); } });
$('#rollbtn').addEventListener('click', () => { sheet(true); setTimeout(() => $('#roll').focus(), 300); });
$('#helpok').addEventListener('click', () => { $('#help').hidden = true; save('nb.help', 1); });
$('#density').addEventListener('input', e => { S.density = +e.target.value; saveS(); settingsUi(); });
$('#flip').addEventListener('change', e => { S.flip = e.target.checked; saveS(); });
$('#task').addEventListener('change', e => { S.task = e.target.value; saveS(); });
$('#head').addEventListener('change', e => { S.head = +e.target.value || 96; saveS(); if (cur) preview(); gallery(); });
$('#dpi').addEventListener('change', e => { S.dpi = +e.target.value || 203; saveS(); if (cur) preview(); gallery(); });

let tt; function toast(m, ms = 2600, act) {
  const t = $('#toast'); t.textContent = m;
  if (act) { const b = document.createElement('button'); b.textContent = act[0]; b.onclick = () => { t.classList.remove('on'); act[1](); }; t.append(b); }
  t.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), ms);
}

/* ---------- Start ---------- */
$('#newbtn').addEventListener('click', () => openEditor({id: 'new', lay: 'big', font: 'Archivo', frame: 'round', inv: false, icon: 'star', t1: 'Mein Etikett', t2: '', t3: '', qr: '', size: '40x12', align: 'c', fs: 100}));
$('#lastbtn').addEventListener('click', () => { const l = load('nb.last', null); if (l) openEditor(l); });
Promise.all([loadIcons(), ...Object.keys(FONTS).map(f => document.fonts.load(`${FONTS[f].def} 20px "${f}"`, 'ÄHgy').catch(() => {}))]).then(() => {
  $('#help').hidden = !!load('nb.help', 0);
  settingsUi(); status(btOk() ? 'Nicht verbunden' : 'Bluetooth hier nicht verfügbar', '');
  $('#lastbtn').hidden = !load('nb.last', null);
  $('#total').textContent = TPL.length;
  show('gallery'); gallery();
});
window.__nb = {render, renderMono, TPL, openEditor, expand, FONTS, tab};
}
