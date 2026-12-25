// สมุดผู้เล่น (DM): สมุดตัวละครวางเป็นวง ลากเพื่อหมุน กดเล่มหน้าสุดเพื่อเปิดอ่าน
import * as api from './api.js';
import { busy, esc, page, thaiError, toast } from './ui.js';
import { levelSteps } from './logic.js';
import { openBook } from './fx.js';
import { coverKey, coverSrc, paintCovers } from './cover.js';

export async function render({ alive, id }) {
  const root = page('worlds ringpage');
  const [room, chars] = await Promise.all([api.getRoom(id), api.characters(id)]);
  if (!alive()) return;
  const list = chars.filter((c) => !c.is_npc);
  const wrap = root.querySelector('.wrap');
  wrap.innerHTML = `
    <a class="ghost" href="#/room/${id}">← กลับห้อง DM</a>
    <h1>สมุดผู้เล่น <small>(${esc(room.name)})</small></h1>
    ${list.length ? `<div class="bring">${list.map((c) => {
      const cover = c.picks?.cover;
      return `<a class="bk" draggable="false" href="#/room/${id}/sheet?c=${c.id}" data-tint="${coverKey(cover?.c)}" style="background-image:url(${coverSrc(cover?.c)})">
        ${cover?.art ? `<img class="art" draggable="false" src="${esc(cover.art)}" alt="">` : ''}
        <b>${esc(c.name)}</b><span>${esc(c.profiles?.display_name || '')}</span></a>`;
    }).join('')}</div>
    <div class="turns"><button type="button" class="ghost" data-turn="1" aria-label="หมุนไปเล่มก่อนหน้า">◀</button><span>ลากเพื่อหมุน · กดเล่มหน้าสุดเพื่อเปิด</span><button type="button" class="ghost" data-turn="-1" aria-label="หมุนไปเล่มถัดไป">▶</button></div>
    <div class="party"></div>`
    : '<p class="foot">ยังไม่มีผู้เล่นคนไหนสร้างตัวละคร</p>'}`;
  if (!list.length) return;
  paintCovers(wrap);

  // ปุ่มของ DM ที่มีผลกับผู้เล่นทุกคนพร้อมกัน (เงินและแก้ตัวละครอยู่ในสมุดของแต่ละคน)
  const bar = wrap.querySelector('.party');
  const allOn = (k) => list.every((c) => c.picks?.unlock?.[k]);
  // อ่านล่าสุดก่อนเขียน จะได้ไม่ทับของที่ผู้เล่นเพิ่งแก้
  const fresh = async () => {
    const now = await api.characters(id);
    list.forEach((c) => Object.assign(c, now.find((x) => x.id === c.id)));
    return list;
  };
  const writeAll = async (changes, done) => {
    const ok = [];
    try {
      for (const { c, picks } of changes) { await api.updateCharacter(c.id, { picks }); c.picks = picks; ok.push(c.name); }
      toast(done);
    } catch (e) {
      // บอกชื่อคนที่เปลี่ยนแล้ว จะได้ไม่กดซ้ำแล้วขึ้นสองรอบ
      toast(`${thaiError(e)} · เปลี่ยนแล้ว: ${ok.join(', ') || 'ยังไม่มีใคร'}`, true);
    }
    drawBar();
  };
  const drawBar = () => {
    const lv = list.map((c) => +c.picks?.level || 1);
    const [lo, hi] = [Math.min(...lv), Math.max(...lv)];
    const toggle = (k, label) => `<button type="button" data-all="${k}" aria-pressed="${allOn(k)}">${allOn(k) ? '✓ ' : ''}${label}</button>`;
    bar.innerHTML = `<b>ทุกคน</b><span>เลเวล <button type="button" data-lv="-1" aria-label="ลดเลเวลทุกคน" ${hi > 1 ? '' : 'disabled'}>−</button><b>${lo === hi ? lo : `${lo}–${hi}`}</b><button type="button" data-lv="1" aria-label="เพิ่มเลเวลทุกคน" ${lo < 20 ? '' : 'disabled'}>+</button></span>
      ${toggle('spells', 'สลับเวท')}${toggle('skills', 'ปลดล็อกสกิล')}`;
    bar.querySelectorAll('[data-lv]').forEach((n) => n.addEventListener('click', () => busy(n, async () => {
      const by = Number(n.dataset.lv);
      const steps = levelSteps(await fresh(), by);
      if (!steps.length || !confirm(`${by > 0 ? 'เพิ่ม' : 'ลด'}เลเวลทุกคน?\n${steps.map((s) => `${s.c.name}: ${s.from} → ${s.level}`).join('\n')}`)) return;
      await writeAll(steps.map(({ c, level }) => ({ c, picks: { ...c.picks, level } })), `เปลี่ยนเลเวลแล้ว ${steps.length} คน`);
    })));
    bar.querySelectorAll('[data-all]').forEach((n) => n.addEventListener('click', () => busy(n, async () => {
      const k = n.dataset.all;
      await fresh();
      const on = !allOn(k);
      await writeAll(list.map((c) => ({ c, picks: { ...c.picks, unlock: { ...c.picks.unlock, [k]: on } } })), `${on ? 'เปิด' : 'ปิด'}ให้ทุกคนแล้ว`);
    })));
  };
  drawBar();

  const ring = wrap.querySelector('.bring');
  const books = [...ring.children];
  const step = 360 / books.length;
  let rot = 0;
  const place = () => books.forEach((el, i) => {
    const a = ((i * step + rot) * Math.PI) / 180;
    const depth = (Math.cos(a) + 1) / 2;
    el.style.left = `calc(50% - 135px + ${Math.sin(a)} * min(420px, 36vw))`;
    el.style.top = `${Math.round(depth * 60)}px`;
    el.style.transform = `scale(${0.6 + 0.4 * depth})`;
    el.style.zIndex = Math.round(depth * 20);
    el.style.filter = `brightness(${0.55 + 0.45 * depth})`;
    el.dataset.front = depth > 0.999 ? '1' : '';
  });
  const snap = () => { rot = Math.round(rot / step) * step; place(); };

  let x = null, moved = 0;
  const move = (e) => {
    const dx = e.clientX - x;
    x = e.clientX;
    moved += Math.abs(dx);
    if (moved > 6) { ring.classList.add('drag'); rot += dx * 0.3; place(); }
  };
  const up = () => {
    removeEventListener('pointermove', move);
    removeEventListener('pointerup', up);
    removeEventListener('pointercancel', up);
    ring.classList.remove('drag');
    snap();
  };
  ring.addEventListener('pointerdown', (e) => {
    x = e.clientX; moved = 0;
    addEventListener('pointermove', move);
    addEventListener('pointerup', up);
    addEventListener('pointercancel', up);
  });
  root.cleanup = up;
  books.forEach((el, i) => el.addEventListener('click', (e) => {
    if (moved > 6) { e.preventDefault(); moved = 0; return; }
    if (!el.dataset.front) { e.preventDefault(); rot = -i * step; place(); return; }
    openBook(e, root, (href) => { location.hash = href; });
  }));
  wrap.querySelectorAll('[data-turn]').forEach((b) => b.addEventListener('click', () => { rot += Number(b.dataset.turn) * step; snap(); }));
  place();
}
