// หน้าสุ่มตอนสร้างตัวละคร (แบบร่างหน้า 21-22): เปิดไพ่คว่ำ หรือทอย d20 ไพ่ ลูกเต๋า และถาดเปลี่ยนตามธีมของโลก
import { busy, esc, isSmall } from './ui.js';
import { dieRows, numbers, shuffle } from './draw.js';
import { drawD20 } from './d20.js';
import { icon } from './draw-icons.js';

const calm = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
const wait = (ms) => new Promise((ok) => setTimeout(ok, calm() ? 0 : ms));
const split = (name) => { const m = name.match(/^(.+?)\s*\((.+)\)$/); return m ? [m[1], m[2]] : [name, '']; };
const letter = (e) => e.big || (split(e.name)[0].replace(/^[เแโใไ]/, '')[0] || '?');
const locks = (e) => (e.caps?.length ? `<span class="cap">${icon('lock')}${e.caps.map(esc).join('<br>')}</span>` : '');
const POS = [[[-6, 16, -5], [178, 3, -2.2], [364, -4, 0.6], [548, 4, 3], [732, 18, 5.5]], [[8, 0, -2], [125, -4, 1], [242, 2, 2.5], [66, 212, -1.5], [184, 210, 2]]];
// หน้าไพ่ยิปซี: รูปอยู่ใต้กรอบทอง ใช้ทั้งบนโต๊ะและในสมุด
export const tarot = (e, k) => {
  const [a, b] = split(e.name);
  return `<span class="art"${e.image ? ` style="background-image:url('${esc(e.image)}')"` : ''}>${e.image ? '' : `<span class="med ${e.big ? 'sm' : ''}">${esc(letter(e))}</span>`}</span><span class="frm"></span>${icon(k, 'pip')}<span class="fr ${e.caps?.length ? 'lk' : ''}">${b ? `<em>${esc(b)}</em>` : ''}<span class="p">${esc(e.desc)}</span>${locks(e)}</span><b class="${a.length > 20 ? 'xs' : a.length > 13 ? 'sm' : ''}">${esc(a)}</b>`;
};
// ลากเพื่อหมุนไพ่รอบตัว แตะ = หมุนโชว์หนึ่งรอบ
function spin(c) {
  const el = c.querySelector('.in');
  let ry = 0, down = null, v = 0;
  const set = (x) => { el.style.setProperty('--ry', `${ry}deg`); el.style.setProperty('--rx', `${x}deg`); c.style.setProperty('--shine', `${50 + 50 * Math.sin((ry * Math.PI) / 90) + x}%`); };
  c.addEventListener('pointerdown', (e) => { if (!c.classList.contains('mid')) return; down = { x: e.clientX, y: e.clientY, ry, far: 0 }; v = 0; c.setPointerCapture(e.pointerId); el.classList.add('drag'); });
  c.addEventListener('pointermove', (e) => { if (!down) return; const n = down.ry + (e.clientX - down.x) * 0.8; v = n - ry; ry = n; down.far = Math.max(down.far, Math.abs(e.clientX - down.x) + Math.abs(e.clientY - down.y)); set(Math.max(-22, Math.min(22, (down.y - e.clientY) * 0.15))); });
  const up = () => { if (!down) return; el.classList.remove('drag'); ry = down.far < 7 ? Math.round(ry / 360) * 360 + 360 : Math.round((ry + v * 9) / 360) * 360; down = null; set(0); };
  c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up);
}

// slots() = หมวดที่ต้องสุ่ม [{k,name,mode,need,opts,have,use}] คิดใหม่ทุกครั้ง เพราะเผ่า/คลาสเปลี่ยนของที่เลือกได้
// roll(k,pool,m) บันทึกผลลงฐานข้อมูลแล้วคืนของที่เพิ่งได้; choose(k,id) เลือกใช้ของที่เคยได้
export function openDraw(root, { theme, start, slots, left, again, seed, roll, choose, onClose }) {
  const o = document.createElement('div'), rest = [...root.children];
  o.className = 'dr'; o.tabIndex = -1;
  o.setAttribute('role', 'dialog'); o.setAttribute('aria-modal', 'true'); o.setAttribute('aria-label', 'สุ่มตัวละคร');
  let k = start, hand = [], open = [], fresh = [], rows = [], val = [], turn = 1, busyNow = false, seen = false, raf = 0, say = '', slide = 0;
  const slot = () => slots().find((s) => s.k === k) || slots()[0];
  const by = (s, id) => s.opts.find((e) => e.id === id);
  const short = (s, ids) => ids.map((x) => split(by(s, x)?.name || '')[0]).join(' และ ');
  const done = () => seen || (open.length > 0 && open.length >= turn);

  // แจกรอบใหม่: ยังไม่รู้ว่าใบไหนเป็นอะไรจนกว่าจะเปิดใบแรก (ฐานข้อมูลเป็นคนสุ่ม) มาดูของที่ได้ครบแล้ว = ไม่แจก
  const deal = (force) => {
    const s = slot(), other = s.opts.filter((e) => !s.have.includes(e.id)).map((e) => e.id);
    seen = !force && s.have.length >= s.need; open = []; fresh = []; val = []; slide = 0; say = '';
    rows = s.mode === 'die' && !seen ? dieRows(other, `${seed}:${k}:${left()}:${s.have.length}`) : [];
    turn = Math.min(2, s.have.length < s.need ? s.need - s.have.length : s.need, s.mode === 'die' && !seen ? rows.length : other.length || 1); // ครั้งละไม่เกิน 2
    hand = seen ? s.use.slice(0, 5) : s.mode === 'card' ? Array(Math.min(5, other.length)).fill('') : [];
  };

  // ใบที่ได้มาอยู่กลางโต๊ะ
  const middle = (c, i, n) => { const M = isSmall(); c.style.setProperty('--gx', `${n > 1 ? (M ? 34 : 250) + i * (M ? 182 : 280) : M ? 125 : 363}px`); c.style.setProperty('--gy', M ? '112px' : '32px'); c.classList.add('mid'); c.classList.toggle('duo', n > 1); };
  // เลือกเสร็จ: หนังสือเลื่อนขึ้นมา ไพ่เสียบลงไปในเล่ม (ลูกเต๋ากลิ้งออกข้างจอ)
  const tuck = async (then) => {
    if (busyNow) return;
    const cards = [...o.querySelectorAll('.c.mid')], pg = o.querySelector('.table,.tray');
    if (!calm() && open.length) {
      busyNow = true; o.classList.add('tuck');
      if (cards.length) {
        const M = isSmall();
        pg.insertAdjacentHTML('beforeend', '<span class="tome tb" aria-hidden="true"></span><span class="tome tf" aria-hidden="true"></span>');
        cards.forEach((c, i) => { const two = cards.length > 1 ? (i ? 1 : -1) : 0; c.querySelector('.in').style.setProperty('--ry', '0deg'); c.style.setProperty('--gx', `${(M ? 125 : 363) + two * (M ? 28 : 56)}px`); c.style.setProperty('--gy', M ? '-6px' : '-70px'); c.style.setProperty('--tilt', `${two * 7}deg`); c.classList.add('fly'); });
        await wait(620);
        cards.forEach((c) => { c.style.setProperty('--gy', M ? '250px' : '290px'); c.classList.add('sink'); });
        await wait(640); pg.querySelectorAll('.tome').forEach((t) => t.classList.add('bump')); await wait(380);
      } else await wait(620);
      busyNow = false; o.classList.remove('tuck');
    }
    if (o.isConnected) then();
  };

  const flip = async (i) => {
    if (busyNow || seen || open.includes(i) || open.length >= turn) return;
    if (!fresh.length) {
      busyNow = true;
      try { fresh = await roll(k, slot().opts.map((e) => e.id), turn); } finally { busyNow = false; }
      if (!o.isConnected) return;
      turn = fresh.length;
    }
    const s = slot(), cards = [...o.querySelectorAll('.c')], put = (j) => { cards[j].querySelector('.ft').innerHTML = tarot(by(s, hand[j]), k); cards[j].setAttribute('aria-label', by(s, hand[j]).name); void cards[j].offsetWidth; cards[j].classList.add('up'); };
    hand[i] = fresh[open.length]; open.push(i); put(i); cards[i].classList.add('got');
    if (!done()) return bars();
    say = `ได้ ${short(s, fresh)}!`; busyNow = true; bars();
    // หงายที่เหลือให้ดูว่าพลาดอะไร แล้วปัดออกข้างจอ
    const others = shuffle(s.opts.map((e) => e.id).filter((x) => !s.have.includes(x)));
    await wait(420);
    if (!cards[0].isConnected) return;
    cards.forEach((c, j) => { if (!open.includes(j) && others.length) { hand[j] = others.pop(); put(j); c.classList.add('miss'); } });
    await wait(1150);
    if (!cards[0].isConnected) return;
    const mid = open.reduce((n, j) => n + j, 0) / open.length;
    cards.forEach((c, j) => { if (open.includes(j)) return middle(c, open.indexOf(j), open.length); c.style.setProperty('--off', j < mid ? '-1300px' : '1300px'); c.style.setProperty('--spin', j < mid ? '-50deg' : '50deg'); c.classList.add('away'); });
    busyNow = false; say += ' ลากไพ่เพื่อหมุนดูรอบใบได้'; bars();
  };

  // เล่นภาพ: fn(0..1)
  const play = (ms, fn) => new Promise((ok) => {
    if (calm()) { fn(1); return ok(); }
    const t0 = performance.now(), tick = (t) => { if (!o.isConnected) return ok(); const p = Math.min(1, Math.max(0, (t - t0) / ms)); fn(p); if (p < 1) raf = requestAnimationFrame(tick); else ok(); };
    raf = requestAnimationFrame(tick);
  });
  const cast = async () => {
    if (busyNow || done() || !rows.length) return;
    busyNow = true;
    try {
      const got = await roll(k, [...slot().have, ...rows], turn), at = got.map((x) => rows.indexOf(x));
      if (!o.isConnected) return;
      turn = got.length;
      val = at.map((i) => { const [a, b] = numbers(i, rows.length); return a + Math.floor(Math.random() * (b - a + 1)); });
      say = 'กำลังทอย…'; bars();
      await play(1900, (p) => paint(Math.min(p, 0.999)));
      if (!o.isConnected) return;
      open = at; say = `ได้ ${short(slot(), got)}!`; bars();
      // ทอยจบ ลูกเต๋าเลื่อนไปข้างๆ แล้วบอกว่าเลขไหนได้อะไร
      await play(520, (p) => { slide = 1 - (1 - p) ** 3; paint(1); });
    } finally { busyNow = false; }
  };
  function paint(p) {
    const cv = o.querySelector('canvas');
    if (!cv) return;
    const w = cv.clientWidth, h = cv.clientHeight, M = isSmall(), g = cv.getContext('2d');
    if (cv.width !== w * 2 || cv.height !== h * 2) { cv.width = w * 2; cv.height = h * 2; }
    g.setTransform(2, 0, 0, 2, 0, 0); g.clearRect(0, 0, w, h);
    const cx = w * (M ? 0.5 : 0.5 - 0.26 * slide), cy = h * 0.5, r = M ? 104 : 212, R = turn > 1 ? (M ? 62 : 88) : M ? 76 : 136;
    g.strokeStyle = getComputedStyle(o).getPropertyValue('--ring'); g.lineWidth = 1.5;
    for (const q of [1, 0.9]) { g.beginPath(); g.arc(cx, cy, r * q, 0, 7); g.stroke(); }
    for (let i = 0; i < 60; i++) { const a = (i * Math.PI) / 30, q = i % 5 ? 0.94 : 0.9; g.beginPath(); g.moveTo(cx + Math.cos(a) * r * q, cy + Math.sin(a) * r * q); g.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); g.stroke(); }
    for (let i = 0; i < turn; i++) drawD20(g, val[i] || (i ? 1 : 20), cx + (turn > 1 ? (i ? 1 : -1) * R * 1.12 : 0), cy, R, p, i ? -1 : 1, theme);
  }

  const table = (s) => (s.mode === 'die' && !seen
    ? `<button type="button" class="tray" aria-label="ทอย d20"><canvas aria-hidden="true"></canvas><span class="dhint"></span></button>
      <div class="list" data-paper>${rows.map((id, i) => { const e = by(s, id), [a, b] = numbers(i, rows.length); return `<div class="r"><span class="no">${a === b ? a : `${a}-${b}`}</span><b>${esc(split(e.name)[0])}</b>${locks(e)}</div>`; }).join('')}</div>`
    : `<div class="table">${hand.map((id, i) => { const [x, y, r] = POS[isSmall() ? 1 : 0][i]; return `<button type="button" class="c ${seen ? 'up got' : ''}" data-c="${i}" style="--i:${i};--x:${x}px;--y:${y}px;--r:${r}deg" aria-label="${seen ? esc(by(s, id).name) : `ไพ่ใบที่ ${i + 1}`}"><span class="in"><span class="bk"></span><span class="ft">${seen ? tarot(by(s, id), k) : ''}</span></span></button>`; }).join('') || '<p>ไม่มีอันใหม่ให้สุ่มแล้ว</p>'}</div>`);
  // ส่วนที่เปลี่ยนตามผล: คำบอก สิทธิ์ที่เหลือ รายการหมวด ของที่ได้ และปุ่ม
  function bars() {
    const s = slot(), list = slots(), n = left(), $ = (q) => o.querySelector(q), full = s.have.length >= s.need, end = done(), pay = full && !end ? ' (ใช้สิทธิ์สุ่มใหม่ 1 ครั้ง)' : '';
    $('.top p').textContent = say || (seen ? `เลือกไว้: ${short(s, s.use)}` : s.mode === 'die' ? `ทอย d20${turn > 1 ? ` ${turn} ลูก` : ''} แล้วมาดูว่าได้อะไร${pay}` : `ไพ่ ${hand.length} ใบ เปิดได้ ${turn - open.length} ใบ${pay}`);
    $('.seals').innerHTML = `<div><b>สุ่มใหม่ได้อีก ${n} ครั้ง</b><small>นับรวมทุกหมวด</small></div>${again <= 5 ? `<div class="wx" aria-hidden="true">${Array.from({ length: again }, (_, i) => `<span class="wax ${i < n ? '' : 'off'}">${icon('stats')}</span>`).join('')}</div>` : ''}`;
    $('.sheet').innerHTML = `<h2>ตัวละครของคุณ</h2>${list.map((x) => `<button type="button" class="st ${x.use.length >= x.need ? 'done' : ''}" data-k="${x.k}" aria-current="${x.k === s.k}">${icon(x.k)}<span><small>${esc(x.name)}</small><b>${esc(x.use.map((id) => split(by(x, id)?.name || '')[0]).join(', ') || 'ยังไม่ได้สุ่ม')}</b></span></button>`).join('')}`;
    $('.kbox').innerHTML = `<p>${s.have.length > s.need ? `ที่สุ่มได้ทั้งหมด กดเลือกอันที่จะใช้${s.need > 1 ? ` ${s.need} อัน` : ''}` : full || !s.have.length ? 'ที่สุ่มได้ เก็บไว้ให้ทุกอัน' : `ได้แล้ว ${s.have.length} จาก ${s.need}`}</p><div class="kl">${s.have.map((id) => { const e = by(s, id); return `<button type="button" class="kc" data-use="${esc(id)}" aria-pressed="${s.use.includes(id)}"><i aria-hidden="true">${esc(letter(e)[0])}</i>${esc(split(e.name)[0])}</button>`; }).join('') || '<span class="none">ยังไม่ได้สุ่ม</span>'}</div>`;
    const at = list.findIndex((x) => x.k === s.k), next = [...list.slice(at + 1), ...list.slice(0, at)].find((x) => x.use.length < x.need);
    const a = $('[data-again]'), b = $('[data-next]');
    a.textContent = full ? 'สุ่มใหม่' : `สุ่มต่ออีก ${s.need - s.have.length}`;
    a.hidden = !end; a.disabled = busyNow || s.opts.length <= s.have.length || (full && !n);
    b.textContent = next ? 'ใช้อันนี้ ไปต่อ' : 'กลับสมุด'; b.disabled = busyNow || s.use.length < s.need; b.dataset.next = next?.k || '';
    if ($('.tray')) {
      $('.dhint').textContent = busyNow && !end ? '' : end ? `ออก ${val.join(' กับ ')}` : rows.length ? 'กดเพื่อทอย' : 'ไม่มีอันใหม่ให้สุ่มแล้ว';
      $('.tray').disabled = busyNow || end || !rows.length; $('.list').classList.toggle('on', end);
      o.querySelectorAll('.r').forEach((r, i) => r.classList.toggle('hit', open.includes(i)));
    }
    o.querySelectorAll('.c').forEach((c, j) => { c.disabled = !c.classList.contains('mid') && (end || busyNow || open.includes(j)); });
    o.querySelectorAll('[data-k]').forEach((x) => { x.onclick = () => { if (!busyNow && x.dataset.k !== k) goTo(x.dataset.k); }; });
    o.querySelectorAll('[data-use]').forEach((x) => { x.onclick = () => { if (busyNow) return; choose(k, x.dataset.use); if (seen) { deal(); draw(); } else bars(); }; });
  }
  const draw = () => {
    const s = slot();
    o.innerHTML = `<div class="dim" aria-hidden="true"></div><div class="pg" style="--z:${Math.min(1, (innerWidth - 28) / 362)}"><button type="button" class="back">← กลับสมุด</button>
      <div class="top"><h1>${s.mode === 'die' ? 'ทอยลูกเต๋า' : 'เปิดไพ่'}เลือก${esc(s.name)}</h1><p role="status"></p></div><div class="seals"></div><nav class="sheet" data-paper aria-label="หมวดที่ต้องสุ่ม"></nav>
      ${table(s)}<div class="keep"><div class="kbox"></div><button type="button" class="go lo" data-again></button><button type="button" class="go" data-next></button></div><small class="crd">ไอคอน: game-icons.net (CC BY 3.0)</small></div>`;
    o.querySelector('.back').addEventListener('click', close);
    const cards = [...o.querySelectorAll('.c')];
    cards.forEach((c, i) => { spin(c); c.addEventListener('click', () => guard(() => flip(i))); if (seen && cards.length < 3) middle(c, i, cards.length); });
    o.querySelector('.tray')?.addEventListener('click', () => guard(cast));
    o.querySelector('[data-again]').addEventListener('click', () => { deal(true); draw(); });
    o.querySelector('[data-next]').addEventListener('click', (e) => { const to = e.target.dataset.next; tuck(() => (to ? goTo(to) : close())); });
    bars();
    if (o.querySelector('canvas')) { paint(calm() ? 1 : 0); busyNow = true; play(1150, paint).then(() => { busyNow = false; if (o.isConnected) bars(); }); } // ลูกเต๋าตกลงมา
  };
  const guard = (fn) => busy(null, fn).then(() => { if (o.isConnected) bars(); });
  const goTo = (x) => { k = x; deal(); draw(); o.scrollTop = 0; };
  const kill = () => { cancelAnimationFrame(raf); rest.forEach((x) => { x.inert = false; }); removeEventListener('resize', redo); o.remove(); };
  const close = () => { if (!busyNow || o.querySelector('.c.miss')) { kill(); onClose(); } };
  const redo = () => { if (!busyNow) paint(1); };
  addEventListener('resize', redo);
  o.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.stopPropagation(); close(); } });
  root.append(o); rest.forEach((x) => { x.inert = true; });
  deal(); draw(); o.focus({ preventScroll: true });
  document.fonts?.ready.then(redo);
  return kill;
}
