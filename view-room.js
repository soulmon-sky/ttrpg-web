import * as api from './api.js';
import { esc, busy, toast, iconImg } from './ui.js';
import { formatInvite } from './logic.js';

const RIBBON = ['', 'green', 'blue'];

export async function render({ el, ctx, alive, id: roomId }) {
  const [room, role] = await Promise.all([api.getRoom(roomId), api.myRole(roomId, ctx.user.id)]);
  if (!role) throw new Error('คุณไม่ได้อยู่ในห้องนี้');
  const [chars, cats] = await Promise.all([api.characters(roomId), api.categories(roomId)]);
  if (!alive()) return;
  const dm = role === 'dm';
  const pcs = chars.filter((c) => !c.is_npc);
  const npcs = chars.filter((c) => c.is_npc);
  const card = (c, i) => `
    <a class="tcard" href="#/char/${esc(c.id)}" style="--r:${[-2, 1.5, -1, 2.5][i % 4]}deg">
      ${iconImg(c.icon_url)}
      ${!c.visible ? '<span class="stamp red">ลับ</span>' : ''}
      <span class="plate ${RIBBON[i % 3]}">${esc(c.name)}</span>
      <small>${c.is_npc ? 'NPC' : esc(c.profiles?.display_name || '')}</small>
    </a>`;

  el.innerHTML = `
    <div class="head">
      <div>
        <p class="tag"><a href="#/">← ห้องทั้งหมด</a></p>
        <h1>${esc(room.name)}</h1>
      </div>
      <div class="invite" title="ส่งรหัสนี้ให้เพื่อนเพื่อเข้าห้อง">
        <span class="muted small">รหัสเชิญ</span>
        <button class="btn small ghost" id="cp">${esc(formatInvite(room.invite_code))} 📋</button>
      </div>
    </div>
    <div class="actions">
      <a class="btn" href="#/room/${esc(roomId)}/new">+ สร้างตัวละครของฉัน</a>
      ${dm ? `<a class="btn ghost" href="#/room/${esc(roomId)}/npc">+ เพิ่ม NPC</a>` : ''}
      <a class="btn ghost" href="#/room/${esc(roomId)}/data">${dm ? '+ ข้อมูลเกม (เผ่า คลาส ...)' : 'ดูข้อมูลเกม'}</a>
      ${dm ? '<button class="btn ghost" id="bk">⬇ สำรองข้อมูลห้อง</button>' : ''}
    </div>
    ${dm && !cats.some((c) => c.is_character_pick) ? '<p class="notice small">ยังไม่มีหมวดสำหรับเลือกตอนสร้างตัวละคร — เข้า "ข้อมูลเกม" แล้วกด + เพิ่มเผ่า/คลาส</p>' : ''}
    <h2 class="sect">ปาร์ตี้</h2>
    <div class="cards">${pcs.map(card).join('') || '<p class="muted">ยังไม่มีตัวละคร</p>'}
      <a class="tcard add" href="#/room/${esc(roomId)}/new"><span>+</span><small>เพิ่มตัวละคร</small></a>
    </div>
    ${npcs.length ? `<h2 class="sect">NPC</h2><div class="cards">${npcs.map(card).join('')}</div>` : ''}`;

  el.querySelector('#cp').addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(room.invite_code); toast('คัดลอกรหัสแล้ว'); }
    catch { toast('คัดลอกไม่ได้ — จดรหัสนี้: ' + room.invite_code, true); }
  });
  el.querySelector('#bk')?.addEventListener('click', (e) => busy(e.currentTarget, async () => {
    const [c, en, ch] = await Promise.all([api.categories(roomId), api.entries(roomId), api.characters(roomId)]);
    const json = JSON.stringify({ exported_at: new Date().toISOString(), room, categories: c, entries: en, characters: ch }, null, 2);
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
    a.download = `สำรอง-${room.name}-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    toast('ดาวน์โหลดไฟล์สำรองแล้ว');
  }));
}
