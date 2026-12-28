// โลกของฉัน (DM) / ตัวละครของฉัน (ผู้เล่น): หนังสือ 3 มิติเรียงเป็นวง ลากหมุนเลือก กดเพื่อเปิด
import * as api from './api.js';
import { busy, esc, isSmall, page, toast } from './ui.js';
import { formatInvite } from './logic.js';
import { THEMES, themeOf, toBook, worldBook } from './cover.js';
import { editCover } from './cover-edit.js';
import { bindRope, landing, mountBooks, rope } from './shelf.js';
import { lorePages, openRoll } from './scroll.js';
import { startPet } from './pet.js';
import { demoOf, demoStore } from './demo.js';

let asPlayer = false; // DM กดสลับดูแบบผู้เล่นได้
const picked = { dm: 0, pl: 0 }; // เล่มที่เลือกค้างไว้ตอนกลับมา

// ลบโลกต้องพิมพ์ชื่อให้ตรงก่อน (ใช้ทั้งหน้านี้และห้อง DM)
export async function removeWorld(room) {
  const typed = prompt(`ลบโลก "${room.name}" ถาวร\nข้อมูล ตัวละคร และสมาชิกในโลกนี้จะหายทั้งหมด กู้คืนไม่ได้\n\nพิมพ์ชื่อโลกให้ตรง เพื่อยืนยัน`);
  if (typed === null) return false;
  if (typed.trim() !== room.name) { toast('ชื่อไม่ตรง ยังไม่ได้ลบ', true); return false; }
  await api.deleteRoom(room.id);
  toast('ลบโลกแล้ว');
  return true;
}
// แต่งหนังสือของโลก (ใช้ทั้งหน้านี้และห้อง DM)
export const editWorld = (root, room, uid, after) => editCover(root, { dm: true, uid, name: room.name, cover: room.book, theme: themeOf(room.theme), save: async (book, { name, theme }) => {
  await api.patchRules(room.id, { book, theme });
  if (name !== room.name) await api.updateRoom(room.id, { name });
  Object.assign(room, { book, theme, name });
  after();
} });

// ขนาดเวทีของวงหนังสือ: จอคอมใช้ 1280×820 ย่อขยายพอดีจอ, มือถือใช้ความกว้างจริง
export const ringSize = () => (isSmall() ? { full: true, w: innerWidth, h: Math.round(Math.max(240, Math.min(360, innerHeight * 0.4))), cx: 0, cy: 0.1, size: 0.56, gap: 2.1, lift: 2.2 } : null);

export async function render({ ctx, alive, go, qs }) {
  if (qs.get('as')) asPlayer = qs.get('as') === 'pl'; // เลือกมาจากเมนูหลัก
  const [all, mine] = await Promise.all([api.myRooms(ctx.user.id), api.myCovers(ctx.user.id)]);
  if (!alive()) return;
  const root = page('shelf');
  const wrap = root.querySelector('.wrap');
  const canDm = !!ctx.profile?.can_dm;
  let rows = all.filter((r) => r.rooms), stopPet = null, view = null, stopLore = null, opening = false, turnId = 0;
  root.cleanup = () => { stopPet?.(); stopLore?.(); view?.dispose(); };

  const draw = async () => {
    const dm = canDm && !asPlayer, key = dm ? 'dm' : 'pl', my = ++turnId;
    // DM ดูแบบผู้เล่น: โลกของตัวเองมาเป็นสมุดตัวอย่างต่อท้ายห้องที่เล่นจริง
    const demo = (r) => r.role === 'dm', own = rows.filter((r) => demo(r) === dm);
    const list = (dm || !canDm ? own : [...own, ...rows.filter(demo)]).map((r) => {
      const fake = !dm && demo(r), look = fake && demoOf(r.rooms.id);
      const char = dm ? null : fake ? look && { ...look, cover: look.picks.cover } : mine.find((c) => c.room_id === r.rooms.id);
      return { room: r.rooms, char, fake, book: () => (dm ? worldBook(r.rooms) : toBook(r.rooms.id, char?.name || 'ตัวละครใหม่', `โลก: ${r.rooms.name}`, char?.cover, r.rooms.theme, true)) };
    });
    const back = list.findIndex((x) => x.room.id === qs.get('room'));
    if (back >= 0) { picked[key] = back; qs.delete('room'); }
    let at = Math.max(0, Math.min(picked[key], list.length - 1));
    view?.dispose(); view = null; stopPet?.();
    wrap.innerHTML = `<div class="stage">
      <canvas tabindex="0" role="img"></canvas>
      <header class="hud"><h1>${dm ? 'โลกของฉัน' : 'ตัวละครของฉัน'}</h1><nav>${canDm ? `<button type="button" class="ln" data-switch>${dm ? 'ดูแบบผู้เล่น' : 'กลับไปโลกของฉัน (DM)'}</button>` : ''}<a class="ln" href="#/welcome">เมนูหลัก</a><button type="button" class="ln" data-out>ออกจากระบบ</button></nav></header>
      <div class="flat" hidden></div>
      <form class="join hud"><button type="button" class="plus" data-plus><svg width="22" height="22" viewBox="0 0 22 22" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M11 2v18M2 11h18"/></svg>${dm ? 'สร้างโลกใหม่' : 'เข้าห้องใหม่'}</button>
        <div class="slip" hidden><label>${dm ? 'ตั้งชื่อโลก' : 'ใส่รหัสเชิญจาก DM'}<input name="v" maxlength="${dm ? 60 : 12}" required autocomplete="off"></label><div><button type="button" class="ln" data-no>ยกเลิก</button><button type="submit" class="openit">${dm ? 'สร้างโลก' : 'เข้าห้อง'}</button></div></div></form>
      <section class="info hud" aria-live="polite"></section></div>`;
    const cv = wrap.querySelector('canvas'), $ = (s) => wrap.querySelector(s);

    const info = () => {
      const x = list[at], b = x?.book();
      cv.setAttribute('aria-label', x ? `หนังสือ ${list.length} เล่ม เลือกอยู่ ${b.name} กดลูกศรซ้ายขวาเพื่อเปลี่ยนเล่ม กด Enter เพื่อเปิด` : 'ยังไม่มีหนังสือ');
      $('.info').innerHTML = !x ? `<p>${dm ? 'ยังไม่มีโลก กด + เพื่อสร้างโลกแรก' : 'ยังไม่มีห้อง กด + แล้วใส่รหัสเชิญจาก DM'}</p>` : `<h2>${esc(b.name)}</h2>
        <div class="gold">ธีม${THEMES[b.theme]}${dm ? ` · ผู้เล่น ${(x.room.room_members || []).filter((m) => m.role === 'player').length} คน` : ' (DM เลือก)'}</div>${x.fake ? '<div class="gold">ตัวอย่างของ DM ไม่บันทึกลงห้อง</div>' : ''}
        ${b.desc ? `<div>${esc(b.desc)}</div>` : ''}
        ${dm ? `<div class="row">รหัสเชิญ <b>${esc(formatInvite(x.room.invite_code))}</b><button type="button" class="ln" data-copy>คัดลอก</button></div>` : ''}
        <a class="openit" href="#/room/${esc(x.room.id)}${x.fake ? '/player' : ''}">${dm ? 'เปิดห้อง' : x.char ? 'เปิดสมุด' : 'สร้างตัวละคร'}</a>
        <div class="row">${dm || x.char ? '<button type="button" class="ln" data-edit>แต่งหนังสือ</button>' : ''}${dm ? '<button type="button" class="ln" data-del>ลบโลกนี้</button>' : ''}</div>`;
      $('.flat').innerHTML = list.map((y, i) => `<button type="button" data-i="${i}" aria-pressed="${i === at}" style="background:${y.book().color}">${esc(y.book().name)}</button>`).join('');
      $('[data-rope]')?.remove();
      if (dm && x) { $('.info').insertAdjacentHTML('afterend', rope(esc(x.room.id))); bindRope(wrap); }
      $('[data-copy]')?.addEventListener('click', async () => { await navigator.clipboard.writeText(formatInvite(x.room.invite_code)); toast('คัดลอกแล้ว'); });
      $('.info .openit')?.addEventListener('click', (e) => { if (e.metaKey || e.ctrlKey) return; e.preventDefault(); open(); });
      $('[data-del]')?.addEventListener('click', (e) => busy(e.target, async () => { if (await removeWorld(x.room)) { rows = rows.filter((r) => r.rooms !== x.room); draw(); } }));
      $('[data-edit]')?.addEventListener('click', () => (dm ? editWorld(root, x.room, ctx.user.id, refresh) : editCover(root, { uid: ctx.user.id, name: x.char.name, desc: `โลก: ${x.room.name}`, cover: x.char.cover, theme: themeOf(x.room.theme),
        save: async (cover) => { await (x.fake ? demoStore(x.room.id) : api).patchPicks(x.char.id, { cover }); x.char.cover = cover; refresh(); } })));
      wrap.querySelectorAll('.flat [data-i]').forEach((n) => n.addEventListener('click', () => select(+n.dataset.i)));
    };
    const select = (i) => { at = i; picked[key] = i; info(); view?.update(list.map((x) => x.book()), at); };
    const refresh = () => select(at);
    const open = () => {
      const x = list[at];
      if (!x || opening) return;
      opening = true;
      const to = () => { opening = false; if (!alive()) return; document.body.dataset.book = x.room.id; go(`#/room/${x.room.id}${x.fake ? '/player' : ''}`); };
      const lift = () => { if (!alive()) return; wrap.firstChild.classList.add('opening'); view ? view.open(to, dm ? (isSmall() ? { x: 10, y: 10, w: innerWidth - 20, h: innerHeight - 20 } : { x: 340, y: 36, w: 900, h: 748 }) : undefined, dm ? null : landing(!!x.char)) : to(); };
      if (dm) return lift();
      // ผู้เล่น: คัมภีร์โลกคลี่ก่อน ปิดแล้วหนังสือค่อยเปิด
      api.getRoom(x.room.id).then((r) => { if (alive()) stopLore = openRoll(root, lorePages(r.rules, r.name), { done: lift }); }, () => { if (alive()) lift(); });
    };
    info();
    stopPet = dm ? null : startPet(root, !list.length, true);
    root.classList.toggle('haspet', !dm);
    $('[data-out]').addEventListener('click', async () => { await api.signOut(); go('#/login'); });
    $('[data-switch]')?.addEventListener('click', () => { asPlayer = !asPlayer; draw(); });
    const form = $('.join'), slip = $('.slip');
    const toggle = (on) => { slip.hidden = !on; if (on) slip.querySelector('input').focus(); };
    $('[data-plus]').addEventListener('click', () => toggle(slip.hidden));
    $('[data-no]').addEventListener('click', () => toggle(false));
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const v = String(new FormData(form).get('v')).trim();
      if (!v) return;
      busy(form.querySelector('[type=submit]'), async () => {
        const id = dm ? await api.createRoom(v) : await api.joinRoom(v);
        picked[key] = 0;
        go(`#/room/${id}`);
        if (!dm) toast('เข้าห้องแล้ว');
      });
    });
    cv.addEventListener('keydown', (e) => {
      const by = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
      if (by && list.length > 1) { e.preventDefault(); if (view) view.step(by); else select((at + by + list.length) % list.length); }
      if (e.key === 'Enter') { e.preventDefault(); open(); }
    });
    if (isSmall()) cv.style.height = `${ringSize().h}px`;
    const m = await mountBooks(cv, { mode: 'ring', w: 1280, h: 820, cx: -2, cy: 0.15, size: 0.66, gap: 3.5, lift: 2.6, ...ringSize(), onSelect: select, onPress: open });
    if (!alive() || my !== turnId) return m?.dispose();
    if (!m) { cv.hidden = true; $('.flat').hidden = false; return; }
    view = m;
    view.update(list.map((x) => x.book()), at);
  };
  draw();
}
