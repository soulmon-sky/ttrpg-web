// แท็บระบบขึ้นเลเวล (แบบร่างหน้า 19): เลือกคลาส ตั้งทีละเลเวล และเพิ่มอย่างอื่นได้ บันทึกอัตโนมัติ
import { W } from './words.js';
import * as api from './api.js';
import { esc, thaiError, toast } from './ui.js';
import { FX } from './char.js';
import { loadStats } from './logic.js';

const num = (v) => Number(v) || 0;
let tab = 'race'; // race | class
let special = false; // เผ่าย่อย / คลาสพิเศษ ของหมวดนั้น
let picked = ''; // id รายการ, ว่าง = ทุกคน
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

// เผ่า/คลาส และของพิเศษ (เผ่าย่อย/คลาสพิเศษ)
function choices(items) {
  const list = items[tab].filter((e) => !!(e.data?.parent || (tab === 'class' && e.data?.special)) === special);
  const cls = list.find((c) => c.id === picked) || (special ? list[0] : undefined);
  return { list, cls };
}

export function levelsTab({ rules, items }) {
  upgrade(rules.levels);
  const { list, cls } = choices(items);
  const d = cls?.data;
  const caster = d?.slots?.length > 0;
  const fxList = [...Object.entries(FX).filter(([k]) => k !== 'cantrip' || d), ['points', 'แต้มค่าพลัง'], ...loadStats(rules).map((s) => [s.name, s.name]), ['text', 'ข้อความ (เขียนเอง)']];
  const step = (act, l, k, v, label) => `<button type="button" class="sb" data-lv="${act}" data-l="${l}" data-n="${k}" data-by="-1" aria-label="ลด${label}">−</button><b>${v}</b><button type="button" class="sb" data-lv="${act}" data-l="${l}" data-n="${k}" data-by="1" aria-label="เพิ่ม${label}">+</button>`;
  const spells = (level) => {
    const r = d.slots.find((x) => num(x.level) === level) || { pick: 0, use: [] };
    return `<div class="line">ได้เลือก${W.spell}ใหม่ <span class="chip">${step('pick', level, 0, num(r.pick), 'จำนวนบท')} บท</span></div>
      <div class="line">ร่ายได้ ${r.use.map((v, k) => `<span class="chip">ระดับ ${k + 1} ${step('use', level, k, num(v), 'จำนวนครั้ง')}</span>`).join('')}
        ${r.use.length < 9 ? `<button type="button" class="dash" data-lv="tier" data-l="${level}">+ ${W.spell}ระดับ ${r.use.length + 1}</button>` : ''}${r.use.length > 1 ? `<button type="button" class="dash" data-lv="untier" data-l="${level}">ลบระดับ ${r.use.length}</button>` : ''}</div>
      <small>สรุป: เลือก${W.spell}ใหม่ ${num(r.pick)} บท${r.use.map((v, k) => (num(v) ? ` · ร่ายระดับ ${k + 1} ได้ ${num(v)} ครั้ง` : '')).join('')}</small>`;
  };
  const adds = (level) => {
    const rows = (d ? d.ups || [] : rules.levels).find((r) => num(r.level) === level)?.adds || [];
    return `${rows.map((a, i) => `<div class="custom adds"><select data-af="${i}" data-l="${level}" aria-label="ได้อะไรเพิ่ม">${fxList.map(([v, t]) => `<option value="${esc(v)}" ${a.fx === v ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select>
        ${a.fx === 'text' ? `<input data-at="${i}" data-l="${level}" value="${esc(a.text)}" placeholder="ได้อะไร" aria-label="ข้อความ">` : `<input class="num" data-an="${i}" data-l="${level}" value="${esc(a.n)}" placeholder="+1" aria-label="เท่าไร">`}
        <button type="button" class="small danger" data-lv="rm" data-l="${level}" data-n="${i}" aria-label="ลบ">✕</button></div>`).join('')}
      <button type="button" class="dash" data-lv="more" data-l="${level}">+ เพิ่มอย่างอื่น</button>`;
  };
  const kind = tab === 'race' ? W.race : W.class;
  const nameOf = (c) => {
    const parent = c.data?.parent && items[tab].find((x) => x.id === c.data.parent);
    return parent ? `${parent.name} › ${c.name}` : c.name;
  };
  const tabBtn = (on, attr, label) => `<button type="button" class="${on ? 'on' : ''}" ${attr} aria-pressed="${on}">${label}</button>`;
  const head = `<div class="lvtabs">${tabBtn(tab === 'race', 'data-lvtab="race"', W.race)}${tabBtn(tab === 'class', 'data-lvtab="class"', W.class)}${tabBtn(special, 'data-lvspecial', 'พิเศษ')}</div>`;
  if (special && !list.length) return `<div class="rules list">${head}<p class="muted">ยังไม่มี${tab === 'race' ? `${W.race}ย่อย` : `${W.class}ย่อยหรือ${W.class}พิเศษ`} เพิ่มได้ที่หมวด${kind}</p></div>`;
  const levels = levelsOf(rules, d);
  const next = (levels.at(-1) || 1) + 1;
  return `<div class="rules list">${head}
    <select class="lvpick" data-lvcls aria-label="ตั้งของ${kind}ไหน">${special ? '' : '<option value="">ทุกคน (ได้เหมือนกันหมด)</option>'}${list.map((c) => `<option value="${c.id}" ${c === cls ? 'selected' : ''}>${esc(nameOf(c))}</option>`).join('')}</select>
    ${d && tab === 'class' ? `<div class="line spellask"><span>${W.class}นี้ใช้${W.spell}มั้ย</span><button type="button" class="${caster ? '' : 'on'}" data-lv="off">ไม่ใช้</button><button type="button" class="${caster ? 'on' : ''}" data-lv="on">ใช้${W.spell}</button></div>` : ''}
    ${levels.map((level) => `<div class="lvbox"><strong>เลเวล ${level}</strong>${caster ? spells(level) : ''}${adds(level)}</div>`).join('')}
    <div class="line"><button type="button" class="dash" data-lv="add">+ เลเวล ${next}${levels.length ? ' (ก๊อปจากเลเวลก่อน)' : ''}</button>${levels.length > (d ? 1 : 0) ? '<button type="button" class="dash" data-lv="drop">ลบเลเวลล่าสุด</button>' : ''}</div>
    <small class="muted">บันทึกอัตโนมัติ</small></div>`;
}

export function bindLevels({ wrap, roomId, rules, items, draw }) {
  const { cls } = choices(items);
  const d = cls && (cls.data ||= {});
  const save = () => {
    queue = queue.then(() => (d ? api.updateEntry(cls.id, { data: d }) : api.patchRules(roomId, { levels: rules.levels })))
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
  on('[data-lvtab]', 'click', (el) => { tab = el.dataset.lvtab; picked = ''; draw(); });
  on('[data-lvspecial]', 'click', () => { special = !special; picked = ''; draw(); });
  on('[data-lvcls]', 'change', (el) => { picked = el.value; draw(); });
  on('[data-lv]', 'click', (el) => { act(el.dataset); save(); draw(); });
  on('[data-af]', 'change', (el) => { row(el, el.dataset.af).fx = el.value; save(); draw(); });
  on('[data-an]', 'change', (el) => { row(el, el.dataset.an).n = el.value; save(); });
  on('[data-at]', 'change', (el) => { row(el, el.dataset.at).text = el.value; save(); });
}
