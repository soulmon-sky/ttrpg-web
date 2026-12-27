// ม้วนคัมภีร์: คลี่ลงให้อ่าน กดปิดแล้วม้วนเก็บ ใช้กับคัมภีร์โลกและเนื้อเรื่อง
import { esc } from './ui.js';

export const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
export const isPic = (u) => typeof u === 'string' && /^https:\/\/[^"'()\s\\]+$/.test(u);
export const MINI = '<span class="roll" aria-hidden="true"><span class="lrod"><i></i></span><u></u></span>';
export const ROLL = '<div class="lrod"><i></i></div><div class="pap"><div class="in" tabindex="0"></div></div><div class="lrod low"><i></i></div>';

export const loreOf = (rules) => { const l = rules?.lore || {}; return { title: String(l.title || ''), blocks: Array.isArray(l.blocks) ? l.blocks : [] }; };
export const hasText = (l) => !!l.title.trim() || l.blocks.some((b) => (b.pic ? isPic(b.img) : b.text?.trim()));
// คัมภีร์โลก = หนึ่งหน้า; DM ยังไม่เขียน = ไม่มีหน้า
export const lorePages = (rules, name) => { const l = loreOf(rules); return hasText(l) ? [{ ...l, title: l.title.trim() || name }] : []; };
// เนื้อเรื่องที่ DM เขียนไว้: ตอนละหนึ่งม้วน
export const storyPages = (rules) => (rules?.story?.pages || []).filter((p) => p.title || p.text || p.pics?.length)
  .map((p) => ({ title: p.title || '', sub: p.when || '', blocks: [...(p.pics || []).map((x) => ({ pic: true, img: x.url, text: '' })), { text: p.text || '' }] }));

export function blocksHtml(blocks) {
  return (blocks || []).map((b) => (b.pic ? (isPic(b.img) ? `<figure><img src="${esc(b.img)}" alt="${esc(b.text || '')}">${b.text ? `<figcaption>${esc(b.text)}</figcaption>` : ''}</figure>` : '')
    : b.text?.trim() ? `<p>${esc(b.text)}</p>` : '')).join('');
}

export function unroll(scr, close, done) {
  const pap = scr.querySelector('.pap'), bot = scr.querySelector('.lrod.low'), h = pap.offsetHeight;
  const end = () => { scr.classList.toggle('shut', !!close); done?.(); };
  if (still() || !pap.animate) return end();
  const o = { duration: close ? 900 : 1500, easing: close ? 'cubic-bezier(.5,0,.6,1)' : 'cubic-bezier(.3,.02,.2,1)', fill: 'both' };
  const run = (el, frames) => el.animate(close ? frames.reverse() : frames, o);
  const all = [run(pap, [{ clipPath: 'inset(0 -10px 100% -10px)' }, { clipPath: 'inset(0 -10px 0% -10px)' }]), run(bot, [{ transform: `translateY(${34 - h}px)` }, { transform: 'none' }]),
    run(bot.firstChild, [{ transform: 'scaleY(1.35)', backgroundPosition: '0 0,0 0,0 0' }, { transform: 'none', backgroundPosition: `0 0,0 0,0 ${h}px` }]), run(scr.firstChild.firstChild, [{ backgroundPosition: '0 0,0 0,0 0' }, { backgroundPosition: `0 0,0 0,0 ${-h / 2}px` }])];
  all[0].onfinish = () => { end(); all.forEach((a) => a.cancel()); };
}
// ม้วนเล็กลอยจากที่วางมาอยู่กลางจอ (back = ลอยกลับไปวาง)
function fly(box, scr, from, back, done) {
  if (!from?.isConnected || still() || !scr.animate) return done();
  const r = box.getBoundingClientRect(), k = box.offsetWidth / r.width, f = from.getBoundingClientRect(), mid = scr.offsetWidth / 2;
  const x = (f.left - r.left) * k + f.width * k / 2 - (scr.offsetLeft + mid), y = (f.top - r.top) * k + 17 - (scr.offsetTop + 27);
  const frames = [{ transform: `translate(${x}px,${y}px) scale(${f.width * k / (scr.offsetWidth + 124)})` }, { transform: 'none' }];
  scr.style.transformOrigin = `${mid}px 27px`;
  const a = scr.animate(back ? frames.reverse() : frames, { duration: 520, easing: 'cubic-bezier(.35,0,.2,1)', fill: 'both' });
  a.onfinish = () => { if (!back) a.cancel(); done(); };
}

// เปิดม้วนทับหน้าที่อยู่; ไม่มีอะไรให้อ่าน = ข้ามไปทำ done เลย; คืนฟังก์ชันเก็บทันที (ตอนออกจากหน้า)
export function openRoll(root, pages, { from = null, label = 'คัมภีร์โลก', done = () => {} } = {}) {
  if (!pages.length) { done(); return () => {}; }
  const d = document.createElement('div'), rest = [...root.children], last = document.activeElement;
  let at = 0, busy = true, gone = false;
  d.className = 'lover wait';
  d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true'); d.setAttribute('aria-label', label);
  d.innerHTML = `<div class="lbox"><div class="scr shut">${ROLL}</div><div class="side"><button type="button" class="off">${label === 'คัมภีร์โลก' ? 'ปิดคัมภีร์' : 'ปิดม้วน'}</button>${pages.length > 1 ? '<span class="chap"></span><button type="button" class="nx" data-by="-1">ตอนก่อน</button><button type="button" class="nx" data-by="1">ตอนต่อไป</button>' : ''}</div></div>`;
  const box = d.firstChild, scr = box.firstChild, off = d.querySelector('.off'), into = scr.querySelector('.in');
  const fill = () => {
    const p = pages[at];
    into.innerHTML = `${p.title ? `<h1>${esc(p.title)}</h1>` : ''}${p.sub ? `<p class="sub">${esc(p.sub)}</p>` : ''}${blocksHtml(p.blocks)}`;
    into.scrollTop = 0;
    if (pages.length > 1) {
      d.querySelector('.chap').textContent = `ตอนที่ ${at + 1} / ${pages.length}`;
      d.querySelectorAll('.nx').forEach((b) => { b.disabled = !pages[at + +b.dataset.by]; });
    }
  };
  const kill = () => { if (gone) return; gone = true; rest.forEach((x) => { x.inert = false; }); d.remove(); };
  const ready = () => { if (gone) return; busy = false; d.classList.remove('wait'); off.focus({ preventScroll: true }); };
  const shut = () => {
    if (busy) return;
    busy = true; d.classList.add('wait');
    unroll(scr, true, () => fly(box, scr, from, true, () => { if (gone) return; kill(); if (last?.isConnected) last.focus({ preventScroll: true }); done(); }));
  };
  const turn = (by) => { if (busy || !pages[at + by]) return; busy = true; d.classList.add('wait'); unroll(scr, true, () => { if (gone) return; at += by; fill(); unroll(scr, false, ready); }); };
  d.addEventListener('click', (e) => { e.stopPropagation(); const n = e.target.closest('.nx'); if (n) turn(+n.dataset.by); else if (e.target === d || e.target === box || e.target === off) shut(); });
  d.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.stopPropagation(); shut(); } });
  fill();
  root.append(d);
  rest.forEach((x) => { x.inert = true; });
  fly(box, scr, from, false, () => unroll(scr, false, ready));
  return kill;
}
