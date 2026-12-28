// ชั้นหนังสือแนะนำ (DM): กดสันหนังสือ หยิบเล่มมาหมุนดู คั่นส่วนที่อยากได้ แล้วใส่เข้าโลกนี้
import * as api from './api.js';
import { busy, esc, page, toast } from './ui.js';
import { parseRules } from './logic.js';
import { coverColor, dress, themeOf, toBook, worldBook } from './cover.js';
import { CREDIT, CREDIT_A5E, NAMES, loadSrd, planSrd, runSrd } from './srd.js';
import { eng } from './srd-plan.js';
import { newMons, saveMons } from './beasts.js';
import { TIERS, books } from './library.js';
import { mountBooks } from './shelf.js';

const SPINES = ['red', 'black', 'green', 'brown', 'navy', 'purple', 'brown', 'black', 'red', 'navy', 'green', 'purple', 'brown'];
const W = [44, 38, 50, 40, 46, 36, 48, 42, 52, 38, 44, 40, 46], H = [150, 138, 156, 128, 146, 140, 154, 132, 150, 124, 144, 156, 136];

export async function render({ alive, id }) {
  const [room, pack, guide] = await Promise.all([api.getRoom(id), loadSrd(), fetch('./guide.json').then((r) => r.json())]);
  let cats, entries, beasts, find = '', tier = -1, shut = null;
  const read = async () => { [cats, entries, beasts] = await Promise.all([api.categories(id), api.entries(id), api.beasts(id)]); };
  await read();
  if (!alive()) return;
  const rules = parseRules(room.rules), root = page('library'), shelf = books(pack);
  root.cleanup = () => shut?.();
  const theme = themeOf(rules.theme);
  dress(root, theme, worldBook({ id, name: room.name, book: rules.book, theme }));
  const wrap = root.querySelector('.wrap');
  const src = { ...pack, mons: newMons(guide.mons, []) };
  const world = () => ({ room, cats, entries, rules });
  const isMons = ([, k]) => k === 'mons', test = ([, k, t]) => [k, t];

  // รายการที่โลกนี้ยังไม่มี ใช้นับใต้ที่คั่น
  let lack;
  const count = () => {
    const p = planSrd(pack, world(), shelf.all.parts.filter((x) => !isMons(x)).map(test));
    lack = new Set([...p.add, ...p.grow].map((e) => e.name));
    p.grow.forEach((e) => pack.class.filter((k) => eng(k.name) === eng(e.name)).forEach((k) => lack.add(k.name)));
    newMons(guide.mons, beasts.list).forEach((m) => lack.add(m));
  };
  const left = ([, k, t]) => src[k].filter((e) => t(e) && lack.has(k === 'mons' ? e : e.name)).length;

  const draw = () => {
    const q = find.trim().toLowerCase(), rows = TIERS.map((t, i) => [t, i]).filter(([, i]) => tier < 0 || i === tier);
    let n = 0;
    const html = rows.map(([[label, face, from, solo], i]) => {
      const spines = [...from.flatMap((b) => shelf[b].parts.map((p, at) => ({ b, at, name: p[0] }))), ...(solo ? [{ b: solo, name: shelf[solo].name }] : [])].filter((s) => !q || `${s.name} ${shelf[s.b].name}`.toLowerCase().includes(q));
      const f = !q || shelf[face].name.toLowerCase().includes(q);
      n += spines.length + (f ? 1 : 0);
      return `<section class="tier" aria-label="${esc(label)}"><div class="row">${f ? `<button type="button" class="fc" data-vol="${face}" style="--c:${coverColor(shelf[face].c)}"><b>${esc(shelf[face].name)}</b></button>` : ''}${spines.map((s, x) => {
        const j = (x + i * 5) % 13, lean = x === spines.length - 1 && x > 4, long = s.name.length > 12;
        return `<button type="button" class="sp${lean ? ' lean' : ''}${long ? ' long' : ''}" data-vol="${s.b}" ${s.at === undefined ? '' : `data-at="${s.at}" `}aria-label="${esc(s.at === undefined ? s.name : `${shelf[s.b].name}: ${s.name}`)}" style="--c:${coverColor(SPINES[j])};width:${W[j]}px;height:${long ? 158 : H[j]}px"><span>${esc(s.name)}</span></button>`;
      }).join('')}</div><h2><span>D&amp;D 5e · ${esc(label)}</span></h2></section>`;
    }).join('');
    wrap.innerHTML = `<div class="stage"><header><a class="ln" href="#/room/${esc(id)}">← กลับห้อง DM</a><h1>ชั้นหนังสือแนะนำ</h1>
        <label class="seek"><svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="#e8c77f" stroke-width="2" aria-hidden="true"><circle cx="7.5" cy="7.5" r="5.5"/><path d="M12 12l5 5"/></svg><input type="search" value="${esc(find)}" placeholder="พิมพ์หาเล่ม เช่น เอลฟ์ เวทระดับ 3" aria-label="ค้นหาหนังสือ"></label></header>
      <nav class="cps" aria-label="ชั้น">${[['ทั้งหมด', -1], ...TIERS.map(([t], i) => [t, i])].map(([t, i]) => `<button type="button" data-tier="${i}" aria-pressed="${i === tier}">${esc(t)}</button>`).join('')}<span>${n} เล่ม · หยิบใส่โลก <b>${esc(room.name)}</b></span></nav>
      <main class="case">${n ? html : '<p>ไม่พบเล่มที่ค้นหา ลองพิมพ์คำอื่น</p>'}</main></div>`;
    wrap.querySelectorAll('[data-vol]').forEach((b) => b.addEventListener('click', () => hold(b.dataset.vol, b.dataset.at)));
    wrap.querySelectorAll('[data-tier]').forEach((b) => b.addEventListener('click', () => { tier = +b.dataset.tier; draw(); }));
    const seek = wrap.querySelector('.seek input');
    seek.addEventListener('input', (e) => { if (e.isComposing) return; find = seek.value; const at = seek.selectionStart; draw(); const next = wrap.querySelector('.seek input'); next.focus(); next.setSelectionRange(at, at); });
  };

  // หยิบเล่มมาถือ: ซ้ายหมุนดูได้รอบเล่ม ขวาเป็นที่คั่นของแต่ละส่วน
  const hold = (key, at) => {
    const b = shelf[key], on = new Set(at === undefined ? b.parts.map((_, i) => i) : [+at]);
    const d = document.createElement('div'), rest = [...root.children], last = document.activeElement;
    let view = null, gone = false, working = false;
    d.className = 'cedit pickbk';
    d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true'); d.setAttribute('aria-label', b.name);
    d.innerHTML = `<canvas tabindex="0" role="img" aria-label="หนังสือ ${esc(b.name)} ลากเพื่อหมุนดูรอบเล่ม"></canvas><header><button type="button" class="ln" data-back>← เก็บเข้าชั้น</button><small>ลากหนังสือเพื่อหมุนดู</small></header><form></form>`;
    const close = () => { if (working || gone) return; gone = true; shut = null; view?.dispose(); rest.forEach((x) => { x.inert = false; }); d.remove(); if (last?.isConnected) last.focus({ preventScroll: true }); };
    shut = () => { gone = true; view?.dispose(); };
    const form = d.querySelector('form');
    const sum = (list) => {
      const p = planSrd(pack, world(), list.filter((x) => !isMons(x)).map(test)), mine = new Set(list.map(([, k]) => k));
      const extra = p.kinds.filter((k) => k.add && !mine.has(k.kind));
      return { n: p.add.length + p.grow.length + list.filter(isMons).reduce((n, x) => n + left(x), 0), extra, grow: p.grow.length };
    };
    const show = () => {
      const top = form.scrollTop, all = sum(b.parts), s = sum(b.parts.filter((_, i) => on.has(i)));
      form.innerHTML = `<h2>${esc(b.name)}</h2><div class="gold">${esc(b.desc)}</div>
        <div class="ops"><b>คั่นส่วนที่จะเอา</b><button type="button" class="ln" data-all>${on.size === b.parts.length ? 'เอาที่คั่นออกหมด' : 'คั่นทั้งหมด'}</button></div>
        <div class="marks">${b.parts.map((p, i) => { const k = left(p); return `<button type="button" class="mark" data-i="${i}" aria-pressed="${on.has(i)}" style="--c:${coverColor(SPINES[(i * 2) % 13])}"><b>${esc(p[0])}</b><small>${k ? `ใหม่ ${k}` : '✓ มีแล้ว'}</small></button>`; }).join('')}</div>
        <p role="status">${s.extra.length ? `ใส่ของที่ส่วนนี้อ้างถึงให้ด้วย: ${s.extra.map((k) => `${NAMES[k.kind]} ${k.add}`).join(', ')} · ` : ''}${s.grow ? `คลาสที่มีแล้ว ${s.grow} คลาสจะเติมเฉพาะของที่ขาด · ` : ''}ชื่อที่มีอยู่แล้วไม่ถูกทับ</p>
        <button type="button" class="openit" data-go="on" ${s.n ? '' : 'disabled'}>${s.n ? `ใส่ที่คั่นไว้ ${s.n} รายการ` : on.size ? 'ที่คั่นไว้มีครบแล้ว' : 'ยังไม่ได้คั่นส่วนไหน'}</button>
        ${on.size < b.parts.length ? `<button type="button" class="line" data-go="all" ${all.n ? '' : 'disabled'}>${all.n ? `ใส่ทั้งเล่ม ${all.n} รายการ` : 'ทั้งเล่มมีครบแล้ว'}</button>` : ''}
        <p class="srdc">${esc(CREDIT)}</p>${['all', 'sub'].includes(key) ? `<p class="srdc">${esc(CREDIT_A5E)}</p>` : ''}`;
      form.scrollTop = top;
      form.querySelectorAll('[data-i]').forEach((n) => n.addEventListener('click', () => { const i = +n.dataset.i; if (!on.delete(i)) on.add(i); show(); form.querySelector(`[data-i="${i}"]`).focus({ preventScroll: true }); }));
      form.querySelector('[data-all]').addEventListener('click', () => { if (on.size === b.parts.length) on.clear(); else b.parts.forEach((_, i) => on.add(i)); show(); hug(); });
      form.querySelectorAll('[data-go]').forEach((n) => n.addEventListener('click', () => busy(n, async () => {
        const list = b.parts.filter((_, i) => n.dataset.go === 'all' || on.has(i)), rows = list.filter((x) => !isMons(x)).map(test);
        working = true; form.inert = true;
        try {
          let done = rows.length ? await runSrd(pack, { room, rules }, rows, (t) => { n.textContent = t; }) : 0;
          const want = list.filter(isMons);
          if (want.length) {
            const now = await api.beasts(id), add = newMons(guide.mons, now.list).filter((m) => want.some(([, , t]) => t(m)));
            if (add.length) { await saveMons(id, now, add); done += add.length; }
          }
          toast(done ? `ใส่เข้า ${room.name} แล้ว ${done} รายการ` : 'มีครบแล้ว');
        } finally {
          working = false; form.inert = false;
          await read(); count();
          if (alive()) { draw(); if (!gone) { show(); hug(); } }
        }
      })));
    };
    // วาดใหม่แล้วปุ่มที่กดหายไป ดึงโฟกัสกลับให้ Esc ยังใช้ได้
    const hug = () => { if (!gone && !d.contains(document.activeElement)) d.querySelector('[data-back]').focus({ preventScroll: true }); };
    form.addEventListener('submit', (e) => e.preventDefault());
    d.querySelector('[data-back]').addEventListener('click', close);
    d.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.stopPropagation(); close(); } });
    show();
    root.append(d);
    rest.forEach((x) => { x.inert = true; });
    d.querySelector('[data-back]').focus({ preventScroll: true });
    const cv = d.querySelector('canvas'), w = cv.clientWidth, h = cv.clientHeight;
    mountBooks(cv, { mode: 'one', w, h, far: 11.5 * Math.max(1, 0.8 * h / w), size: 0.92 }).then((m) => { if (!m) return cv.remove(); if (gone) return m.dispose(); view = m; view.update([toBook(key, b.name, key === 'sub' ? 'A5E' : 'D&D 5e', { c: b.c }, theme, true)], 0); });
  };
  count();
  draw();
}
