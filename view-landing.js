// หน้าแรกก่อนล็อกอิน (ตามแบบร่าง)
import { SITE_NAME } from './config.js';
import { FIREFLIES, LOGO } from './deco.js';
import { esc, fullScreen } from './ui.js';

export function render() {
  fullScreen('login landing', `${FIREFLIES}<div class="shade" aria-hidden="true"></div>
    <div class="wrap">
      <header>${LOGO}<span>${esc(SITE_NAME)}</span></header>
      <a class="ghost enter" href="#/login">เข้าสู่ระบบ</a>
      <section class="hero">
        <div class="kicker">ห้องของ DM · ตัวละครของเพื่อน · เรื่องเล่าของเรา</div>
        <h1>${esc(SITE_NAME)}</h1>
        <p>เปิดสมุดผจญภัยของห้องคุณ สร้างตัวละคร อ่านเนื้อเรื่อง และเล่นด้วยกันกับเพื่อน กฎและข้อมูลทุกอย่างเป็นของ DM ของห้องนั้น</p>
        <p><a class="start" href="#/login">เริ่มผจญภัย</a></p>
      </section>
    </div>`);
}
