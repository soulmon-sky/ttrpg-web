// ผู้เล่นส่งข้อความ/เสนอข้อมูลให้ DM (ม้วนคัมภีร์) และกล่องข้อความของ DM
import * as api from './api.js';
import { busy, esc, toast } from './ui.js';
import { coins } from './logic.js';

const STATUS = { pending: 'รอ DM', approved: 'DM รับแล้ว', rejected: 'DM ไม่รับ' };
export const MESSAGE = 'message'; // ข้อความเฉยๆ ไม่ผูกหมวด
const catName = (cats, x) => cats.find((c) => c.id === x)?.name || 'ข้อความถึง DM';
export const allowed = (rules, cats) => [{ id: MESSAGE, name: 'ข้อความถึง DM' }, ...cats].filter((c) => !(rules.suggestOff || []).includes(c.id));
export const isOpen = (rules, cats) => rules.suggest !== 'off' && allowed(rules, cats).length > 0;

export async function openScroll(root, { roomId, cats, userId, onSent }) {
  // อ่านใหม่ทุกครั้ง เผื่อ DM เพิ่งเปิด/ปิด
  const [room, mine] = await Promise.all([api.getRoom(roomId), api.proposals(roomId)]);
  const rules = room.rules || {};
  root.querySelector('.scrollbox')?.remove();
  const box = document.createElement('div');
  box.className = 'scrollbox';
  const open = isOpen(rules, cats);
  box.innerHTML = `<div class="scroll" role="dialog" aria-label="คัมภีร์เสนอ DM"><div class="rod" aria-hidden="true"></div>
    <form class="sheetin">
      <div class="shead"><div><small>NEW ENTRY</small><h2>เสนอข้อมูลใหม่</h2></div><button type="button" data-close>ยกเลิก</button>${open ? '<button type="submit" class="go">ส่งให้ DM</button>' : ''}</div>
      ${open ? `<label><b>หมวด</b><select name="cat">${allowed(rules, cats).map((c) => `<option value="${c.id}">${esc(c.name)}</option>`).join('')}</select></label>
      <label><b>ชื่อข้อมูล</b><input name="name" maxlength="80" required placeholder="ชื่อที่อยากเสนอ"></label>
      <label><b>คำอธิบาย</b><textarea name="detail" maxlength="2000" rows="4" placeholder="อธิบายเพิ่ม"></textarea></label>` : '<p><b>ตอนนี้ DM ปิดรับอยู่</b></p>'}
      ${mine.filter((m) => m.user_id === userId).slice(0, 3).map((m) => `<div class="sent"><span>${esc(m.name)} <small>${esc(catName(cats, m.category_id))}</small></span><small>${STATUS[m.status] || STATUS.pending}</small></div>`).join('')}
    </form><div class="rod" aria-hidden="true"></div></div>`;
  root.appendChild(box);
  box.querySelector('[data-close]').addEventListener('click', () => box.remove());
  box.querySelector('form').addEventListener('submit', (e) => {
    e.preventDefault();
    const f = new FormData(e.target);
    const name = String(f.get('name') || '').trim();
    if (!name) return;
    busy(e.target.querySelector('[type=submit]'), async () => {
      const cat = f.get('cat');
      await api.addProposal({ room_id: roomId, user_id: userId, category_id: cat === MESSAGE ? null : cat, name, detail: String(f.get('detail')).trim() });
      box.querySelector('.scroll').classList.add('roll'); // ม้วนเก็บแล้วบินไปที่แท็บ
      setTimeout(() => { box.remove(); onSent?.(); }, 1300);
    });
  });
}

export function dmInbox({ rules, cats, asks, chars = [] }) {
  const open = rules.suggest !== 'off';
  const off = rules.suggestOff || [];
  const waiting = asks.filter((a) => a.status === 'pending');
  const orders = chars.flatMap((c) => (c.picks.orders || []).map((o) => `<div class="ask">
      <small>${esc(c.name)} ขอซื้อ · มีเงิน ${coins(c.picks.money || 0)}</small><b>${esc(o.name)} ราคา ${coins(o.price)}</b>
      <div class="line"><button type="button" data-order="${esc(o.oid)}" data-char="${c.id}" data-yes="1">อนุมัติ</button><button type="button" class="danger" data-order="${esc(o.oid)}" data-char="${c.id}">ไม่อนุมัติ</button></div></div>`)).join('');
  return `<div class="list">
    <button type="button" class="vis ${open ? 'yes' : ''}" data-toggle>${open ? '● เปิดรับจากผู้เล่นอยู่ (กดเพื่อปิด)' : '○ ปิดรับอยู่ ผู้เล่นส่งไม่ได้ (กดเพื่อเปิด)'}</button>
    ${open ? `<div class="allow"><span>ให้ส่งเรื่องไหนได้:</span>${[{ id: MESSAGE, name: 'ข้อความถึง DM' }, ...cats].map((c) => `<label><input type="checkbox" data-allow="${c.id}" ${off.includes(c.id) ? '' : 'checked'}> ${esc(c.name)}</label>`).join('')}</div>` : ''}
    ${orders}
    ${waiting.map((a) => `<div class="ask" data-ask="${a.id}">
      <small>จาก ${esc(a.profiles?.display_name || '')} · ${esc(catName(cats, a.category_id))}</small>
      <input data-n maxlength="80" value="${esc(a.name)}" aria-label="ชื่อ">
      <textarea data-t maxlength="2000" rows="3" aria-label="รายละเอียด">${esc(a.detail)}</textarea>
      <div class="line">เพิ่มเข้าหมวด <select data-c aria-label="หมวด">${cats.map((c) => `<option value="${c.id}" ${c.id === a.category_id ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select></div>
      <div class="line"><button type="button" data-ok="all">อนุมัติ: ทุกคนเห็น</button><button type="button" data-ok="one">อนุมัติ: เฉพาะคนเสนอ</button>
        <button type="button" data-ok="read">รับทราบ (ไม่เพิ่ม)</button><button type="button" class="danger" data-ok="no">ไม่รับ</button></div></div>`).join('') || (orders ? '' : '<p class="muted">ยังไม่มีข้อความใหม่</p>')}
  </div>`;
}

export function bindInbox({ wrap, roomId, rules, cats, entries, asks, chars = [], save, draw }) {
  wrap.querySelectorAll('[data-order]').forEach((b) => b.addEventListener('click', () => busy(b, async () => {
    try {
      await api.rpc('dm_order', { cid: b.dataset.char, order_id: b.dataset.order, approve: !!b.dataset.yes });
      toast(b.dataset.yes ? 'อนุมัติแล้ว' : 'ไม่อนุมัติแล้ว');
    } finally {
      chars.splice(0, chars.length, ...(await api.characters(roomId)));
      draw();
    }
  })));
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
