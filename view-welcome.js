// เมนูหลักหลังล็อกอิน (หน้าเลือกเมนูในแบบร่าง): เลือกเป็นผู้เล่นหรือ DM
import * as api from './api.js';
import { SITE_NAME } from './config.js';
import { esc, fullScreen, isSmall } from './ui.js';

const ARROW = `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>`;
const LOCK = '<svg role="img" aria-label="ล็อกอยู่" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 018 0v3"/></svg>';
const LIDS = `<svg viewBox="0 0 1672 941" aria-hidden="true">
<defs>
<linearGradient id="lidShade"><stop stop-color="#846491"></stop><stop offset="1" stop-color="#c1a3ce"></stop></linearGradient>
<linearGradient id="lidBlue"><stop stop-color="#ba9ac7"></stop><stop offset=".83" stop-color="#b8a5db"></stop><stop offset="1" stop-color="#a993cb"></stop></linearGradient>
</defs>
<g class="lids">
<path fill="url(#lidShade)" d="M283 356Q365 324 436 326L449 385Q405 405 322 409Q288 395 283 356"></path>
<path fill="#1a102c" d="M285 373Q344 411 444 370Q433 391 349 403Q309 405 285 373"></path>
<path fill="url(#lidBlue)" d="M569 311Q638 296 720 304Q724 343 696 367L603 369Q578 364 569 311"></path>
<path fill="#251635" d="M572 341Q644 372 723 332Q689 373 610 364Q587 360 572 341"></path>
</g>
<path class="shine" fill="white" d="M645 376L648 392 662 395 648 397 645 413 643 397 630 395 643 392Z"></path>
</svg>`;
const W = 1457, H = 820, MOON = { x: W * 837 / 1672, y: H * 462 / 941, r: W * 102 / 1672 }; // ขนาดภาพ และดวงจันทร์ในภาพ

export function render({ ctx, go }) {
  const root = fullScreen('moon', `<div class="sky" aria-hidden="true"><div class="scene"><img src="img/portal.webp" alt="" draggable="false">${LIDS}<canvas width="${W}" height="${H}"></canvas></div><div class="veil"></div><div class="fog f1"></div><div class="fog f2"></div><div class="fog f3"></div></div>
    <header><b>${esc(SITE_NAME.toUpperCase())}</b><nav><a href="#/welcome" aria-current="page">หน้าแรก</a><a href="#/?as=pl">ตัวละครของฉัน</a></nav><div class="me"><span>สวัสดี ${esc(ctx.profile?.display_name || '')}</span><button type="button" data-out>ออกจากระบบ</button></div></header>
    <main><p class="genre">Tabletop Game ได้ทุกแนว</p><h1>${esc(SITE_NAME.toUpperCase())}</h1><p class="lead">สร้างโลกของคุณเอง แล้วออกไปเล่น</p>
      <a class="way play" href="#/?as=pl"><span><b>ผู้เล่น</b><small>สร้างตัวละคร และเข้าห้องของ DM</small></span><i>${ARROW}</i></a>
      ${ctx.profile?.can_dm ? `<a class="way" href="#/?as=dm"><span><b>DM ผู้คุมเกม</b><small>สร้างโลกและดูแลห้องของคุณ</small></span>${ARROW}</a>` : `<div class="way shut"><span><b>DM ผู้คุมเกม</b><small>เปิดเฉพาะคนที่เราให้สิทธิ์เท่านั้น</small></span>${LOCK}</div>`}</main>`);
  root.querySelector('[data-out]').addEventListener('click', async () => { await api.signOut(); go('#/'); });

  const scene = root.querySelector('.scene'), x = root.querySelector('canvas').getContext('2d');
  // ภาพเต็มจอเสมอ: จอคอมเยื้องซ้ายหลบเมนู, มือถืออยู่ครึ่งบนและให้ดวงจันทร์อยู่ในจอ
  const fit = () => {
    const small = isSmall(), s = small ? Math.max(innerWidth / 760, innerHeight * 0.54 / H) : Math.max(innerWidth / W, innerHeight / H);
    const left = small ? innerWidth * 0.74 - MOON.x * s : (innerWidth - W * s) * 0.73;
    scene.style.transform = `translate(${Math.min(0, Math.max(innerWidth - W * s, left))}px,${small ? 0 : (innerHeight - H * s) / 2}px) scale(${s})`;
  };
  fit();
  addEventListener('resize', fit);

  const stars = Array.from({ length: 156 }, () => [Math.random(), Math.random(), Math.random(), Math.random()]);
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const glow = (cx, cy, r, a) => {
    const g = x.createRadialGradient(cx, cy, 0, cx, cy, r);
    g.addColorStop(0, `rgba(245,252,255,${a})`); g.addColorStop(0.4, `rgba(123,175,255,${a * 0.65})`); g.addColorStop(1, 'rgba(110,68,255,0)');
    x.fillStyle = g; x.fillRect(cx - r, cy - r, 2 * r, 2 * r);
  };
  let frame = 0;
  const draw = (now) => {
    const t = now / 1000, { x: mx, y: my, r } = MOON;
    x.clearRect(0, 0, W, H);
    for (const [a, b, c, k] of stars) { // ดาวลอยขึ้นช้า ๆ
      const px = a * W, py = ((b + 1 - (t * (0.007 + 0.009 * k)) % 1) % 1) * H;
      x.globalAlpha = (0.5 + 0.47 * Math.sin(3 * t + a * 50)) * (0.28 + 0.7 * k);
      x.strokeStyle = c < 0.5 ? '#cddaff' : '#e8d9ff'; x.lineWidth = 0.5 + k * 1.4;
      x.beginPath(); x.moveTo(px, py); x.lineTo(px, py - 1 - k); x.stroke();
    }
    x.globalAlpha = 1;
    glow(mx, my, r * (1.92 + 0.18 * Math.sin(2.3 * t)), 0.26 + 0.12 * Math.sin(2.3 * t));
    [[-0.39, 3.27, 0.89], [-0.56, 2.25, 0.53], [0.16, 2.77, 0.76]].forEach(([tilt, a, b], i) => { // ดาวหางวนรอบดวงจันทร์
      const back = i === 1, at = t * (back ? -1.28 : 0.75 + i * 0.23) + i * 2;
      x.save(); x.translate(mx, my); x.rotate(tilt);
      for (let j = 34; j >= 0; j--) {
        const q = at - j * 0.017 * (back ? -1 : 1), px = a * r * Math.cos(q), py = b * r * Math.sin(q);
        if (Math.hypot(px, py) < r * 0.99 && Math.sin(q) < 0) continue;
        x.fillStyle = `rgba(222,235,255,${0.87 * (1 - j / 35)})`;
        x.beginPath(); x.arc(px, py, Math.max(0.5, r * 0.032 * (1 - j / 35)), 0, Math.PI * 2); x.fill();
        if (!j) glow(px, py, r * 0.2, 0.93);
      }
      x.restore();
    });
    if (!calm) frame = requestAnimationFrame(draw);
  };
  frame = requestAnimationFrame(draw);
  root.cleanup = () => { cancelAnimationFrame(frame); removeEventListener('resize', fit); };
}
