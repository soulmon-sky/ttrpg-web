import * as api from './api.js';
import { esc, busy, toast, iconImg } from './ui.js';
import { fieldRows } from './fields.js';

// หน้าตัวละครแบบหนังสือเปิด: ซ้าย = รูป ขวา = ชื่อและรายละเอียด
export async function render({ el, ctx, alive, go, id }) {
  const ch = await api.getCharacter(id);
  const role = await api.myRole(ch.room_id, ctx.user.id);
  const [cats, ents] = await Promise.all([api.categories(ch.room_id), api.entries(ch.room_id)]);
  if (!alive()) return;
  const dm = role === 'dm';
  const mine = ch.owner_id === ctx.user.id;
  const byId = new Map(ents.map((e) => [e.id, e]));
  const pickCats = cats.filter((c) => c.is_character_pick);

  const blocks = pickCats.map((c) => {
    const e = byId.get(ch.picks?.[c.id]);
    if (!e) return '';
    return `<section class="pick"><span class="lab">${esc(c.name)}</span><h3>${esc(e.name)}</h3>
      ${e.description ? `<p>${esc(e.description).replace(/\n/g, '<br>')}</p>` : ''}${fieldRows(c, e, byId)}</section>`;
  }).join('');

  el.innerHTML = `
    <p class="tag noprint"><a href="#/room/${esc(ch.room_id)}">← กลับห้อง</a></p>
    <article class="spread">
      <div class="leaf left">${iconImg(ch.icon_url, 'big')}
        ${!ch.visible ? '<span class="stamp red">ลับ</span>' : ''}</div>
      <div class="gutter" aria-hidden="true"></div>
      <div class="leaf right">
        <p class="lab">${ch.is_npc ? 'NPC' : 'ผู้เล่น: ' + esc(ch.profiles?.display_name || '')}</p>
        <h1>${esc(ch.name)}</h1>
        ${blocks}
        ${ch.bio ? `<section class="pick"><span class="lab">เรื่องราว</span><p>${esc(ch.bio).replace(/\n/g, '<br>')}</p></section>` : ''}
      </div>
    </article>
    <div class="actions noprint">
      ${mine || dm ? `<a class="btn" href="#/char/${esc(id)}/edit">แก้ไข</a>` : ''}
      <button class="btn ghost" id="pdf">บันทึกเป็น PDF 1 หน้า</button>
      ${dm ? `<button class="btn ghost" id="vis">${ch.visible ? 'ซ่อนจากผู้เล่น' : 'เปิดให้ผู้เล่นเห็น'}</button>` : ''}
      ${mine || dm ? '<button class="btn danger" id="del">ลบตัวละคร</button>' : ''}
    </div>
    <p class="muted small noprint">กด "บันทึกเป็น PDF" แล้วเลือกเครื่องพิมพ์ "Save as PDF / บันทึกเป็น PDF" ในหน้าต่างที่เด้งขึ้นมา</p>`;

  el.querySelector('#pdf').addEventListener('click', () => window.print());
  el.querySelector('#vis')?.addEventListener('click', (e) => busy(e.currentTarget, async () => {
    await api.updateCharacter(id, { visible: !ch.visible });
    dispatchEvent(new Event('hashchange')); // วาดหน้านี้ใหม่
  }));
  el.querySelector('#del')?.addEventListener('click', (e) => busy(e.currentTarget, async () => {
    if (!confirm(`ลบ "${ch.name}" ถาวร?`)) return;
    await api.deleteCharacter(id);
    toast('ลบแล้ว'); go('#/room/' + ch.room_id);
  }));
}
