// แท็บระบบขึ้นเลเวล (แบบร่างหน้า 19): เลือกคลาส ตั้งทีละเลเวล และเพิ่มอย่างอื่นได้ บันทึกอัตโนมัติ
import * as api from './api.js';
import { esc, thaiError, toast } from './ui.js';
import { FX } from './char.js';
import { loadStats } from './logic.js';

const num = (v) => Number(v) || 0;
let picked = ''; // id คลาส, ว่าง = ทุกคลาส
let queue = Promise.resolve(); // บันทึกเรียงตามลำดับที่กด
const stash = new Map(); // ช่องเวทที่ปิดไว้ เผื่อกดเปิดกลับ

// แถวเก่าเก็บเป็นช่อง skill/spell/stat แปลงเป็นรายการ "ได้เพิ่ม"
function upgrade(rows) {
  rows.forEach((r) => {
    r.adds ||= [];
    for (const [k, fx] of [['skill', 'skill'], ['spell', 'spell'], ['stat', 'points']]) {
      if (num(r[k])) r.adds.push({ fx, n: r[k] });
      delete r[k];
    }
  });
}

const levelsOf = (rules, d) => {
  const list = d ? [...(d.slots || []), ...(d.ups || [])] : rules.levels;
  const out = [...new Set(list.map((r) => num(r.level)))].sort((a, b) => a - b);
  return out.length || !d ? out : [1];
};
const addsOf = (rules, d, level) => {
  const rows = d ? (d.ups ||= []) : rules.levels;
  let row = rows.find((r) => num(r.level) === level);
  if (!row) rows.push(row = { level, adds: [] });
  return (row.adds ||= []);
};

export function levelsTab({ rules, classes }) {
  upgrade(rules.levels);
  const cls = classes.find((c) => c.id === picked);
  const d = cls?.data;
  const caster = d?.slots?.length > 0;
  const fxList = [...Object.entries(FX).filter(([k]) => k !== 'cantrip' || d), ['points', 'แต้มค่าพลัง'], ...loadStats(rules).map((s) => [s.name, s.name]), ['text', 'ข้อความ (เขียนเอง)']];
  const step = (act, l, k, v, label) => `<button type="button" class="sb" data-lv="${act}" data-l="${l}" data-n="${k}" data-by="-1" aria-label="ลด${label}">−</button><b>${v}</b><button type="button" class="sb" data-lv="${act}" data-l="${l}" data-n="${k}" data-by="1" aria-label="เพิ่ม${label}">+</button>`;
  const spells = (level) => {
    const r = d.slots.find((x) => num(x.level) === level) || { pick: 0, use: [] };
    return `<div class="line">ได้เลือกเวทใหม่ <span class="chip">${step('pick', level, 0, num(r.pick), 'จำนวนบท')} บท</span></div>
      <div class="line">ร่ายได้ ${r.use.map((v, k) => `<span class="chip">ระดับ ${k + 1} ${step('use', level, k, num(v), 'จำนวนครั้ง')}</span>`).join('')}
        ${r.use.length < 9 ? `<button type="button" class="dash" data-lv="tier" data-l="${level}">+ เวทระดับ ${r.use.length + 1}</button>` : ''}${r.use.length > 1 ? `<button type="button" class="dash" data-lv="untier" data-l="${level}">ลบระดับ ${r.use.length}</button>` : ''}</div>
      <small>สรุป: เลือกเวทใหม่ ${num(r.pick)} บท${r.use.map((v, k) => (num(v) ? ` · ร่ายระดับ ${k + 1} ได้ ${num(v)} ครั้ง` : '')).join('')}</small>`;
  };
  const adds = (level) => {
    const rows = (d ? d.ups || [] : rules.levels).find((r) => num(r.level) === level)?.adds || [];
    return `${rows.map((a, i) => `<div class="custom adds"><select data-af="${i}" data-l="${level}" aria-label="ได้อะไรเพิ่ม">${fxList.map(([v, t]) => `<option value="${esc(v)}" ${a.fx === v ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select>
        ${a.fx === 'text' ? `<input data-at="${i}" data-l="${level}" value="${esc(a.text)}" placeholder="ได้อะไร" aria-label="ข้อความ">` : `<input class="num" data-an="${i}" data-l="${level}" value="${esc(a.n)}" placeholder="+1" aria-label="เท่าไร">`}
        <button type="button" class="small danger" data-lv="rm" data-l="${level}" data-n="${i}" aria-label="ลบ">✕</button></div>`).join('')}
      <button type="button" class="dash" data-lv="more" data-l="${level}">+ เพิ่มอย่างอื่น</button>`;
  };
  const levels = levelsOf(rules, d);
  const next = (levels.at(-1) || 1) + 1;
  return `<div class="rules list">
    <select class="lvpick" data-lvcls aria-label="ตั้งของคลาสไหน"><option value="">ทุกคลาส (ได้เหมือนกันหมด)</option>${classes.map((c) => `<option value="${c.id}" ${c.id === picked ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select>
    ${d ? `<div class="line spellask"><span>คลาสนี้ใช้เวทมั้ย</span><button type="button" class="${caster ? '' : 'on'}" data-lv="off">ไม่ใช้</button><button type="button" class="${caster ? 'on' : ''}" data-lv="on">ใช้เวท</button></div>` : ''}
    ${levels.map((level) => `<div class="lvbox"><strong>เลเวล ${level}</strong>${caster ? spells(level) : ''}${adds(level)}</div>`).join('')}
    <div class="line"><button type="button" class="dash" data-lv="add">+ เลเวล ${next}${levels.length ? ' (ก๊อปจากเลเวลก่อน)' : ''}</button>${levels.length > (d ? 1 : 0) ? '<button type="button" class="dash" data-lv="drop">ลบเลเวลล่าสุด</button>' : ''}</div>
    <small class="muted">บันทึกอัตโนมัติ</small></div>`;
}

export function bindLevels({ wrap, roomId, rules, classes, draw }) {
  const cls = classes.find((c) => c.id === picked);
  const d = cls && (cls.data ||= {});
  const save = () => {
    queue = queue.then(() => (d ? api.updateEntry(cls.id, { data: d }) : api.updateRoom(roomId, { rules })))
      .catch((e) => toast(thaiError(e), true));
  };
  const act = ({ lv, l, n, by }) => {
    const level = Number(l);
    const levels = levelsOf(rules, d);
    const last = levels.at(-1);
    const slot = () => {
      let r = d.slots.find((x) => num(x.level) === level);
      if (!r) d.slots.push(r = { level: String(level), pick: '0', use: ['0'] });
      return r;
    };
    const bump = (v) => String(Math.max(0, num(v) + Number(by)));
    if (lv === 'on' && !d.slots?.length) d.slots = stash.get(cls.id) || levels.map((x) => ({ level: String(x), pick: '1', use: ['1'] }));
    if (lv === 'off' && d.slots?.length) { stash.set(cls.id, d.slots); d.slots = []; }
    if (lv === 'pick') { const r = slot(); r.pick = bump(r.pick); }
    if (lv === 'use') { const r = slot(); r.use[n] = bump(r.use[n]); }
    if (lv === 'tier') slot().use.push('1');
    if (lv === 'untier') slot().use.pop();
    if (lv === 'more') addsOf(rules, d, level).push({ fx: 'skill', n: '1' });
    if (lv === 'rm') addsOf(rules, d, level).splice(Number(n), 1);
    if (lv === 'add') {
      const next = (last || 1) + 1;
      const adds = last ? structuredClone(addsOf(rules, d, last)) : [];
      addsOf(rules, d, next).push(...adds);
      if (d?.slots?.length) {
        const prev = d.slots.find((x) => num(x.level) === last);
        d.slots.push({ level: String(next), pick: '1', use: [...(prev?.use || ['1'])] });
      }
    }
    if (lv === 'drop') {
      const keep = (r) => num(r.level) !== last;
      if (d) { d.slots = (d.slots || []).filter(keep); d.ups = (d.ups || []).filter(keep); } else rules.levels = rules.levels.filter(keep);
    }
  };
  const on = (sel, ev, fn) => wrap.querySelectorAll(sel).forEach((el) => el.addEventListener(ev, () => fn(el)));
  const row = (el, i) => addsOf(rules, d, Number(el.dataset.l))[i];
  on('[data-lvcls]', 'change', (el) => { picked = el.value; draw(); });
  on('[data-lv]', 'click', (el) => { act(el.dataset); save(); draw(); });
  on('[data-af]', 'change', (el) => { row(el, el.dataset.af).fx = el.value; save(); draw(); });
  on('[data-an]', 'change', (el) => { row(el, el.dataset.an).n = el.value; save(); });
  on('[data-at]', 'change', (el) => { row(el, el.dataset.at).text = el.value; save(); });
}
