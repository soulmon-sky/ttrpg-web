// คู่มือประกอบเวท D&D: ภาพระยะ/พื้นที่ วิธีใช้ และค่าของตัวที่เสกมา (กดดู) เติมในหน้ารายละเอียด
// จับคู่จากชื่ออังกฤษ ไม่เขียนอะไรลงฐานข้อมูล จึงใช้ได้กับเวทที่ใส่ไว้ก่อนแล้วด้วย ข้อมูลสร้างจาก tools/srd/guide.py
import { esc, isSmall } from './ui.js';
import { eng } from './srd-plan.js';
import { statBlock } from './beasts.js';

let pack;
const load = () => (pack ||= fetch('./guide.json').then((r) => (r.ok ? r.json() : Promise.reject())).catch(() => { pack = null; }));
const INK = '#3a2417', HIT = '#c23b2e', PAPER = '#fff8e4', GRID = '#b9a373';

// ช่องที่โดนผล: นับช่องที่จุดกลางอยู่ในรูปทรง
export function cells([k, a, b = 1]) {
  const out = [], put = (w, h, test) => { for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (test(x + 0.5, y + 0.5)) out.push([x, y]); return { w, h, out }; };
  const ring = (n, r) => put(n, n, (x, y) => Math.hypot(x - n / 2, y - n / 2) <= r);
  if (k === 'b') return { ...ring(2 * a + 2, a), r: a };
  if (k === 'e') return { ...ring(2 * a + 3, a + 0.5), r: a + 0.5, me: [a + 1, a + 1] };
  if (k === 'a' && a === 1) return { ...put(b + 4, b + 4, (x, y) => x > 1 && x < b + 3 && y > 1 && y < b + 3), it: [2, 2, b] }; // ติดกันนับทแยงด้วย
  if (k === 'a') return { ...ring(2 * a + b + 2, a + b / 2), r: a + b / 2, it: [a + 1, a + 1, b] };
  if (k === 'c') { const h = a + (a % 2 ? 2 : 3), m = h / 2; return { ...put(a + 2, h, (x, y) => x > 1 && x < a + 1 && Math.abs(y - m) <= (x - 0.5) / 2), me: [0, Math.floor(m)], cone: a }; }
  if (k === 'l') return { ...put(a + 2, b + 2, (x, y) => x > 1 && x < a + 1 && y > 1 && y < b + 1), me: [0, 1] };
  if (k === 'k') return { ...put(a + 2, a + 2, (x, y) => x > 1 && x < a + 1 && y > 1 && y < a + 1), me: [0, (a + 1) >> 1] };
  if (k === 'w') return put(a + 2, b + 2, (x, y) => x > 1 && x < a + 1 && y > 1 && y < b + 1);
  return put(a + 2, a + 2, (x, y) => x > 1 && x < a + 1 && y > 1 && y < a + 1);
}
export const say = ([k, a, b], h) => {
  const up = h ? ` สูง ${h} ช่อง` : '';
  return { b: `วงกลมรอบจุดที่เล็ง รัศมี ${a} ช่อง (กว้าง ${2 * a} ช่อง)${up}`, e: `วงรอบตัวเรา ออกไป ${a} ช่องทุกด้าน`, a: `รอบตัวสีทอง ออกไป ${a} ช่องทุกด้าน`, c: `กรวยพุ่งจากตัวเรา ยาว ${a} ช่อง ปลายกว้าง ${a} ช่อง`,
    l: `เส้นตรงจากตัวเรา ยาว ${a} ช่อง กว้าง ${b} ช่อง`, q: `ก้อนสี่เหลี่ยม ${a}×${a} ช่อง สูง ${a} ช่อง`, s: `พื้นสี่เหลี่ยม ${a}×${a} ช่อง${up}`, k: `ก้อนสี่เหลี่ยมติดตัวเรา ${a}×${a} ช่อง`, w: `กำแพงยาว ${a} ช่อง${b > 1 ? ` หนา ${b} ช่อง` : ''}${up}` }[k];
};

function areaSvg(a, label) {
  const g = cells(a), big = Math.max(g.w, g.h) > 34 ? 5 : 1, u = Math.min(26, 300 / g.w), W = g.w * u, H = g.h * u;
  const sq = ([x, y], n, fill, pad = 0) => `<rect x="${(x + pad) * u}" y="${(y + pad) * u}" width="${(n - 2 * pad) * u}" height="${(n - 2 * pad) * u}" fill="${fill}"/>`;
  let s = `<rect width="${W}" height="${H}" fill="${PAPER}"/><path fill="${HIT}" fill-opacity=".62" d="${g.out.map(([x, y]) => `M${x * u} ${y * u}h${u}v${u}h${-u}z`).join('')}"/>`;
  let d = '';
  for (let x = 0; x <= g.w; x += big) d += `M${x * u} 0V${H}`;
  for (let y = 0; y <= g.h; y += big) d += `M0 ${y * u}H${W}`;
  s += `<path d="${d}" stroke="${GRID}" fill="none"/>`;
  if (g.r) s += `<circle cx="${W / 2}" cy="${H / 2}" r="${g.r * u}" fill="none" stroke="${INK}" stroke-width="2" stroke-dasharray="6 4"/>`;
  if (g.cone) { const y = H / 2, n = g.cone; s += `<path d="M${u} ${y}L${(n + 1) * u} ${y - n * u / 2}V${y + n * u / 2}z" fill="none" stroke="${INK}" stroke-width="2" stroke-dasharray="6 4"/>`; }
  if (g.it) s += sq(g.it, g.it[2], '#d8a62c', 0.06);
  if (g.me) { const r = Math.max(5, u * 0.38); s += `<circle cx="${(g.me[0] + 0.5) * u}" cy="${(g.me[1] + 0.5) * u}" r="${r}" fill="${INK}" stroke="#fff" stroke-width="2"/>`; }
  if (a[0] === 'b') s += `<path d="M${W / 2 - 8} ${H / 2}h16M${W / 2} ${H / 2 - 8}v16" stroke="${INK}" stroke-width="3.5"/>`;
  const key = [[HIT, 'ช่องที่โดนผล'], g.me && [INK, 'ตัวเรา'], g.it && ['#d8a62c', 'ตัวที่เสกหรือเป้าหมาย']].filter(Boolean);
  return `<svg viewBox="0 0 ${W} ${H}" style="max-width:${W}px" role="img" aria-label="${esc(label)}">${s}</svg><p class="gk">${key.map(([c, t]) => `<span><i style="background:${c}"></i>${t}</span>`).join('')}<span>${big > 1 ? 'ช่องในภาพ 1 ช่อง = 5 ช่องจริง' : '1 ช่อง = 5 ฟุต'}</span></p>`;
}
const far = (r, t) => (r === 'self' ? '' : r === 'touch' ? 'ต้องอยู่ติดกัน (แตะตัว)' : r ? `ไกลสุด ${r} ช่อง (${r * 5} ฟุต)` : t ? `ไกลสุด ${t}` : '');
function rangeSvg(txt, touch) {
  const x = touch ? 164 : 268;
  return `<svg viewBox="0 0 300 58" style="max-width:300px" role="img" aria-label="${esc(txt)}"><rect x="${touch ? 134 : 4}" y="30" width="26" height="26" fill="${PAPER}" stroke="${GRID}"/><circle cx="${touch ? 147 : 17}" cy="43" r="9" fill="${INK}"/><rect x="${x}" y="30" width="26" height="26" fill="${PAPER}" stroke="${GRID}"/><path d="M${x + 5} 43h16M${x + 13} 35v16" stroke="${HIT}" stroke-width="3.5"/>
    ${touch ? '' : `<path d="M34 43H256m-8-6 8 6-8 6" fill="none" stroke="${INK}" stroke-width="2" stroke-dasharray="6 4"/>`}<text x="150" y="18" text-anchor="middle" font-size="16" font-weight="700" fill="${INK}">${esc(txt)}</text></svg>`;
}
const foot = (n) => `<svg class="ft" viewBox="0 0 48 48" role="img" aria-label="กินที่ ${n} คูณ ${n} ช่อง"><rect width="48" height="48" fill="${PAPER}"/><rect width="${n * 16}" height="${n * 16}" fill="#d8a62c"/><path d="M0 0H48V48H0zM16 0V48M32 0V48M0 16H48M0 32H48" fill="none" stroke="${GRID}" stroke-width="1.5"/></svg>`;

const listOf = (g, kind, name) => (!g ? null : kind === 'class' ? (name === 'druid' ? g.druid : null) : kind === 'spell' || kind === 'skill' ? g.spells[name] : null);
// ภาพที่ DM ทำเอง (data.guide): รับเฉพาะรูปทรงที่รู้จักและเลข 1-60
export const SHAPES = { b: ['วงกลมรอบจุดที่เล็ง', 'รัศมีกี่ช่อง'], e: ['วงรอบตัวเรา', 'ออกไปกี่ช่อง'], c: ['กรวยพุ่งจากตัวเรา', 'ยาวกี่ช่อง'], l: ['เส้นตรงจากตัวเรา', 'ยาวกี่ช่อง', 'กว้างกี่ช่อง'], s: ['พื้นสี่เหลี่ยม', 'กว้างกี่ช่อง'], k: ['สี่เหลี่ยมติดตัวเรา', 'กว้างกี่ช่อง'], w: ['กำแพง', 'ยาวกี่ช่อง', 'หนากี่ช่อง'] };
const count = (v, max) => Math.min(max, Math.max(1, Math.round(+v) || 1));
export function cleanGuide({ r, a } = {}) {
  const ok = Array.isArray(a) && Object.hasOwn(SHAPES, a[0]);
  return { r: r === 'self' || r === 'touch' ? r : r ? count(r, 999) : '', a: ok ? [a[0], count(a[1], 60), ...(SHAPES[a[0]][2] ? [count(a[2], 60)] : [])] : null };
}
// ภาพที่เวทนี้ใช้อยู่ ไม่ว่ามาจาก DM หรือคู่มือ D&D
export const guideOf = async (kind, e) => e.data?.guide || listOf(await load(), kind, eng(e.name)) || {};
export function guideHtml(g, kind, e) {
  const srd = listOf(g, kind, eng(e.name)), own = e.data?.guide;
  const x = own ? { ...srd, rt: '', h: 0, n: '', ...cleanGuide(own) } : srd;
  if (!x) return null;
  const f = far(x.r, x.rt), pic = `${f ? rangeSvg(f, x.r === 'touch') : ''}${x.a ? `${areaSvg(x.a, say(x.a, x.h))}<p class="gs"><b>${esc(say(x.a, x.h))}</b>${x.n ? `<br>${esc(x.n)}` : ''}</p>` : ''}`;
  const stats = ['STR', 'DEX', 'CON', 'INT', 'WIS', 'CHA'];
  const how = x.how ? `<h4>ใช้ยังไง</h4><ul>${x.how.map((l) => `<li>${esc(l)}</li>`).join('')}</ul>` : '';
  const who = x.m ? `<h4>${esc(x.t || 'ค่าของตัวที่ได้ (กดดู)')}</h4>${x.m.map((k) => g.mons[k]).map((m) => `<details><summary>${foot(m.sq)}<span><b>${esc(m.name)}</b><small>AC ${esc(m.data.ac)} · เลือด ${esc(m.data.hp)} · กินที่ ${m.sq}×${m.sq} ช่อง</small></span></summary><div class="blk2">${statBlock({ ...m, description: '' }, stats)}</div></details>`).join('')}` : '';
  const text = x.m?.length > 4 ? how + who : who + how; // รายชื่อสั้นขึ้นก่อน จะได้เห็นโดยไม่ต้องเลื่อน
  return { pic: pic && `<div class="gd gp">${pic}</div>`, text: text && `<div class="gd">${text}<p class="gc">อ้างอิงกติกา D&amp;D 5e (SRD 5.2.1, CC BY 4.0) ถ้าโลกนี้ใช้กฎอื่นให้ยึดตาม DM</p></div>` };
}

// body = ช่องข้อความ; ภาพขึ้นก่อนเพื่อให้ลอยชิดขวาข้างคำอธิบาย (จอเล็กอยู่ต่อจากคำอธิบาย)
export async function addGuide(box, e, kind, body) {
  const g = await load(), h = box.isConnected && guideHtml(g, kind, e);
  const into = box.querySelector(body);
  into.querySelectorAll('.gd').forEach((n) => n.remove());
  if (!h) return;
  if (h.pic) into.insertAdjacentHTML(isSmall() || body === '.txt' ? 'beforeend' : 'afterbegin', h.pic);
  if (h.text) into.insertAdjacentHTML('beforeend', h.text);
}
