// หน้าล็อกอิน (ย้ายมาจากแบบร่าง)
import * as api from './api.js';
import { FIREFLIES, LOGO } from './deco.js';
import { SITE_NAME } from './config.js';
import { busy, esc, fullScreen, toast } from './ui.js';

export function render({ go }) {
  let mode = 'in', wait = ''; // wait = อีเมลที่สมัครแล้วแต่ยังไม่ได้กดลิงก์ยืนยัน
  const root = fullScreen('login', `${FIREFLIES}<div class="shade" aria-hidden="true"></div>
    <div class="wrap">
      <header>${LOGO}<span>${esc(SITE_NAME)}</span></header>
      <a class="ghost enter" href="#/">← กลับหน้าแรก</a>
      <section class="hero">
        <div class="kicker">ยินดีต้อนรับ</div>
        <h1>เปิดสมุดของคุณ</h1>
        <p>ใส่ชื่อกับอีเมลก็เข้าห้องได้เลย</p>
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
        <label>อีเมล<input name="email" type="email" required autocomplete="email" value="${esc(wait)}"></label>
        <label>รหัสผ่าน (6 ตัวขึ้นไป)<input name="pw" type="password" minlength="6" required autocomplete="${up ? 'new-password' : 'current-password'}"></label>
        ${wait ? `<div class="wait" role="alert"><b>เหลืออีกนิดเดียว: ยืนยันอีเมลก่อน</b><ol><li>เปิดอีเมล ${esc(wait)} หาฉบับ<b>ล่าสุด</b>จาก Supabase (ดูในสแปมด้วย)</li><li>กดลิงก์ในนั้น 1 ครั้ง (ถ้าเด้งไปหน้าที่เปิดไม่ได้ ไม่เป็นไร)</li><li>กลับมาหน้านี้ ใส่รหัสผ่าน แล้วกดเข้าสู่เว็บ</li></ol><button type="button" data-resend>ไม่ได้รับอีเมล ส่งอีกครั้ง</button></div>` : ''}
        <button class="main" type="submit">${up ? 'สมัครและเข้าเว็บ' : 'เข้าสู่เว็บ'}</button>
        <p class="hint">ลืมรหัสผ่าน: ให้ DM ช่วยรีเซ็ตให้</p>
      </form>`;
    paper.querySelectorAll('[data-m]').forEach((b) => b.addEventListener('click', () => { mode = b.dataset.m; wait = ''; draw(); }));
    paper.querySelector('[data-resend]')?.addEventListener('click', (e) => busy(e.currentTarget, async () => { await api.resendConfirm(wait); toast('ส่งอีเมลใหม่แล้ว ใช้ลิงก์ในฉบับล่าสุด'); }));
    paper.querySelector('form').addEventListener('submit', (e) => {
      e.preventDefault();
      const f = new FormData(e.target);
      const email = String(f.get('email')).trim();
      const pw = String(f.get('pw'));
      busy(e.target.querySelector('.main'), async () => {
        if (up) {
          const r = await api.signUp(email, pw, String(f.get('name')).trim());
          if (!r.session) { mode = 'in'; wait = email; draw(); return; }
        } else {
          try { await api.signIn(email, pw); } catch (x) { if (!/not confirmed/i.test(x.message)) throw x; wait = email; draw(); return; }
        }
        go('#/welcome');
      });
    });
  };
  draw();
}
