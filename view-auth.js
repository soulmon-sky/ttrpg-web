// หน้าล็อกอิน (ย้ายมาจากแบบร่าง)
import * as api from './api.js';
import { SITE_NAME } from './config.js';
import { busy, esc, fullScreen, toast } from './ui.js';

const FIREFLIES = `<div class="ff" aria-hidden="true" style="position:absolute;inset:0;overflow:hidden;pointer-events:none;z-index:0"><style>.ff i{position:absolute;border-radius:50%;background:#ffe27a;box-shadow:0 0 4px 1px rgba(255,205,70,.5);animation:ffmove ease-in-out infinite alternate,ffglow ease-in-out infinite alternate}@keyframes ffmove{to{transform:translate(var(--x),var(--y))}}@keyframes ffglow{from{opacity:.15}to{opacity:.8}}@keyframes fflight{from{opacity:.7}to{opacity:1}}@media (prefers-reduced-motion: reduce){.ff i,.ff b{animation:none!important;opacity:.45}}</style><b style="position:absolute;inset:0;background:radial-gradient(ellipse 60% 55% at 22% 8%,rgba(255,196,100,.2),rgba(255,196,100,0) 100%),radial-gradient(ellipse 34% 30% at 82% 88%,rgba(255,180,80,.1),rgba(255,180,80,0) 100%);animation:fflight 7s ease-in-out infinite alternate"></b><i style="left:4.6%;top:3.8%;width:3px;height:3px;--x:34px;--y:-34px;animation-duration:7.4s,2.5s;animation-delay:-2.7s,-0.4s"></i><i style="left:21.5%;top:0.9%;width:4px;height:4px;--x:-4px;--y:-35px;animation-duration:9.5s,3.2s;animation-delay:-5.2s,-0.6s"></i><i style="left:36.6%;top:23.7%;width:5px;height:5px;--x:16px;--y:-37px;animation-duration:12.7s,4.2s;animation-delay:-12.4s,-0.6s"></i><i style="left:55.1%;top:7.2%;width:3px;height:3px;--x:5px;--y:-5px;animation-duration:10.2s,3.4s;animation-delay:-8.4s,-1.9s"></i><i style="left:65.5%;top:16.0%;width:4px;height:4px;--x:-26px;--y:-4px;animation-duration:7.6s,2.5s;animation-delay:-0.5s,-1.6s"></i><i style="left:81.1%;top:10.7%;width:4px;height:4px;--x:24px;--y:-17px;animation-duration:9.8s,3.3s;animation-delay:-2.9s,-7.8s"></i><i style="left:95.7%;top:6.1%;width:5px;height:5px;--x:29px;--y:-19px;animation-duration:8.8s,2.9s;animation-delay:-6.4s,-2.5s"></i><i style="left:14.0%;top:28.0%;width:4px;height:4px;--x:9px;--y:-31px;animation-duration:8.0s,2.7s;animation-delay:-7.5s,-3.4s"></i><i style="left:28.0%;top:26.9%;width:5px;height:5px;--x:6px;--y:-19px;animation-duration:10.4s,3.5s;animation-delay:-7.3s,-6.2s"></i><i style="left:36.9%;top:36.4%;width:3px;height:3px;--x:26px;--y:4px;animation-duration:12.7s,4.2s;animation-delay:-8.4s,-0.8s"></i><i style="left:52.9%;top:41.2%;width:4px;height:4px;--x:15px;--y:2px;animation-duration:8.7s,2.9s;animation-delay:-3.0s,-8.2s"></i><i style="left:62.2%;top:40.3%;width:4px;height:4px;--x:2px;--y:-32px;animation-duration:7.4s,2.5s;animation-delay:-5.4s,-2.9s"></i><i style="left:84.5%;top:37.4%;width:3px;height:3px;--x:1px;--y:-32px;animation-duration:9.7s,3.2s;animation-delay:-7.9s,-8.4s"></i><i style="left:89.7%;top:35.4%;width:4px;height:4px;--x:14px;--y:-26px;animation-duration:11.1s,3.7s;animation-delay:-1.7s,-2.0s"></i><i style="left:3.3%;top:55.8%;width:4px;height:4px;--x:-11px;--y:-24px;animation-duration:12.0s,4.0s;animation-delay:-3.4s,-1.7s"></i><i style="left:21.9%;top:65.2%;width:4px;height:4px;--x:31px;--y:-1px;animation-duration:12.7s,4.2s;animation-delay:-8.3s,-9.4s"></i><i style="left:35.1%;top:71.8%;width:5px;height:5px;--x:17px;--y:-15px;animation-duration:9.4s,3.1s;animation-delay:-1.0s,-5.9s"></i><i style="left:43.7%;top:51.7%;width:3px;height:3px;--x:-20px;--y:-19px;animation-duration:9.6s,3.2s;animation-delay:-5.8s,-1.0s"></i><i style="left:65.2%;top:63.4%;width:4px;height:4px;--x:-25px;--y:-27px;animation-duration:10.7s,3.6s;animation-delay:-6.6s,-1.6s"></i><i style="left:75.0%;top:58.7%;width:4px;height:4px;--x:-20px;--y:14px;animation-duration:9.8s,3.3s;animation-delay:-4.8s,-9.6s"></i><i style="left:92.6%;top:57.8%;width:3px;height:3px;--x:9px;--y:7px;animation-duration:7.6s,2.5s;animation-delay:-2.0s,-6.3s"></i><i style="left:2.3%;top:75.6%;width:5px;height:5px;--x:-31px;--y:8px;animation-duration:9.2s,3.1s;animation-delay:-4.8s,-9.0s"></i><i style="left:26.6%;top:92.4%;width:4px;height:4px;--x:-13px;--y:-18px;animation-duration:10.1s,3.4s;animation-delay:-7.8s,-5.4s"></i><i style="left:39.7%;top:83.2%;width:3px;height:3px;--x:-10px;--y:11px;animation-duration:10.7s,3.6s;animation-delay:-2.6s,-4.3s"></i><i style="left:54.3%;top:80.0%;width:4px;height:4px;--x:-31px;--y:-39px;animation-duration:9.1s,3.0s;animation-delay:-7.2s,-4.3s"></i><i style="left:59.9%;top:90.1%;width:4px;height:4px;--x:10px;--y:-17px;animation-duration:9.7s,3.2s;animation-delay:-0.8s,-1.0s"></i></div>`;
const LOGO = `<svg width="44" height="44" viewBox="0 0 40 40" aria-hidden="true"><polygon points="20,2 36,11 36,29 20,38 4,29 4,11" fill="#f6ecd2" stroke="#1f130b" stroke-width="2"/><polygon points="20,2 36,29 4,29" fill="none" stroke="#1f130b" stroke-width="1.5"/><text x="20" y="25" text-anchor="middle" font-size="10" font-family="Cinzel,serif" fill="#1f130b">20</text></svg>`;

export function render({ go }) {
  let mode = 'in';
  const root = fullScreen('login', `${FIREFLIES}<div class="shade" aria-hidden="true"></div>
    <div class="wrap">
      <header>${LOGO}<span>${esc(SITE_NAME)}</span></header>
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
