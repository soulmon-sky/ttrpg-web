// โหมดสร้างตัวละคร (แบบร่างหน้า 24): ไพ่ / d20 / ล็อกค่าพลัง เปิดปิดแยกกัน เก็บที่ rooms.rules.draw
import { W } from './words.js';
import * as api from './api.js';
import { busy, esc, page, toast } from './ui.js';
import { catSet, loadStats, parseRules } from './logic.js';
import { KINDS, drawRules } from './draw.js';
import { drawD20 } from './d20.js';
import { icon } from './draw-icons.js';
import { autosave } from './autosave.js';
import { dress, themeOf, worldBook } from './cover.js';

const NAME = { card: 'โหมดไพ่', die: 'โหมดลูกเต๋า', lock: 'โหมดล็อกค่าพลัง' };
const LEAD = () => ({ card: 'ไพ่คว่ำตกลงมาตอนผู้เล่นเปิดสมุด เปิดใบไหนได้ใบนั้น', die: 'ผู้เล่นทอย d20 ออกเลขไหนได้ชื่อที่ตรงกับเลขนั้น', lock: `ได้${W.race}หรือ${W.class}นี้แล้วอัปได้ไม่เกินเท่าไร ช่องว่าง = ไม่จำกัด` });
const PER = 8;
let see = 'card';

export async function render({ alive, go, id }) {
  const [room, cats, entries, used] = await Promise.all([api.getRoom(id), api.categories(id), api.entries(id), api.countDraws(id)]);
  if (!alive()) return;
  const root = page('modes'), rules = room.rules || {}, wrap = root.querySelector('.wrap');
  dress(root, rules.theme, worldBook({ ...room, book: rules.book, theme: rules.theme }));
  const draw = structuredClone(drawRules(rules)), stats = loadStats(parseRules(rules)).map((s) => s.name);
  const of = (kind) => entries.filter((e) => cats.find((c) => c.id === e.category_id)?.kind === kind);
  const groups = [[W.race, of('race').filter((e) => !e.data?.parent)], [`${W.race}ย่อย`, of('race').filter((e) => e.data?.parent)], [W.class, of('class').filter((e) => !e.data?.parent)]].filter(([, l]) => l.length);
  // หมวดที่ DM สร้างเองและเปิดให้ผู้เล่นเลือก สุ่มได้เหมือนกัน (kind = 'm:' + id หมวด)
  const custom = cats.filter((c) => catSet(c).pick && entries.some((e) => e.category_id === c.id));
  const kinds = [...Object.keys(KINDS).filter((k) => k === 'stats' || of(k).length), ...custom.map((c) => `m:${c.id}`)];
  const nameOf = (k) => (k === 'stats' ? KINDS.stats : k.startsWith('m:') ? custom.find((c) => k === `m:${c.id}`).name : cats.find((c) => c.kind === k)?.name || KINDS[k]);
  let grp = 0, pg = 0, waiting = used;
  wrap.innerHTML = '<div class="stage"><a class="bbar bback" href="#/room/' + id + '">← กลับห้อง DM</a><h1>โหมดสร้างตัวละคร</h1><span role="status" class="gold"></span><div class="md"></div><p class="all"></p><section class="bd" data-paper></section><p class="foot"></p></div>';
  const $ = (s) => wrap.querySelector(s), keep = autosave(id, () => ({ draw }), $('[role=status]'));
  root.cleanup = () => { keep.flush(); };
  keep.guard($('.bback'), go);
  const has = (m) => kinds.filter((k) => draw.how[k] === m);
  const lockedCount = () => entries.filter((e) => Object.values(draw.caps[e.id] || {}).some((n) => Number(n))).length;
  const about = (m) => (!draw[m] ? 'ปิดอยู่' : m === 'lock' ? `ล็อกไว้ ${lockedCount()} อัน` : has(m).map(nameOf).join(' ') || 'ยังไม่ได้เลือกหมวด');
  const pickBody = () => `<h3>ใช้กับหมวดไหน</h3><div class="ch">${kinds.map((k) => {
    const on = draw[see] && draw.how[k] === see, other = see === 'card' ? 'die' : 'card';
    return `<button type="button" data-kind="${k}" aria-pressed="${on}">${icon(k)}<span><b>${esc(nameOf(k))}</b><small>${on ? 'ต้องสุ่ม' : draw[other] && draw.how[k] === other ? `อยู่${NAME[other]}` : 'เลือกเอง'}</small></span></button>`;
  }).join('')}</div>
    <div class="ag"><div><h3>สุ่มใหม่ได้กี่ครั้ง</h3><p>ไพ่กับลูกเต๋าใช้สิทธิ์รวมกัน ของที่สุ่มได้แล้วไม่หาย</p></div><div class="num"><button type="button" data-again="-1" aria-label="ลด">−</button><output>${draw.again}</output><button type="button" data-again="1" aria-label="เพิ่ม">+</button></div></div>
    <div class="fx"><a href="#/room/${id}/player">ลองดูแบบที่ผู้เล่นเห็น</a>${waiting ? `<button type="button" data-clear>ล้างผลสุ่ม ให้เริ่มใหม่ (${waiting} คน)</button>` : ''}</div>`;
  const lockBody = () => {
    const list = groups[grp]?.[1] || [], n = Math.max(1, Math.ceil(list.length / PER));
    pg = Math.min(pg, n - 1);
    return `<div class="tb">${groups.map(([t], i) => `<button type="button" data-grp="${i}" aria-pressed="${i === grp}">${t}</button>`).join('')}<span class="pgr"><button type="button" data-pg="-1" aria-label="หน้าก่อน" ${pg ? '' : 'disabled'}>◀</button>หน้า ${pg + 1} / ${n}<button type="button" data-pg="1" aria-label="หน้าถัดไป" ${pg < n - 1 ? '' : 'disabled'}>▶</button></span></div>
      <div class="tw"><table><thead><tr><th></th>${stats.map((s) => `<th>${esc(s)}</th>`).join('')}</tr></thead><tbody>${list.slice(pg * PER, pg * PER + PER).map((e) => `<tr><td title="${esc(e.name)}">${esc(e.name.replace(/\s*\(.*\)$/, ''))}</td>${stats.map((s) => { const v = draw.caps[e.id]?.[s] || ''; return `<td><input type="text" inputmode="numeric" maxlength="2" data-cap="${e.id}" data-s="${esc(s)}" class="${v ? 'set' : ''}" value="${esc(v)}" aria-label="${esc(`${e.name} ${s} ไม่เกิน`)}"></td>`; }).join('')}</tr>`).join('') || '<tr><td>ยังไม่มีข้อมูล</td></tr>'}</tbody></table></div>`;
  };
  // แถบซ้ายและคำสรุป (อัปเดตได้โดยไม่วาดช่องที่กำลังพิมพ์ทับ)
  const side = () => {
    $('.md').innerHTML = Object.keys(NAME).map((m) => `<div class="m ${m === see ? 'sel' : ''}" data-paper><button type="button" class="hit" data-see="${m}" aria-pressed="${m === see}" aria-label="ตั้งค่า${NAME[m]}"></button><span class="art">${m === 'card' ? '<i class="bk"></i>' : m === 'die' ? '<canvas width="200" height="200" aria-hidden="true"></canvas>' : `<i class="lk">${icon('lock')}</i>`}</span><div class="tx"><h2>${NAME[m]}</h2><p class="${draw[m] ? 'use' : ''}">${esc(about(m))}</p></div><button type="button" class="tg" role="switch" data-flip="${m}" aria-checked="${draw[m]}" aria-label="เปิด${NAME[m]}"></button></div>`).join('');
    drawD20($('.md canvas').getContext('2d'), 20, 100, 92, 78, 1, 1, themeOf(rules.theme));
    const drawnKinds = ['card', 'die'].flatMap((m) => (draw[m] ? has(m) : [])), free = kinds.filter((k) => !drawnKinds.includes(k));
    $('.all').textContent = ['card', 'die', 'lock'].some((m) => draw[m]) ? 'เปิดกี่โหมดพร้อมกันก็ได้' : 'ปิดหมด ผู้เล่นสร้างแบบเดิมทุกอย่าง';
    $('.foot').textContent = free.length ? `ผู้เล่นเลือกเอง: ${free.map(nameOf).join(' ')}` : 'ผู้เล่นสุ่มทุกหมวด';
    wrap.querySelectorAll('[data-see]').forEach((n) => n.addEventListener('click', () => { see = n.dataset.see; paint(); }));
    wrap.querySelectorAll('[data-flip]').forEach((n) => n.addEventListener('click', () => { see = n.dataset.flip; draw[see] = !draw[see]; keep.touch(); paint(); }));
  };
  const paint = () => {
    side();
    $('.bd').innerHTML = `<h2>${NAME[see]}</h2><p>${LEAD()[see]}</p><div class="pad ${draw[see] ? '' : 'off'}">${see === 'lock' ? lockBody() : pickBody()}</div>`;
    const on = (s, ev, fn) => $('.bd').querySelectorAll(s).forEach((n) => n.addEventListener(ev, () => fn(n)));
    // หมวดหนึ่งอยู่ได้โหมดเดียว กดในโหมดไหนก็ย้ายมาโหมดนั้น
    on('[data-kind]', 'click', (n) => { const k = n.dataset.kind, was = draw[see] && draw.how[k] === see; if (was) delete draw.how[k]; else draw.how[k] = see; draw[see] = true; keep.touch(); paint(); });
    on('[data-again]', 'click', (n) => { draw.again = Math.max(0, Math.min(20, draw.again + +n.dataset.again)); $('.num output').textContent = draw.again; keep.touch(); });
    on('[data-grp]', 'click', (n) => { grp = +n.dataset.grp; pg = 0; paint(); });
    on('[data-pg]', 'click', (n) => { pg += +n.dataset.pg; paint(); });
    on('[data-cap]', 'input', (n) => {
      const v = n.value = n.value.replace(/\D/g, ''), c = draw.caps[n.dataset.cap] ||= {};
      if (+v) c[n.dataset.s] = +v; else delete c[n.dataset.s];
      if (!Object.keys(c).length) delete draw.caps[n.dataset.cap];
      n.classList.toggle('set', !!+v); draw.lock = true; $('.pad').classList.remove('off'); keep.touch(); side();
    });
    on('[data-clear]', 'click', (n) => { if (confirm('ล้างผลสุ่มของทุกคนที่กำลังสร้างตัวละคร ให้สุ่มใหม่ตั้งแต่ต้น? ตัวละครที่สร้างเสร็จแล้วไม่เปลี่ยน')) busy(n, async () => { await api.clearDraws(id); waiting = 0; toast('ล้างแล้ว'); paint(); }); });
  };
  paint();
  document.fonts?.ready.then(() => { if (root.isConnected) side(); });
}
