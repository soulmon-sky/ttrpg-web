// หนังสือ 3 มิติของ Loremon: ชุดเดียวใช้ทั้งหน้าเลือก หน้าแต่ง และตอนเปิดเล่ม
import * as T from 'three';
import h_fantasy from './tex/h_fantasy.webp'; import h_horror from './tex/h_horror.webp'; import h_scifi from './tex/h_scifi.webp';
import e_fantasy from './tex/e_fantasy.webp'; import e_horror from './tex/e_horror.webp'; import e_scifi from './tex/e_scifi.webp';
import mottle from './tex/mottle.webp'; import p_fantasy from './tex/p_fantasy.webp'; import p_horror from './tex/p_horror.webp'; import torn from './tex/torn.webp'; import p_scifi from './tex/p_scifi.webp';
const SRC = { torn, h_fantasy, h_horror, h_scifi, e_fantasy, e_horror, e_scifi, mottle, p_fantasy, p_horror, p_scifi };
const W = 3, H = 4.2, D = 0.64, B = 0.075; // กว้าง สูง หนา ความหนาปก — สัดส่วนรูปทั้งเล่ม 3 + 0.64 + 3 ต่อ 4.2
const FULL = W * 2 + D;
const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const images = {};
let ready;
const loadImage = (src) => images[src] || (images[src] = new Promise((ok) => { const i = new Image(); if (/^https?:/.test(src)) i.crossOrigin = 'anonymous'; i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; }));
const loadAll = () => ready || (ready = Promise.all(Object.entries(SRC).map(async ([k, v]) => [k, await loadImage(v)])).then(Object.fromEntries));
const canvas = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });

// ลายบนปก: path = เส้นปั๊มทอง วาดบนกรอบ w×h ของปกหน้า
function tooling(x, theme, w, h, u) {
  x.lineWidth = 0.018 * u; x.lineCap = 'round'; x.lineJoin = 'round';
  const box = (m) => x.strokeRect(m * u, m * u, w - 2 * m * u, h - 2 * m * u);
  const four = (f) => { for (const [a, b] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) { x.save(); x.translate(a > 0 ? 0 : w, b > 0 ? 0 : h); x.scale(a, b); f(); x.restore(); } };
  if (theme === 'fantasy') {
    x.lineWidth = 0.036 * u; box(0.2); x.lineWidth = 0.014 * u; box(0.265);
    four(() => { // ใบไม้ม้วนที่มุม
      const c = (p) => { x.beginPath(); x.moveTo(p[0] * u, p[1] * u); for (let i = 2; i < p.length; i += 6) x.bezierCurveTo(...p.slice(i, i + 6).map((v) => v * u)); x.stroke(); };
      x.lineWidth = 0.026 * u;
      c([0.33, 1.15, 0.34, 0.78, 0.5, 0.56, 0.76, 0.44, 0.93, 0.36, 1.1, 0.4, 1.12, 0.54, 1.13, 0.66, 0.98, 0.7, 0.93, 0.6]);
      c([0.33, 0.95, 0.5, 0.92, 0.66, 0.84, 0.66, 0.68, 0.66, 0.56, 0.52, 0.54, 0.5, 0.64]);
      for (const [a, b, r] of [[0.42, 0.42, 0.8], [0.62, 0.36, 0.35], [0.36, 0.64, 1.25], [0.86, 0.46, 0.2]]) { x.save(); x.translate(a * u, b * u); x.rotate(r); x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(0.07 * u, -0.07 * u, 0.17 * u, 0); x.quadraticCurveTo(0.07 * u, 0.07 * u, 0, 0); x.fill(); x.restore(); }
    });
  } else if (theme === 'horror') { // กรอบขีดมือ ไม่ตรงและขาดเป็นช่วง
    const r = (i) => Math.sin(i * 12.9898) * 43758.5453 % 1;
    for (let k = 0; k < 3; k++) for (const [ax, ay, bx, by] of [[0.24, 0.24, w / u - 0.24, 0.24], [w / u - 0.24, 0.24, w / u - 0.24, h / u - 0.24], [w / u - 0.24, h / u - 0.24, 0.24, h / u - 0.24], [0.24, h / u - 0.24, 0.24, 0.24]]) {
      x.lineWidth = (0.008 + 0.006 * k) * u; x.beginPath();
      for (let i = 0; i <= 14; i++) { const t = i / 14, j = 0.045 * r(i * 7 + k * 31 + ax * 5 + ay); const px = (ax + (bx - ax) * t + (ay === by ? 0 : j)) * u, py = (ay + (by - ay) * t + (ay === by ? j : 0)) * u; (i === 0 || Math.abs(r(i * 3 + k * 11 + by)) < 0.13) ? x.moveTo(px, py) : x.lineTo(px, py); }
      x.stroke();
    }
  } else { // ร่องแผงโลหะ
    const m = 0.2, W2 = w / u, H2 = h / u;
    x.lineWidth = 0.022 * u; x.beginPath();
    [[m + 0.3, m], [W2 - m, m], [W2 - m, H2 - m - 0.55], [W2 - m - 0.25, H2 - m - 0.3], [W2 - m - 0.25, H2 - m], [m, H2 - m], [m, m + 0.3]].forEach(([a, b], i) => (i ? x.lineTo(a * u, b * u) : x.moveTo(a * u, b * u))); x.closePath(); x.stroke();
    x.lineWidth = 0.01 * u;
    for (let i = 0; i < 9; i++) { x.beginPath(); x.moveTo((m + 0.12) * u, (1.1 + i * 0.09) * u); x.lineTo((m + (i % 4 ? 0.2 : 0.3)) * u, (1.1 + i * 0.09) * u); x.stroke(); }
    x.beginPath(); x.arc((W2 - 0.62) * u, 0.62 * u, 0.2 * u, 0, 7); x.stroke(); x.beginPath(); x.arc((W2 - 0.62) * u, 0.62 * u, 0.11 * u, -0.6, 3.9); x.stroke();
  }
}
const LOOK = {
  fantasy: { foil: '#f0c878', rough: 0.56, bump: 2.6, metal: 0, rep: 1.15, ribbon: '#8c1c2c', edge: '#b88f58' },
  horror: { foil: '#a8957c', rough: 0.84, bump: 8, metal: 0, rep: 0.8, ribbon: '#3a0c10', edge: '#6e543c' },
  scifi: { foil: '#d8e8ea', rough: 0.42, bump: 1.6, metal: 0.35, rep: 1.6, ribbon: '#2a6b78', edge: '#9aa7a8' }
};
const RIBS = [0.14, 0.31, 0.5, 0.69, 0.86];

// วาดสี ความนูน และความเงาของปกทั้งผืน (หลัง | สัน | หน้า)
async function paint(b, tex, res) {
  const h = res, u = h / H, w = Math.round(FULL * u), L = LOOK[b.theme], sx = W * u, fx = (W + D) * u;
  const col = canvas(w, h), bmp = canvas(w, h), orm = canvas(w, h), c = col.getContext('2d'), p = bmp.getContext('2d'), o = orm.getContext('2d');
  const tile = (x, img, size, mode, a) => { x.save(); x.globalCompositeOperation = mode; x.globalAlpha = a; for (let i = 0; i < w; i += size) for (let j = 0; j < h; j += size) x.drawImage(img, i, j, size, size); x.restore(); };
  const grain = tex['h_' + b.theme], size = (h / 1.55) / L.rep;
  c.fillStyle = b.color; c.fillRect(0, 0, w, h);
  const art = b.art && await loadImage(b.art);
  if (art) {
    const front = b.artMode === 'front', ax = front ? fx : 0, aw = front ? sx : w;
    const k = Math[b.fit === 'contain' ? 'min' : 'max'](aw / art.width, h / art.height) * (b.zoom || 100) / 100, iw = art.width * k, ih = art.height * k;
    c.save(); c.beginPath(); c.rect(ax, 0, aw, h); c.clip();
    c.drawImage(art, ax + (aw - iw) * (b.px ?? 50) / 100, (h - ih) * (b.py ?? 50) / 100, iw, ih); c.restore();
  }
  if (!b.smooth) { tile(c, tex.mottle, h, 'overlay', art ? 0.14 : 0.3); tile(c, grain, size, 'multiply', b.theme === 'horror' ? 0.5 : 0.22); }
  // สีซีดตามขอบและสันที่โดนจับบ่อย
  const worn = canvas(w, h), wx = worn.getContext('2d');
  wx.strokeStyle = b.theme === 'scifi' ? 'rgba(225,238,240,.5)' : 'rgba(214,170,112,.55)'; wx.lineWidth = 0.07 * u; wx.filter = `blur(${0.035 * u}px)`;
  wx.strokeRect(0, 0, sx, h); wx.strokeRect(fx, 0, sx, h); wx.filter = 'none';
  wx.globalCompositeOperation = 'destination-in'; wx.globalAlpha = 1;
  const mm = canvas(256, 256), mx = mm.getContext('2d'); mx.drawImage(tex.mottle, 0, 0, 256, 256); const md = mx.getImageData(0, 0, 256, 256); for (let i = 0; i < md.data.length; i += 4) md.data[i + 3] = Math.max(0, Math.min(255, (md.data[i] - 96) * 3)); mx.putImageData(md, 0, 0); wx.drawImage(mm, 0, 0, w, h);
  if (!b.smooth) c.drawImage(worn, 0, 0);
  if (b.edge) { // ขอบปกสีที่เจ้าของเลือก
    const m = 0.13 * u, r = b.theme === 'scifi' ? 0.03 * u : 0.07 * u; c.fillStyle = b.edge;
    for (const [x, hinge] of [[0, 1], [fx, 0]]) { c.beginPath(); c.rect(x, 0, sx, h); c.roundRect(x + (hinge ? m : 0), m, sx - m, h - 2 * m, r); c.fill('evenodd'); }
    c.fillRect(sx, 0, fx - sx, m); c.fillRect(sx, h - m, fx - sx, m);
  }
  const g = c.createLinearGradient(sx, 0, fx, 0); g.addColorStop(0, 'rgba(0,0,0,.5)'); g.addColorStop(0.2, 'rgba(0,0,0,0)'); g.addColorStop(0.8, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.5)'); c.fillStyle = g; c.fillRect(sx, 0, fx - sx, h);
  p.fillStyle = '#808080'; p.fillRect(0, 0, w, h); if (!b.smooth) tile(p, grain, size, 'source-over', art ? 0.45 : 0.8);
  o.fillStyle = `rgb(0,${Math.round(L.rough * 255)},${Math.round(L.metal * 255)})`; o.fillRect(0, 0, w, h);
  // ร่องบานพับ
  for (const x of [sx - 0.13 * u, fx + 0.05 * u]) { const q = p.createLinearGradient(x, 0, x + 0.08 * u, 0); q.addColorStop(0, 'rgba(0,0,0,0)'); q.addColorStop(0.5, 'rgba(0,0,0,.75)'); q.addColorStop(1, 'rgba(0,0,0,0)'); p.fillStyle = q; p.fillRect(x, 0, 0.08 * u, h); }
  const foil = (x, color, extra) => {
    x.save(); x.strokeStyle = x.fillStyle = color; if (extra) extra(x);
    if (!b.plain && !art) { x.save(); x.translate(fx + 0.12 * u, 0); tooling(x, b.theme, sx - 0.12 * u, h, u); x.restore(); x.save(); x.translate(sx - 0.12 * u, 0); x.scale(-1, 1); tooling(x, b.theme, sx - 0.12 * u, h, u); x.restore(); }
    if (!art || b.artMode === 'front') for (const r of RIBS) { x.fillRect(sx + 0.05 * u, (r - 0.013) * h - 0.05 * u, D * u - 0.1 * u, 0.012 * u); x.fillRect(sx + 0.05 * u, (r + 0.013) * h + 0.04 * u, D * u - 0.1 * u, 0.012 * u); }
    const name = b.showName !== false ? b.name.trim() : '', desc = b.showDesc !== false && b.desc ? b.desc.slice(0, 46) : '';
    if (name || desc) { // ชื่อกับคำอธิบายเป็นก้อนเดียว ย้าย (nx, ny = % ของหน้าปก) และย่อขยาย (ns = %) ได้ แต่ไม่ล้นปก
      let s = 0.36 * u, lines = []; x.textAlign = 'center'; x.textBaseline = 'middle';
      const font = (n) => { x.font = `400 ${n}px Chonburi,serif`; }, wide = () => Math.max(0, ...lines.map((l) => x.measureText(l).width));
      const wrapText = () => { font(s); const seg = name.includes(' ') ? name.split(/(?= )/) : typeof Intl.Segmenter === 'function' ? [...new Intl.Segmenter('th', { granularity: 'word' }).segment(name)].map((q) => q.segment) : [name]; const out = ['']; for (const t of seg) { if (x.measureText(out[out.length - 1] + t).width > sx * 0.68 && out[out.length - 1]) out.push(t.trimStart()); else out[out.length - 1] += t; } return out; };
      if (name) {
        font(s); const one = Math.min(s, s * sx * 0.71 / x.measureText(name).width);
        if (one >= 0.215 * u) { s = one; lines = [name]; } else lines = wrapText();
        font(s); while ((lines.length > 3 || wide() > sx * 0.72) && s > 0.12 * u) { s *= 0.88; lines = wrapText(); }
      }
      let k = (b.ns ?? 100) / 100, dw = 0;
      if (desc) { x.font = `400 ${0.145 * u}px Taviraj,serif`; dw = Math.min(x.measureText(desc).width, sx * 0.74); }
      font(s); k = Math.min(k, sx * 0.94 / Math.max(wide(), dw, 1), h * 0.94 / ((lines.length * s * 1.45) + (desc ? 0.3 * u : 0)));
      const half = Math.max(wide(), dw) * k / 2, up = (lines.length * s * 0.725) * k, tall = up * 2 + (desc ? 0.26 * u * k : 0), pad = 0.03 * u;
      const cx = fx + Math.max(half + pad, Math.min(sx - half - pad, sx * (b.nx ?? 52) / 100)), mid = Math.max(up + pad, Math.min(h - tall + up - pad, h * (b.ny ?? 63) / 100));
      font(s * k); lines.forEach((l, i) => x.fillText(l, cx, mid + (i - (lines.length - 1) / 2) * s * 1.45 * k));
      if (desc) { x.font = `400 ${0.145 * u * k}px Taviraj,serif`; x.fillText(desc, cx, mid + up + 0.12 * u * k, sx * 0.74 * k); }
      b.box = { x: (cx - fx) / sx, y: mid / h, l: (cx - half - fx) / sx, r: (cx + half - fx) / sx, t: (mid - up) / h, b: (mid - up + tall) / h };
    }
    if (b.spine) { // ชื่อบนสัน: sy = ตำแหน่งบนลงล่าง ss = ขนาด (%) ย่อเองไม่ให้ล้นสัน
      const s = Math.min(0.155 * u * b.ss / 100, D * u * 0.62);
      x.save(); x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `400 ${s}px Chonburi,serif`;
      const long = x.measureText(b.spine).width, k = Math.min(1, h * 0.92 / long), half = long * k / 2 + h * 0.03;
      x.translate(sx + D * u / 2, Math.max(half, Math.min(h - half, h * b.sy / 100))); x.rotate(Math.PI / 2); x.font = `400 ${s * k}px Chonburi,serif`; x.fillText(b.spine, 0, 0); x.restore();
    }
    x.restore();
  };
  if (art) foil(c, '#fff4d8', (x) => { x.shadowColor = 'rgba(0,0,0,.9)'; x.shadowBlur = 0.09 * u; }); else foil(c, L.foil);
  foil(p, b.theme === 'scifi' ? '#303030' : '#3a3a3a');
  if (!art) foil(o, b.theme === 'horror' ? 'rgb(0,190,30)' : 'rgb(0,92,190)');
  if (b.theme === 'horror' && !art) { // ด้ายเย็บหยาบ ๆ ข้างสัน
    for (const x of [fx + 0.24 * u, sx - 0.24 * u]) for (let y = 0.24; y < H - 0.15; y += 0.23) { const j = Math.sin(y * 31 + x) * 0.03; for (const [q, s, l] of [[c, '#a58f6c', 0.028], [p, '#fff', 0.034]]) { q.strokeStyle = s; q.lineWidth = l * u; q.lineCap = 'round'; q.beginPath(); q.moveTo(x - (0.07 - j) * u, (y - 0.05) * u); q.lineTo(x + (0.07 + j) * u, (y + 0.05) * u); q.stroke(); } }
  }
  const t = (cv, srgb) => { const x = new T.CanvasTexture(cv); if (srgb) x.colorSpace = T.SRGBColorSpace; x.anisotropy = 8; return x; };
  const map = t(col, true), bump = t(bmp), rm = t(orm);
  return { map, bumpMap: bump, bumpScale: L.bump, roughnessMap: rm, metalnessMap: rm, roughness: 1, metalness: 1 };
}

// แผ่นปก: มุมมน ขอบโค้ง กลางโป่งเล็กน้อย — u0,u1 = ช่วงบนผืนรูป
function board(u0, u1, r, outer) {
  const s = new T.Shape(), w = W, h = H, k = 0.05; // ด้านสันมุมเล็ก
  s.moveTo(k, 0); s.lineTo(w - r, 0); s.quadraticCurveTo(w, 0, w, r); s.lineTo(w, h - r); s.quadraticCurveTo(w, h, w - r, h); s.lineTo(k, h); s.quadraticCurveTo(0, h, 0, h - k); s.lineTo(0, k); s.quadraticCurveTo(0, 0, k, 0);
  // แผ่นตาข่ายละเอียดเพื่อให้โป่งได้จริง
  const nx = 40, ny = 54, pos = [], uv = [], idx = [], inside = (x, y) => { // ดึงจุดนอกมุมมนกลับเข้ามา
    for (const [cx, cy] of [[w - r, r], [w - r, h - r]]) if (x > cx && (cy === r ? y < cy : y > cy)) { const a = x - cx, b = y - cy, m = Math.max(Math.abs(a), Math.abs(b)), l = Math.hypot(a, b) || 1; return [cx + a / l * m, cy + b / l * m]; }
    return [x, y];
  };
  const edge = (t) => { const e = Math.min(t, 1 - t) / 0.018; return e >= 1 ? 1 : Math.sqrt(1 - ((1 - e) ** 2)); };
  const ease = (i, n) => { const t = i / n; return t < 0.1 ? t * 0.36 : t > 0.9 ? 1 - (1 - t) * 0.36 : 0.036 + (t - 0.1) * 1.16; };
  for (const side of [1, -1]) {
    const base = pos.length / 3;
    for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) {
      const a = ease(i, nx), c = ease(j, ny), [x, y] = inside(a * w, c * h);
      const puff = side === 1 ? 0.03 * Math.sin(Math.PI * a) * Math.sin(Math.PI * c) : 0;
      const curl = 0.035 * (a ** 3) * (0.5 + 0.5 * Math.cos(c * 6.28)); // ปลายปกงอนิด ๆ ไม่แข็งเป็นแผ่นกระดาน
      pos.push(x, y - h / 2, side * B / 2 * Math.min(edge(a), edge(c)) + puff * edge(a) - curl);
      uv.push(u0 + (u1 - u0) * x / w, y / h);
    }
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = base + j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1; side === 1 ? idx.push(a, b, d, a, d, c) : idx.push(a, d, b, a, c, d); }
  }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  return g;
}
// สันโค้งมีสันนูนตามแนวเย็บ
function spine(ribs) {
  const nx = 26, ny = 150, pos = [], uv = [], idx = [];
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) {
    const t = i / nx, v = j / ny, a = Math.PI * t, rib = ribs ? RIBS.reduce((m, r) => Math.max(m, Math.exp(-((((1 - v) - r) / 0.0125) ** 4))), 0) : 0;
    const cap = Math.exp(-((Math.min(v, 1 - v) / 0.012) ** 2)), out = 0.2 + rib * 0.045 - cap * 0.03;
    pos.push(-Math.sin(a) * out, (v - 0.5) * (H - 0.02), -Math.cos(a) * (D / 2 + B * 0.4) * (0.9 + 0.1 * Math.abs(Math.cos(a))));
    uv.push((W + D * t) / FULL, v);
  }
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1; idx.push(a, b, d, a, d, c); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
// เล่มกระดาษ: ขอบหน้าเว้า บนล่างไม่เรียบ แผ่นไม่เสมอกัน
function pages(theme, depth) {
  const w = W - 0.26, h = H - 0.32, g = new T.BoxGeometry(w, h, depth, 24, 30, 22), p = g.attributes.position, rag = theme === 'horror' ? 0.045 : theme === 'scifi' ? 0.004 : 0.016;
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i), y = p.getY(i), z = p.getZ(i); const t = z / depth;
    const n = Math.sin(z * 210 + 1.7) * 0.5 + Math.sin(z * 83 + y * 1.3) * 0.5;
    if (x > w / 2 - 0.001) x -= 0.085 * (1 - 4 * t * t) - rag * n * (1 + 0.6 * Math.sin(y * 5.1)) + (theme === 'horror' ? 0.02 * Math.sin(y * 9 + z * 20) : 0);
    if (Math.abs(y) > h / 2 - 0.001) y += Math.sign(y) * (rag * 0.7 * n - 0.012);
    p.setXYZ(i, x, y, z);
  }
  g.computeVertexNormals(); return g;
}
export function makeBook(b, tex, res) {
  const root = new T.Group(), L = LOOK[b.theme], cover = new T.MeshStandardMaterial({ color: '#777' });
  const lining = new T.MeshStandardMaterial({ color: '#fff', roughness: 0.95 }), leafMat = (k) => { const t = new T.Texture(tex['p_' + b.theme]); t.colorSpace = T.SRGBColorSpace; t.needsUpdate = true; return t; };
  const tone = { fantasy: '#ffffff', horror: '#e6dccb', scifi: '#ffffff' }[b.theme];
  const paperTex = leafMat(); lining.map = paperTex; lining.color.set(tone);
  const edgeTex = (rx, ry, rot) => { const t = new T.Texture(tex['e_' + b.theme]); t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rx, ry); t.rotation = rot; t.anisotropy = 8; t.needsUpdate = true; return new T.MeshStandardMaterial({ map: t, roughness: 0.96, bumpMap: t, bumpScale: 3 }); };
  const r = b.theme === 'scifi' ? 0.05 : 0.11, x0 = -W / 2;
  const front = new T.Group(), back = new T.Group(); front.position.set(x0, 0, D / 2 + B / 2); back.position.set(x0, 0, -D / 2 - B / 2);
  const fm = new T.Mesh(board((W + D) / FULL, 1, r), cover); front.add(fm);
  const bg = board(W / FULL, 0, r), bm = new T.Mesh(bg, cover); bg.scale(1, 1, -1); const ix = bg.index.array; for (let i = 0; i < ix.length; i += 3) { const q = ix[i]; ix[i] = ix[i + 1]; ix[i + 1] = q; } bg.computeVertexNormals(); back.add(bm);
  const endpaper = (z, flip) => { const m = new T.Mesh(new T.PlaneGeometry(W - 0.34, H - 0.34), lining); m.position.set(W / 2, 0, z); if (flip) m.rotation.y = Math.PI; return m; };
  front.add(endpaper(-B / 2 - 0.045, true)); back.add(endpaper(B / 2 + 0.006, false));
  const sp = new T.Mesh(spine(b.theme !== 'scifi'), cover); sp.material.side = T.DoubleSide; sp.position.x = x0;
  const side = edgeTex(1.1, 1, 0), top = edgeTex(0.9, 1, 0), fore = edgeTex(1, 1, Math.PI / 2);
  const block = new T.Mesh(pages(b.theme, D - 0.03), [fore, fore, top, top, lining, lining]); block.position.x = -0.08;
  root.add(back, sp, block, front);
  let ribbon;
  // ผ้าคาดหัวสัน + ริบบิ้นคั่น
  for (const s of [1, -1]) { const m = new T.Mesh(new T.CapsuleGeometry(0.035, D - 0.12, 4, 8), new T.MeshStandardMaterial({ color: L.ribbon, roughness: 0.9 })); m.rotation.x = Math.PI / 2; m.position.set(x0 + 0.03, s * (H / 2 - 0.09), 0); root.add(m); }
  if (b.theme !== 'scifi') { const g = new T.PlaneGeometry(0.15, 0.95, 2, 18), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const t = (0.475 - p.getY(i)) / 0.95; p.setXYZ(i, p.getX(i) + 0.09 * Math.sin(t * 3.2), p.getY(i) + (t > 0.97 && Math.abs(p.getX(i)) < 0.01 ? 0.07 : 0), 0.07 * Math.sin(t * 5) * t); } g.computeVertexNormals(); const m = new T.Mesh(g, new T.MeshStandardMaterial({ color: L.ribbon, roughness: 0.75, side: T.DoubleSide })); m.position.set(0.35, -H / 2 - 0.3, 0.06); root.add(m); ribbon = m; }
  // มุมโลหะของเล่ม DM
  if (b.theme === 'fantasy' && !b.plain) {
    const s = new T.Shape(); s.moveTo(0, 0); s.lineTo(0.62, 0); s.quadraticCurveTo(0.5, 0.14, 0.36, 0.17); s.quadraticCurveTo(0.2, 0.2, 0.17, 0.36); s.quadraticCurveTo(0.14, 0.5, 0, 0.62); s.closePath();
    const g = new T.ExtrudeGeometry(s, { depth: 0.012, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.022, bevelSegments: 3, curveSegments: 10 }), brass = new T.MeshStandardMaterial({ color: '#e0b45c', metalness: 0.8, roughness: 0.42, side: T.DoubleSide }), stud = new T.SphereGeometry(0.045, 14, 10);
    for (const [grp, z] of [[front, 1], [back, -1]]) for (const y of [1, -1]) { const m = new T.Mesh(g, brass); m.position.set(W + 0.012, y * (H / 2 + 0.012), z * (B / 2 - 0.006)); m.scale.set(-1, -y, z); const d = new T.Mesh(stud, brass); d.position.set(W - 0.15, y * (H / 2 - 0.15), z * (B / 2 + 0.03)); d.scale.z = 0.6; grp.add(m, d); }
  }
  let token = 0, cur;
  const skin = async (nb) => { const my = ++token, m = await paint(nb, tex, res); if (my !== token) { Object.values(m).forEach((v) => v.dispose?.()); return false; } cur && [cur.map, cur.bumpMap, cur.roughnessMap].forEach((v) => v.dispose()); cur = m; Object.assign(cover, m); cover.color.set('#fff'); cover.needsUpdate = true; self.box = nb.box; return true; };
  // กางเล่ม (0–1): ปกสองฝั่งราบเสมอกัน ขอบปกจึงโผล่เท่ากันทั้งซ้ายขวา
  const lay = (v) => {
    front.rotation.y = -Math.PI * 0.985 * v; front.position.z = D / 2 + B / 2 - 0.25 * v;
    block.scale.z = 1 - 0.85 * v; block.position.z = (D / 2 - 0.015) * 0.85 * v; back.position.z = -D / 2 - B / 2 + (D / 2 + B / 2 + 0.165) * v;
    sp.scale.z = 1 - 0.8 * v; sp.position.z = -0.05 * v;
    if (ribbon) ribbon.position.z = 0.06 + 0.16 * v;
  };
  const self = { root, lay, map: () => cover.map, front, block, skin, lining, paper: paperTex, theme: b.theme, dispose() { token++; root.traverse((m) => { m.geometry?.dispose(); (Array.isArray(m.material) ? m.material : m.material ? [m.material] : []).forEach((q) => q.dispose()); }); cur && [cur.map, cur.bumpMap, cur.roughnessMap].forEach((v) => v.dispose()); } };
  return self;
}
const key = (b) => [b.theme, b.plain].join();
const face = (b) => [b.color, b.smooth, b.edge, b.name, b.desc, b.showName, b.showDesc, b.art?.length, b.art?.slice(-40), b.artMode, b.fit, b.nx, b.ny, b.ns, b.zoom, b.px, b.py, b.spine, b.sy, b.ss].join('|');

// mode ring = หมุนเลือกหลายเล่ม, one = ดูเล่มเดียว
export async function mount(cv, o) {
  const tex = await loadAll();
  await Promise.all(['400 20px Chonburi', '400 20px Taviraj'].map((f) => document.fonts.load(f, 'กอ้ A').catch(() => 0)));
  if (!cv.isConnected) return null;
  let gl; try { gl = new T.WebGLRenderer({ canvas: cv, alpha: true, antialias: true, preserveDrawingBuffer: true }); } catch (e) { return null; }
  const w = o.w, h = o.h; gl.setPixelRatio(Math.min(2, Math.max(1, devicePixelRatio))); gl.setSize(w, h, false); gl.toneMapping = T.ACESFilmicToneMapping; gl.toneMappingExposure = 1.12;
  gl.shadowMap.enabled = true; gl.shadowMap.type = T.PCFSoftShadowMap;
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(26, w / h, 0.1, 80); cam.position.set(0, 0, o.far || 17);
  // แสงห้อง: หน้าต่างอุ่นซ้ายบน เงาสะท้อนไม้ด้านล่าง
  const room = new T.Scene(), wall = (c, x, y, z, sx, sy, i) => { const m = new T.Mesh(new T.PlaneGeometry(sx, sy), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(i), side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); room.add(m); };
  room.background = new T.Color('#1a100a'); wall('#ffd9a0', -6, 5, 5, 4, 5, 7); wall('#ffb870', 7, 1, 4, 2.5, 6, 1.6); wall('#8a4c22', 0, -7, 2, 14, 10, 0.9); wall('#c9d6e0', 3, 7, -4, 6, 3, 1.4);
  const pm = new T.PMREMGenerator(gl); scene.environment = pm.fromScene(room, 0.03).texture; scene.environmentIntensity = 1.05; pm.dispose();
  const sun = new T.DirectionalLight('#ffe2b5', 2.7); sun.position.set(-7, 8, 9); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 7, bottom: -7, near: 1, far: 40 }); sun.shadow.bias = -0.0008; sun.shadow.normalBias = 0.05; sun.shadow.radius = 5; scene.add(sun, new T.HemisphereLight('#fff0dc', '#6a4326', 1.25));
  const stage = new T.Group(); scene.add(stage);
  let items = [], at = 0, turn = 0, goal = 0, spin = { x: 0, y: 0 }, spinGoal = { x: 0, y: 0 }, open = null, dead = false, raf = 0, last = 0; const size = o.size || 1;
  const rest = () => (o.mode === 'ring' ? { x: 0, y: 0 } : { x: 0.12, y: 0.5 });
  Object.assign(spin, rest()); Object.assign(spinGoal, rest());
  const wake = () => { if (!raf && !dead) { last = 0; raf = requestAnimationFrame(frame); } };
  const dist = (i) => { const n = items.length; let d = i - turn; d -= Math.round(d / n) * n; return d; };
  const place = () => items.forEach((it, i) => {
    const g = it.book.root; g.scale.setScalar(size);
    if (o.mode !== 'ring') { g.visible = i === at; g.rotation.set(spin.x, spin.y, -0.045); g.position.set(o.cx || 0, o.cy || 0.1, 0); return; }
    const n = Math.max(items.length, o.whole ? 3 : 5), d = dist(i), a = d / n * Math.PI * 2, near = (1 + Math.cos(a)) / 2, me = Math.max(0, 1 - Math.abs(d));
    if (o.whole) { // ล้อมเป็นวงเต็ม ระยะเท่ากันทุกเล่ม เห็นเล่มหลังโผล่เหนือเล่มหน้า
      g.visible = true; g.position.set((o.cx || 0) + Math.sin(a) * o.gap, (o.cy || 0) + (1 - near) * o.lift, (near - 1) * 7 + me * 0.7);
      g.rotation.set(0.06 + me * spin.x, 0.3 - Math.sin(a) * 0.5 + me * spin.y, -0.08, 'ZXY'); return;
    }
    // วงเอียงทแยง: ซ้ายต่ำขวาสูง เล่มหลังเล็กและมืดลง
    g.visible = Math.abs(d) < n / 2 + 0.01;
    g.position.set((o.cx || 0) + Math.sin(a) * (o.gap || 3.55), (o.cy || 0) + Math.sin(a) * 1.05 + (1 - near) * (o.lift || 0.9), (near - 1) * 10 + me * 0.7);
    g.rotation.set(0.1 + me * spin.x, 0.42 - Math.sin(a) * 0.55 + me * spin.y, -0.17 + 0.05 * Math.sin(a), 'ZXY');
  });
  function frame(t) {
    raf = 0; const real = last ? (t - last) / 1000 : 0.016, dt = Math.min(0.05, real); last = t; // เครื่องช้า: ให้เวลาเดินจริง จะได้ไม่เปิดเล่มนานเกิน
    const k = still() ? 1 : 1 - Math.exp(-dt * 7), moving = Math.abs(goal - turn) + Math.abs(spinGoal.x - spin.x) + Math.abs(spinGoal.y - spin.y);
    turn += (goal - turn) * k; spin.x += (spinGoal.x - spin.x) * k * 1.4; spin.y += (spinGoal.y - spin.y) * k * 1.4;
    place(); if (open) stepOpen(Math.min(0.5, real)); gl.render(scene, cam);
    if (moving > 0.0008 || open) raf = requestAnimationFrame(frame);
  }
  // DM: ดึงกระดาษที่พับไว้ออกจากเล่ม แล้วคลี่ออกจนเต็มที่ของหน้าถัดไป (q.pull = ตำแหน่งเป็น px)
  const FOLD = W - 0.25, TALL = H - 0.34;
  // แรงดึง 3 จังหวะ: กระตุกเบา ฝืด, กระตุกแรงขึ้น, กระชากหลุด
  const bell = (x) => (x > 0 && x < 1 ? Math.sin(Math.PI * x) : 0), strain = (t) => 0.45 * bell(t / 0.36) + 0.75 * bell((t - 0.44) / 0.38) + bell((t - 0.9) / 0.55);
  function stepSheet(q, book, ez) {
    const s = q.sheet, t = q.t - q.t0, k = 2 * 9 * Math.tan(cam.fov * Math.PI / 360) / o.h, z1 = cam.position.z - 9;
    const yank = Math.max(0, Math.min(1, (t - 0.9) / 0.52)), fly = ez((t - 1.4) / 0.72), out = ez((t - 1.62) / 0.66), curl = 1 - ez((t - 1.38) / 0.5), after = Math.max(0, t - 1.42);
    const pulled = 0.09 * ez(t / 0.26) - 0.025 * ez((t - 0.28) / 0.14) + 0.2 * ez((t - 0.44) / 0.28) - 0.025 * ez((t - 0.74) / 0.14) + 0.76 * yank * yank * (2 - yank);
    s.visible = t > 0;
    // เล่มโดนลากขึ้นตามแรง พอกระดาษหลุดก็ตกกลับแล้วสั่น
    const g = book.root, shake = after ? Math.exp(-7 * after) * Math.sin(26 * after) : 0;
    g.position.y += 0.16 * strain(t) - 0.09 * shake; g.rotateX(0.05 * strain(t)); g.rotateZ(-0.018 * strain(t) + 0.012 * shake); g.updateMatrixWorld();
    const a = new T.Vector3(-W / 2 + 0.03, 0, D / 2 + 0.03).applyMatrix4(g.matrixWorld), b = new T.Vector3((q.pull.x - o.w / 2) * k, (o.h / 2 - q.pull.y - q.pull.h / 2) * k, z1);
    s.position.lerpVectors(a, b, fly); s.quaternion.slerpQuaternions(g.quaternion, new T.Quaternion(), fly); s.rotateZ(-0.05 * Math.sin(fly * Math.PI));
    s.scale.set(1 + (q.pull.w * k / (2 * FOLD) - 1) * fly, 1 + (q.pull.h * k / TALL - 1) * fly, 1);
    const p = s.geometry.attributes.position, ang = Math.PI * (1 - out), rise = pulled * TALL * (1 - fly), R = 1.5;
    for (let v = 0; v < p.count; v++) {
      let x = s.base[v * 3], y = s.base[v * 3 + 1], n = 0; const over = x - FOLD;
      if (over > 0) { const h = ang - 0.35 * Math.sin(ang) * over / FOLD; x = FOLD + Math.cos(h) * over; n = Math.sin(h) * over + 0.012 * Math.min(1, over * 4) * (1 - out); }
      y += rise; const free = Math.max(0, y - TALL / 2 * (1 - fly)); // ส่วนที่พ้นขอบเล่มแล้ว โค้งเข้าหาคนดึง
      n += 0.05 * Math.sin(y * 1.6 + x * 0.9 + t * 9) * Math.min(1, free) * bell((t - 0.3) / 1.9);
      const th = Math.min(free / R, 1.2) * curl * (1 + 0.14 * (x / FOLD - 0.5)), cap = free * th > 0 ? Math.min(free, 1.2 * R) : 0;
      if (cap) { const r = cap / th; y += r * Math.sin(th) + (free - cap) * Math.cos(th) - free; p.setXYZ(v, x, y - n * Math.sin(th), r * (1 - Math.cos(th)) + (free - cap) * Math.sin(th) + n * Math.cos(th)); } else p.setXYZ(v, x, y, n);
    }
    p.needsUpdate = true; s.geometry.computeVertexNormals(); s.flat.material.opacity = ez((t - 1.85) / 0.42);
    items.forEach((x) => { x.book.root.position.y -= 9 * fly * fly; });
    if (t > 2.36 && !q.sent) { q.sent = true; q.done(); }
  }
  // เปิดเล่ม: ลอยเข้ากลางจอ ปกเปิด แล้วกระดาษพลิกทีละแผ่น
  function stepOpen(dt) {
    const q = open, it = items[at].book, ez = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); }; q.t += dt;
    const go = ez(q.t / 0.75), g = it.root, to = new T.Vector3((W / 2) * q.sx + (q.mid || 0), q.y, q.z);
    g.position.lerpVectors(q.p, to, go); g.quaternion.slerpQuaternions(q.q, q.flat, go); g.scale.setScalar(size + (1 - size) * go); g.scale.x *= 1 + (q.sx - 1) * go; g.updateMatrixWorld();
    items.forEach((x, i) => { if (i !== at) x.book.root.position.z -= go * 14; });
    it.lay(ez((q.t - 0.5) / 0.95)); if (q.off) cam.setViewOffset(o.w, o.h, q.off.x * (1 - go), q.off.y * (1 - go), o.w, o.h);
    q.leaves.forEach((l, i) => {
      const a = q.sheet && i === q.leaves.length - 1 ? 0.035 * strain(q.t - q.t0) : ez((q.t - 0.95 - i * 0.17) / 0.85), p = l.geometry.attributes.position; l.visible = a > 0 || (!!q.sheet && q.t > 0.9);
      for (let v = 0; v < p.count; v++) { const x = l.base[v * 3], y = l.base[v * 3 + 1], u = x / l.w, bend = Math.sin(a * Math.PI) * (0.95 - 0.35 * u) * u * (1 + 0.16 * y / H), ang = Math.PI * a + bend - Math.sin(a * Math.PI) * 0.5; p.setXYZ(v, Math.cos(ang) * x, y, Math.sin(ang) * x); }
      p.needsUpdate = true; l.geometry.computeVertexNormals(); l.position.z = D / 2 + 0.012 + (a > 0.5 ? i : q.leaves.length - i) * 0.007 + (q.sheet && a <= 0.5 ? 0.035 : 0);
    });
    if (q.sheet) stepSheet(q, it, ez);
    else if (q.t > 0.95 + q.leaves.length * 0.17 + (q.land ? 0.72 : 0.5) && !q.sent) { q.sent = true; q.done(); }
    if (q.t > 20) { q.leaves.forEach((l) => { l.geometry.dispose(); l.removeFromParent(); }); if (q.sheet) { q.sheet.geometry.dispose(); q.sheet.material.dispose(); q.sheet.flat.material.dispose(); q.sheet.removeFromParent(); } it.lay(0); open = null; Object.assign(spinGoal, rest()); wake(); }
  }
  let job = Promise.resolve();
  const update = (books, i) => {
    at = Math.max(0, Math.min(i, books.length - 1));
    job = job.then(async () => {
      if (dead) return;
      const old = items; items = books.map((b) => { const f = old.find((x) => x.id === b.id && x.key === key(b)); if (f) { old.splice(old.indexOf(f), 1); f.data = b; return f; } const book = makeBook(b, tex, o.res || 1100); book.root.traverse((m) => { if (m.isMesh) m.castShadow = m.receiveShadow = true; }); stage.add(book.root); return { id: b.id, key: key(b), book, data: b }; });
      old.forEach((x) => { stage.remove(x.book.root); x.book.dispose(); });
      const n = items.length || 1; if (update.first === undefined) { turn = goal = at; update.first = 1; } else { let d = at - goal; d -= Math.round(d / n) * n; goal += d; }
      place(); wake();
      const show = o.mode === 'ring' ? items.slice().sort((a, b) => Math.abs(dist(items.indexOf(a))) - Math.abs(dist(items.indexOf(b)))) : [items[at]].filter(Boolean);
      for (const it of show) if (it.face !== face(it.data)) { const f = face(it.data); if (dead) return; if (await it.book.skin(it.data)) it.face = f; wake(); }
    });
    return job;
  };
  const ray = new T.Raycaster(), pick = (e) => { const r = cv.getBoundingClientRect(), v = new T.Vector2((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2); ray.setFromCamera(v, cam); const hit = ray.intersectObjects(items.map((x) => x.book.root).filter((x) => x.visible), true)[0]; if (!hit) return -1; let q = hit.object; while (q.parent !== stage) q = q.parent; return items.findIndex((x) => x.book.root === q); };
  // จุดบนหน้าปกที่ชี้อยู่ (0–1) ใช้ลากชื่อย้ายที่; ไม่โดนหน้าปก = null
  const onCover = (e) => { const it = items[at]; if (!o.onText || !it) return null; const r = cv.getBoundingClientRect(); ray.setFromCamera(new T.Vector2((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2), cam); const hit = ray.intersectObject(it.book.root, true)[0]; return hit?.uv && hit.object.parent === it.book.front && hit.object.material.map === it.book.map() ? { x: (hit.uv.x * FULL - W - D) / W, y: 1 - hit.uv.y } : null; };
  const onName = (e) => { const q = onCover(e), k = items[at]?.book.box, m = 0.03; return q && k && q.x > k.l - m && q.x < k.r + m && q.y > k.t - m && q.y < k.b + m ? { dx: k.x - q.x, dy: k.y - q.y } : null; };
  let drag = null;
  const down = (e) => { if (open) return; const grab = onName(e), i = pick(e), k = o.w / cv.getBoundingClientRect().width; drag = { i, x: e.clientX, y: e.clientY, k, sx: spinGoal.x, sy: spinGoal.y, goal, moved: false, grab, own: o.mode !== 'ring' || (!!o.whole && i === at) }; try { cv.setPointerCapture(e.pointerId); } catch (x) {} };
  const move = (e) => {
    if (!drag) { cv.style.cursor = onName(e) ? 'move' : pick(e) >= 0 ? 'pointer' : 'grab'; return; }
    if (drag.grab) { const q = onCover(e); if (q) o.onText((q.x + drag.grab.dx) * 100, (q.y + drag.grab.dy) * 100); return; }
    const dx = (e.clientX - drag.x) * drag.k, dy = (e.clientY - drag.y) * drag.k; if (Math.hypot(dx, dy) > 6) drag.moved = true; if (!drag.moved) return;
    if (drag.own) { const up = Math.cos(drag.sx) < 0 ? -1 : 1; spinGoal.y = drag.sy + dx * 0.0105 * up; spinGoal.x = drag.sx + dy * 0.0105; } else if (items.length > 1) goal = drag.goal - dx / 230;
    wake();
  };
  const upd = () => { const n = items.length, i = ((Math.round(goal) % n) + n) % n; goal = Math.round(goal); Object.assign(spinGoal, rest()); wake(); if (i !== at) { at = i; o.onSelect?.(i); } };
  const up = (e) => { const d = drag; drag = null; if (!d || d.grab || e.type === 'pointercancel') return; if (d.moved) { if (!d.own) upd(); return; } if (d.i < 0) return; if (o.mode === 'ring' && d.i !== at) { let q = dist(d.i); goal = Math.round(turn + q); upd(); } else o.onPress?.(); };
  cv.addEventListener('pointerdown', down); cv.addEventListener('pointermove', move); cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  return {
    update, spinBy(x, y) { spinGoal.x += x; spinGoal.y += y; wake(); },
    step(d) { if (items.length < 2) return; goal = Math.round(goal) + d; upd(); },
    // land = กรอบกระดาษสองหน้าของหน้าถัดไป (px บนผืนภาพ) เล่มที่กางแล้วไปวางทับพอดี เปลี่ยนหน้าแล้วไม่กระโดด
    open(done, pull, land) {
      const it = items[at]?.book; if (!it || open || still()) return done(); if (it.root.visible === false) return done();
      let off = null;
      if (o.full) { // มือถือ: ขยายผืนภาพเต็มจอโดยเล่มอยู่ที่เดิม กระดาษที่พลิกจะได้ไม่โดนตัด
        const b = cv.getBoundingClientRect(), w = innerWidth, h = innerHeight; off = { x: w / 2 - b.left - b.width / 2, y: h / 2 - b.top - b.height / 2 };
        cv.before(Object.assign(document.createElement('div'), { style: `height:${b.height}px` })); cv.style.cssText = `position:fixed;left:0;top:0;width:${w}px;height:${h}px;max-width:none;z-index:30`;
        cam.fov = 2 * Math.atan(Math.tan(cam.fov * Math.PI / 360) * h / b.height) * 180 / Math.PI; cam.aspect = w / h; cam.setViewOffset(w, h, off.x, off.y, w, h);
        o.w = w; o.h = h; gl.setSize(w, h, false); gl.render(scene, cam);
      }
      const fits = 7.2 / (2 * Math.tan(cam.fov * Math.PI / 360) * cam.aspect) + 0.4; // ระยะที่เห็นหนังสือกางครบทั้งเล่ม
      const far = TALL * o.h / (land?.h || 1) / (2 * Math.tan(cam.fov * Math.PI / 360)), k = land && TALL / land.h;
      const leaves = Array.from({ length: pull ? 5 : 9 }, (x, i) => { const lw = FOLD, g = new T.PlaneGeometry(lw, TALL, 22, 6); g.translate(lw / 2, 0, 0); const m = new T.Mesh(g, new T.MeshStandardMaterial({ map: it.paper, color: it.lining.color, roughness: 0.95, side: T.DoubleSide })); m.position.x = -W / 2 + 0.02; m.receiveShadow = i % 3 === 0 || (!!pull && i === 4); it.root.add(m); return Object.assign(m, { base: g.attributes.position.array.slice(), w: lw }); });
      let sheet = null;
      if (pull) {
        const g = new T.PlaneGeometry(2 * FOLD, TALL, 40, 36); g.translate(FOLD, 0, 0);
        let map = it.paper; if (it.theme === 'horror') { map = new T.Texture(tex.torn); map.colorSpace = T.SRGBColorSpace; map.needsUpdate = true; } // กระดาษฉีกขอบโปร่ง
        sheet = new T.Mesh(g, new T.MeshStandardMaterial({ map, alphaTest: 0.5, color: it.lining.color, emissive: '#fff', emissiveMap: map, emissiveIntensity: 0.3, roughness: 0.95, side: T.DoubleSide })); sheet.castShadow = true; sheet.base = g.attributes.position.array.slice(); sheet.visible = false;
        // สีจริงของกระดาษหน้าเว็บค่อย ๆ ทับ จะได้ไม่กระพริบตอนเปลี่ยนหน้า
        sheet.flat = new T.Mesh(g, new T.MeshBasicMaterial({ map, alphaTest: 0.01, side: T.DoubleSide, transparent: true, opacity: 0, toneMapped: false, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); sheet.add(sheet.flat); scene.add(sheet);
      }
      open = { off, sheet, pull, land, sx: land ? land.w * k / (2 * FOLD) : 1, t0: 1.95, y: land ? (o.h / 2 - land.y - land.h / 2) * k : pull ? -0.85 : 0, t: 0, p: it.root.position.clone(), q: it.root.quaternion.clone(), flat: new T.Quaternion().setFromEuler(new T.Euler(land ? 0 : -0.06, 0, 0)), z: land ? cam.position.z - far - D / 2 - 0.05 : (o.far || 17) - Math.max(pull ? 14 : 11.2, fits), mid: land ? (land.x + land.w / 2 - o.w / 2) * k : 0, leaves, done }; wake();
    },
    dispose() { dead = true; cancelAnimationFrame(raf); items.forEach((x) => x.book.dispose()); gl.dispose(); }
  };
}
