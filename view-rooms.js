import * as api from './api.js';
import { esc, busy, toast } from './ui.js';
import { formatInvite } from './logic.js';

export async function render({ el, ctx, alive, go }) {
  const rows = await api.myRooms(ctx.user.id);
  if (!alive()) return;
  const list = rows.filter((r) => r.rooms);
  el.innerHTML = `
    <h1>ห้องของฉัน</h1>
    <div class="grid">
      ${list.map((r) => `
        <a class="card room" href="#/room/${esc(r.rooms.id)}">
          <span class="seal ${r.role === 'dm' ? '' : 'player'}">${r.role === 'dm' ? 'DM' : 'ผู้เล่น'}</span>
          <h2>${esc(r.rooms.name)}</h2>
          <p class="tag">รหัสเชิญ ${esc(formatInvite(r.rooms.invite_code))}</p>
        </a>`).join('') || '<p class="muted">ยังไม่มีห้อง — ใส่รหัสเชิญจาก DM ด้านล่าง</p>'}
    </div>
    <div class="two">
      ${ctx.profile?.can_dm ? `<form class="card form" id="mk">
        <h2>สร้างห้องใหม่ (เป็น DM)</h2>
        <label>ชื่อห้อง / ชื่อแคมเปญ<input name="n" maxlength="60" required></label>
        <button class="btn" type="submit">สร้างห้อง</button>
      </form>` : ''}
      <form class="card form" id="jn">
        <h2>เข้าห้องด้วยรหัสเชิญ</h2>
        <label>รหัสเชิญ (8 ตัว)<input name="c" maxlength="12" required autocomplete="off"></label>
        <button class="btn" type="submit">เข้าห้อง</button>
      </form>
    </div>`;
  el.querySelector('#mk')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const n = new FormData(e.target).get('n').toString().trim();
    busy(e.target.querySelector('button'), async () => { go('#/room/' + (await api.createRoom(n))); });
  });
  el.querySelector('#jn').addEventListener('submit', (e) => {
    e.preventDefault();
    const c = new FormData(e.target).get('c').toString();
    busy(e.target.querySelector('button'), async () => { go('#/room/' + (await api.joinRoom(c))); toast('เข้าห้องแล้ว'); });
  });
}
