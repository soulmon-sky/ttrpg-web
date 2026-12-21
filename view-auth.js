import * as api from './api.js';
import { busy, toast } from './ui.js';

export async function render({ el, go }) {
  let mode = 'in';
  const draw = () => {
    const up = mode === 'up';
    el.innerHTML = `
      <section class="auth">
        <h1>${up ? 'สมัครสมาชิก' : 'เข้าสู่ระบบ'}</h1>
        <div class="tabs" role="tablist">
          <button class="tab ${up ? '' : 'on'}" data-m="in" role="tab">ล็อกอิน</button>
          <button class="tab ${up ? 'on' : ''}" data-m="up" role="tab">สมัครใหม่</button>
        </div>
        <form id="f" class="form">
          ${up ? `<label>ชื่อที่ให้เพื่อนเห็น<input name="name" maxlength="40" required autocomplete="nickname"></label>` : ''}
          <label>อีเมล<input name="email" type="email" required autocomplete="email"></label>
          <label>รหัสผ่าน (อย่างน้อย 6 ตัว)<input name="pw" type="password" minlength="6" required autocomplete="${up ? 'new-password' : 'current-password'}"></label>
          <button class="btn" type="submit">${up ? 'สมัครและเข้าเว็บ' : 'เข้าสู่ระบบ'}</button>
          <p class="muted small">ลืมรหัสผ่าน: ให้ DM ช่วยรีเซ็ตให้ (เว็บนี้ไม่ส่งอีเมล)</p>
        </form>
      </section>`;
    el.querySelectorAll('.tab').forEach((b) => b.addEventListener('click', () => { mode = b.dataset.m; draw(); }));
    el.querySelector('#f').addEventListener('submit', (e) => {
      e.preventDefault();
      const f = new FormData(e.target);
      const email = String(f.get('email')).trim();
      const pw = String(f.get('pw'));
      busy(e.target.querySelector('button[type=submit]'), async () => {
        if (up) {
          const name = String(f.get('name')).trim();
          const r = await api.signUp(email, pw, name);
          if (!r.session) { toast('สมัครแล้ว แต่ยังล็อกอินไม่ได้: Supabase ยังเปิด "Confirm email" อยู่ (ดูคู่มือข้อปิด)', true); return; }
        } else {
          await api.signIn(email, pw);
        }
        go('#/');
      });
    });
  };
  draw();
}
