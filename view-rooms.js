// หน้าโลกของฉัน (สมุดบนโต๊ะไม้ ตามแบบร่าง)
import * as api from './api.js';
import { SITE_NAME } from './config.js';
import { FIREFLIES, LOGO } from './deco.js';
import { busy, esc, fullScreen, toast } from './ui.js';
import { formatInvite } from './logic.js';

const COVERS = ['red', 'navy', 'green', 'brown', 'purple', 'black'];
let asPlayer = false; // DM กดสลับดูแบบผู้เล่นได้

export async function render({ el, ctx, alive, go }) {
  el.innerHTML = '';
  const root = fullScreen('login desk', `${FIREFLIES}<div class="shade" aria-hidden="true"></div><div class="wrap"></div>`);
  const rows = (await api.myRooms(ctx.user.id)).filter((r) => r.rooms);
  if (!alive()) return;
  const wrap = root.querySelector('.wrap');
  const canDm = !!ctx.profile?.can_dm;

  const draw = () => {
    const dm = canDm && !asPlayer;
    const list = rows.filter((r) => (r.role === 'dm') === dm);
    wrap.innerHTML = `
      <header>${LOGO}<span>${esc(SITE_NAME)}</span></header>
      <div class="who"><span>${dm ? 'DM: ' : ''}${esc(ctx.profile?.display_name || '')}</span><button type="button" class="ghost" data-out>ออกจากระบบ</button></div>
      <h1>${dm ? 'โลกของฉัน <small>(ฉันเป็น DM)</small>' : 'ห้องของฉัน <small>(ผู้เล่น)</small>'}</h1>
      <div class="books">
        ${list.map((r, i) => `
          <a class="bk ${dm ? 'world' : ''}" href="#/room/${esc(r.rooms.id)}" style="--tilt:${i % 2 ? 1 : -1.4}deg;background-image:url(img/${dm ? 'world-white' : 'plain-' + COVERS[i % COVERS.length]}.webp)">
            <b>${esc(r.rooms.name)}</b>
            ${dm ? `<span>ผู้เล่น ${(r.rooms.room_members || []).filter((m) => m.role === 'player').length} คน</span>` : ''}
            <span class="code">รหัส: ${esc(formatInvite(r.rooms.invite_code))}</span>
          </a>`).join('')}
        <form class="bk add">
          <button type="button" class="open"><i>+</i><b>${dm ? 'สร้างโลกใหม่' : 'เข้าห้อง DM'}</b>
            <span>${dm ? 'ตั้งชื่อโลก แล้วจะได้รหัสเชิญ เอาไปให้ผู้เล่นใส่' : 'ใส่รหัสเชิญจาก DM'}</span></button>
          <div class="fill" hidden>
            <label>${dm ? 'ชื่อโลก' : 'รหัสเชิญ (8 ตัว)'}<input name="v" maxlength="${dm ? 60 : 12}" required autocomplete="off"></label>
            <button type="submit" class="ghost">${dm ? 'สร้างโลก' : 'เข้าห้อง'}</button>
          </div>
        </form>
      </div>
      ${canDm ? `<button type="button" class="ghost switch">${dm ? 'ดูแบบผู้เล่น' : 'กลับไปโลกของฉัน (DM)'}</button>` : ''}`;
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
