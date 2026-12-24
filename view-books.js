// สมุดผู้เล่น (DM): สมุดตัวละครวางเป็นวง ลากเพื่อหมุน กดเล่มหน้าสุดเพื่อเปิดอ่าน
import * as api from './api.js';
import { esc, page } from './ui.js';
import { openBook } from './fx.js';
import { coverKey, coverSrc, paintCovers } from './cover.js';

export async function render({ alive, id }) {
  const root = page('worlds ringpage');
  const [room, chars] = await Promise.all([api.getRoom(id), api.characters(id)]);
  if (!alive()) return;
  const list = chars.filter((c) => !c.is_npc);
  const wrap = root.querySelector('.wrap');
  wrap.innerHTML = `
    <a class="ghost" href="#/room/${id}">← กลับห้อง DM</a>
    <h1>สมุดผู้เล่น <small>(${esc(room.name)})</small></h1>
    ${list.length ? `<div class="bring">${list.map((c) => {
      const cover = c.picks?.cover;
      return `<a class="bk" draggable="false" href="#/room/${id}/sheet?c=${c.id}" data-tint="${coverKey(cover?.c)}" style="background-image:url(${coverSrc(cover?.c)})">
        ${cover?.art ? `<img class="art" draggable="false" src="${esc(cover.art)}" alt="">` : ''}
        <b>${esc(c.name)}</b><span>${esc(c.profiles?.display_name || '')}</span></a>`;
    }).join('')}</div>
    <div class="turns"><button type="button" class="ghost" data-turn="1" aria-label="หมุนไปเล่มก่อนหน้า">◀</button><span>ลากเพื่อหมุน · กดเล่มหน้าสุดเพื่อเปิด</span><button type="button" class="ghost" data-turn="-1" aria-label="หมุนไปเล่มถัดไป">▶</button></div>`
    : '<p class="foot">ยังไม่มีผู้เล่นคนไหนสร้างตัวละคร</p>'}`;
  if (!list.length) return;
  paintCovers(wrap);

  const ring = wrap.querySelector('.bring');
  const books = [...ring.children];
  const step = 360 / books.length;
  let rot = 0;
  const place = () => books.forEach((el, i) => {
    const a = ((i * step + rot) * Math.PI) / 180;
    const depth = (Math.cos(a) + 1) / 2;
    el.style.left = `calc(50% - 135px + ${Math.sin(a)} * min(420px, 36vw))`;
    el.style.top = `${Math.round(depth * 60)}px`;
    el.style.transform = `scale(${0.6 + 0.4 * depth})`;
    el.style.zIndex = Math.round(depth * 20);
    el.style.filter = `brightness(${0.55 + 0.45 * depth})`;
    el.dataset.front = depth > 0.999 ? '1' : '';
  });
  const snap = () => { rot = Math.round(rot / step) * step; place(); };

  let x = null, moved = 0;
  const move = (e) => {
    const dx = e.clientX - x;
    x = e.clientX;
    moved += Math.abs(dx);
    if (moved > 6) { ring.classList.add('drag'); rot += dx * 0.3; place(); }
  };
  const up = () => {
    removeEventListener('pointermove', move);
    removeEventListener('pointerup', up);
    removeEventListener('pointercancel', up);
    ring.classList.remove('drag');
    snap();
  };
  ring.addEventListener('pointerdown', (e) => {
    x = e.clientX; moved = 0;
    addEventListener('pointermove', move);
    addEventListener('pointerup', up);
    addEventListener('pointercancel', up);
  });
  root.cleanup = up;
  books.forEach((el, i) => el.addEventListener('click', (e) => {
    if (moved > 6) { e.preventDefault(); moved = 0; return; }
    if (!el.dataset.front) { e.preventDefault(); rot = -i * step; place(); return; }
    openBook(e, root, (href) => { location.hash = href; });
  }));
  wrap.querySelectorAll('[data-turn]').forEach((b) => b.addEventListener('click', () => { rot += Number(b.dataset.turn) * step; snap(); }));
  place();
}
