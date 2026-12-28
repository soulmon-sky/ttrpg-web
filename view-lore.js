// คัมภีร์โลก (หน้า 11.2): DM เขียนลงบนม้วนจริง ผู้เล่นได้อ่านก่อนเข้าเล่ม เก็บที่ rooms.rules.lore
import * as api from './api.js';
import { esc, page } from './ui.js';
import { ROLL, loreOf, lorePages, openRoll, unroll } from './scroll.js';
import { blockEditor } from './blocks.js';
import { autosave } from './autosave.js';
import { dress, worldBook } from './cover.js';
import { busy, toast } from './ui.js';

export async function render({ ctx, alive, go, id }) {
  const room = await api.getRoom(id);
  if (!alive()) return;
  const root = page('writer'), rules = room.rules || {};
  dress(root, rules.theme, worldBook({ ...room, book: rules.book, theme: rules.theme }));
  const lore = structuredClone(loreOf(rules)), wrap = root.querySelector('.wrap');
  if (!lore.blocks.length) lore.blocks.push({ text: '' });
  wrap.innerHTML = `<div class="lbox"><div class="wl"><a class="ln" data-back href="#/room/${id}">← ห้อง DM</a><h1>คัมภีร์โลก</h1><div class="gold">${esc(room.name)}</div><p>เล่าว่าโลกนี้เป็นยังไง ผู้เล่นกดสมุดเมื่อไร ม้วนนี้จะคลี่ให้อ่านก่อนเข้าเล่ม ถ้าเว้นว่าง ผู้เล่นจะไม่เห็นม้วน</p></div>
    <div class="scr shut">${ROLL}</div>
    <div class="side"><button type="button" class="ln" data-addtext>+ เพิ่มข้อความ</button><button type="button" class="ln" data-addpic>+ เพิ่มรูป</button><button type="button" class="off" data-peek>ดูแบบผู้เล่น</button><div role="status" class="gold"></div></div></div>`;
  const $ = (s) => wrap.querySelector(s);
  const keep = autosave(id, () => ({ lore }), $('[role=status]'));
  let stop = null;
  root.cleanup = () => { stop?.(); keep.flush(); };
  keep.guard($('[data-back]'), go);
  $('.in').innerHTML = `<input type="text" class="ti" maxlength="60" value="${esc(lore.title)}" placeholder="${esc(room.name)}" aria-label="ชื่อหัวคัมภีร์"><div class="blks"></div>`;
  $('.ti').addEventListener('input', (e) => { lore.title = e.target.value; keep.touch(); });
  const ed = blockEditor($('.blks'), lore.blocks, ctx.user.id, keep.touch);
  $('[data-addtext]').addEventListener('click', ed.addText);
  $('[data-addpic]').addEventListener('click', (e) => busy(e.target, ed.addPic));
  $('[data-peek]').addEventListener('click', () => { const p = lorePages({ lore }, room.name); if (!p.length) return toast('ยังไม่ได้เขียนอะไร ผู้เล่นจะไม่เห็นคัมภีร์'); stop = openRoll(root, p); });
  unroll($('.scr'));
}
