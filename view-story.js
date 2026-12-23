// หน้า DM เขียนเนื้อเรื่องของโลก (หน้า 17 ในแบบร่าง): สมุดสองหน้า ซ้ายชื่อตอน+รูป ขวาเนื้อเรื่อง
// เก็บใน rooms.rules.story จึงใช้สิทธิ์เดิม: สมาชิกอ่านได้ DM เท่านั้นแก้
import * as api from './api.js';
import { busy, esc, page, pickImage, toast } from './ui.js';

const blank = () => ({ title: '', when: '', text: '', pics: [] });

export async function render({ ctx, alive, go, id }) {
  const root = page('story');
  const room = await api.getRoom(id);
  if (!alive()) return;
  const pages = structuredClone(room.rules?.story?.pages || []);
  if (!pages.length) pages.push(blank());
  let i = 0, sel = -1, dirty = false;
  const wrap = root.querySelector('.wrap');
  const touch = () => { dirty = true; };
  const warn = (e) => { if (dirty) e.preventDefault(); };
  addEventListener('beforeunload', warn);
  root.cleanup = () => removeEventListener('beforeunload', warn);

  const draw = () => {
    const p = pages[i];
    wrap.innerHTML = `
      <div class="storybar"><a class="ghost" data-back href="#/room/${id}">← กลับห้อง</a><span>เนื้อเรื่องของโลก <b>${esc(room.name)}</b></span></div>
      <div class="spread">
        <section><input data-f="title" maxlength="80" placeholder="ชื่อตอน" aria-label="ชื่อตอน" value="${esc(p.title)}"><input data-f="when" maxlength="80" placeholder="วันที่ / ช่วงเวลาในเรื่อง" aria-label="ช่วงเวลา" value="${esc(p.when)}"></section>
        <section><textarea data-f="text" maxlength="6000" placeholder="พิมพ์เนื้อเรื่องตรงนี้" aria-label="เนื้อเรื่อง">${esc(p.text)}</textarea></section>
        ${p.pics.map((pic, n) => `<button type="button" class="photo ${n === sel ? 'on' : ''}" data-pic="${n}" aria-label="รูปที่ ${n + 1} ลากเพื่อย้าย" style="left:${+pic.x}%;top:${+pic.y}%;width:${+pic.w}%"><img src="${esc(pic.url)}" alt="" draggable="false"></button>`).join('')}
      </div>
      <div class="storytools">
        <button type="button" class="ghost" data-prev ${i ? '' : 'disabled'}>◀</button><span>หน้า ${i + 1} / ${pages.length}</span><button type="button" class="ghost" data-next ${i < pages.length - 1 ? '' : 'disabled'}>▶</button>
        <button type="button" class="ghost" data-addpic>+ เพิ่มรูป</button>
        <button type="button" class="ghost" data-small>รูปเล็กลง</button><button type="button" class="ghost" data-big>รูปใหญ่ขึ้น</button><button type="button" class="ghost" data-delpic>ลบรูป</button>
        <button type="button" class="ghost" data-addpage>+ เพิ่มหน้า</button><button type="button" class="ghost" data-delpage>ลบหน้านี้</button>
        <button type="button" class="ghost save" data-save>บันทึก</button>
      </div>`;
    bind(p);
  };

  const pickTools = () => {
    wrap.querySelectorAll('.photo').forEach((n) => n.classList.toggle('on', +n.dataset.pic === sel));
    wrap.querySelectorAll('[data-small],[data-big],[data-delpic]').forEach((b) => { b.disabled = sel < 0; });
  };

  function bind(p) {
    const $ = (s) => wrap.querySelector(s);
    const click = (s, fn) => $(s).addEventListener('click', fn);
    wrap.querySelectorAll('[data-f]').forEach((n) => n.addEventListener('input', () => { p[n.dataset.f] = n.value; touch(); }));
    click('[data-back]', (e) => { if (dirty && !confirm('ยังไม่ได้บันทึก ออกจากหน้านี้เลยไหม')) e.preventDefault(); });
    click('[data-prev]', () => { i--; sel = -1; draw(); });
    click('[data-next]', () => { i++; sel = -1; draw(); });
    click('[data-addpage]', () => { pages.splice(++i, 0, blank()); sel = -1; touch(); draw(); });
    click('[data-delpage]', () => {
      if (!confirm('ลบหน้านี้? (มีผลเมื่อกดบันทึก)')) return;
      pages.splice(i, 1);
      if (!pages.length) pages.push(blank());
      i = Math.min(i, pages.length - 1); sel = -1; touch(); draw();
    });
    click('[data-addpic]', (e) => busy(e.target, async () => {
      const url = await pickImage(ctx.user.id);
      if (url) { p.pics.push({ url, x: 6, y: 30, w: 26 }); sel = p.pics.length - 1; touch(); draw(); }
    }));
    const size = (d) => { const pic = p.pics[sel]; pic.w = Math.max(10, Math.min(80, pic.w + d)); $(`[data-pic="${sel}"]`).style.width = `${pic.w}%`; touch(); };
    click('[data-small]', () => size(-4));
    click('[data-big]', () => size(4));
    click('[data-delpic]', () => { p.pics.splice(sel, 1); sel = -1; touch(); draw(); });
    wrap.querySelectorAll('.photo').forEach((el) => {
      let from = null;
      el.addEventListener('pointerdown', (e) => {
        e.preventDefault(); el.focus(); el.setPointerCapture(e.pointerId);
        sel = +el.dataset.pic; pickTools();
        from = { x: e.clientX, y: e.clientY, px: p.pics[sel].x, py: p.pics[sel].y };
      });
      const move = (x, y) => {
        const pic = p.pics[+el.dataset.pic];
        pic.x = Math.max(0, Math.min(90, x)); pic.y = Math.max(0, Math.min(90, y));
        el.style.left = `${pic.x}%`; el.style.top = `${pic.y}%`; touch();
      };
      el.addEventListener('pointermove', (e) => {
        if (!from) return;
        const r = el.parentElement.getBoundingClientRect();
        move(from.px + (e.clientX - from.x) / r.width * 100, from.py + (e.clientY - from.y) / r.height * 100);
      });
      el.addEventListener('pointerup', () => { from = null; });
      el.addEventListener('focus', () => { sel = +el.dataset.pic; pickTools(); });
      el.addEventListener('keydown', (e) => {
        const step = { ArrowLeft: [-2, 0], ArrowRight: [2, 0], ArrowUp: [0, -2], ArrowDown: [0, 2] }[e.key];
        if (!step) return;
        e.preventDefault();
        const pic = p.pics[+el.dataset.pic]; move(pic.x + step[0], pic.y + step[1]);
      });
    });
    click('[data-save]', (e) => busy(e.target, async () => {
      // อ่านกฎล่าสุดก่อนบันทึก กันทับสิ่งที่แก้จากหน้าอื่น
      const rules = (await api.getRoom(id)).rules || {};
      await api.updateRoom(id, { rules: { ...rules, story: { pages } } });
      dirty = false; toast('บันทึกแล้ว');
    }));
    pickTools();
  }
  draw();
}
