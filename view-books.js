// สมุดผู้เล่น (DM): หนังสือ 3 มิติของทุกคนล้อมเป็นวง ลากเล่มหน้าหมุนดูรอบเล่ม 360° ลากที่ว่างหมุนทั้งวง
import { W } from './words.js';
import * as api from './api.js';
import { busy, esc, page, thaiError, toast } from './ui.js';
import { levelSteps, partyOf } from './logic.js';
import { dress, themeOf, toBook } from './cover.js';
import { landing, mountBooks } from './shelf.js';
import { ringSize } from './view-rooms.js';

let at = 0;

export async function render({ alive, go, id }) {
  const [room, chars] = await Promise.all([api.getRoom(id), api.characters(id)]);
  if (!alive()) return;
  const root = page('shelf party');
  dress(root, room.rules?.theme);
  const all = chars.filter((c) => !c.is_npc), groups = (room.rules?.parties || []).filter((p) => all.some((c) => partyOf(room.rules, c.owner_id)?.id === p.id));
  let list = all, grp = '';
  const theme = themeOf(room.rules?.theme);
  at = Math.max(0, Math.min(at, list.length - 1));
  const wrap = root.querySelector('.wrap');
  let view = null, opening = false;
  root.cleanup = () => { view?.dispose(); };
  wrap.innerHTML = `<div class="stage"><canvas tabindex="0" role="img"></canvas>
    <header class="hud"><h1>สมุดผู้เล่น</h1><nav><a class="ln" href="#/room/${id}">กลับห้อง DM</a></nav></header>
    <div class="flat" hidden></div>
    ${list.length ? '<div class="everyone hud"></div><p class="tip hud">ลากเล่มหน้าเพื่อหมุนดูรอบเล่ม 360° · ลากที่ว่างเพื่อหมุนทั้งวง</p>' : ''}
    <section class="info hud" aria-live="polite">${list.length ? '' : '<p>ยังไม่มีผู้เล่นคนไหนสร้างตัวละคร</p>'}</section></div>`;
  const cv = wrap.querySelector('canvas');
  if (!list.length) { cv.hidden = true; return; }
  const book = (c) => toBook(c.id, c.name, `ผู้เล่น: ${c.profiles?.display_name || ''}`, c.picks?.cover, theme, true);
  const info = () => {
    const c = list[at];
    cv.setAttribute('aria-label', `สมุด ${list.length} เล่ม เลือกอยู่ ${c.name} กดลูกศรซ้ายขวาเพื่อเปลี่ยนเล่ม กด Enter เพื่อเปิด`);
    wrap.querySelector('.info').innerHTML = `<h2>${esc(c.name)}</h2><div>ผู้เล่น: ${esc(c.profiles?.display_name || '')}</div><div class="gold">เลเวล ${+c.picks?.level || 1}</div><a class="openit" href="#/room/${id}/sheet?c=${c.id}">เปิดสมุด</a>`;
    wrap.querySelector('.info .openit').addEventListener('click', (e) => { if (e.metaKey || e.ctrlKey) return; e.preventDefault(); open(); });
    wrap.querySelector('.flat').innerHTML = list.map((x, i) => `<button type="button" data-i="${i}" aria-pressed="${i === at}" style="background:${book(x).color}">${esc(x.name)}</button>`).join('');
    wrap.querySelectorAll('.flat [data-i]').forEach((n) => n.addEventListener('click', () => select(+n.dataset.i)));
  };
  const select = (i) => { at = i; info(); view?.update(list.map(book), at); };
  const open = () => {
    if (opening) return;
    opening = true;
    wrap.firstChild.classList.add('opening');
    const to = () => { if (!alive()) return; document.body.dataset.book = id; go(`#/room/${id}/sheet?c=${list[at].id}`); };
    view ? view.open(to, null, landing(true)) : to();
  };
  info();

  // ปุ่มของ DM ที่มีผลกับผู้เล่นทุกคนพร้อมกัน (เงินและแก้ตัวละครอยู่ในสมุดของแต่ละคน)
  const bar = wrap.querySelector('.everyone');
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
    drawBar(); info();
  };
  const drawBar = () => {
    const lv = list.map((c) => +c.picks?.level || 1);
    const [lo, hi] = [Math.min(...lv), Math.max(...lv)];
    const toggle = (k, label) => `<button type="button" data-all="${k}" aria-pressed="${allOn(k)}">${allOn(k) ? '✓ ' : ''}${label}</button>`;
    const who = groups.find((p) => p.id === grp)?.name || 'ทุกคน';
    bar.innerHTML = `${groups.length ? [{ id: '', name: 'ทุกคน' }, ...groups].map((p) => `<button type="button" data-grp="${esc(p.id)}" aria-pressed="${p.id === grp}">${esc(p.name)}</button>`).join('') : '<b>ทุกคน</b>'}<span>เลเวล <button type="button" data-lv="-1" aria-label="ลดเลเวลทุกคน" ${hi > 1 ? '' : 'disabled'}>−</button><b>${lo === hi ? lo : `${lo}–${hi}`}</b><button type="button" data-lv="1" aria-label="เพิ่มเลเวลทุกคน" ${lo < 20 ? '' : 'disabled'}>+</button></span>
      ${toggle('spells', `สลับ${W.spell}`)}${toggle('skills', `ปลดล็อก${W.skill}`)}`;
    bar.querySelectorAll('[data-grp]').forEach((n) => n.addEventListener('click', () => { grp = n.dataset.grp; list = all.filter((c) => !grp || partyOf(room.rules, c.owner_id)?.id === grp); drawBar(); select(0); }));
    bar.querySelectorAll('[data-lv]').forEach((n) => n.addEventListener('click', () => busy(n, async () => {
      const by = Number(n.dataset.lv);
      const steps = levelSteps(await fresh(), by);
      if (!steps.length || !confirm(`${by > 0 ? 'เพิ่ม' : 'ลด'}เลเวล${who}?\n${steps.map((s) => `${s.c.name}: ${s.from} → ${s.level}`).join('\n')}`)) return;
      await writeAll(steps.map(({ c, level }) => ({ c, picks: { ...c.picks, level } })), `เปลี่ยนเลเวลแล้ว ${steps.length} คน`);
    })));
    bar.querySelectorAll('[data-all]').forEach((n) => n.addEventListener('click', () => busy(n, async () => {
      const k = n.dataset.all;
      await fresh();
      const on = !allOn(k);
      await writeAll(list.map((c) => ({ c, picks: { ...c.picks, unlock: { ...c.picks.unlock, [k]: on } } })), `${on ? 'เปิด' : 'ปิด'}ให้${who}แล้ว`);
    })));
  };
  drawBar();

  cv.addEventListener('keydown', (e) => {
    const by = { ArrowLeft: -1, ArrowRight: 1 }[e.key], up = { ArrowUp: 0.6, ArrowDown: -0.6 }[e.key];
    if (by && list.length > 1) { e.preventDefault(); if (view) view.step(by); else select((at + by + list.length) % list.length); }
    if (up && view) { e.preventDefault(); view.spinBy(0, up); }
    if (e.key === 'Enter') { e.preventDefault(); open(); }
  });
  if (ringSize()) cv.style.height = `${ringSize().h}px`;
  const m = await mountBooks(cv, { mode: 'ring', w: 1280, h: 820, cx: -2, cy: -0.95, size: 0.6, gap: 3, lift: 3.7, ...(ringSize() ? { ...ringSize(), cy: -0.9 } : {}), whole: true, onSelect: select, onPress: open });
  if (!alive()) return m?.dispose();
  if (!m) { cv.hidden = true; wrap.querySelector('.flat').hidden = false; return; }
  view = m;
  view.update(list.map(book), at);
}
