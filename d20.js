// d20 วาดด้วย canvas: หน้าตรงข้ามรวมกันได้ 21 เหมือนลูกจริง หน้าตาตามธีมของโลก
// สีเป็นคู่ [ในเงา, โดนแสง]: a,b = เนื้อลูก (ไล่สี) e = ขอบ i = เลข
const SKIN = {
  fantasy: { a: [[38, 5, 13], [206, 48, 74]], b: [[26, 3, 9], [138, 22, 44]], e: [[110, 70, 26], [250, 219, 146]], i: [[120, 82, 34], [250, 222, 152]], hot: '#fff0c4', glow: '255,196,96' },
  horror: { a: [[52, 44, 35], [240, 230, 206]], b: [[36, 30, 24], [186, 170, 138]], e: [[34, 6, 6], [96, 16, 18]], i: [[60, 6, 8], [122, 12, 16]], hot: '#8c0a10', glow: '176,16,20', blood: true },
  scifi: { a: [[6, 44, 56], [70, 200, 208]], b: [[4, 26, 36], [24, 108, 124]], e: [[52, 160, 172], [206, 255, 251]], i: [[90, 190, 198], [226, 255, 253]], hot: '#ffffff', glow: '95,224,230', see: 0.7 },
};
const P = (1 + Math.sqrt(5)) / 2, V = [], F = [], size = Math.hypot(1, P);
for (const a of [-1, 1]) for (const b of [-P, P]) V.push([0, a, b], [a, b, 0], [b, 0, a]);
const sub = (a, b) => a.map((x, i) => x - b[i]), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = (a) => a.map((x) => x / Math.hypot(...a));
for (let i = 0; i < 12; i++) for (let j = i + 1; j < 12; j++) for (let l = j + 1; l < 12; l++) if ([[i, j], [j, l], [i, l]].every(([a, b]) => Math.abs(Math.hypot(...sub(V[a], V[b])) - 2) < 0.01)) {
  const c = [0, 1, 2].map((q) => (V[i][q] + V[j][q] + V[l][q]) / 3 / size), n = unit(c); F.push({ v: [i, j, l].map((q) => V[q].map((x) => x / size)), c, n, up: unit(sub(V[i].map((x) => x / size), c)) });
}
const pairs = []; for (const f of F) if (!f.num && !pairs.some((p) => p[1] === f)) pairs.push([f, F.find((g) => dot(f.n, g.n) < -0.99)]);
[[20, 1], [2, 19], [14, 7], [8, 13], [12, 9], [18, 3], [6, 15], [16, 5], [10, 11], [4, 17]].forEach(([a, b], i) => { pairs[i][0].num = a; pairs[i][1].num = b; });
const mul = (A, v) => A.map((r) => dot(r, v)), mm = (A, B) => A.map((r) => [0, 1, 2].map((c) => r[0] * B[0][c] + r[1] * B[1][c] + r[2] * B[2][c]));
const turn = (ax, t) => { const [x, y, z] = unit(ax), c = Math.cos(t), s = Math.sin(t), d = 1 - c; return [[c + x * x * d, x * y * d - z * s, x * z * d + y * s], [y * x * d + z * s, c + y * y * d, y * z * d - x * s], [z * x * d - y * s, z * y * d + x * s, c + z * z * d]]; };
export const FACES = F;
const L = unit([-0.45, -0.7, 0.75]);
// p = 0..1 เวลาทอย; 1 = หยุดนิ่ง หน้า num หันมาตรง
export function drawD20(g, num, x, y, R, p, side = 1, theme = 'fantasy') {
  const k = SKIN[theme] || SKIN.fantasy;
  const f = F.find((q) => q.num === num), up = f.up, right = cross(up, f.n), e = 1 - Math.pow(1 - p, 2.4);
  const M = mm(turn([0.8 * side, 1, 0.35], (1 - e) * 15 * side), mm(turn([1, 0, 0], 0), [right, up.map((q) => -q), f.n]));
  const hop = p < 0.34 ? 1 - p / 0.34 : p < 0.62 ? Math.sin(((p - 0.34) / 0.28) * Math.PI) * 0.34 : p < 0.8 ? Math.sin(((p - 0.62) / 0.18) * Math.PI) * 0.1 : 0;
  const px = x + side * (1 - e) * R * 1.5 * (p < 1 ? 1 : 0), py = y - hop * R * 1.15, big = R * (1 + hop * 0.18);
  const sh = g.createRadialGradient(px, y + R * 0.95, 0, px, y + R * 0.95, R); sh.addColorStop(0, `rgba(0,0,0,${0.75 - hop * 0.45})`); sh.addColorStop(1, 'rgba(0,0,0,0)');
  g.save(); g.translate(0, (y + R * 0.95) * 0.72); g.scale(1, 0.28); g.fillStyle = sh; g.fillRect(px - R, y - R * 0.1, R * 2, R * 2.2); g.restore();
  if (p === 1) { const gl = g.createRadialGradient(px, py, R * 0.8, px, py, R * 1.5); gl.addColorStop(0, `rgba(${k.glow},.4)`); gl.addColorStop(1, `rgba(${k.glow},0)`); g.fillStyle = gl; g.fillRect(px - R * 1.6, py - R * 1.6, R * 3.2, R * 3.2); }
  g.lineJoin = 'round';
  // เนื้อใส: เห็นขอบด้านหลังลางๆ
  if (k.see) for (const q of F) if (mul(M, q.n)[2] < 0) { g.beginPath(); q.v.forEach((v, i) => { const w = mul(M, v); g[i ? 'lineTo' : 'moveTo'](px + w[0] * big, py + w[1] * big); }); g.closePath(); g.strokeStyle = `rgba(${k.glow},.35)`; g.lineWidth = R * 0.014; g.stroke(); }
  for (const q of F) {
    const n = mul(M, q.n); if (n[2] < 0.02) continue;
    const at = q.v.map((v) => { const w = mul(M, v); return [px + w[0] * big, py + w[1] * big]; }), lit = Math.max(0, dot(n, L)), c = mul(M, q.c), u = mul(M, q.up);
    const shade = (a, b) => `rgb(${a.map((z, i) => Math.round(z + (b[i] - z) * Math.min(1, lit * 1.08))).join()})`;
    const gr = g.createLinearGradient(at[0][0], at[0][1], (at[1][0] + at[2][0]) / 2, (at[1][1] + at[2][1]) / 2); gr.addColorStop(0, shade(...k.a)); gr.addColorStop(1, shade(...k.b));
    g.beginPath(); at.forEach((z, i) => (i ? g.lineTo(...z) : g.moveTo(...z))); g.closePath(); g.fillStyle = gr; g.globalAlpha = k.see || 1; g.fill(); g.globalAlpha = 1;
    if (k.blood) { g.save(); g.clip(); g.fillStyle = 'rgba(128,8,14,.72)'; for (let i = 0; i < 4; i++) { const s = (q.num * 37 + i * 53) % 97 / 97, t = (q.num * 61 + i * 29) % 89 / 89, z = [0, 1].map((d) => at[0][d] * (1 - s) + (at[1][d] * (1 - t) + at[2][d] * t) * s); g.beginPath(); g.arc(z[0], z[1], big * (0.02 + 0.075 * ((q.num + i * 3) % 5) / 4), 0, 7); g.fill(); } g.restore(); g.beginPath(); at.forEach((z, i) => (i ? g.lineTo(...z) : g.moveTo(...z))); g.closePath(); }
    g.strokeStyle = shade(...k.e); g.lineWidth = R * 0.028; g.stroke();
    const r = mul(M, cross(q.up, q.n)), hot = p === 1 && q.num === num;
    g.save(); g.transform(r[0], r[1], -u[0], -u[1], px + c[0] * big, py + c[1] * big); g.font = `400 ${big * (hot ? 0.4 : 0.31)}px Chonburi, serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = hot ? k.hot : shade(...k.i); g.fillText(q.num, 0, big * 0.03);
    if (q.num === 6 || q.num === 9) g.fillRect(-big * 0.07, big * 0.17, big * 0.14, big * 0.025); g.restore();
  }
}
