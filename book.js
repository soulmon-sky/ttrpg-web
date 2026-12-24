// การ์ดข้อมูล (เผ่า/คลาส ฯลฯ) และหน้าต่างรายละเอียดที่กางออกเหมือนเปิดหนังสือ ใช้ร่วมกันฝั่งผู้เล่นกับ DM
import { esc } from './ui.js';
import { field, fxText, richDesc, spellLevel } from './char.js';

export function entryCard(e, { on = false, off = false, chip = '', mark = '', foot = '', act = 'ดู' } = {}) {
  return `<article class="ecard ${on ? 'on' : ''} ${off && !on ? 'off' : ''}">
    <header><i aria-hidden="true"></i><b>${esc(e.name)}</b></header>
    <button type="button" class="ebody" data-view="${e.id}" aria-label="${act} ${esc(e.name)}">
      ${e.data?.image ? `<img src="${esc(e.data.image)}" alt="">` : `<span class="noimg" aria-hidden="true">${esc(e.name[0] || '')}</span>`}
      <span><span class="edesc">${esc(e.description || '')}</span>${chip ? `<em>${esc(chip)}</em>` : ''}</span></button>
    <footer><span class="emark">${esc(mark)}</span><button type="button" data-view="${e.id}">ดูรายละเอียด</button>${foot}</footer></article>`;
}

// ปุ่มแยกเวท
export const slotTabs = (use) => `<div class="stabs">${[['', 'ทั้งหมด'], ['yes', 'ใช้ Spell Slot'], ['no', 'ไม่ใช้ (เวทเล็ก)']]
  .map(([v, t]) => `<button type="button" data-use="${v}" aria-pressed="${v === use}">${t}</button>`).join('')}</div>`;

// ช่องพิมพ์หาเวท: วาดใหม่ทุกตัวอักษรแล้วคืนเคอร์เซอร์ไว้ที่เดิม
export const searchBox = (q) => `<input type="search" class="find" data-find value="${esc(q)}" placeholder="พิมพ์หาเวท" aria-label="พิมพ์หาเวท">`;
export const matches = (q) => (e) => e.name.toLowerCase().includes(q.trim().toLowerCase());
export function bindSearch(wrap, redraw) {
  const el = wrap.querySelector('[data-find]');
  if (!el) return;
  const run = (ev) => {
    if (ev.isComposing) return;
    const at = el.selectionStart;
    redraw(el.value);
    const next = wrap.querySelector('[data-find]');
    next?.focus();
    next?.setSelectionRange(at, at);
  };
  el.addEventListener('input', run);
  el.addEventListener('compositionend', run);
}

// บรรทัดสรุปใต้ชื่อในแถว
export const rowHint = (e, spell) => [spell ? (spellLevel(e) ? `ระดับ ${spellLevel(e)}` : 'เวทเล็ก') : '', field(e, 'ค่า') || e.data?.dice, e.description?.split('\n')[0]].filter(Boolean).join(' · ');

export function overlay(root, html, label) {
  root.querySelector('.over')?.remove();
  const o = document.createElement('div');
  o.className = 'over';
  o.innerHTML = `<div role="dialog" aria-label="${esc(label)}">${html}</div>`;
  root.appendChild(o);
  o.addEventListener('click', (e) => { if (e.target === o || e.target.closest('[data-close]')) o.remove(); });
  return o;
}

// ซ้าย = รูปใหญ่ ขวา = คำอธิบาย ปกพลิกจากขวาไปซ้าย
// full = เต็มจอ กางออกจากม้วนคัมภีร์ด้านขวา (หน้าผู้เล่น)
export function openEntry(root, e, buttons = '', { full = false } = {}) {
  const traits = (e.data?.traits || []).map((t) => `<li><i class="dot ${esc(t.color)}" aria-hidden="true"></i>${esc(t.text)}${fxText(t) ? ` <em class="fx">${esc(fxText(t))}</em>` : ''}</li>`).join('');
  const fields = (e.data?.fields || []).filter((f) => f.label && f.value).map((f) => `<div class="kv"><b>${esc(f.label)}:</b> ${esc(f.value)}</div>`).join('');
  const o = overlay(root, `<section class="el">${e.data?.image ? `<img src="${esc(e.data.image)}" alt="${esc(e.name)}">` : '<span class="noimg">ยังไม่มีรูป</span>'}</section>
    <section class="er"><h3>${esc(e.name)}</h3><div class="ibody">${richDesc(e.description, esc)}${traits ? `<ul class="traits">${traits}</ul>` : ''}${fields}</div>
      <div class="ifoot"><button type="button" data-close>ปิด</button>${buttons}</div></section>
    ${full ? '<div class="rollr" aria-hidden="true"></div>' : '<div class="elid" aria-hidden="true"></div>'}`, e.name);
  o.firstChild.classList.add('ebook');
  if (full) o.firstChild.classList.add('full');
  return o;
}

// ริบบิ้นบนหน้าของ DM: สีกับสัญลักษณ์แทนข้อความ
const svg = (d) => `<svg viewBox="0 0 24 24" width="34" height="34" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
export const ribbons = (id, inShop = false) => [
  ['peek', `#/room/${id}/player`, 'ดูมุมมองผู้เล่น', '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7z"/><circle cx="12" cy="12" r="3"/>'],
  ['pen', `#/room/${id}/story`, 'เขียนเนื้อเรื่อง', '<path d="M4 20l4-1L19 8l-3-3L5 16z"/><path d="M14 7l3 3"/>'],
  ['coin', inShop ? `#/room/${id}` : `#/room/${id}/shop`, inShop ? 'ปิดหน้าร้านค้า' : 'ร้านค้า', '<circle cx="14" cy="13" r="8"/><path d="M14 9v8M16.5 10.5c-1-1.2-5-1-5 .8s5 1.4 5 3.2-4 2-5 .8"/><path d="M5 2v6M2 5h6"/>'],
].map(([k, href, label, d]) => `<a class="ribbon ${k}" href="${href}" aria-label="${label}" title="${label}">${svg(d)}</a>`).join('');
