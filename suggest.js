// ผู้เล่นส่งข้อความ/เสนอข้อมูลให้ DM (ม้วนคัมภีร์) และกล่องข้อความของ DM
import * as api from './api.js';
import { busy, esc, toast } from './ui.js';

const STATUS = { pending: 'รอ DM', approved: 'DM รับแล้ว', rejected: 'DM ไม่รับ' };
export const MESSAGE = 'message'; // ข้อความเฉยๆ ไม่ผูกหมวด
const catName = (cats, x) => cats.find((c) => c.id === x)?.name || 'ข้อความถึง DM';
export const allowed = (rules, cats) => [{ id: MESSAGE, name: 'ข้อความถึง DM' }, ...cats].filter((c) => !(rules.suggestOff || []).includes(c.id));
export const isOpen = (rules, cats) => rules.suggest !== 'off' && allowed(rules, cats).length > 0;

export async function openScroll(root, { roomId, cats, userId }) {
  // อ่านใหม่ทุกครั้ง เผื่อ DM เพิ่งเปิด/ปิด
  const [room, mine] = await Promise.all([api.getRoom(roomId), api.proposals(roomId)]);
  const rules = room.rules || {};
  root.querySelector('.scrollbox')?.remove();
  const box = document.createElement('div');
  box.className = 'scrollbox';
  box.innerHTML = `<div class="scroll" role="dialog" aria-label="ส่งให้ DM">
    <div class="head"><h2>ส่งให้ DM</h2><button type="button" data-close>ปิด</button></div>
    ${isOpen(rules, cats) ? `<form>
      <label>เรื่อง<select name="cat">${allowed(rules, cats).map((c) => `<option value="${c.id}">${c.id === MESSAGE ? '' : 'เสนอ: '}${esc(c.name)}</option>`).join('')}</select></label>
      <label>หัวข้อ / ชื่อที่เสนอ<input name="name" maxlength="80" required></label>
      <label>รายละเอียด<textarea name="detail" maxlength="2000" rows="4"></textarea></label>
      <button type="submit" class="go">ส่งให้ DM</button></form>` : '<p><b>ตอนนี้ DM ปิดรับอยู่</b></p>'}
    ${mine.filter((m) => m.user_id === userId).map((m) => `<div class="opt"><div><b>${esc(m.name)}</b><small>${esc(catName(cats, m.category_id))}</small></div><small>${STATUS[m.status]}</small></div>`).join('')}
  </div>`;
  root.appendChild(box);
  box.querySelector('[data-close]').addEventListener('click', () => box.remove());
  box.querySelector('form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const f = new FormData(e.target);
    const name = String(f.get('name')).trim();
    if (!name) return;
    busy(e.target.querySelector('[type=submit]'), async () => {
      const cat = f.get('cat');
      await api.addProposal({ room_id: roomId, user_id: userId, category_id: cat === MESSAGE ? null : cat, name, detail: String(f.get('detail')).trim() });
      toast('ส่งให้ DM แล้ว');
      await openScroll(root, { roomId, cats, userId });
    });
  });
}

export function dmInbox({ rules, cats, asks }) {
  const open = rules.suggest !== 'off';
  const off = rules.suggestOff || [];
  const waiting = asks.filter((a) => a.status === 'pending');
  return `<div class="list">
    <button type="button" class="vis ${open ? 'yes' : ''}" data-toggle>${open ? '● เปิดรับจากผู้เล่นอยู่ (กดเพื่อปิด)' : '○ ปิดรับอยู่ ผู้เล่นส่งไม่ได้ (กดเพื่อเปิด)'}</button>
    ${open ? `<div class="allow"><span>ให้ส่งเรื่องไหนได้:</span>${[{ id: MESSAGE, name: 'ข้อความถึง DM' }, ...cats].map((c) => `<label><input type="checkbox" data-allow="${c.id}" ${off.includes(c.id) ? '' : 'checked'}> ${esc(c.name)}</label>`).join('')}</div>` : ''}
    ${waiting.map((a) => `<div class="ask" data-ask="${a.id}">
      <small>จาก ${esc(a.profiles?.display_name || '')} · ${esc(catName(cats, a.category_id))}</small>
      <input data-n maxlength="80" value="${esc(a.name)}" aria-label="ชื่อ">
      <textarea data-t maxlength="2000" rows="3" aria-label="รายละเอียด">${esc(a.detail)}</textarea>
      <div class="line">เพิ่มเข้าหมวด <select data-c aria-label="หมวด">${cats.map((c) => `<option value="${c.id}" ${c.id === a.category_id ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select></div>
      <div class="line"><button type="button" data-ok="all">อนุมัติ: ทุกคนเห็น</button><button type="button" data-ok="one">อนุมัติ: เฉพาะคนเสนอ</button>
        <button type="button" data-ok="read">รับทราบ (ไม่เพิ่ม)</button><button type="button" class="danger" data-ok="no">ไม่รับ</button></div></div>`).join('') || '<p class="muted">ยังไม่มีข้อความใหม่</p>'}
  </div>`;
}

export function bindInbox({ wrap, roomId, rules, cats, entries, asks, save, draw }) {
  wrap.querySelector('[data-toggle]')?.addEventListener('click', (e) => busy(e.target, async () => {
    rules.suggest = rules.suggest === 'off' ? 'on' : 'off';
    await save(); draw();
  }));
  wrap.querySelectorAll('[data-allow]').forEach((n) => n.addEventListener('change', () => busy(n, async () => {
    const off = new Set(rules.suggestOff || []);
    off[n.checked ? 'delete' : 'add'](n.dataset.allow);
    rules.suggestOff = [...off];
    await save(); draw();
  })));
  wrap.querySelectorAll('[data-ok]').forEach((b) => b.addEventListener('click', () => busy(b, async () => {
    const card = b.closest('[data-ask]');
    const a = asks.find((x) => x.id === card.dataset.ask);
    const how = b.dataset.ok;
    if (how === 'all' || how === 'one') {
      const name = card.querySelector('[data-n]').value.trim();
      if (!name) return toast('ใส่ชื่อก่อน', true);
      const category_id = card.querySelector('[data-c]').value;
      const made = await api.addEntry({ room_id: roomId, category_id, name, description: card.querySelector('[data-t]').value.trim(), data: how === 'one' ? { onlyUser: a.user_id } : {}, visible: true, sort: entries.length + 1 });
      entries.push(made);
    }
    const status = how === 'no' ? 'rejected' : 'approved';
    await api.updateProposal(a.id, { status });
    a.status = status;
    draw();
    toast(how === 'no' ? 'ไม่รับแล้ว' : how === 'read' ? 'รับทราบแล้ว' : 'เพิ่มเข้าข้อมูลแล้ว');
  })));
}
