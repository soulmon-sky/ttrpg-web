// ระบบประวัติตัวละคร (หน้า 11.3): DM ตั้งตัวเลือกที่บวก/ลบค่า และคำถามแนะนำ เปิดปิดแยกกัน เก็บที่ rooms.rules.past
import * as api from './api.js';
import { esc, page } from './ui.js';
import { loadStats, parseRules } from './logic.js';
import { pastRules } from './past.js';
import { autosave } from './autosave.js';
import { dress, worldBook } from './cover.js';

const uid = () => crypto.randomUUID().slice(0, 8);
let at = 0;

export async function render({ alive, go, id }) {
  const room = await api.getRoom(id);
  if (!alive()) return;
  const root = page('writer pastpage'), rules = room.rules || {}, wrap = root.querySelector('.wrap');
  dress(root, rules.theme, worldBook({ ...room, book: rules.book, theme: rules.theme }));
  const past = structuredClone(pastRules(rules));
  const tos = [['', 'ไม่บวกอะไร'], ...loadStats(parseRules(rules)).map((s) => [s.name, s.name]), ['hp', 'เลือด'], ['ac', 'AC']];
  let ask = -1;
  wrap.innerHTML = `<div class="lbox"><header><a class="ln" data-back href="#/room/${id}">← ห้อง DM</a><h1>ประวัติตัวละครของ ${esc(room.name)}</h1><span role="status" class="gold"></span></header><main class="nt" data-paper></main><aside class="nt" data-paper></aside></div>`;
  const $ = (s) => wrap.querySelector(s), keep = autosave(id, () => ({ past }), $('[role=status]'));
  root.cleanup = () => { keep.flush(); };
  keep.guard($('[data-back]'), go);
  const req = (n, yes, no) => `<option value="1" ${n ? 'selected' : ''}>${yes}</option><option value="" ${n ? '' : 'selected'}>${no}</option>`;
  const draw = () => {
    at = Math.max(0, Math.min(at, past.topics.length - 1));
    const t = past.topics[at];
    $('main').innerHTML = `<div class="line"><h2>ตัวเลือกที่บวกค่า</h2><span>${past.on ? 'เปิดอยู่' : 'ปิดอยู่ ผู้เล่นไม่เห็น และไม่บวกค่า'}</span><button type="button" class="ln" data-flip="on">${past.on ? 'ปิด' : 'เปิดใช้'}</button></div>
      <div class="tops">${past.topics.map((x, i) => `<button type="button" class="tp" data-t="${i}" aria-pressed="${i === at}">${esc(x.name || 'ไม่มีชื่อ')}</button>`).join('')}<button type="button" class="ln" data-addt>+ เพิ่มหัวข้อ</button></div>
      ${t ? `<div class="line"><label>ชื่อหัวข้อ<input type="text" data-name maxlength="30" value="${esc(t.name)}" placeholder="เช่น สายเลือด นิสัย"></label><label>ผู้เล่น<select data-need>${req(t.need, 'จำเป็นต้องเลือก', 'ไม่เลือกก็ได้')}</select></label><button type="button" class="ln" data-rmt>${ask === at ? 'กดอีกครั้งเพื่อลบ' : 'ลบหัวข้อนี้'}</button></div>
      <div class="rw hd"><span>ตัวเลือก</span><span>คำอธิบาย</span><span>บวกค่าไหน</span><span>เท่าไร</span><span></span></div>
      <div class="opts">${t.opts.map((o, i) => `<div class="rw" data-o="${i}"><input type="text" data-k="name" maxlength="40" value="${esc(o.name)}" placeholder="ชื่อ" aria-label="ชื่อตัวเลือก"><input type="text" data-k="desc" maxlength="160" value="${esc(o.desc)}" placeholder="คำอธิบาย" aria-label="คำอธิบาย"><select data-k="to" aria-label="บวกค่าไหน">${tos.map(([v, n]) => `<option value="${esc(v)}" ${v === o.to ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select><input type="text" data-k="val" inputmode="numeric" maxlength="3" value="${esc(o.val)}" aria-label="บวกเท่าไร"><button type="button" class="ln" data-rmo aria-label="ลบตัวเลือก">✕</button></div>`).join('')}<button type="button" class="ln" data-addo>+ เพิ่มตัวเลือก</button></div>` : '<p>ยังไม่มีหัวข้อ กด + เพิ่มหัวข้อ เช่น สายเลือด หรือ นิสัย</p>'}
      <small>ผู้เล่นเลือกได้หัวข้อละ 1 อย่าง ใส่เลขติดลบได้ เช่น -1 เลือกแล้วเปลี่ยนเองไม่ได้ ต้องให้ DM กด "เลือกประวัติใหม่" ในสมุดของคนนั้น</small>`;
    $('aside').innerHTML = `<div class="line"><h2>คำถามแนะนำ</h2><button type="button" class="ln" data-flip="guide">${past.guide ? 'ปิด' : 'เปิดใช้'}</button></div><small>${past.guide ? 'เปิดอยู่' : 'ปิดอยู่'} · ช่วยให้ผู้เล่นคิดประวัติออก ไม่บวกค่าอะไร</small>
      <div class="opts">${past.ask.map((q, i) => `<div data-q="${i}"><input type="text" data-text maxlength="90" value="${esc(q.text)}" placeholder="พิมพ์คำถาม" aria-label="คำถามแนะนำ"><div class="line"><select data-qneed aria-label="คำถามนี้จำเป็นไหม">${req(q.need, 'จำเป็น', 'ไม่ใส่ก็ได้')}</select><button type="button" class="ln" data-rmq>ลบ</button></div></div>`).join('')}<button type="button" class="ln" data-addq>+ เพิ่มคำถาม</button></div>`;
    const on = (s, ev, fn) => wrap.querySelectorAll(s).forEach((n) => n.addEventListener(ev, () => { fn(n); keep.touch(); }));
    const act = (s, fn) => on(s, 'click', (n) => { fn(n); draw(); });
    const focus = (s) => setTimeout(() => [...wrap.querySelectorAll(s)].at(-1)?.focus());
    act('[data-flip]', (n) => {
      const k = n.dataset.flip;
      past[k] = !past[k];
      if (k === 'guide' && past.guide && !past.ask.length) past.ask = ['บ้านเกิดอยู่ที่ไหน โตมายังไง', 'ใครสำคัญกับตัวละครที่สุด', 'อยากได้อะไรที่สุด', 'กลัวอะไร หรือมีความลับอะไร'].map((text) => ({ id: uid(), text, need: false }));
    });
    wrap.querySelectorAll('[data-t]').forEach((n) => n.addEventListener('click', () => { at = +n.dataset.t; ask = -1; draw(); }));
    act('[data-addt]', () => { past.topics.push({ id: uid(), name: '', need: false, opts: [{ id: uid(), name: '', desc: '', to: '', val: '1' }] }); at = past.topics.length - 1; ask = -1; focus('[data-name]'); });
    act('[data-rmt]', () => { if (ask === at) { past.topics.splice(at, 1); ask = -1; } else ask = at; });
    act('[data-addo]', () => { t.opts.push({ id: uid(), name: '', desc: '', to: '', val: '1' }); focus('[data-k=name]'); });
    act('[data-rmo]', (n) => t.opts.splice(+n.parentElement.dataset.o, 1));
    act('[data-addq]', () => { past.ask.push({ id: uid(), text: '', need: false }); focus('[data-text]'); });
    act('[data-rmq]', (n) => past.ask.splice(+n.closest('[data-q]').dataset.q, 1));
    on('[data-name]', 'input', (n) => { t.name = n.value; $('.tp[aria-pressed=true]').textContent = n.value || 'ไม่มีชื่อ'; });
    on('[data-need]', 'change', (n) => { t.need = !!n.value; });
    on('[data-k]', 'input', (n) => { const k = n.dataset.k; if (k === 'val') n.value = n.value.replace(/(?!^-)[^0-9]/g, ''); t.opts[+n.parentElement.dataset.o][k] = n.value; });
    on('[data-text]', 'input', (n) => { past.ask[+n.closest('[data-q]').dataset.q].text = n.value; });
    on('[data-qneed]', 'change', (n) => { past.ask[+n.closest('[data-q]').dataset.q].need = !!n.value; });
  };
  draw();
}
