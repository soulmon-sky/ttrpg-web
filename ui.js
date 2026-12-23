import { uploadIcon } from './api.js';
import { FIREFLIES } from './deco.js';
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

// หน้าที่กินเต็มจอ (ล็อกอิน / ดวงจันทร์)
export function fullScreen(cls, html) {
  closeFullScreen();
  const d = document.createElement('div');
  d.id = 'front';
  d.className = cls;
  d.innerHTML = html;
  document.body.classList.add('front-open');
  if (document.body.dataset.warp) {
    delete document.body.dataset.warp;
    d.classList.add('warpin');
    d.addEventListener('animationend', (e) => { if (e.animationName === 'warpIn') d.classList.remove('warpin'); });
  }
  document.body.appendChild(d);
  return d;
}
export function closeFullScreen() {
  const d = document.getElementById('front');
  d?.cleanup?.();
  d?.remove();
  document.body.classList.remove('front-open');
}

// หน้าบนโต๊ะไม้ (หิ่งห้อย + เงา + พื้นที่เนื้อหา)
export function page(cls = '') {
  return fullScreen(`login desk ${cls}`, `${FIREFLIES}<div class="shade" aria-hidden="true"></div><div class="wrap"></div>`);
}

// เลือกรูปจากเครื่อง ย่อให้เล็ก แล้วอัปโหลด (คืน null ถ้ากดยกเลิก)
export function pickImage(uid) {
  return new Promise((resolve, reject) => {
    const input = Object.assign(document.createElement('input'), { type: 'file', accept: 'image/*' });
    input.addEventListener('cancel', () => resolve(null));
    input.addEventListener('change', async () => {
      try {
        const img = await createImageBitmap(input.files[0]);
        const k = Math.min(1, 512 / Math.max(img.width, img.height));
        const c = Object.assign(document.createElement('canvas'), { width: img.width * k, height: img.height * k });
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        c.toBlob((blob) => uploadIcon(blob, uid).then(resolve, reject), 'image/webp', 0.85);
      } catch (e) { reject(new Error('เปิดไฟล์รูปนี้ไม่ได้')); }
    });
    input.click();
  });
}

// ปุ่มที่กดแล้วทำงานช้า: ล็อกปุ่มระหว่างทำ กันกดซ้ำ
export async function busy(btn, fn) {
  if (btn) btn.disabled = true;
  try { return await fn(); }
  catch (e) { toast(thaiError(e), true); }
  finally { if (btn) btn.disabled = false; }
}
