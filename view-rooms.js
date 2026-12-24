import { coverKey, coverSrc, paintCovers } from './cover.js';
// หน้าโลกของฉัน (สมุดบนโต๊ะไม้ ตามแบบร่าง)
import * as api from './api.js';
import { SITE_NAME } from './config.js';
import { LOGO } from './deco.js';
import { busy, esc, page, toast } from './ui.js';
import { formatInvite } from './logic.js';
import { openBook } from './fx.js';
import { startPet } from './pet.js';

let asPlayer = false; // DM กดสลับดูแบบผู้เล่นได้

export async function render({ ctx, alive, go }) {
  const root = page('worlds');
  const [all, mine] = await Promise.all([api.myRooms(ctx.user.id), api.myCovers(ctx.user.id)]);
  const rows = all.filter((r) => r.rooms);
  if (!alive()) return;
  const wrap = root.querySelector('.wrap');
  const canDm = !!ctx.profile?.can_dm;

  let stopPet = null;
  root.cleanup = () => stopPet?.();

  const draw = () => {
    const dm = canDm && !asPlayer;
    const list = rows.filter((r) => (r.role === 'dm') === dm);
    wrap.innerHTML = `
      <header>${LOGO}<span>${esc(SITE_NAME)}</span></header>
      <div class="who"><span>${dm ? 'DM: ' : ''}${esc(ctx.profile?.display_name || '')}</span><button type="button" class="ghost" data-out>ออกจากระบบ</button></div>
      <h1>${dm ? 'โลกของฉัน <small>(ฉันเป็น DM)</small>' : 'ห้องของฉัน <small>(ผู้เล่น)</small>'}</h1>
      <div class="books">
        ${list.map((r, i) => {
          // ปกของผู้เล่น = สีกับรูปที่แต่งไว้ในสมุดตัวละครของห้องนั้น
          const cover = dm ? null : mine.find((c) => c.room_id === r.rooms.id)?.cover;
          const color = coverKey(cover?.c);
          return `
          <a class="bk ${dm ? 'world' : ''}" href="#/room/${esc(r.rooms.id)}" ${dm ? '' : `data-tint="${color}"`} style="--tilt:${i % 2 ? 1 : -1.4}deg;background-image:url(${dm ? 'img/world-white.webp' : coverSrc(color)})">
            ${cover?.art ? `<img class="art" src="${esc(cover.art)}" alt="">` : ''}
            <b>${esc(r.rooms.name)}</b>
            ${dm ? `<span>ผู้เล่น ${(r.rooms.room_members || []).filter((m) => m.role === 'player').length} คน</span>` : ''}
            <span class="code">รหัส: ${esc(formatInvite(r.rooms.invite_code))}</span>
          </a>`;
        }).join('')}
        <form class="bk add">
          <button type="button" class="open"><i>+</i><b>${dm ? 'สร้างโลกใหม่' : 'เข้าห้อง DM'}</b>
            <span>${dm ? 'ตั้งชื่อโลก แล้วจะได้รหัสเชิญ เอาไปให้ผู้เล่นใส่' : 'ใส่รหัสเชิญจาก DM'}</span></button>
          <div class="fill" hidden>
            <label>${dm ? 'ชื่อโลก' : 'รหัสเชิญ (8 ตัว)'}<input name="v" maxlength="${dm ? 60 : 12}" required autocomplete="off"></label>
            <button type="submit" class="ghost">${dm ? 'สร้างโลก' : 'เข้าห้อง'}</button>
          </div>
        </form>
      </div>
      ${dm ? '<p class="foot">โลก = ห้องของ DM แต่ละคน ผู้เล่นเข้าด้วยรหัสเชิญ</p>' : ''}
      ${canDm ? `<button type="button" class="ghost switch">${dm ? 'ดูแบบผู้เล่น (ตัวละครของฉัน)' : 'กลับไปโลกของฉัน (DM)'}</button>` : ''}`;
    paintCovers(wrap);
    stopPet?.();
    stopPet = dm ? null : startPet(root, !list.length);
    root.classList.toggle('haspet', !dm);
    wrap.querySelectorAll('a.bk').forEach((a) => a.addEventListener('click', (e) => openBook(e, root, (href) => { location.hash = href; })));
    wrap.querySelector('[data-out]').addEventListener('click', async () => { await api.signOut(); go('#/login'); });
    wrap.querySelector('.switch')?.addEventListener('click', () => { asPlayer = !asPlayer; draw(); });
    const form = wrap.querySelector('form');
    form.querySelector('.open').addEventListener('click', (e) => {
      e.currentTarget.hidden = true;
      form.querySelector('.fill').hidden = false;
      form.querySelector('input').focus();
    });
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const v = String(new FormData(form).get('v')).trim();
      if (!v) return;
      busy(form.querySelector('[type=submit]'), async () => {
        go('#/room/' + (dm ? await api.createRoom(v) : await api.joinRoom(v)));
        if (!dm) toast('เข้าห้องแล้ว');
      });
    });
  };
  draw();
}
