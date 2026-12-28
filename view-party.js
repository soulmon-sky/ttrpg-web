// แบ่งปาร์ตี้ (DM): ลากผู้เล่นไปวางในปาร์ตี้ หรือแตะคนแล้วแตะปาร์ตี้ บันทึกเองทุกครั้งที่วาง
import * as api from './api.js';
import { esc, isSmall, page, thaiError, toast } from './ui.js';
import { partyOf } from './logic.js';
import { dress, worldBook } from './cover.js';

const COLORS = ['#921929', '#4f7a8a', '#c9a24a', '#4a6b45', '#7a5a8a', '#a06a3a', '#5a5a6a'];

export async function render({ alive, id }) {
  const [room, members, chars, entries] = await Promise.all([api.getRoom(id), api.members(id), api.characters(id), api.entries(id)]);
  if (!alive()) return;
  const root = page('partyx'), rules = room.rules || {}, wrap = root.querySelector('.wrap');
  dress(root, rules.theme, worldBook({ ...room, book: rules.book, theme: rules.theme }));
  const parties = structuredClone(rules.parties || []), seats = { ...rules.seats };
  const people = members.filter((m) => m.role === 'player').map((m) => ({ id: m.user_id, who: m.profiles?.display_name || '', char: chars.find((c) => c.owner_id === m.user_id && !c.is_npc) }));
  const now = () => ({ parties, seats });
  let held = '', queue = Promise.resolve(), n = 0;
  const save = () => {
    const my = ++n, say = (t) => { if (my === n && alive()) wrap.querySelector('[role=status]').textContent = t; };
    say('กำลังบันทึก…');
    queue = queue.then(() => api.patchRules(id, structuredClone(now()))).then(() => say('บันทึกแล้ว'), (e) => { say('ยังไม่ได้บันทึก'); toast(thaiError(e), true); });
    return queue;
  };
  const put = (uid, pid) => { held = ''; if ((partyOf(now(), uid)?.id || '') !== pid) { if (pid) seats[uid] = pid; else delete seats[uid]; save(); } draw(); };

  const token = (p) => `<button type="button" class="pt" data-uid="${esc(p.id)}" aria-pressed="${held === p.id}"><i style="${p.char?.icon_url ? `background-image:url('${esc(p.char.icon_url)}')` : ''}">${p.char?.icon_url ? '' : esc((p.char?.name || p.who)[0] || '?')}</i><span><b>${esc(p.char?.name || p.who)}</b><small>${p.char ? `${esc(p.who)} · เลเวล ${+p.char.picks?.level || 1}` : 'ยังไม่สร้างตัวละคร'}</small></span><em data-grip aria-hidden="true"></em></button>`;
  const zone = (pid, head, color, empty) => { const list = people.filter((p) => (partyOf(now(), p.id)?.id || '') === pid); return `<section class="pz ${held ? 'ready' : ''}" data-zone="${esc(pid)}" data-paper style="--rib:${color}">${head(list.length)}<div class="pl">${list.map(token).join('') || `<p>${empty}</p>`}</div>${held && !list.some((p) => p.id === held) ? `<button type="button" class="here" data-here="${esc(pid)}">วางตรงนี้</button>` : ''}</section>`; };
  function draw() {
    const top = wrap.querySelector('.pgrid')?.scrollTop || 0;
    wrap.innerHTML = `<div class="stage"><a class="bbar bback" href="#/room/${id}">← กลับห้อง DM</a><h1>แบ่งปาร์ตี้</h1><span role="status" class="gold">${n ? wrap.querySelector('[role=status]')?.textContent || '' : 'ลากผู้เล่นไปวางในปาร์ตี้'}</span>
      ${zone('', (c) => `<header><h2>ยังไม่มีปาร์ตี้</h2><span>${c} คน</span></header>`, '#8a6f45', people.length ? 'ทุกคนมีปาร์ตี้แล้ว' : 'ยังไม่มีผู้เล่นในห้อง ส่งรหัสเชิญให้เพื่อนก่อน')}
      <div class="pgrid">${parties.map((p, i) => zone(p.id, (c) => `<header><input data-name="${esc(p.id)}" maxlength="40" value="${esc(p.name)}" aria-label="ชื่อปาร์ตี้"><span>${c} คน</span><button type="button" data-del="${esc(p.id)}" aria-label="ลบปาร์ตี้ ${esc(p.name)}">✕</button></header>`, COLORS[i % COLORS.length], 'ลากผู้เล่นมาวางที่นี่')).join('')}<button type="button" class="pnew" data-new>+ สร้างปาร์ตี้</button></div></div>`;
    wrap.querySelector('.pgrid').scrollTop = top;
    const on = (s, ev, fn) => wrap.querySelectorAll(s).forEach((x) => x.addEventListener(ev, () => fn(x)));
    on('[data-new]', 'click', () => { parties.push({ id: crypto.randomUUID(), name: `ปาร์ตี้ ${parties.length + 1}` }); save(); draw(); const last = [...wrap.querySelectorAll('[data-name]')].at(-1); last.focus(); last.select(); });
    on('[data-name]', 'change', (x) => { const p = parties.find((q) => q.id === x.dataset.name); p.name = x.value.trim() || p.name; x.value = p.name; save(); });
    on('[data-del]', 'click', (x) => {
      const p = parties.find((q) => q.id === x.dataset.del), only = entries.filter((e) => e.data?.parties?.includes(p.id)).length;
      if (!confirm(`ลบปาร์ตี้ "${p.name}"? ผู้เล่นข้างในจะกลับไปอยู่ช่องยังไม่มีปาร์ตี้${only ? `\n\nมีข้อมูล ${only} อันที่ตั้งให้เฉพาะปาร์ตี้นี้ ผู้เล่นจะไม่เห็นจนกว่าคุณจะเข้าไปแก้และบันทึกใหม่` : ''}`)) return;
      parties.splice(parties.indexOf(p), 1);
      for (const u of Object.keys(seats)) if (seats[u] === p.id) delete seats[u];
      save(); draw();
    });
    on('[data-here]', 'click', (x) => put(held, x.dataset.here));
    wrap.querySelectorAll('.pt').forEach(drag);
  }
  // ลากได้ทั้งเมาส์และนิ้ว; มือถือลากจากที่จับด้านขวา ส่วนอื่นของแผ่นยังใช้เลื่อนหน้าจอได้
  function drag(el) {
    let from = null, ghost = null, over = null, moved = false;
    const end = (drop) => { ghost?.remove(); ghost = from = null; el.classList.remove('off'); over?.classList.remove('hot'); const z = over; over = null; if (drop && z) put(el.dataset.uid, z.dataset.zone); };
    el.addEventListener('pointerdown', (e) => { moved = false; if (e.button || (e.pointerType !== 'mouse' && isSmall() && !e.target.closest('[data-grip]'))) return; from = { x: e.clientX, y: e.clientY }; el.setPointerCapture(e.pointerId); });
    el.addEventListener('pointermove', (e) => {
      if (!from) return;
      if (!ghost) {
        if (Math.hypot(e.clientX - from.x, e.clientY - from.y) < 6) return;
        const r = el.getBoundingClientRect();
        moved = true; ghost = el.cloneNode(true); ghost.classList.add('ghost'); ghost.style.cssText = `width:${el.offsetWidth}px;height:${el.offsetHeight}px;--g:${r.width / el.offsetWidth}`;
        root.append(ghost); el.classList.add('off'); from.dx = from.x - r.left; from.dy = from.y - r.top;
      }
      ghost.style.left = `${e.clientX - from.dx}px`; ghost.style.top = `${e.clientY - from.dy}px`;
      if (isSmall()) root.scrollBy(0, e.clientY < 70 ? -14 : e.clientY > innerHeight - 70 ? 14 : 0);
      const z = document.elementsFromPoint(e.clientX, e.clientY).find((x) => x.matches('[data-zone]'));
      if (z !== over) { over?.classList.remove('hot'); z?.classList.add('hot'); over = z; }
    });
    el.addEventListener('pointerup', () => { if (from) end(!!ghost); });
    el.addEventListener('pointercancel', () => end(false));
    el.addEventListener('click', () => { if (moved) return; held = held === el.dataset.uid ? '' : el.dataset.uid; draw(); wrap.querySelector(`[data-uid="${CSS.escape(el.dataset.uid)}"]`)?.focus({ preventScroll: true }); });
  }
  root.addEventListener('keydown', (e) => { if (e.key === 'Escape' && held) { held = ''; draw(); } });
  draw();
}
