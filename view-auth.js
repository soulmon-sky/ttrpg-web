// หน้าล็อกอิน (ย้ายมาจากแบบร่าง)
import * as api from './api.js';
import { FIREFLIES, LOGO } from './deco.js';
import { SITE_NAME } from './config.js';
import { busy, esc, fullScreen, toast } from './ui.js';

export function render({ go }) {
  let mode = 'in';
  const root = fullScreen('login', `${FIREFLIES}<div class="shade" aria-hidden="true"></div>
    <div class="wrap">
      <header>${LOGO}<span>${esc(SITE_NAME)}</span></header>
      <a class="ghost enter" href="#/">← กลับหน้าแรก</a>
      <section class="hero">
        <div class="kicker">ยินดีต้อนรับ</div>
        <h1>เปิดสมุดของคุณ</h1>
        <p>ใส่ชื่อกับอีเมลก็เข้าห้องได้เลย ไม่ต้องยืนยันอีเมล</p>
      </section>
      <section class="paper"></section>
    </div>`);
  const paper = root.querySelector('.paper');
  const draw = () => {
    const up = mode === 'up';
    paper.innerHTML = `
      <div class="modes">
        <button type="button" data-m="up" class="${up ? 'on' : ''}">สมัครใหม่</button>
        <button type="button" data-m="in" class="${up ? '' : 'on'}">ล็อกอิน</button>
      </div>
      <form>
        ${up ? '<label>ชื่อที่ให้เพื่อนเห็น<input name="name" maxlength="40" required autocomplete="nickname"></label>' : ''}
        <label>อีเมล<input name="email" type="email" required autocomplete="email"></label>
        <label>รหัสผ่าน (6 ตัวขึ้นไป)<input name="pw" type="password" minlength="6" required autocomplete="${up ? 'new-password' : 'current-password'}"></label>
        <button class="main" type="submit">${up ? 'สมัครและเข้าเว็บ' : 'เข้าสู่เว็บ'}</button>
        <p class="hint">ลืมรหัสผ่าน: ให้ DM ช่วยรีเซ็ตให้ (เว็บนี้ไม่ส่งอีเมล)</p>
      </form>`;
    paper.querySelectorAll('[data-m]').forEach((b) => b.addEventListener('click', () => { mode = b.dataset.m; draw(); }));
    paper.querySelector('form').addEventListener('submit', (e) => {
      e.preventDefault();
      const f = new FormData(e.target);
      const email = String(f.get('email')).trim();
      const pw = String(f.get('pw'));
      busy(e.target.querySelector('.main'), async () => {
        if (up) {
          const r = await api.signUp(email, pw, String(f.get('name')).trim());
          if (!r.session) { toast('สมัครแล้ว แต่ยังล็อกอินไม่ได้: Supabase ยังเปิด "Confirm email" อยู่', true); return; }
        } else {
          await api.signIn(email, pw);
        }
        go('#/welcome');
      });
    });
  };
  draw();
}
