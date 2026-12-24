// เอฟเฟกต์ตอนกดสมุด: สมุดเล่มนั้นลอยเข้ามาเป็นปกของหน้าถัดไป แล้วหน้านั้นเปิดปกเอง
const plain = (e) => e.metaKey || e.ctrlKey || e.shiftKey;
let held = null; // สำเนาปกที่กด เอาไปแปะเป็นปกของหน้าใหม่

export function openBook(e, root, go) {
  if (plain(e)) return;
  e.preventDefault();
  if (root.dataset.busy) return;
  root.dataset.busy = '1';
  const el = e.currentTarget, r = el.getBoundingClientRect(), w = el.offsetWidth, h = el.offsetHeight;
  const from = getComputedStyle(el).transform;
  const m = new DOMMatrix(from);
  // ตำแหน่งปกที่ปิดอยู่บนจอใหญ่: กว้าง 516 สูง 652 ในเวที 1280×820 (จอเล็กไม่มีปก แค่ลอยมากลางจอ)
  const wide = innerWidth > 800;
  const k = Math.min(innerWidth / 1280, innerHeight / 820);
  const s = Math.min(1.8, innerHeight * 0.85 / h, innerWidth * 0.9 / w);
  const [tw, th, ox, oy] = wide ? [516 * k, 652 * k, -22 * k, -4 * k] : [w * s, h * s, 0, 0];
  const x = innerWidth / 2 + ox - (r.left + r.width / 2 - m.m41);
  const y = innerHeight / 2 + oy - (r.top + r.height / 2 - m.m42);
  held = el.cloneNode(true);
  held.removeAttribute('href');
  held.style.cssText = `background-image:${el.style.backgroundImage}`;
  held.classList.add('held');
  held.size = [w, h];
  el.style.zIndex = 32;
  el.animate([{ transform: from }, { transform: `translate(${x}px, ${y}px) scale(${tw / w}, ${th / h})`, filter: 'none' }], { duration: 800, easing: 'ease-in-out', fill: 'forwards' });
  setTimeout(() => { if (!root.isConnected) return; document.body.dataset.book = '1'; go(el.getAttribute('href')); }, 850);
}

export function takeCover(wrap) {
  const lid = wrap.querySelector('.cv>div');
  if (held && lid?.offsetWidth) {
    lid.replaceChildren(held);
    const [w, h] = held.size;
    Object.assign(held.style, { width: `${w}px`, height: `${h}px`, transform: `scale(${lid.offsetWidth / w}, ${lid.offsetHeight / h})` });
  }
  held = null;
}
