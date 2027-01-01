import { uploadIcon } from './api.js';
import { FIREFLIES } from './deco.js';
import { undress } from './cover.js';
// ตัวช่วยเล็กๆ ของหน้าเว็บ

export function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

export function toast(msg, bad = false) {
  const t = document.createElement('div');
  t.className = 'toast' + (bad ? ' bad' : '');
  t.setAttribute('role', bad ? 'alert' : 'status');
  t.textContent = msg;
  document.body.appendChild(t);
  setTimeout(() => t.remove(), bad ? 6000 : 3000);
}

const ERR = [
  ['for security purposes', 'เพิ่งส่งอีเมลไป รอ 1 นาทีแล้วค่อยกดใหม่'],
  ['email rate limit', 'ส่งอีเมลครบจำนวนแล้ว รอ 1 ชั่วโมงแล้วลองใหม่ หรือบอก DM'],
  ['invalid login credentials', 'อีเมลหรือรหัสผ่านไม่ถูกต้อง'],
  ['user already registered', 'อีเมลนี้สมัครไว้แล้ว ลองล็อกอินแทน'],
  ['password should be at least', 'รหัสผ่านสั้นเกินไป (อย่างน้อย 6 ตัว)'],
  ['unable to validate email', 'รูปแบบอีเมลไม่ถูกต้อง'],
  ['rate limit', 'ลองบ่อยเกินไป รอสักครู่แล้วลองใหม่'],
  ['row-level security', 'ไม่มีสิทธิ์ทำสิ่งนี้ (ถ้าคิดว่าควรทำได้ บอก DM)'],
  ['failed to fetch', 'ต่อเน็ตหรือ Supabase ไม่ได้ ลองใหม่อีกครั้ง'],
];
export function thaiError(e) {
  const m = String(e?.message || e || 'เกิดข้อผิดพลาด');
  const hit = ERR.find(([k]) => m.toLowerCase().includes(k));
  return hit ? hit[1] : m;
}

// จอมือถือ (ตั้งหรือนอน) ใช้หน้าแบบเรียงลงมา ต้องตรงกับ @media ใน front.css กับ theme.css
export const isSmall = () => innerWidth <= 800 || innerHeight <= 500 || (innerWidth <= 1100 && innerHeight >= innerWidth); // ข้อสุดท้าย = ไอแพดแนวตั้ง

// เวทีของแบบดีไซน์กว้าง 1280×820 ย่อขยายพอดีจอด้วย --k
const fit = () => document.documentElement.style.setProperty('--k', Math.min(innerWidth / 1280, innerHeight / 820));
if (typeof document !== 'undefined') { fit(); addEventListener('resize', fit); }

// หน้าที่กินเต็มจอ (ล็อกอิน / ดวงจันทร์)
export function fullScreen(cls, html) {
  closeFullScreen();
  const d = document.createElement('div');
  d.id = 'front';
  d.className = cls;
  d.innerHTML = html;
  document.body.classList.add('front-open');
  document.body.appendChild(d);
  return d;
}
export function closeFullScreen() {
  const d = document.getElementById('front');
  d?.cleanup?.();
  d?.remove();
  document.body.classList.remove('front-open');
  undress();
}

// หนังสือกางค้างอยู่แล้วหน้าจริงค่อย ๆ ซึมขึ้นมาแทน (เบราว์เซอร์ที่ไม่มี View Transition เปลี่ยนหน้าทันทีแบบเดิม)
export const melt = () => new Promise((ok) => {
  if (!document.startViewTransition || matchMedia('(prefers-reduced-motion: reduce)').matches) return ok();
  document.startViewTransition(() => { ok(); return new Promise((drawn) => setTimeout(drawn, 60)); }).finished.catch(() => {});
});

// หน้าบนโต๊ะไม้ (หิ่งห้อย + เงา + พื้นที่เนื้อหา)
export function page(cls = '') {
  return fullScreen(`login desk ${cls}`, `${FIREFLIES}<div class="shade" aria-hidden="true"></div><div class="wrap"></div>`);
}

const LIMIT = 500000; // ที่เก็บรูปรับไม่เกิน 512 KB
// ย่อไฟล์ให้พอดีที่เก็บ: Safari ทำ webp ไม่ได้ (คืน png ก้อนใหญ่มาเงียบๆ) จึงใช้ jpeg แทน เว้นแต่รูปมีพื้นใส
async function shrink(img, max) {
  for (let size = max; ; size *= 0.75) {
    const k = Math.min(1, size / Math.max(img.naturalWidth, img.naturalHeight));
    const c = Object.assign(document.createElement('canvas'), { width: Math.max(1, Math.round(img.naturalWidth * k)), height: Math.max(1, Math.round(img.naturalHeight * k)) });
    const g = c.getContext('2d');
    g.drawImage(img, 0, 0, c.width, c.height);
    const make = (type, q) => new Promise((ok) => c.toBlob(ok, type, q));
    let b = null, type = 'image/webp';
    for (const q of [0.85, 0.7, 0.55, 0.4]) {
      b = await make(type, q);
      if (type === 'image/webp' && b?.type !== type) {
        if (g.getImageData(0, 0, c.width, c.height).data.some((v, n) => n % 4 === 3 && v < 250)) { b = await make('image/png'); break; } // png ลดคุณภาพไม่ได้ ต้องลดขนาดรูปแทน
        b = await make(type = 'image/jpeg', q);
      }
      if (b && b.size <= LIMIT) break;
    }
    if (b && b.size <= LIMIT) return b;
    if (size < 64) throw new Error('เปิดไฟล์รูปนี้ไม่ได้');
  }
}
const within = (ms, job, msg) => { let t; return Promise.race([job, new Promise((_, no) => { t = setTimeout(() => no(new Error(msg)), ms); })]).finally(() => clearTimeout(t)); };

// เลือกรูปจากเครื่อง ย่อให้เล็ก แล้วอัปโหลด (คืน null ถ้ากดยกเลิก)
export async function pickImage(uid, max = 512) {
  // ต้องแปะไว้ในหน้าเว็บ: Safari ทิ้งช่องเลือกไฟล์ที่ลอยอยู่ แล้วไม่บอกว่าเลือกเสร็จ ปุ่มเลยค้าง
  const input = Object.assign(document.createElement('input'), { type: 'file', accept: 'image/*', tabIndex: -1 });
  input.style.cssText = 'position:fixed;left:0;top:0;width:1px;height:1px;opacity:0;pointer-events:none';
  input.setAttribute('aria-hidden', 'true');
  document.body.append(input);
  const off = new AbortController();
  let url;
  try {
    const file = await new Promise((ok) => {
      input.addEventListener('change', () => ok(input.files[0]));
      input.addEventListener('cancel', () => ok(null));
      // iPad รุ่นเก่าไม่บอกตอนกดยกเลิก: แตะหน้าเว็บอีกครั้ง = ยกเลิกไปแล้ว
      if (!('oncancel' in input)) addEventListener('pointerdown', () => ok(null), { capture: true, signal: off.signal });
      input.click();
    });
    if (!file) return null;
    toast('กำลังใส่รูป…');
    url = URL.createObjectURL(file);
    // ใช้ <img> ไม่ใช้ createImageBitmap: รูปกล้องไอแพดใหญ่มาก และ Safari หมุนรูปให้ถูกเฉพาะทางนี้
    const img = new Image();
    await within(20000, new Promise((ok, no) => { img.onload = ok; img.onerror = () => no(new Error('เปิดไฟล์รูปนี้ไม่ได้')); img.src = url; }), 'เปิดไฟล์รูปนี้ไม่ได้');
    return await within(45000, uploadIcon(await shrink(img, max), uid), 'ส่งรูปไม่สำเร็จ เน็ตอาจช้า ลองใหม่อีกครั้ง');
  } finally { off.abort(); input.remove(); if (url) URL.revokeObjectURL(url); }
}

// ปุ่มที่กดแล้วทำงานช้า: ล็อกปุ่มระหว่างทำ กันกดซ้ำ
export async function busy(btn, fn) {
  if (btn) btn.disabled = true;
  try { return await fn(); }
  catch (e) { toast(thaiError(e), true); }
  finally { if (btn) btn.disabled = false; }
}
