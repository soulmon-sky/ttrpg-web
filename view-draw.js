// สุ่มตอนสร้างตัวละคร: ไพ่หรือ d20 ตกลงมาเกลื่อนบนสมุดเลย ได้แล้วไปวางอยู่บนหน้าขวา ไพ่และลูกเต๋าเปลี่ยนตามธีมของโลก
import { busy, esc, isSmall } from './ui.js';
import { dieRows, numbers, shuffle } from './draw.js';
import { drawD20 } from './d20.js';
import { icon } from './draw-icons.js';

const calm = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
const wait = (ms) => new Promise((ok) => setTimeout(ok, calm() ? 0 : ms));
const split = (name) => { const m = name.match(/^(.+?)\s*\((.+)\)$/); return m ? [m[1], m[2]] : [name, '']; };
const letter = (e) => e.big || (split(e.name)[0].replace(/^[เแโใไ]/, '')[0] || '?');
const locks = (e) => (e.caps?.length ? `<span class="cap">${icon('lock')}${e.caps.map(esc).join('<br>')}</span>` : '');
// หน้าไพ่ยิปซี: รูปอยู่ใต้กรอบทอง ใช้ทั้งบนโต๊ะและในสมุด
export const tarot = (e, k) => {
  const [a, b] = split(e.name);
  return `<span class="art"${e.image ? ` style="background-image:url('${esc(e.image)}')"` : ''}>${e.image ? '' : `<span class="med ${e.big ? 'sm' : ''}">${esc(letter(e))}</span>`}</span><span class="frm"></span>${icon(k, 'pip')}<span class="fr ${e.caps?.length ? 'lk' : ''}">${b ? `<em>${esc(b)}</em>` : ''}<span class="p">${esc(e.desc)}</span>${locks(e)}</span><b class="${a.length > 20 ? 'xs' : a.length > 13 ? 'sm' : ''}">${esc(a)}</b>`;
};
const SIZE = { card: [228, 405], die: [300, 346] };
// ขนาดใหญ่สุดที่ n ใบวางพอดีหน้า
const fit = (n, [w, h], W, H) => { let z = 0, cols = 1; for (let c = 1; c <= n; c++) { const r = Math.ceil(n / c), y = Math.min((W - 12 * (c - 1)) / c / w, (H - 10 * (r - 1)) / r / h); if (y > z) { z = y; cols = c; } } return [Math.min(z, 1.36), cols]; };
const dieAt = (cv, n, theme) => { cv.width = cv.height = 600; drawD20(cv.getContext('2d'), n, 300, 300, 186, 1, 1, theme); };

// หน้าขวาของขั้นที่ต้องสุ่ม: ใบที่ใช้อยู่ตัวใหญ่ ใบอื่นที่เคยได้อยู่ริมหน้า items/spare = [{k,e}] die = {rows:[ของ],val:{id:เลข}} ของรอบล่าสุด
export function deck(items, spare, die) {
  const M = isSmall(), dice = !!die && items.every(({ e }) => die.val[e.id]), rows = dice ? die.rows : [], half = Math.ceil(rows.length / 2), two = rows.length > 4;
  const side = spare.length && (items.length > 1 || M) ? (M ? 46 : 66) : 0, H = (M ? 420 : 500) - (dice ? (two ? half : rows.length) * 27 + 10 : 0), [z, cols] = fit(items.length || 1, SIZE[dice ? 'die' : 'card'], (M ? 260 : 422) - side, H);
  const step = Math.min(M ? 78 : 106, (M ? 400 : 480) / (spare.length || 1));
  return `<div class="deck" style="padding-left:${side}px">
    <div class="on" style="grid-template-columns:repeat(${cols},auto)">${items.map(({ k, e }) => (dice
    ? `<button type="button" class="dz" data-cell="${esc(e.id)}" style="zoom:${z}"><canvas data-n="${die.val[e.id]}" aria-label="ออก ${die.val[e.id]}"></canvas><b>${esc(split(e.name)[0])}</b>${locks(e)}</button>`
    : `<button type="button" class="tcd up" data-cell="${esc(e.id)}" style="zoom:${z}" aria-label="${esc(e.name)}"><span class="in"><span class="bk"></span><span class="face">${tarot(e, k)}</span></span></button>`)).join('')}</div>
    ${rows.length ? `<div class="odds ${two ? 'two' : ''}" style="--n:${half}">${rows.map((e, i) => { const [a, b] = numbers(i, rows.length); return `<span class="${die.val[e.id] ? 'hit' : ''}"><i>${a === b ? a : `${a}-${b}`}</i>${esc(split(e.name)[0])}</span>`; }).join('')}</div>` : ''}
    ${spare.map(({ k, e }, i) => `<button type="button" class="spr" data-swap="${esc(e.id)}" data-kind="${k}" style="top:${i * step}px" aria-label="เปลี่ยนไปใช้ ${esc(e.name)}" title="${esc(e.name)}"><span class="face">${tarot(e, k)}</span></button>`).join('')}</div>`;
}
// ลากเพื่อหมุนไพ่รอบตัว แตะ = tap(id)
export function bindDeck(wrap, theme, tap) {
  const dice = [...wrap.querySelectorAll('.dz canvas')], roll = () => dice.forEach((c) => dieAt(c, Number(c.dataset.n), theme));
  roll(); if (dice.length) document.fonts?.ready.then(roll);
  wrap.querySelectorAll('[data-cell]').forEach((c) => {
    const el = c.querySelector('.in');
    let ry = 0, down = null, v = 0, far = 0;
    const set = (x) => { el.style.setProperty('--ry', `${ry}deg`); el.style.setProperty('--rx', `${x}deg`); c.style.setProperty('--shine', `${50 + 50 * Math.sin((ry * Math.PI) / 90) + x}%`); };
    c.addEventListener('click', () => { if (far < 7 && !tap(c.dataset.cell) && el) { ry += 360; set(0); } });
    if (!el) return;
    c.addEventListener('pointerdown', (e) => { down = { x: e.clientX, y: e.clientY, ry }; v = far = 0; c.setPointerCapture(e.pointerId); el.classList.add('drag'); });
    c.addEventListener('pointermove', (e) => { if (!down) return; const n = down.ry + (e.clientX - down.x) * 0.8; v = n - ry; ry = n; far = Math.max(far, Math.abs(e.clientX - down.x) + Math.abs(e.clientY - down.y)); set(Math.max(-22, Math.min(22, (down.y - e.clientY) * 0.15))); });
    const up = () => { if (!down) return; el.classList.remove('drag'); ry = Math.round((far < 7 ? down.ry : ry + v * 9) / 360) * 360; down = null; set(0); };
    c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up);
  });
}

// ที่ไพ่ตก [กลางใบ x, y, เอียง, ขนาด] บนเวที 1280x820 (มือถือ = สัดส่วนของจอ)
const POS = [[[287, 455, -13, 0.96], [447, 340, -11, 0.96], [607, 515, -32, 0.96], [745, 310, -13, 0.96], [968, 365, -13, 0.96]], [[0.24, 0.42, -13, 0.62], [0.55, 0.36, -9, 0.62], [0.36, 0.68, -30, 0.62], [0.8, 0.5, 8, 0.62], [0.72, 0.76, -12, 0.62]]];
const DICE = [[[[640, 420, 128]], [[505, 370, 104], [775, 470, 104]]], [[[0.5, 0.52, 84]], [[0.3, 0.45, 64], [0.7, 0.6, 64]]]];

// slot = {k,mode,need,opts,have}; roll(pool,m) บันทึกผลแล้วคืนของที่เพิ่งได้; land(val) วาดสมุดใหม่ให้มีช่อง data-cell รอรับ
// สมุดข้างหลังยังกดได้ตามปกติ กดไปหน้าอื่น = คืนค่าที่ openDraw ให้มาไปปิด
export function openDraw(root, { theme, slot: s, seed, roll, land }) {
  const o = document.createElement('div'), M = isSmall(), other = s.opts.filter((e) => !s.have.includes(e.id)).map((e) => e.id);
  const rows = s.mode === 'die' ? dieRows(other, seed) : [], by = (id) => s.opts.find((e) => e.id === id);
  let turn = Math.min(2, s.have.length < s.need ? s.need - s.have.length : s.need, rows.length || other.length), raf = 0, lock = false, open = [], fresh = [];
  const X = (x) => (M ? x * innerWidth : x), Y = (y) => (M ? y * innerHeight : y);
  o.className = 'dr'; o.setAttribute('role', 'group'); o.setAttribute('aria-label', `${s.mode === 'die' ? 'ทอยลูกเต๋า' : 'เปิดไพ่'}เลือก${s.name}`);
  o.innerHTML = `<div class="pg">${s.mode === 'die' ? `<canvas aria-hidden="true"></canvas>${DICE[+M][turn - 1].map(([x, y, r]) => `<button type="button" class="hitd" style="left:${X(x) - r}px;top:${Y(y) - r}px;width:${r * 2}px;height:${r * 2}px" aria-label="ทอย d20"></button>`).join('')}`
    : POS[+M].slice(0, Math.min(5, other.length)).map(([x, y, r, z], i) => `<button type="button" class="tcd c" style="--i:${i};--x:${X(x)}px;--y:${Y(y)}px;--r:${r}deg;--s:${z * (M ? innerWidth / 390 : 1)}" aria-label="ไพ่ใบที่ ${i + 1}"><span class="in"><span class="bk"></span><span class="face"></span></span></button>`).join('')}</div><p class="say" role="status"></p>`;
  const pg = o.firstChild, cards = [...o.querySelectorAll('.c')], kill = () => { cancelAnimationFrame(raf); o.remove(); };
  const tell = () => { o.lastChild.textContent = `ได้ ${fresh.map((x) => by(x).name).join(' และ ')}`; };
  // ช่องบนหน้าสมุดที่รอรับ -> พิกัดบนเวที
  const spot = (n) => { const a = n.getBoundingClientRect(), b = pg.getBoundingClientRect(), k = b.width / pg.offsetWidth; return [(a.left + a.width / 2 - b.left) / k, (a.top + a.height / 2 - b.top) / k, a.width / k]; };
  const cell = (id) => root.querySelector(`[data-cell="${CSS.escape(id)}"]`);
  const ask = async () => { fresh = await roll(rows.length ? [...s.have, ...rows] : s.opts.map((e) => e.id), turn); turn = fresh.length; if (!o.isConnected) land(); return o.isConnected; };

  const flip = async (i) => {
    if (lock || open.includes(i)) return;
    if (!fresh.length) { lock = true; try { if (!(await ask())) return; } finally { lock = false; } }
    const put = (j, id) => { cards[j].querySelector('.face').innerHTML = tarot(by(id), s.k); cards[j].setAttribute('aria-label', by(id).name); void cards[j].offsetWidth; cards[j].classList.add('up'); };
    put(i, fresh[open.length]); open.push(i); cards[i].classList.add('got');
    if (open.length < turn) return;
    lock = true; tell();
    // หงายที่เหลือให้ดูว่าพลาดอะไร แล้วปัดออกข้างจอ
    const rest = shuffle(other.filter((x) => !fresh.includes(x)));
    await wait(420);
    cards.forEach((c, j) => { if (!open.includes(j) && rest.length) { put(j, rest.pop()); c.classList.add('miss'); } });
    await wait(1150);
    if (!o.isConnected) return land();
    const w = pg.offsetWidth;
    cards.forEach((c, j) => { if (open.includes(j)) return; const l = parseFloat(c.style.getPropertyValue('--x')) < w / 2; c.style.setProperty('--x', `${l ? -w * 0.7 : w * 1.7}px`); c.style.setProperty('--r', l ? '-60deg' : '60deg'); c.classList.add('away'); });
    await wait(350);
    land(); if (!o.isConnected) return;
    // ไพ่ที่ได้ไปวางบนหน้าขวา
    const to = fresh.map(cell); o.classList.add('home');
    to.forEach((n, j) => { if (!n) return; const [x, y, z] = spot(n), c = cards[open[j]]; n.style.visibility = 'hidden'; c.style.setProperty('--x', `${x}px`); c.style.setProperty('--y', `${y}px`); c.style.setProperty('--r', '0deg'); c.style.setProperty('--s', z / 228); c.classList.replace('got', 'put'); });
    await wait(720); to.forEach((n) => { if (n) n.style.visibility = ''; }); kill();
  };

  // เล่นภาพ: fn(0..1)
  const play = (ms, fn) => new Promise((ok) => {
    if (calm()) { fn(1); return ok(); }
    const t0 = performance.now(), tick = (t) => { if (!o.isConnected) return ok(); const p = Math.min(1, Math.max(0, (t - t0) / ms)); fn(p); if (p < 1) raf = requestAnimationFrame(tick); else ok(); };
    raf = requestAnimationFrame(tick);
  });
  const from = DICE[+M][Math.max(0, turn - 1)].map(([x, y, r]) => [X(x), Y(y), r]);
  let val = [20, 1];
  const paint = (p, at = from) => {
    const cv = pg.querySelector('canvas'), g = cv.getContext('2d'), w = pg.offsetWidth, h = pg.offsetHeight;
    if (cv.width !== w * 2 || cv.height !== h * 2) { cv.width = w * 2; cv.height = h * 2; }
    g.setTransform(2, 0, 0, 2, 0, 0); g.clearRect(0, 0, w, h);
    for (let i = 0; i < turn; i++) drawD20(g, val[i], ...at[i], p, i ? -1 : 1, theme);
  };
  const cast = async () => {
    if (lock) return;
    lock = true;
    try {
      if (!(await ask())) return;
      const nums = {};
      val = fresh.map((x) => { const [a, b] = numbers(rows.indexOf(x), rows.length); return (nums[x] = a + Math.floor(Math.random() * (b - a + 1))); });
      pg.querySelectorAll('.hitd').forEach((n) => n.remove());
      await play(1900, paint);
      if (!o.isConnected) return land();
      tell(); await wait(650);
      land({ rows, val: nums }); if (!o.isConnected) return;
      const to = fresh.map((x) => cell(x)?.querySelector('canvas')), end = to.map((n, i) => { if (!n) return from[i]; const [x, y, w] = spot(n); return [x, y, w * 0.31]; });
      o.classList.add('home'); to.forEach((n) => { if (n) n.style.visibility = 'hidden'; });
      await play(620, (p) => { const q = 1 - (1 - p) ** 3; paint(1, end.map((e, i) => e.map((v, d) => from[i][d] + (v - from[i][d]) * q))); });
      to.forEach((n) => { if (n) n.style.visibility = ''; }); kill();
    } finally { lock = false; }
  };
  root.append(o);
  cards.forEach((c, i) => c.addEventListener('click', () => busy(null, () => flip(i))));
  o.querySelectorAll('.hitd').forEach((n) => n.addEventListener('click', () => busy(null, cast)));
  if (rows.length) { lock = true; play(1150, paint).then(() => { lock = false; }); } // ลูกเต๋าตกลงมา
  return kill;
}
