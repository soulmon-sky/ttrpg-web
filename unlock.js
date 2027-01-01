// DM ปลดล็อกให้ผู้เล่นเปลี่ยนของที่เลือกไปแล้ว: เก็บที่ picks.unlock {หมวด: true} (ฐานข้อมูลตรวจซ้ำใน guard_character)
import { W } from './words.js';
import { esc } from './ui.js';
import { overlay } from './book.js';

export const UNLOCKS = () => [['race', `${W.race}และ${W.race}ย่อย`], ['cls', `${W.class}และ${W.class}ย่อย`], ['stats', 'ค่าพลัง'], ['profs', W.prof], ['skills', W.skill], ['spells', W.spell], ['start', `${W.item}เริ่มต้น`], ['more', 'หมวดอื่นที่ให้เลือก (เช่น ภูมิหลัง Feat)'], ['past', 'ประวัติที่มีผล'], ['look', 'ชื่อและรูป']];
// หมวดที่กำลังเลือก -> ช่องปลดล็อก
export const unlockKey = (kind) => ({ race: 'race', sub: 'race', cls: 'cls', branch: 'cls', special: 'cls' })[kind] || (kind.startsWith('m:') ? 'more' : kind);

export const unlockButtons = (on) => {
  const n = UNLOCKS().filter(([k]) => on(k)).length, all = n === UNLOCKS().length;
  return `<button type="button" data-unlockall aria-pressed="${all}">${all ? '✓ ' : ''}ปลดล็อกทุกอย่าง</button><button type="button" data-unlocks aria-pressed="${!!n && !all}">เลือกปลดล็อก${n && !all ? ` (${n})` : ''}</button>`;
};
// save(ปุ่ม, {หมวด: true/false}) ส่งเฉพาะช่องที่เปลี่ยน คนที่ตั้งไว้ต่างกันจะไม่โดนทับ
export function bindUnlock(root, el, who, on, save) {
  el.querySelector('[data-unlockall]')?.addEventListener('click', (e) => { const to = !UNLOCKS().every(([k]) => on(k)); save(e.currentTarget, Object.fromEntries(UNLOCKS().map(([k]) => [k, to]))); });
  el.querySelector('[data-unlocks]')?.addEventListener('click', () => {
    const o = overlay(root, `<form class="catf"><h2>ปลดล็อกให้${esc(who || 'ผู้เล่น')}</h2><p class="sm">ติ๊กอันที่ให้เปลี่ยนได้ ผู้เล่นเปลี่ยนเองในสมุด เสร็จแล้วเอาติ๊กออกเพื่อล็อกคืน</p>
      ${UNLOCKS().map(([k, t]) => `<label class="pt"><input type="checkbox" name="k" value="${k}" ${on(k) ? 'checked' : ''}><span>${esc(t)}</span></label>`).join('')}
      <div class="cf"><button type="button" data-close>ยกเลิก</button><button type="submit" class="go">บันทึก</button></div></form>`, 'เลือกปลดล็อก');
    o.firstChild.classList.add('pursebox');
    const form = o.querySelector('form');
    form.addEventListener('submit', (ev) => {
      ev.preventDefault();
      const now = new FormData(form).getAll('k');
      o.remove();
      save(el.querySelector('[data-unlocks]'), Object.fromEntries(UNLOCKS().filter(([k]) => now.includes(k) !== on(k)).map(([k]) => [k, now.includes(k)])));
    });
  });
}
