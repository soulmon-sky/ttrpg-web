// หน้าดวงจันทร์หลังล็อกอิน (ย้ายมาจากแบบร่าง)
import * as api from './api.js';
import { fullScreen } from './ui.js';

const HTML = `<div style="position:relative;width:1280px;height:820px;overflow:hidden;background:radial-gradient(ellipse at 55% 48%,#302e89,#080b2a 72%,#04051b);color:#f6ecd2;font-family:'IBM Plex Sans Thai','Noto Sans Thai',sans-serif;font-size:16px;line-height:1.5">
<div data-setScene style="position:absolute;left:-46px;top:0;width:1457px;height:820px;transform-origin:50.06% 49.1%">
<img src="img/portal.webp" alt="" draggable="false" style="position:absolute;left:0;top:0;width:100%;height:100%">
<svg style="position:absolute;left:0;top:0;width:100%;height:100%" viewBox="0 0 1672 941" aria-hidden="true">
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
</svg>
</div>
<div data-setMist aria-hidden="true" style="position:absolute;inset:0;pointer-events:none">
<div style="position:absolute;inset:0;background:linear-gradient(rgba(6,8,33,.95),rgba(14,16,56,0) 24%,rgba(14,16,56,0) 72%,rgba(5,7,31,.97)),radial-gradient(ellipse at 52% 48%,rgba(30,26,93,0) 38%,rgba(21,20,66,.62) 70%,rgba(6,8,33,.95) 100%)"></div>
<div class="fog" style="position:absolute;left:-180px;bottom:-190px;width:760px;height:420px;background:radial-gradient(closest-side,rgba(62,42,140,.55),rgba(62,42,140,0))"></div>
<div class="fog" style="position:absolute;right:-220px;top:-160px;width:760px;height:460px;animation-delay:-7s;background:radial-gradient(closest-side,rgba(48,36,122,.5),rgba(48,36,122,0))"></div>
<div class="fog" style="position:absolute;right:-120px;bottom:-200px;width:620px;height:400px;animation-delay:-13s;background:radial-gradient(closest-side,rgba(74,48,150,.45),rgba(74,48,150,0))"></div>
</div>
<canvas data-setCanvas width="1280" height="820" aria-hidden="true" style="position:absolute;left:0;top:0;width:1280px;height:820px;mix-blend-mode:screen;pointer-events:none"></canvas>
<div data-setBloom aria-hidden="true" style="position:absolute;inset:0;background:#f6f5ff;opacity:0;pointer-events:none;z-index:5"></div>
<button type="button" class="go" data-enter data-on data-off style="position:absolute;left:594px;top:314px;z-index:2;width:178px;height:178px;padding:0;border:0;border-radius:50%;cursor:pointer;color:#fff;font-size:23px;font-weight:700;line-height:1.3;text-shadow:0 0 3px rgba(45,45,120,.9),0 0 10px rgba(70,60,160,.8)"><span style="font-weight: normal">เข้าสู่จักรวาล</span></button>
<header style="position:absolute;left:0;right:0;top:0;height:76px;box-sizing:border-box;padding:0 40px;display:flex;align-items:center;justify-content:space-between;z-index:4">
<div></div>
<div style="display:flex;align-items:center;gap:16px"><span style="font-weight:600">สวัสดี <span id="me"></span></span><button type="button" data-out style="display:flex;align-items:center;min-height:44px;padding:0 16px;border:2px solid #d8b36a;background:rgba(31,19,11,.55);color:#f6ecd2;font-weight:600;font-size:16px;cursor:pointer">ออกจากระบบ</button></div>
</header>
<div style="position:absolute;z-index:3;right:70px;bottom:40px;width:300px;height:430px">
<div style="position:absolute;left:10px;bottom:246px;width:280px;box-sizing:border-box;padding:12px 16px;background:#f6ecd2;border:3px solid #1f130b;color:#2b1d12;font-weight:600;font-size:16px;line-height:1.4;box-shadow:3px 4px 0 rgba(0,0,0,.4)"><span id="line"></span><div aria-hidden="true" style="position:absolute;left:50%;bottom:-11px;width:16px;height:16px;margin-left:-8px;background:#f6ecd2;border-right:3px solid #1f130b;border-bottom:3px solid #1f130b;transform:rotate(45deg)"></div></div>
<div style="position:absolute;left:0;bottom:0;width:300px;height:290px;display:flex;align-items:flex-end;justify-content:center"><div style="transform:scale(1.4);transform-origin:50% 100%">
<button type="button" data-poke aria-label="จิ้มตัวละคร" style="position:relative;width:150px;height:194px;padding:0;border:0;background:transparent;cursor:pointer;display:flex;align-items:flex-end;justify-content:center">
<div id="idle"><div style="position:relative"><div class="m-idle" style="width:121px;height:166px;background-image:url(img/idle.png);background-size:484px 166px;background-repeat:no-repeat;animation:idleF .9s steps(4) infinite"></div><div class="m-idle m-blink" aria-hidden="true" style="width:121px;height:166px;background-image:url(img/idle-blink.png);background-size:484px 166px;background-repeat:no-repeat;position:absolute;left:0;top:0;opacity:0;animation:idleF .9s steps(4) infinite,blinkM 4s step-end infinite"></div></div></div>
<div id="emo" hidden><div style="width:150px;height:180px;background-image:url(img/emo.png);background-size:1050px 180px;background-repeat:no-repeat;background-position:0 0"></div></div>
</button>
</div></div>
</div>
<a data-setLink href="#/" style="position:absolute;left:40px;bottom:32px;z-index:5;display:none;align-items:center;min-height:44px;padding:0 18px;border:2px solid #d8b36a;background:rgba(31,19,11,.85);font-weight:600">ไปหน้าตัวละครของฉัน ▶</a>
</div>`;

export function render({ ctx, go }) {
  const root = fullScreen('moon', `<div class="stage">${HTML}</div>`);
  const $ = (s) => root.querySelector(s);
  const stage = $('.stage');
  // shortcut: ย่อทั้งหน้าให้พอดีจอ (จอมือถือแนวตั้งจะเล็ก) ถ้าใช้มือถือเยอะค่อยทำเลย์เอาต์แยก
  const fit = () => { stage.style.transform = `translate(-50%,-50%) scale(${Math.min(innerWidth / 1280, innerHeight / 820)})`; };
  fit(); addEventListener('resize', fit);
  $('#me').textContent = ctx.profile?.display_name || '';

  const scene = $('[data-setScene]'), mist = $('[data-setMist]'), cv = $('[data-setCanvas]'), bloom = $('[data-setBloom]');
  const stars = Array.from({ length: 156 }, () => [Math.random(), Math.random(), Math.random(), Math.random()]);
  let started = null, hover = 0, i = -1, frame = 0;

    const lines = [
      'ยินดีต้อนรับ! ก่อนสร้างตัวละคร ไปเข้าห้องของ DM ก่อนนะ',
      'เหนื่อยจัง... ขอพักแป๊บ',
      'ใครมาจิ้มเนี่ย!',
      'เอ๊ะ! มีห้องใหม่เหรอ?',
      'ไม่รู้จะไปไหนต่อ? ใส่รหัสเชิญได้เลย',
      'ง่วงแล้ว...',
      'ขอบคุณที่มาเล่นด้วยกันนะ'
    ];
  const bubble = $('#line').parentElement;
  const say = () => {
    $('#line').textContent = lines[Math.max(i, 0)];
    bubble.style.bottom = (i >= 0 ? 264 : 246) + 'px';
    $('#idle').hidden = i >= 0;
    $('#emo').hidden = i < 0;
    $('#emo > div').style.backgroundPosition = `${-Math.max(i, 0) * 150}px 0`;
  };
  say();
  $('[data-poke]').addEventListener('click', () => { i = i >= 6 ? -1 : i + 1; say(); });
  const enter = $('[data-enter]');
  enter.addEventListener('click', () => { if (started === null) started = performance.now(); });
  enter.addEventListener('mouseenter', () => { hover = 1; });
  enter.addEventListener('mouseleave', () => { hover = 0; });
  $('[data-out]').addEventListener('click', async () => { await api.signOut(); go('#/login'); });

  const draw = (now) => {
    frame = requestAnimationFrame(draw);
    
        const ctx = cv.getContext('2d');
    const quiet = matchMedia('(prefers-reduced-motion: reduce)');
    const minmax = x => Math.max(0, Math.min(1, x));
    const smooth = x => { x = minmax(x); return x * x * (3 - 2 * x); };
    const w = 1280, h = 820, x = -46 + 1457 * 837 / 1672, y = 820 * 462 / 941, rad = 1457 * 102 / 1672;
        const tau=Math.PI*2;
  function glow(cx,cy,r,strength){
    const g=ctx.createRadialGradient(cx,cy,0,cx,cy,r);
    g.addColorStop(0,'rgba(245,252,255,'+strength+')');
    g.addColorStop(.4,'rgba(123,175,255,'+strength*.65+')');
    g.addColorStop(1,'rgba(110,68,255,0)');
    ctx.fillStyle=g;ctx.fillRect(cx-r,cy-r,2*r,2*r);
  }
    const moving=started!==null, p=moving?minmax((now-started)/(quiet.matches?180:1510)):0;
    const time=quiet.matches?0:now/1000;
    const charge=smooth(p/.24), flight=smooth((p-.2)/.52);
    const z=quiet.matches?1:1-.04*charge+flight**3*10;
    const cx=x+(w/2-x)*flight,cy=y+(h/2-y)*flight,r=rad*z;
    scene.style.transform='translate('+(cx-x)+'px,'+(cy-y)+'px) scale('+z+')';
    ctx.clearRect(0,0,w,h);
    if(!quiet.matches){
      for(const [a,b,c,k] of stars){
        const px=a*w,py=((b+1-(time*(.007+.009*k))%1)%1)*h;
        const dx=px-x,dy=py-y,factor=1+flight*(.9+3*c);
        ctx.globalAlpha=(.5+.47*Math.sin(3*time+a*50))*(.28+.7*k);
        ctx.strokeStyle=c<.5?'#cddaff':'#e8d9ff';ctx.lineWidth=.5+k*1.4;
        ctx.beginPath();ctx.moveTo(cx+dx*factor,cy+dy*factor);
        ctx.lineTo(cx+dx*(factor+1.3*flight),cy+dy*(factor+1.3*flight)-1-k);ctx.stroke();
      }
      ctx.globalAlpha=1;
      for(let i=0;i<34;i++){
        const [a,b,c,k]=stars[i], side=a<.5?a*a*2:1-(1-a)*(1-a)*2;
        const px=side*w+Math.sin(time*.3+c*20)*26, py=((b+1-(time*(.006+.012*k))%1)%1)*h, pr=4+12*c*c;
        const g=ctx.createRadialGradient(px,py,0,px,py,pr);
        g.addColorStop(0,'rgba(120,96,220,'+(.18+.22*k)+')'); g.addColorStop(1,'rgba(80,60,190,0)');
        ctx.fillStyle=g; ctx.fillRect(px-pr,py-pr,2*pr,2*pr);
      }
      glow(cx,cy,r*(1.92+.18*Math.sin(2.3*time)+hover*.2),.26+.12*Math.sin(2.3*time)+.36*charge);
      for(let i=0;i<3;i++){
        const angle=[-.39,-.56,.16][i],a=[3.27,2.25,2.77][i]*r,b=[.89,.53,.76][i]*r;
        ctx.save();ctx.translate(cx,cy);ctx.rotate(angle);
        const theta=time*(i===1?-1.28:.75+i*.23)+i*2+flight*4;
        for(let j=34;j>=0;j--){
          const t=theta-j*.017*(i===1?-1:1),px=a*Math.cos(t),py=b*Math.sin(t);
          if(Math.hypot(px,py)<r*.99&&Math.sin(t)<0)continue;
          ctx.fillStyle='rgba(222,235,255,'+(.87*(1-j/35))+')';
          ctx.beginPath();ctx.arc(px,py,Math.max(.5,r*.032*(1-j/35)),0,tau);ctx.fill();
          if(!j)glow(px,py,r*.2,.93);
        }ctx.restore();
      }
    }
    const fade=quiet.matches?p:smooth((p-.56)/.22);
    scene.style.opacity=cv.style.opacity=mist.style.opacity=1-fade;
    bloom.style.opacity=quiet.matches?'0':String(smooth((p-.49)/.23));
    if (p >= 1) { started = null; go('#/'); }
  };
  frame = requestAnimationFrame(draw);
  root.cleanup = () => { cancelAnimationFrame(frame); removeEventListener('resize', fit); };
}
