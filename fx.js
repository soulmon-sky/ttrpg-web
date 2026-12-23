// เอฟเฟกต์ตอนกดสมุด: ผู้เล่น = เลื่อนมากลางจอแล้วเปิดปก, DM = ซูมวาปเข้าโลก
const plain = (e) => e.metaKey || e.ctrlKey || e.shiftKey || matchMedia('(prefers-reduced-motion: reduce)').matches;

export function openBook(e, root, go) {
  if (plain(e)) return;
  e.preventDefault();
  if (root.dataset.busy) return;
  root.dataset.busy = '1';
  const el = e.currentTarget, r = el.getBoundingClientRect(), w = el.offsetWidth, h = el.offsetHeight;
  const s = Math.min(1.8, innerHeight * 0.85 / h, innerWidth * 0.9 / w);
  const at = `translate(${innerWidth / 2 - r.left - r.width / 2}px, ${innerHeight / 2 - r.top - r.height / 2}px) scale(${s})`;
  const turn = (deg) => `${at} translateX(${-w / 2}px) perspective(1400px) rotateY(${deg}deg) translateX(${w / 2}px)`;
  const dim = Object.assign(document.createElement('div'), { className: 'dim' });
  const sheet = Object.assign(document.createElement('div'), { className: 'sheet', textContent: el.querySelector('b').textContent });
  Object.assign(sheet.style, { left: `${(innerWidth - w * s) / 2}px`, top: `${(innerHeight - h * s) / 2}px`, width: `${w * s}px`, height: `${h * s}px` });
  root.append(dim, sheet);
  el.style.zIndex = 32; el.style.backfaceVisibility = 'hidden';
  el.animate([{ transform: getComputedStyle(el).transform, easing: 'ease-in-out' }, { transform: turn(0), offset: 0.4 }, { transform: turn(0), offset: 0.5, easing: 'ease-in-out' }, { transform: turn(-178) }], { duration: 2000, fill: 'forwards' });
  setTimeout(() => { if (root.isConnected) go(el.getAttribute('href')); }, 2050);
}

export function warp(e, root, go) {
  if (plain(e)) return;
  e.preventDefault();
  if (root.dataset.busy) return;
  root.dataset.busy = '1';
  const el = e.currentTarget, r = el.getBoundingClientRect();
  root.style.transformOrigin = `${r.left + r.width / 2}px ${r.top + r.height / 2}px`;
  root.animate([{ transform: 'none', filter: 'none', opacity: 1 }, { filter: 'blur(2px)', opacity: 1, offset: 0.55 }, { transform: 'scale(6)', filter: 'blur(14px)', opacity: 0 }], { duration: 850, easing: 'cubic-bezier(.55,0,.85,.4)', fill: 'forwards' });
  setTimeout(() => { if (!root.isConnected) return; document.body.dataset.warp = '1'; go(el.getAttribute('href')); }, 860);
}
