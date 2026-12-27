// หน้าที่แก้แล้วจำให้เอง: รวบการพิมพ์แล้วบันทึกลง rooms.rules ทีเดียว ก่อนออกจากหน้ารอบันทึกให้เสร็จ
import * as api from './api.js';
import { thaiError, toast } from './ui.js';

export function autosave(roomId, patch, status) {
  let timer = 0, dirty = false, job = Promise.resolve(true);
  const say = (t) => { if (status) status.textContent = t; };
  const run = () => {
    clearTimeout(timer);
    if (!dirty) return job;
    dirty = false;
    say('กำลังบันทึก…');
    job = job.then(() => api.patchRules(roomId, structuredClone(patch()))).then(() => { if (!dirty) say('บันทึกแล้ว'); return true; }, (e) => { dirty = true; say('ยังไม่ได้บันทึก'); toast(thaiError(e), true); return false; });
    return job;
  };
  const warn = (e) => { if (dirty) e.preventDefault(); };
  addEventListener('beforeunload', warn);
  say('แก้แล้วบันทึกให้เอง');
  return {
    touch() { dirty = true; say('…'); clearTimeout(timer); timer = setTimeout(run, 900); },
    flush() { removeEventListener('beforeunload', warn); return run(); },
    // ลิงก์ออกจากหน้า: บันทึกให้เสร็จก่อนค่อยไป
    guard(a, go) { a.addEventListener('click', async (e) => { if (e.metaKey || e.ctrlKey) return; e.preventDefault(); if (await run() || confirm('บันทึกไม่ได้ ออกจากหน้านี้เลยไหม')) go(a.getAttribute('href')); }); },
  };
}
