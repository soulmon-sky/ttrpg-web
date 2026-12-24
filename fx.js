// เอฟเฟกต์ตอนกดสมุด: เลื่อนมากลางจอแล้วเปิดปก
const plain = (e) => e.metaKey || e.ctrlKey || e.shiftKey;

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
  setTimeout(() => { if (!root.isConnected) return; document.body.dataset.book = '1'; go(el.getAttribute('href')); }, 2050);
}
