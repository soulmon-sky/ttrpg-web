// ตัวละครเดินเล่นในหน้าผู้เล่น (ตามแบบร่าง) จับยก เหวี่ยง ชนกำแพง มึน แล้วลุก
const TIPS = ['กดที่สมุดเพื่อเข้าห้อง', 'อยากเข้าห้องใหม่? กดช่อง + แล้วใส่รหัสเชิญจาก DM', 'จับฉันยกแล้วเหวี่ยงได้นะ'];
const NO_ROOM = ['ยังไม่มีห้องเลย กดช่อง + เพื่อเข้าห้อง DM ก่อนนะ', 'ขอรหัสเชิญจาก DM ไว้ก่อนนะ', 'จับฉันยกแล้วเหวี่ยงได้นะ'];
const MOODS = [[33, 'โยนทำไมเนี่ย!'], [34, 'สนุกดี เอาอีกๆ'], [35, 'เมื่อกี้อะไรน่ะ!'], [36, 'ขอนอนแป๊บ...']];

// small = เดินอยู่มุมซ้ายล่าง ไม่บังหนังสือ
export function startPet(root, empty, small = false) {
  const box = document.createElement('div');
  box.innerHTML = '<div class="say petsay" aria-hidden="true"><span></span><i></i></div><button type="button" class="pet" aria-label="ตัวละคร กดเพื่อจิ้ม กดค้างเพื่อยกแล้วเหวี่ยง"><span></span></button>';
  root.appendChild(box);
  if (small) box.children[1].classList.add('small');
  const [say, btn] = box.children, art = btn.firstChild, tips = empty ? NO_ROOM : TIPS;
  const p = { x: 120, y: innerHeight - 16, vx: 0, vy: 0, dir: 1, mode: 'walk', t: 4, say: 'ยินดีต้อนรับกลับมา!', sayT: 5, clock: 0, f: 6, tip: 0 };
  const go = (mode, t = 0) => { p.mode = mode; p.t = t; };
  const talk = (text, t) => { p.say = text; p.sayT = t; };
  const mood = () => { const [f, text] = MOODS[Math.floor(Math.random() * MOODS.length)]; p.m = f; talk(text, 2); go('mood', 2); };

  const tick = (dt) => {
    const floor = innerHeight - 16, left = 75, right = Math.max(left, innerWidth - 75), end = small ? Math.min(right, 330) : right;
    p.clock += dt; p.t -= dt; p.sayT -= dt;
    p.x = Math.min(right, p.x);
    if ((p.mode === 'walk' || p.mode === 'idle') && p.sayT < -3) talk(tips[p.tip++ % tips.length], 5);
    const n = (rate, len) => Math.floor(p.clock * rate) % len;
    if (p.mode === 'held') {
      p.vx *= Math.exp(-dt * 6); p.vy *= Math.exp(-dt * 6);
      const v = Math.hypot(p.vx, p.vy);
      p.f = v < 150 ? 18 : v < 700 ? 19 + n(6, 2) : v < 1500 ? 21 + n(9, 2) : 23;
      if (Math.abs(p.vx) > 150) p.dir = p.vx > 0 ? 1 : -1;
    } else if (p.mode === 'fly' || p.mode === 'fall') {
      p.vy += 2400 * dt; p.x += p.vx * dt; p.y += p.vy * dt;
      p.f = p.mode === 'fall' || p.vy > 300 ? 27 : 24;
      if (p.y < 170) { p.y = 170; p.vy = Math.abs(p.vy) * 0.3; }
      if (p.x < left || p.x > right) {
        const onRight = p.x > left; p.x = onRight ? right : left;
        if (p.mode === 'fly' && Math.abs(p.vx) > 450) {
          p.dir = onRight ? 1 : -1; p.hard = true; talk('โอ๊ย!', 0.9); go('hit', 0.45);
          root.querySelector('.wrap').animate([{ translate: '0' }, { translate: '-14px 4px' }, { translate: '12px -4px' }, { translate: '-8px 2px' }, { translate: '0' }], 400);
        } else p.vx = -p.vx * 0.3;
      }
      if (p.y >= floor && p.mode !== 'hit') {
        p.y = floor;
        if (p.hard || p.vy > 900) go('down', 1.3); else go('walk', 3);
        p.vx = p.vy = 0; p.hard = false;
      }
    } else if (p.mode === 'hit') {
      p.f = 25; if (p.t <= 0) { p.vx = p.vy = 0; go('fall'); }
    } else if (p.mode === 'down') {
      p.f = 28; if (p.t <= 0) { talk('มึนหัว... @_@', 1.6); go('dizzy', 1.6); }
    } else if (p.mode === 'dizzy') {
      p.f = 29; if (p.t <= 0) go('up', 1.6);
    } else if (p.mode === 'up') {
      p.f = p.t > 1.1 ? 30 : p.t > 0.6 ? 31 : 32; if (p.t <= 0) mood();
    } else if (p.mode === 'mood') {
      p.f = p.m; if (p.t <= 0) go('walk', 4);
    } else {
      p.y = floor;
      if (p.mode === 'idle') { p.f = n(3, 8) === 7 ? 2 : n(3, 2); if (p.t <= 0) go(Math.random() < 0.25 ? 'run' : 'walk', 2 + Math.random() * 4); }
      else {
        const run = p.mode === 'run';
        p.x += p.dir * (run ? 220 : 70) * dt;
        p.f = (run ? 12 : 6) + n(run ? 12 : 8, 6);
        if (p.x > end - 15) { if (!small) p.x = end - 15; p.dir = -1; } if (p.x < 90) { p.x = 90; p.dir = 1; }
        if (p.t <= 0) go('idle', 1.5 + Math.random() * 2);
      }
    }
  };

  const paint = () => {
    btn.style.left = `${p.x - 75}px`; btn.style.top = `${p.y - 170}px`; btn.style.cursor = p.mode === 'held' ? 'grabbing' : 'grab';
    art.style.backgroundPosition = `${-(p.f % 8) * 180}px ${-Math.floor(p.f / 8) * 180}px`;
    art.style.transform = `scaleX(${p.dir})`;
    say.style.display = p.sayT > 0 ? 'block' : 'none';
    if (p.sayT <= 0) return;
    if (say.firstChild.textContent !== p.say) say.firstChild.textContent = p.say;
    const w = Math.min(280, innerWidth - 16), x = Math.max(8, Math.min(innerWidth - w - 8, p.x - w / 2));
    say.style.width = `${w}px`; say.style.left = `${x}px`;
    say.style.bottom = `${Math.min(innerHeight - 80, innerHeight - p.y + (small ? 96 : 146))}px`;
    say.lastChild.style.left = `${Math.max(20, Math.min(w - 26, p.x - x - 3))}px`;
  };

  let last = 0, raf = 0;
  const loop = (now) => { tick(last ? Math.min((now - last) / 1000, 0.04) : 0); last = now; paint(); raf = requestAnimationFrame(loop); };
  raf = requestAnimationFrame(loop);

  btn.addEventListener('pointerdown', (e) => {
    e.preventDefault(); btn.setPointerCapture(e.pointerId);
    const q = { x: e.clientX, y: e.clientY, t: e.timeStamp };
    Object.assign(p, { from: q, last: q, moved: false, vx: 0, vy: 0, sayT: 0 }); go('held');
  });
  btn.addEventListener('pointermove', (e) => {
    if (p.mode !== 'held') return;
    const q = { x: e.clientX, y: e.clientY, t: e.timeStamp }, dt = Math.max((q.t - p.last.t) / 1000, 0.008);
    if (Math.hypot(q.x - p.from.x, q.y - p.from.y) > 8) p.moved = true;
    if (!p.moved) return;
    p.vx = p.vx * 0.4 + 0.6 * (q.x - p.last.x) / dt; p.vy = p.vy * 0.4 + 0.6 * (q.y - p.last.y) / dt;
    p.x = Math.max(75, Math.min(innerWidth - 75, q.x)); p.y = Math.max(170, Math.min(innerHeight - 16, q.y + 130)); p.last = q;
  });
  const drop = () => {
    if (p.mode !== 'held') return;
    if (!p.moved) return mood();
    const c = (v) => Math.max(-2600, Math.min(2600, v));
    p.vx = c(p.vx); p.vy = c(p.vy); p.hard = false; go('fly');
  };
  btn.addEventListener('pointerup', drop);
  btn.addEventListener('pointercancel', drop);
  btn.addEventListener('click', (e) => { if (e.detail === 0) mood(); });
  return () => { cancelAnimationFrame(raf); box.remove(); };
}
