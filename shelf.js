// ตัวเรียกหนังสือ 3 มิติ (lorebook.js ไฟล์ใหญ่ จึงโหลดเฉพาะหน้าที่ใช้) เครื่องที่เปิดไม่ได้จะได้ null แล้วหน้าเว็บใช้ปุ่มธรรมดาแทน
import { isSmall } from './ui.js';
import { still } from './scroll.js';

// กรอบกระดาษของสมุดตัวละคร (.bwrap ใน front.css) มือถือเห็นหน้าเดียว หน้าซ้ายจึงขยายเต็มกรอบ
export const landing = (made) => { const wide = innerWidth > 700, y = wide ? 153 : made ? 205 : 254, x = wide ? 34 : 26; return isSmall() ? { x, y, w: 2 * (innerWidth - 2 * x), h: Math.max(320, innerHeight - y - 22) } : { x: 110, y: 96, w: 1000, h: 620 }; };

let tool;
const load = () => { tool ||= import('./lorebook.js').catch((e) => { tool = null; throw e; }); return tool; };
export async function mountBooks(canvas, options) {
  try { return await (await load()).mount(canvas, options); } catch (e) { console.warn(e); return null; }
}

// เข้าหน้าสมุดจากลิงก์ตรง: หนังสือปิดวางอยู่ → before (คัมภีร์โลก) → เปิดเล่ม → หน้าสมุดจริง; กดเพื่อข้ามได้
export function bookIntro(root, book, before, after = () => {}, made = true) {
  let stopBefore, view, over = false, ready = false;
  const first = (next) => { stopBefore = before(() => { ready = true; if (!over) next(); }); };
  if (still()) { first(after); return () => stopBefore?.(); }
  const small = isSmall(), w = small ? innerWidth : 1280, h = small ? innerHeight : 820, k = small ? 1 : Math.min(innerWidth / 1280, innerHeight / 820);
  const cv = Object.assign(document.createElement('canvas'), { width: w, height: h, className: 'intro' });
  cv.style.cssText = `width:${w * k}px;height:${h * k}px`;
  cv.setAttribute('aria-hidden', 'true');
  const kill = () => { over = true; stopBefore?.(); view?.dispose(); view = null; cv.remove(); delete document.body.dataset.intro; };
  const end = () => { if (over) return; over = true; delete document.body.dataset.intro; cv.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 420, fill: 'forwards' }).onfinish = () => { kill(); after(); }; };
  document.body.dataset.intro = '';
  root.append(cv);
  cv.addEventListener('click', () => { if (ready) end(); });
  (async () => {
    const m = await Promise.race([mountBooks(cv, { mode: 'one', w, h, far: small ? 22 : 13, size: 0.8 }), new Promise((ok) => setTimeout(ok, 8000))]);
    if (over) return m?.dispose();
    if (!m) return first(end);
    view = m;
    await view.update([book], 0);
    setTimeout(() => { if (view && !over) first(() => { view.open(end, null, landing(made)); setTimeout(end, 9000); }); }, 700);
  })().catch(() => (over ? 0 : ready ? end() : first(end)));
  return kill;
}

// เชือกดึงข้างจอ พาไปชั้นหนังสือแนะนำของโลกนั้น (มือถือเป็นปุ่มธรรมดา)
export const rope = (roomId) => `<a class="rope" data-rope href="#/room/${roomId}/library"><i aria-hidden="true"></i><span>ชั้นหนังสือแนะนำ</span></a>`;
export function bindRope(wrap) {
  wrap.querySelector('[data-rope]')?.addEventListener('click', (e) => {
    if (e.metaKey || e.ctrlKey || still() || isSmall()) return;
    e.preventDefault();
    const a = e.currentTarget;
    a.animate([{ translate: '0 0' }, { translate: '0 34px', offset: 0.45 }, { translate: '0 -6px', offset: 0.8 }, { translate: '0 0' }], { duration: 480, easing: 'ease-in-out' }).onfinish = () => { if (a.isConnected) location.hash = a.hash; };
  });
}
