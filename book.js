// การ์ดข้อมูล (เผ่า/คลาส ฯลฯ) และหน้าต่างรายละเอียดที่กางออกเหมือนเปิดหนังสือ ใช้ร่วมกันฝั่งผู้เล่นกับ DM
import { W } from './words.js';
import { esc } from './ui.js';
import { blocksHtml } from './scroll.js';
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
export const slotTabs = (use) => `<div class="stabs">${[['', 'ทั้งหมด'], ['yes', 'ใช้ Spell Slot'], ['no', `ไม่ใช้ (${W.spell}เล็ก)`]]
  .map(([v, t]) => `<button type="button" data-use="${v}" aria-pressed="${v === use}">${t}</button>`).join('')}</div>`;

// ช่องพิมพ์หาเวท: วาดใหม่ทุกตัวอักษรแล้วคืนเคอร์เซอร์ไว้ที่เดิม
export const searchBox = (q, what = W.spell) => `<input type="search" class="find" data-find value="${esc(q)}" placeholder="พิมพ์หา${what}" aria-label="พิมพ์หา${what}">`;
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
export const rowHint = (e, spell) => [spell ? (spellLevel(e) ? `ระดับ ${spellLevel(e)}` : `${W.spell}เล็ก`) : '', field(e, 'ค่า') || e.data?.dice, e.description?.split('\n')[0]].filter(Boolean).join(' · ');

export function overlay(root, html, label) {
  root.querySelector('.over')?.remove();
  const o = document.createElement('div');
  o.className = 'over';
  o.innerHTML = `<div role="dialog" aria-label="${esc(label)}">${html}</div>`;
  o.tabIndex = -1;
  root.appendChild(o);
  o.focus({ preventScroll: true });
  o.addEventListener('keydown', (e) => { if (e.key === 'Escape') o.remove(); });
  o.addEventListener('click', (e) => { if (e.target === o || e.target.closest('[data-close]')) o.remove(); });
  return o;
}

// ซ้าย = รูปใหญ่ ขวา = คำอธิบาย (ไม่มีรูป = คำอธิบายเต็มเล่ม) ปกพลิกจากขวาไปซ้าย
// full = เต็มจอ กางออกจากม้วนคัมภีร์ด้านขวา (หน้าผู้เล่น)
export function openEntry(root, e, buttons = '', { full = false } = {}) {
  const traits = (e.data?.traits || []).map((t) => `<li><i class="dot ${esc(t.color)}" aria-hidden="true"></i>${esc(t.text)}${fxText(t) ? ` <em class="fx">${esc(fxText(t))}</em>` : ''}</li>`).join('');
  const fields = (e.data?.fields || []).filter((f) => f.label && f.value).map((f) => `<div class="kv"><b>${esc(f.label)}:</b> ${esc(f.value)}</div>`).join('');
  const o = overlay(root, `${e.data?.image ? `<section class="el"><img src="${esc(e.data.image)}" alt="${esc(e.name)}"></section>` : ''}
    <section class="er"><h3>${esc(e.name)}</h3><div class="ibody">${richDesc(e.description, esc)}${traits ? `<ul class="traits">${traits}</ul>` : ''}${fields}${e.data?.blocks?.length ? `<div class="more">${blocksHtml(e.data.blocks)}</div>` : ''}</div>
      <div class="ifoot"><button type="button" data-close>ปิด</button>${buttons}</div></section>
    ${full ? '<div class="rollr" aria-hidden="true"></div>' : '<div class="elid" aria-hidden="true"></div>'}`, e.name);
  o.firstChild.classList.add('ebook');
  o.firstChild.classList.toggle('bare', !e.data?.image);
  if (full) o.firstChild.classList.add('full');
  return o;
}
