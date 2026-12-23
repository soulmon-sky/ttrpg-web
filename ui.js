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
  document.body.appendChild(d);
  return d;
}
export function closeFullScreen() {
  const d = document.getElementById('front');
  d?.cleanup?.();
  d?.remove();
  document.body.classList.remove('front-open');
}

// ปุ่มที่กดแล้วทำงานช้า: ล็อกปุ่มระหว่างทำ กันกดซ้ำ
export async function busy(btn, fn) {
  if (btn) btn.disabled = true;
  try { return await fn(); }
  catch (e) { toast(thaiError(e), true); }
  finally { if (btn) btn.disabled = false; }
}

export function iconImg(url, cls = '') {
  return url
    ? `<img class="icon ${cls}" src="${esc(url)}" alt="" width="256" height="256">`
    : `<span class="icon empty ${cls}">ไม่มีรูป</span>`;
}
