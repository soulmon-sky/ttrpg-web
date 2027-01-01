// หน้าสร้างตัวละคร + สมุดตัวละครของผู้เล่น (ตามแบบร่างหน้า 8, 15, 18)
import { W } from './words.js';
import * as api from './api.js';
import { isSmall, busy, esc, melt, page, pickImage, toast } from './ui.js';
import { bonuses, catSet, coins, copper, parseRules, plain, speedText, partyOf } from './logic.js';
import { FX, build, chosen, twoLine, playerSees, bySlot, canAdd, missing, openTo, prune, usable, fxText } from './char.js';
import { openScroll } from './suggest.js';
import { bindSearch, entryCard, matches, openEntry, overlay, rowHint, searchBox, slotTabs } from './book.js';
import { pastBonus, pastChosen, pastShown } from './past.js';
import { MINI, lorePages, openRoll, storyPages } from './scroll.js';
import { bookIntro } from './shelf.js';
import { editCover } from './cover-edit.js';
import { openBeasts } from './beasts.js';
import { demoOf, demoStore, sample } from './demo.js';
import { addGuide } from './guide.js';
import { dress, themeOf, toBook } from './cover.js';
import { KINDS, PICK, drawRules, modeOf } from './draw.js';
import { bindDeck, deck, openDraw } from './view-draw.js';
import { icon as drawIcon } from './draw-icons.js';
import { UNLOCKS, bindUnlock, unlockButtons, unlockKey } from './unlock.js';

const stepNames = () => [[W.race, `เลือก${W.race}`, 'กดที่การ์ดเพื่อเลือก'], [W.class, `เลือก${W.class}`, `${W.class}กำหนดเลือดและช่อง${W.spell}`],
  [W.prof, W.prof, ''], [W.skill, W.skill, 'เลือกได้ตามจำนวนช่อง'], [W.spell, W.spell, 'เลือกได้ตามจำนวนช่อง'], ['สรุป', 'สรุปตัวละคร', 'เลือกแล้วจะเปลี่ยนเองไม่ได้ ต้องให้ DM แก้'],
  [W.item, `เลือก${W.item}เริ่มต้น`, 'เลือกได้ตามจำนวนของแต่ละชุด'], [`${W.class}ย่อย`, `เลือก${W.class}ย่อย`, 'เลือกได้หนึ่งอัน']];
const BASE_ORDER = [0, 1, 7, 2, 3, 4, 6, 5];
const DRAWN = { 0: ['race', 'sub'], 1: ['class'], 2: ['prof'], 3: ['skill'], 4: ['spell'] };
const FILL_FROM = 2; // เติมช่องว่างทีหลังเริ่มที่ขั้นทักษะ
const greeted = new Set(); // ห้องที่คัมภีร์คลี่ให้อ่านไปแล้วตั้งแต่เปิดเว็บรอบนี้
const TAB_COLORS = ['#c9a24a', '#921929', '#7a5a8a', '#a06a3a', '#4f7a8a', '#5a5a6a', '#4a6b45', '#8a3b52'];
const ROOM_PX = 380; // ความสูงที่หน้าขวาใส่แถวได้ เกินนี้ขึ้นหน้าใหม่ (ไม่เลื่อน)

// ชื่อหมวดยาว: แท็บกว้างขึ้นก่อน แล้วค่อยย่อตัวหนังสือ (ไม่นับสระบนล่าง)
const fitTab = (t) => { const n = t.replace(/[\u0e31\u0e34-\u0e3a\u0e47-\u0e4e]/g, '').length, w = Math.min(104, Math.max(82, n * 11 + 28)); return `--wd:${w}px;--fs:${Math.max(10, Math.min(13, (w - 28) / n * 1.62)).toFixed(1)}px`; };
// แบ่งแถวเป็นหน้าๆ ตามความสูง หัวข้อไม่ค้างอยู่ท้ายหน้า
function paginate(blocks, room = ROOM_PX) {
  const pages = [[]];
  let used = 0;
  blocks.forEach((x, i) => {
    const need = x.px + 8 + (x.head ? (blocks[i + 1]?.px || 0) + 8 : 0);
    if ((x.brk || used + need > room) && pages.at(-1).length) { pages.push([]); used = 0; }
    pages.at(-1).push(x.html);
    used += x.px + 8;
  });
  return pages;
}

// preview = DM เล่นบทผู้เล่น: สร้างตัวละคร เปิดปิดสมุด ติ๊กช่องเวทได้ครบ แต่ตัวละครเป็นตัวอย่าง ไม่ลงฐานข้อมูล (demo.js)
// peek = DM เปิดสมุดของผู้เล่น (id ตัวละคร): อ่านอย่างเดียว
export async function render({ ctx, alive, id, preview, peek }) {
  const [room, cats, entries, chars] = await Promise.all([api.getRoom(id), api.categories(id), api.entries(id), api.characters(id)]);
  if (!alive()) return;
  const opened = !!document.body.dataset.book; // หนังสือเปิดมาจากหน้าเลือกเล่มแล้ว
  delete document.body.dataset.book;
  // หมวดที่ DM สร้างเองและให้ผู้เล่นเลือก = ขั้นที่ 8 ขึ้นไป (อยู่ก่อนเผ่าถ้า DM เรียงไว้ก่อน ไม่งั้นต่อจากคลาส)
  const customs = cats.filter((c) => catSet(c).pick), at0 = cats.findIndex((c) => c.kind === 'race');
  const ids = customs.map((_, i) => i + 8), early = ids.filter((i) => cats.indexOf(customs[i - 8]) < at0);
  const ORDER = [...early, 0, 1, 7, ...ids.filter((i) => !early.includes(i)), ...BASE_ORDER.slice(3)];
  const STEPS = [...stepNames(), ...customs.map((c) => [plain(c.name), `เลือก${plain(c.name)}`, catSet(c).pick > 1 ? `เลือกได้ ${catSet(c).pick} อัน กดซ้ำเพื่อเอาออก` : 'กดที่การ์ดเพื่อเลือก'])];
  if (preview) entries.splice(0, entries.length, ...playerSees(entries));
  const data = { cats, entries, rules: parseRules(room.rules) };
  const db = preview ? demoStore(id, data.rules, entries) : api;
  let char = preview ? structuredClone(demoOf(id)) : chars.find((c) => (peek ? c.id === peek : c.owner_id === ctx.user.id && !c.is_npc));
  if (!peek) entries.splice(0, entries.length, ...openTo(entries, data.rules, char?.picks, preview ? '' : ctx.user.id));
  const lore = lorePages(room.rules, room.name), story = storyPages(room.rules);
  if (peek && !char) { location.hash = `#/room/${id}/books`; return; }
  // อยู่ในตลาดมืด: ออกไปไหนไม่ได้จนกว่าจะซื้อ
  if (!preview && !peek && char?.picks.market) { location.hash = `#/room/${id}/shop`; return; }
  let p = structuredClone(char?.picks || { level: 1 });
  let drawn = !char && !peek && [...Object.keys(KINDS), ...customs.map((c) => `m:${c.id}`)].some((k) => modeOf(data.rules, k)) ? await db.myDraws(id, ctx.user.id) : { used: 0, got: {} };
  if (opened) await melt();
  if (!alive()) return;
  const root = page('story bookstage');
  const rolled = {}; // เลข d20 ที่ทอยได้รอบล่าสุดของแต่ละหมวด {rows, val} (ไม่ได้เก็บลงฐานข้อมูล โหลดหน้าใหม่แล้วเห็นเป็นไพ่แทน)
  let fall = null; // ปิดไพ่/ลูกเต๋าที่ตกค้างอยู่บนสมุด
  let name = char?.name || '';
  let icon = char?.icon_url || '';
  let step = ORDER[0], sub = 0, turn = 0;
  let bio = char?.bio || '', bioOpen = false;
  let facing = !!char; // มือถือเห็นทีละหน้า: true = หน้ารูป/ชื่อ/ค่าพลัง, false = หน้าเลือกเผ่า คลาส ฯลฯ หรือเวท สกิล กระเป๋า
  let noteFor = ''; // การ์ดที่กำลังมีโน้ตเผ่าย่อย/คลาสพิเศษแปะข้างๆ
  let filling = false; // เติมช่องว่างหลังสร้างแล้ว: ของที่เลือกไปแล้วเปลี่ยนไม่ได้ (เว้นแต่ DM ปลดล็อก)
  let editing = false; // DM แก้ตัวละครของผู้เล่น (เฉพาะตอน peek)
  let spellUse = '', find = '';
  const wrap = root.querySelector('.wrap');
  let ready = false; // หนังสือเปิดเสร็จแล้ว ไพ่ถึงตกลงมาได้
  let stop = null; // ม้วนคัมภีร์หรือหนังสือเปิดเล่มที่ค้างอยู่
  root.cleanup = () => { stop?.(); fall?.(); };
  const book = () => toBook('me', name || 'ตัวละครใหม่', `โลก: ${room.name}`, p.cover, room.rules?.theme, true);
  const skin = () => dress(root, room.rules?.theme, book());
  skin();

  // DM ปลดล็อกอะไรให้บ้าง (unlock.js) เปลี่ยนเผ่าหรือคลาสได้แล้ว ของที่ผูกกับเผ่า/คลาสเดิมต้องเปลี่ยนตามได้ด้วย
  const free = (k) => !!char?.picks.unlock?.[k];
  const swapped = () => ['race', 'sub', 'cls'].some((k) => (p[k] || '') !== (char.picks[k] || ''));
  const locked = (kind, x) => filling && !free(unlockKey(kind)) && !swapped() && chosen(char.picks, kind).includes(x);
  const names = (ids) => (ids || []).map((x) => entries.find((e) => e.id === x)?.name).filter(Boolean);
  const byId = (x) => entries.find((e) => e.id === x);

  // ---- ระบบสุ่ม: DM เลือกหมวดที่ต้องเปิดไพ่หรือทอย d20 (เฉพาะตอนสร้างตัวละคร) ----
  const modeFor = (k) => (char || peek ? '' : modeOf(data.rules, k));
  const capText = (e) => (drawRules(data.rules).lock ? Object.entries(drawRules(data.rules).caps[e.id] || {}).filter(([, n]) => Number(n)).map(([s, n]) => `${s} ไม่เกิน ${n}`) : []);
  const card = (e) => ({ id: e.id, name: e.name, image: e.data?.image, caps: capText(e), desc: String(e.description || '').split('\n')[0].replace(/【.*?】|\[.*?\]/g, '').trim().slice(0, 130) });
  const DRAWS = ['race', 'sub', 'class', ...customs.map((c) => `m:${c.id}`), 'prof', 'skill', 'spell'];
  const drawnAt = (i) => (i >= 8 ? [`m:${customs[i - 8].id}`] : DRAWN[i] || []);
  const slots = () => {
    const b = build(p, data);
    // shortcut: สกิล/เวทข้ามคลาสที่เผ่าให้ ไม่อยู่ในกองสุ่ม เว้นแต่ของคลาสตัวเองมีไม่พอ
    const own = (mine, all, n) => (mine.length >= n ? mine : all);
    const usableNow = b.classes.filter((e) => usable(e, { raceIds: [p.race, p.sub].filter(Boolean), classIds: [e.id], level: b.level }));
    const all = { race: [b.races, 1], sub: [b.subs, 1], class: [usableNow, 1], prof: [own(b.profOwn, b.profOptions, b.profCount), b.profCount], skill: [own(b.skillOwn, b.skillOptions, b.skillCount), b.skillCount], spell: [own(b.spellOwn, b.spellOptions, b.spellCount), b.spellCount], ...Object.fromEntries(b.groups.map((g) => [g.kind, [g.options, g.count]])) };
    return DRAWS.filter((k) => modeFor(k)).map((k) => {
      const got = [...new Set(drawn.got[k] || [])];
      const opts = all[k][0].map(card);
      const have = got.filter((x) => opts.some((e) => e.id === x)), need = Math.min(all[k][1], opts.length);
      const mine = k.startsWith('m:') ? chosen(p, k) : [p[PICK[k]]].flat();
      return { k, mode: modeFor(k), need, opts, have, use: have.filter((x) => mine.includes(x)), name: k === 'sub' ? `${W.race}ย่อย` : k.startsWith('m:') ? b.groups.find((g) => g.kind === k).name : cats.find((c) => c.kind === k)?.name || KINDS[k] };
    }).filter((s) => s.need > 0 && s.opts.length);
  };
  const put = (k, ids) => {
    if (k.startsWith('m:')) p = prune({ ...p, more: { ...p.more, [k.slice(2)]: ids } }, data);
    else p = prune({ ...p, [PICK[k]]: ['race', 'sub', 'class'].includes(k) ? ids[0] || '' : ids }, data);
  };
  // ของที่สุ่มได้แล้วใส่ให้เอง: ช่องที่ยังว่าง (หรือว่างเพราะเปลี่ยนเผ่า/คลาส) ใช้อันล่าสุด
  const settle = () => {
    for (const k of DRAWS) {
      const s = slots().find((x) => x.k === k);
      if (s && s.use.length < s.need) put(k, [...s.use, ...s.have.filter((x) => !s.use.includes(x)).reverse()].slice(0, s.need));
    }
  };
  const choose = (k, x) => {
    const s = slots().find((y) => y.k === k);
    if (!s || s.use.includes(x)) return;
    put(k, [...(s.need > 1 ? s.use : []), x].slice(-s.need)); settle();
  };
  const againLeft = () => Math.max(0, drawRules(data.rules).again - drawn.used);
  const openDraws = (k) => {
    const slot = slots().find((x) => x.k === k);
    fall?.(); stop?.(); noteFor = '';
    fall = openDraw(root, { theme: themeOf(room.rules?.theme), slot, seed: `${ctx.user.id}${id}:${k}:${drawn.used}:${slot.have.length}`,
      roll: async (pool, m) => {
        drawn = await db.roll(id, k, pool, slot.need, m);
        put(k, [...slot.use, ...drawn.fresh].slice(-slot.need)); settle();
        return drawn.fresh;
      },
      land: (r) => {
        if (r) rolled[k] = { rows: r.rows.map((x) => slot.opts.find((e) => e.id === x)), val: r.val };
        if (k === 'class' && build(p, data).specialCount) noteFor = p.cls;
        if (isSmall()) root.scrollTop = 0;
        draw();
      } });
  };
  // เปิดมาเจอหมวดที่ยังไม่ได้สุ่ม: ไพ่หรือลูกเต๋าตกลงมาบนสมุดเลย
  const drop = () => {
    const s = !bioOpen && !(facing && isSmall()) && root.isConnected && !root.querySelector('.dr,.over,.lover') && slots().find((x) => drawnAt(step).includes(x.k));
    if (s && !s.have.length) openDraws(s.k);
  };
  // หน้าขวาของหมวดที่ต้องสุ่ม มีแค่ไพ่หรือลูกเต๋าที่ได้
  const deckPage = (sl, b) => {
    const of = (s, ids) => ids.map((x) => ({ k: s.k, e: s.opts.find((e) => e.id === x) })), less = sl.find((s) => s.use.length < s.need), n = againLeft();
    const again = n ? sl.filter((s) => s.use.length >= s.need && s.opts.length > s.have.length) : [];
    return `${deck(sl.flatMap((s) => of(s, s.use)), sl.flatMap((s) => of(s, s.have.filter((x) => !s.use.includes(x)))), sl.length === 1 && rolled[sl[0].k])}${noteFor && noteFor === p.cls ? sticky(b) : ''}
      <div class="bnav">${again.map((s) => `<button type="button" data-draw="${s.k}">สุ่ม${sl.length > 1 ? esc(s.name) : ''}ใหม่ (${n})</button>`).join('') || '<span></span>'}${step === 1 && b.specialCount ? `<button type="button" data-special>${W.class}พิเศษ</button>` : ''}${less ? `<button type="button" data-draw="${less.k}">${less.k === 'sub' ? `สุ่ม${W.race}ย่อย` : 'สุ่มต่อ'} ▶</button>` : '<button type="button" data-turn="1">ถัดไป ▶</button>'}</div>`;
  };
  const traits = (e) => (e?.data?.traits || []).map((t) => `<li><i class="dot ${esc(t.color)}" aria-hidden="true"></i>${esc(t.text)}${fxText(t) ? ` <em class="fx">${esc(fxText(t))}</em>` : ''}</li>`).join('');
  const sign = (n) => (n > 0 ? `+${n}` : String(n));

  const stateOf = (kind, e, b) => {
    const g = b.groups.find((x) => x.kind === kind), one = ['race', 'sub', 'cls'].includes(kind);
    if (g) {
      const have = chosen(p, kind), on = have.includes(e.id), can = on ? !locked(kind, e.id) : g.count === 1 ? !have.some((x) => locked(kind, x)) : have.length < g.count;
      return { on, off: !can, label: on ? 'เลือกแล้ว' : can ? 'เลือก' : '🔒 ล็อก' };
    }
    const on = one ? p[kind] === e.id : (p[kind] || []).includes(e.id);
    const can = kind === 'branch' ? !(p.branch || []).some((x) => x !== e.id && locked(kind, x)) : one ? usable(e, { raceIds: [p.race, p.sub].filter(Boolean), classIds: [e.id], level: b.level }) : on ? !locked(kind, e.id) : canAdd(kind, e.id, p, b);
    const off = one ? !can : on ? locked(kind, e.id) : !can;
    return { on, off, label: on ? 'เลือกแล้ว' : can ? 'เลือก' : '🔒 ล็อก' };
  };
  const hint = (kind, e) => {
    if (kind === 'branch') return e.description;
    if (kind === 'race' || kind === 'sub') return [...bonuses(e.data).map((x) => x.join(' ')), e.data?.speed && speedText(data.rules, e.data.speed), e.description].filter(Boolean).join(' · ');
    if (kind === 'cls' || kind === 'special') return `เลือด d${e.data?.die || 8} · ${e.data?.slots?.length ? `ใช้${W.spell}` : `ไม่ใช้${W.spell}`}${e.data?.condRace ? ` · เฉพาะบาง${W.race}` : ''}`;
    return rowHint(e, kind === 'spells');
  };
  const row = (kind, e, b, base) => {
    const s = stateOf(kind, e, b);
    const h = base + 6 + (twoLine(e.name) === e.name ? 0 : 18);
    return { px: h, html: `<div class="brow ${s.on ? 'on' : ''} ${s.off && !s.on ? 'off' : ''}" style="min-height:${h}px">
      <button type="button" class="bmain" data-info="${kind}" data-id="${e.id}"><b>${twoLine(esc(e.name))}</b><small>${esc(hint(kind, e))}</small></button>
      <button type="button" class="bbtn" data-pick="${kind}" data-id="${e.id}" aria-pressed="${s.on}" ${s.off ? 'disabled' : ''}>${s.label}</button></div>` };
  };
  const got = (title, from) => ({ px: 40, html: `<div class="brow on" style="min-height:40px"><div class="bmain"><b>${esc(title)}</b><small>${from}</small></div><span class="bbtn">ได้แล้ว</span></div>` });
  const headRow = (title, n = '') => ({ px: 22, head: true, html: `<div class="bhead"><span>${esc(title)}</span><span>${n}</span></div>` });
  const note = (text) => ({ px: 40, html: `<p class="muted">${text}</p>` });
  const list = (kind, items, b, h) => (items.length ? items.map((e) => row(kind, e, b, h)) : [note('ยังไม่มีรายการ')]);
  const count = (kind, n) => `${(p[kind] || []).length} / ${n}`;

  const chip = (kind, e) => (kind.startsWith('m:') ? bonuses(e.data).map((x) => x.join(' ')).concat(e.data?.speed ? speedText(data.rules, e.data.speed) : []).join(' · ') : kind === 'branch' ? '' : kind === 'race' || kind === 'sub' ? (e.data?.speed ? speedText(data.rules, e.data.speed) : '') : `เลือด d${e.data?.die || 8} · AC ${e.data?.ac || 10}`);
  // โน้ตแปะข้างการ์ด: เลือกเผ่าย่อย หรือคลาสพิเศษของเผ่า
  const sticky = (b) => {
    const [kind, title, items] = step === 0 ? ['sub', `เลือก${W.race}ย่อย`, b.subs] : ['special', `เลือก${W.class}พิเศษ ${count('special', b.specialCount)}`, b.specialCount ? b.specialOptions : []];
    return items.length ? `<div class="sticky"><div class="shd"><b>${title}</b><button type="button" data-nonote aria-label="ปิดโน้ต">✕</button></div>
      ${items.map((e) => {
        const st = stateOf(kind, e, b);
        return `<div class="srow ${st.on ? 'on' : ''}"><button type="button" data-pick="${kind}" data-id="${e.id}" aria-pressed="${st.on}" ${st.off ? 'disabled' : ''}>${st.on ? '✓ ' : st.off ? '🔒 ' : ''}${esc(e.name)}</button><button type="button" data-info="${kind}" data-id="${e.id}" aria-label="ดูรายละเอียด ${esc(e.name)}">ดู</button></div>`;
      }).join('')}</div>` : '';
  };
  // หน้าละ 4 ใบ
  const cardPages = (b) => {
    const g = b.groups[step - 8], [kind, items] = g ? [g.kind, g.options] : step === 0 ? ['race', b.races] : step === 7 ? ['branch', b.branches] : ['cls', b.classes], per = 4;
    const pages = Array.from({ length: Math.ceil(items.length / per) }, (_, i) => [`<div class="ecards">${items.slice(i * per, i * per + per).map((e) => {
      const st = stateOf(kind, e, b);
      return `<div data-kind="${kind}">${entryCard(e, { on: st.on, off: st.off, act: 'เลือก', chip: chip(kind, e), mark: st.on ? '✓ เลือกแล้ว' : st.off ? '🔒 ล็อก' : '' })}${st.on && noteFor === e.id ? sticky(b) : ''}</div>`;
    }).join('')}</div>`]);
    return pages.length ? pages : [['<p class="muted">ยังไม่มีรายการ</p>']];
  };

  // ข้อดี/ข้อเสียของเผ่าและเผ่าย่อย
  const traitBlocks = (b) => {
    const lines = [b.race, b.sub].flatMap((e) => e?.data?.traits || []), more = b.groups.flatMap((g) => g.got).filter((e) => e.data.traits?.length);
    const show = (title, lines) => (lines.length ? [headRow(title), ...lines.map((t) => ({ px: 26 + 22 * Math.floor(t.text.length / 45), html: `<ul class="traits">${traits({ data: { traits: [t] } })}</ul>` }))] : []);
    return [...show(`ข้อดี / ข้อเสียของ${W.race}`, lines), ...more.flatMap((e) => show(`ข้อดี / ข้อเสียของ ${e.name}`, e.data.traits))];
  };

  const blocks = (b) => [
    null, null,
    () => [...(b.autoProfs.length ? [headRow('ได้อัตโนมัติ'), ...b.autoProfs.map((e) => got(e.name, `จาก${W.race}/${W.class}`))] : []),
      ...(b.profCount ? [headRow('เลือกเพิ่ม', count('profs', b.profCount)), ...list('profs', b.profOptions, b, 40)] : [note(`${W.class}นี้ไม่มี${W.prof}ให้เลือกเพิ่ม`)])],
    () => (b.skillCount ? [headRow(W.skill, `${count('skills', b.skillCount)} ช่อง`), ...list('skills', b.skillOptions, b, 42)] : [note(b.cls ? `ไม่มี${W.skill}ให้เลือก` : `เลือก${W.class}ก่อน`)]),
    () => (b.spellCount ? [headRow(W.spell, `${count('spells', b.spellCount)} ช่อง`), { px: 44, html: searchBox(find) }, { px: 36, html: slotTabs(spellUse) }, ...list('spells', bySlot(b.spellOptions, spellUse).filter(matches(find)), b, 42)] : [note(`เลือก${W.class}ก่อน`)]),
    () => {
      const lack = missing(p, name, icon, b, data.rules);
      const on = stepsOf(b);
      return [...[...origin(b), ...(on.includes(2) ? [[W.prof, [...b.autoProfs.map((e) => e.name), ...names(p.profs)].join(', ')]] : []),
        ...(on.includes(3) ? [[W.skill, names(p.skills).join(', ')]] : []), ...(b.spellCount ? [[W.spell, names(p.spells).join(', ')]] : []), ...(b.kits.length ? [[`${W.item}เริ่มต้น`, names(p.start).join(', ')]] : [])]
        .map(([k, v]) => ({ px: 46, html: `<div class="bsum"><span>${k}</span><b>${esc(v || 'ยังว่าง')}</b></div>` })),
      ...traitBlocks(b),
      { px: 84, html: `${filling || editing ? '' : lack.length ? `<p class="lack">ยังขาด: ${lack.join(', ')}</p>` : ''}
        <button type="button" class="bdone" data-save ${(editing ? !name.trim() : filling ? (char.picks.race && !p.race) || (char.picks.cls && !p.cls) : lack.length) ? 'disabled' : ''}>${editing ? 'บันทึกการแก้ไข' : filling ? 'บันทึกที่เลือกเพิ่ม' : 'สร้างเสร็จ'}</button>${DRAWS.some(modeFor) ? '<small class="crd">ไอคอนบนไพ่: game-icons.net (CC BY 3.0)</small>' : ''}` }];
    },
    () => b.kits.flatMap((g) => [headRow(`ชุด${g.name}`, `${g.got.length} / ${g.count}`), ...list('start', g.options, b, 42)]),
  ][step]();

  // สมุดตัวละครหลังสร้าง: แบ่งหน้า ไม่ต้องเลื่อน
  const sheetBlocks = (b) => {
    const used = p.used || {};
    const picked = (title, ids) => [headRow(title), ...((ids || []).length ? (ids || []).map(byId).filter(Boolean).map((e) => {
      const h = twoLine(e.name) === e.name ? 50 : 68;
      return { px: h, html: `<div class="brow on" style="min-height:${h}px"><button type="button" class="bmain" data-info="view" data-id="${e.id}"><b>${twoLine(esc(e.name))}</b><small>${esc(rowHint(e, title === W.spell))}</small></button></div>` };
    }) : [{ px: 24, html: '<p class="muted">ไม่มี</p>' }])];
    const open = UNLOCKS().some(([k]) => k !== 'past' && free(k));
    const empty = (b.branches.length && !b.branch) || b.groups.some((g) => g.got.length < g.count) || (p.profs || []).length < b.profCount || (p.skills || []).length < b.skillCount || (p.spells || []).length < b.spellCount || b.kits.some((g) => g.got.length < g.count);
    return [...((empty || open) && !peek ? [{ px: 46, html: `<button type="button" class="bdone slim" data-fill>${open ? 'DM ปลดล็อกให้เปลี่ยนได้ กดเพื่อเลือก' : 'มีช่องว่าง กดเพื่อเลือกเพิ่ม'}</button>` }] : []),
      ...(b.branch ? picked(`${W.class}ย่อย`, [b.branch.id]) : []),
      ...b.groups.filter((g) => g.got.length).flatMap((g) => picked(g.name, g.got.map((e) => e.id))),
      ...(b.casts.length ? [headRow(`ช่องร่าย${W.spell}`), ...b.casts.map((c) => ({ px: 34, html: `<div class="casts"><span>ระดับ ${c.tier}</span>${Array.from({ length: c.count }, (_, i) => `<label><input type="checkbox" data-cast="${c.tier}" ${i < (used[c.tier] || 0) ? 'checked' : ''} ${peek ? 'disabled' : ''} aria-label="ใช้${W.spell}ระดับ ${c.tier} ครั้งที่ ${i + 1}"></label>`).join('')}</div>` })),
        ...(peek ? [] : [{ px: 44, html: '<button type="button" class="bdone slim" data-rest>พักยาว (คืนช่องทั้งหมด)</button>' }])] : []),
      ...(char.picks.money !== undefined ? [headRow(`กระเป๋า ${(char.picks.bag || []).length} / ${data.rules.itemSlots}`, coins(char.picks.money)),
        ...((char.picks.bag || []).length ? char.picks.bag.map((x) => ({ px: 34, html: `<div class="brow on" style="min-height:34px">${byId(x.id) ? `<button type="button" class="bmain" data-info="view" data-id="${x.id}"><b>${esc(x.name)}</b></button>` : `<div class="bmain"><b>${esc(x.name)}</b></div>`}</div>` })) : [{ px: 24, html: '<p class="muted">ว่าง</p>' }])] : []),
      ...(b.spellCount || p.spells?.length ? picked(W.spell, p.spells) : []), ...picked(W.skill, p.skills), ...picked(`${W.prof}${b.profBonus ? ` · ทอยบวก +${b.profBonus}` : ''}`, [...b.autoProfs.map((e) => e.id), ...(p.profs || [])]),
      ...(b.levelNotes.length ? [headRow('ได้จากเลเวล'), ...b.levelNotes.map((t) => note(esc(t)))] : []),
      ...(pastChosen(data.rules, p).length ? [headRow('ประวัติ'), ...pastChosen(data.rules, p).map(({ topic, opt }) => ({ px: 40, html: `<div class="brow on" style="min-height:40px"><div class="bmain"><b>${esc(opt.name)}</b><small>${esc(topic.name)}</small></div>${effect(opt)}</div>` }))] : []),
      ...traitBlocks(b)];
  };
  // ประวัติ: ตัวเลือกที่ DM ตั้งให้บวกค่า + คำถามแนะนำ + เขียนเอง; เลือกแล้วเปลี่ยนไม่ได้จน DM ปลดล็อก
  const need = (on) => `<small>${on ? 'จำเป็น' : 'ไม่ใส่ก็ได้'}</small>`;
  const effect = (o) => (o.to && Number(o.val) ? `<em class="${o.val < 0 ? 'neg' : ''}">${esc(FX[o.to] || o.to)} ${sign(Number(o.val))}</em>` : '');
  const bioBody = () => {
    const { topics, ask } = pastShown(data.rules), mine = p.past || {}, ro = peek && !editing;
    const sum = [...data.rules.stats || [], 'hp', 'ac'].map((k) => [FX[k] || k, pastBonus(data.rules, p, k)]).filter(([, n]) => n).map(([k, n]) => `${esc(k)} ${sign(n)}`).join(' · ');
    return `<div class="kick">STORY</div><h2>ประวัติตัวละคร</h2><div class="past">
      ${topics.map((t) => {
      const had = mine.picks?.[t.id], fixed = ro || (char && !editing && !p.unlock?.past && t.opts.some((o) => o.id === char.picks.past?.picks?.[t.id]));
      return `<b class="h">${esc(t.name)}${need(t.need)}</b>${t.opts.filter((o) => o.name?.trim() && (!fixed || o.id === had)).map((o) => `<button type="button" data-topic="${esc(t.id)}" data-opt="${esc(o.id)}" aria-pressed="${o.id === had}" ${fixed ? 'disabled' : ''}><span>${esc(o.name)}</span><span>${esc(o.desc || '')}</span>${effect(o)}</button>`).join('') || '<p class="muted">ยังไม่ได้เลือก</p>'}`;
    }).join('')}
      ${sum ? `<div class="sum">ได้จากประวัติ: ${sum}</div>` : ''}
      ${ask.length ? `<b class="h">ช่วยคิดประวัติ</b>${ask.map((q) => `<label>${esc(q.text)}${need(q.need)}<textarea data-said="${esc(q.id)}" rows="1" maxlength="600" ${ro ? 'readonly' : ''} placeholder="${ro ? '' : q.need ? 'ต้องเขียน' : 'ไม่เขียนก็ได้'}">${esc(mine.said?.[q.id] || '')}</textarea></label>`).join('')}` : ''}
      <label>${topics.length || ask.length ? 'เขียนเพิ่มเอง' : 'ที่มา นิสัย เป้าหมายของตัวละคร'}${need(false)}<textarea class="bio" data-bio maxlength="4000" aria-label="ประวัติตัวละคร" ${ro ? 'readonly' : ''}>${esc(bio)}</textarea></label></div>
    ${ro ? '' : char ? '<button type="button" class="bdone slim" data-savebio>บันทึกประวัติ</button>' : `<div class="help">${'จะบันทึกตอนกด "สร้างเสร็จ" ในหน้าสรุป'}</div>`}`;
  };

  // เผ่า/คลาส ที่โลกนี้มี (โลกที่ DM ไม่ได้ใส่ไว้ ไม่ต้องพูดถึง)
  const origin = (b) => [(b.races.length || b.race) && [W.race, [b.race?.name, b.sub?.name]], (b.classes.length || b.cls) && [W.class, [b.cls?.name, b.branch?.name, ...b.special.map((e) => e.name)]], ...b.groups.filter((g) => g.options.length || g.got.length).map((g) => [g.name, g.got.map((e) => e.name)])]
    .filter(Boolean).map(([k, v]) => [k, v.filter(Boolean).join(' · ')]);
  const who = (b) => `<div class="chips">${origin(b).map(([k, v]) => `<div><span>${k}</span> <b>${esc(v || '—')}</b></div>`).join('')}</div>`;
  // ขั้นที่โลกนี้มีให้เลือกจริง: ไม่มีเผ่า/คลาสก็ข้าม คลาสที่ไม่มีเวทก็ไม่แสดงขั้นเวท
  const stepsOf = (b) => {
    const free = !b.classes.length;
    const has = [b.races.length, b.classes.length, !free || b.profCount || b.autoProfs.length, !free || b.skillCount, b.spellCount || !(b.cls || free), true, b.kits.length, b.branches.length, ...b.groups.map((g) => g.options.length)];
    // หมวดที่ DM ปิดไว้: ไม่ขึ้นขั้นนั้นเลย เว้นแต่ตัวละครเลือกของในหมวดไปแล้ว
    const none = [0, 0, ...['prof', 'skill', 'spell'].map((k) => !peek && !cats.some((c) => c.kind === k && !data.rules.hideCats?.includes(c.id)) && !b[`${k}Count`]), 0];
    return ORDER.filter((i) => has[i] && !none[i]);
  };
  const draw = (real) => {
    data.fresh = !char;
    settle();
    const b = build(p, data);
    const sheet = char && !filling && !editing;
    const all = stepsOf(b);
    const tabs = filling ? all.filter((i) => i >= FILL_FROM || (i === 0 && free('race')) || (i === 1 && free('cls'))) : all;
    const lo = all.length - tabs.length;
    if (!tabs.includes(step)) step = tabs.find((i) => ORDER.indexOf(i) > ORDER.indexOf(step)) ?? tabs[0];
    const sl = sheet || bioOpen ? [] : slots().filter((s) => drawnAt(step).includes(s.k));
    const rows = bioOpen || sl.length ? null : sheet ? sheetBlocks(b) : step < 2 || step >= 7 ? null : blocks(b);
    const pages = rows ? paginate(real ? rows.map((x, i) => ({ ...x, px: real.px[i] })) : rows, real?.room ?? (sheet ? ROOM_PX - 44 : ROOM_PX)) : bioOpen || sl.length ? [[]] : cardPages(b);
    const want = sub;
    sub = Math.max(0, Math.min(sub, pages.length - 1));
    const photo = !sheet && (!filling || free('look')), stat = !sheet && (!filling || free('stats'));
    const dmbar = peek ? `<div class="dmbar"><span>เลเวล <button type="button" data-level="-1" aria-label="ลดเลเวล" ${b.level > 1 ? '' : 'disabled'}>−</button><b>${b.level}</b><button type="button" data-level="1" aria-label="เพิ่มเลเวล" ${b.level < 20 ? '' : 'disabled'}>+</button></span>
      ${editing ? '' : unlockButtons(free) + '<button type="button" data-purse>เงิน/กระเป๋า</button>'}<button type="button" data-edit>${editing ? '✕ ยกเลิกการแก้' : '✎ แก้ตัวละคร (DM)'}</button></div>` : '';
    const at = tabs.indexOf(step);
    wrap.innerHTML = `<div class="stage ${sheet ? 'sheet' : ''}" data-one="${!bioOpen && facing ? 'l' : 'r'}">
      <a class="bbar bback" href="${peek ? `#/room/${id}/books` : preview ? `#/?as=pl&room=${id}` : '#/'}">${peek ? '← กลับสมุดผู้เล่น' : '← กลับ'}</a>${peek ? '' : '<button type="button" class="bbar bcover" data-cover>แต่งปกสมุด</button>'}${!peek && char && room.rules?.shopOpen ? `<a class="bbar bshop" ${preview ? 'data-noshop' : ''} href="#/room/${id}/shop">ร้านค้า</a>` : ''}${preview ? `<div class="demobar"><span>DM กำลังดูแบบผู้เล่น ไม่บันทึกลงห้อง</span><a href="#/room/${id}">กลับห้อง DM</a><button type="button" data-demo>${char ? 'เริ่มสร้างใหม่' : 'ดูสมุดที่สร้างเสร็จ'}</button></div>` : ''}${dmbar}
      <div class="bwrap">
        <div class="shell" aria-hidden="true"></div>
        <div class="bpages">
          <section class="lp">
            <div class="polaroid p1"><button type="button" data-face ${photo ? '' : 'disabled'}>${icon ? `<img src="${esc(icon)}" alt="รูปตัวละคร">` : 'รูปตัวละคร (ต้องมี)'}</button><span>รูปตัวละคร</span></div>
            ${p.pic2 ? `<div class="polaroid p2"><button type="button" data-face2 ${photo ? '' : 'disabled'}><img src="${esc(p.pic2)}" alt="รูปที่ 2"></button><span>รูปที่ 2</span></div>`
    : photo ? '<button type="button" class="addpic" data-face2 aria-label="เพิ่มรูปที่สอง" title="เพิ่มรูปที่สอง">+</button>' : ''}
            <div class="linfo">
              <label>ชื่อตัวละคร<input type="text" data-name maxlength="60" value="${esc(name)}" placeholder="ตั้งชื่อ" ${photo ? '' : 'disabled'}></label>
              ${who(b)}
              <div class="hpbar"><b>เลือด (HP) ${b.hp || '—'}</b><b>AC ${b.ac}</b><span>${b.hp ? `${b.cls && b.hpBase === b.die ? 'd' : ''}${b.hpBase}${b.stats.some((s) => s.name === 'CON') ? ` · CON ${sign(b.mod)}` : ''}` : ''}</span></div>
              ${stat ? `<div class="points">แต้มเหลือ <b>${b.left}</b> / ${b.points}</div>` : ''}
              <div class="bstats">${b.stats.map((s) => `<div><span>${esc(s.name)}${s.cap && stat ? ` <small class="lk" title="${esc(s.cap.by)} ล็อกไว้">≤${s.max}</small>` : ''}${s.from.map(([k, n]) => ` <small class="${n < 0 ? 'neg' : ''}">${sign(n)} ${k}</small>`).join('')}</span><div>${stat ? `<button type="button" data-stat="${esc(s.name)}" data-by="-1" aria-label="ลด ${esc(s.name)}" ${s.base > s.start ? '' : 'disabled'}>−</button>` : ''}<b>${s.total}</b>${stat ? `<button type="button" data-stat="${esc(s.name)}" data-by="1" aria-label="เพิ่ม ${esc(s.name)}" ${b.left > 0 && s.base < s.max ? '' : 'disabled'}>+</button>` : ''}</div><em>${s.mod < 0 ? s.mod : '+' + s.mod}</em></div>`).join('')}</div>
              <button type="button" class="bdone toright" ${sheet ? 'data-right' : `data-step="${step}"`}>ไปหน้า${sheet ? `${W.spell} ${W.skill} กระเป๋า` : STEPS[step][0]} ▶</button>
            </div>
          </section>
          <section class="rp">
            ${bioOpen ? bioBody() : sl.length ? deckPage(sl, b) : `${sheet ? `<div class="kick">CHARACTER</div><h2>${esc(name)}</h2><div class="help">อยู่ในโลก ${esc(room.name)}${partyOf(data.rules, char.owner_id) ? ` · ปาร์ตี้ ${esc(partyOf(data.rules, char.owner_id).name)}` : ''} · เลเวล ${b.level}</div>${who(b)}`
    : `<div class="kick">STEP ${lo + at + 1} / ${lo + tabs.length}</div><h2>${STEPS[step][1]}</h2><div class="help">${step === 2 && b.profBonus ? `ทอย${W.prof}ที่ชำนาญบวก +${b.profBonus} (เลเวล ${b.level}) เว็บไม่บวกให้` : STEPS[step][2]}</div>`}
              <div class="brows">${pages[sub].join('')}</div>
              <div class="bnav"><button type="button" data-turn="-1" ${(!sheet && at > 0) || sub ? '' : 'disabled'}>◀ ก่อนหน้า</button><span>หน้า ${sub + 1} / ${pages.length}</span><button type="button" data-turn="1" ${(!sheet && at < tabs.length - 1) || sub < pages.length - 1 ? '' : 'style="visibility:hidden"'}>ถัดไป ▶</button></div>`}
          </section>
        </div>
        ${turn ? `<div class="leaf ${turn < 0 ? 'back' : ''}" aria-hidden="true"></div>` : ''}
      </div>
      <button type="button" class="btab me" data-me>รูป ชื่อ ค่าพลัง</button>${sheet ? `<button type="button" class="btab me ${bioOpen ? '' : 'on'}" data-right>${W.spell} ${W.skill} กระเป๋า</button>` : tabs.map((i, n) => `<button type="button" class="btab ${i === step && !bioOpen ? 'on' : ''}" data-step="${i}" title="${STEPS[i][0]}" style="--n:${lo + n};${fitTab(STEPS[i][0])};background:${TAB_COLORS[i] || esc(customs[i - 8].color || TAB_COLORS[(i + 3) % 8])}">${lo + n + 1} ${STEPS[i][0]}</button>`).join('')}
      ${peek ? '' : '<button type="button" class="btab dm" data-suggest>เสนอ DM</button>'}
      <button type="button" class="btab dm hist" data-hist aria-pressed="${bioOpen}">ประวัติ</button>
      ${lore.length ? `<button type="button" class="mini mlore" data-lore>${MINI}คัมภีร์โลก</button>` : ''}${story.length ? `<button type="button" class="mini mstory" data-story>${MINI}เนื้อเรื่อง</button>` : ''}
      ${entries.some((e) => e.data?.beast) ? '<button type="button" class="mini mbeast" data-beasts><span class="mbk" aria-hidden="true"></span>สารานุกรม</button>' : ''}
    </div>`;
    // ความสูงที่เดาไว้ไม่ตรงกับจอจริง: วัดทุกแถวแล้วแบ่งหน้าใหม่ จะได้ไม่มีรายการล้นจนมองไม่เห็น
    const box = rows && !real && wrap.querySelector('.rp .brows');
    if (box) {
      const shown = box.innerHTML, room = box.clientHeight + 7;
      box.innerHTML = rows.map((x) => x.html).join('');
      const px = [...box.children].map((n) => n.offsetHeight), tall = box.scrollHeight > box.clientHeight + 1;
      box.innerHTML = shown;
      if (tall && px.length === rows.length) { sub = want; return draw({ px, room }); }
    }
    turn = 0;
    wrap.querySelectorAll('[data-use]').forEach((n) => n.addEventListener('click', () => { spellUse = n.dataset.use; draw(); }));
    bind(b, pages.length);
    if (ready) drop();
    bindSearch(wrap, (v) => { find = v; sub = 0; draw(); });
  };

  const save = (patch) => db.updateCharacter(char.id, patch).then(() => Object.assign(char, structuredClone(patch)));

  const pick = (kind, x) => {
    if (kind === 'branch') p = prune({ ...p, branch: [x] }, data);
    else if (kind.startsWith('m:')) {
      const g = build(p, data).groups.find((y) => y.kind === kind), l = chosen(p, kind);
      p = prune({ ...p, more: { ...p.more, [g.id]: l.includes(x) ? l.filter((y) => y !== x) : g.count === 1 ? [x] : [...l, x] } }, data);
    }
    else if (['race', 'sub', 'cls'].includes(kind)) {
      p = prune({ ...p, [kind]: x }, data);
      const b = build(p, data);
      noteFor = (kind === 'race' && b.subs.length) || (kind === 'cls' && b.specialCount) ? x : '';
    } else {
      const l = p[kind] || [];
      p[kind] = l.includes(x) ? l.filter((y) => y !== x) : [...l, x];
      p = prune(p, data);
    }
    draw();
  };

  // รายละเอียดเต็มจอ กดเลือกได้จากในนั้น
  const info = (kind, e, b) => {
    const st = kind === 'view' ? null : stateOf(kind, e, b);
    const o = openEntry(root, e, st ? `<button type="button" class="go" data-take ${st.off || st.on ? 'disabled' : ''}>${st.on ? 'เลือกแล้ว' : st.off ? '🔒 ล็อก' : 'เลือก'}</button>` : '', { full: true });
    addGuide(o, e, cats.find((c) => c.id === e.category_id)?.kind, '.ibody');
    const kin = entries.filter((x) => x.data?.parent === e.id && cats.find((c) => c.id === x.category_id)?.kind === 'class');
    if (kin.length) o.querySelector('.ibody').insertAdjacentHTML('beforeend', `<h4>${W.class}ย่อย · เลือกได้ตอนเลเวล ${esc(data.rules.subLevel)}</h4><ul class="abil">${kin.map((x) => `<li><button type="button" class="kin" data-kin="${esc(x.id)}">${esc(x.name)}</button></li>`).join('')}</ul>`);
    o.querySelectorAll('[data-kin]').forEach((n) => n.addEventListener('click', () => info('view', byId(n.dataset.kin), b)));
    o.querySelector('[data-take]')?.addEventListener('click', () => { o.remove(); pick(kind, e.id); });
  };

  const coverDialog = () => editCover(root, { uid: ctx.user.id, name: name || 'ตัวละครใหม่', desc: `โลก: ${room.name}`, cover: p.cover, theme: themeOf(room.rules?.theme),
    save: async (cover) => {
      if (char) char.picks = await db.patchPicks(char.id, { cover });
      p.cover = cover;
      skin(); draw();
    } });

  // DM: ให้/หักเงิน และเอาของออกจากกระเป๋า
  const purse = () => {
    const bag = char.picks.bag || [];
    const o = overlay(root, `<div class="purse"><h2>เงินและกระเป๋าของ ${esc(char.name)}</h2><b>มีเงิน ${coins(char.picks.money || 0)}</b>
      <div class="coinin">${[['g', 'ทอง'], ['s', 'เงิน'], ['c', 'ทองแดง']].map(([k, t]) => `<label>${t}<input data-m="${k}" inputmode="numeric" maxlength="6" placeholder="0"></label>`).join('')}</div>
      <div><button type="button" class="go" data-pay="1">+ ให้เงิน</button> <button type="button" data-pay="-1">− หักเงิน</button></div>
      <b>กระเป๋า ${bag.length} / ${data.rules.itemSlots}</b>${bag.map((x, i) => `<div class="pitem"><span>${esc(x.name)}</span><button type="button" data-drop="${i}">เอาออก</button></div>`).join('') || '<p>ว่าง</p>'}
      <button type="button" data-close>เสร็จแล้ว</button></div>`, 'เงินและกระเป๋า');
    o.firstChild.classList.add('pursebox');
    const run = (n, fn, args) => busy(n, async () => {
      await api.rpc(fn, args);
      char = await api.getCharacter(char.id);
      p = structuredClone(char.picks);
      draw();
      purse();
    });
    o.querySelectorAll('[data-pay]').forEach((n) => n.addEventListener('click', () => {
      const v = Object.fromEntries([...o.querySelectorAll('[data-m]')].map((x) => ['m' + x.dataset.m, x.value]));
      const delta = copper(v, 'm') * +n.dataset.pay;
      if (delta) run(n, 'dm_money', { cid: char.id, delta });
    }));
    o.querySelectorAll('[data-drop]').forEach((n) => n.addEventListener('click', () => {
      if (confirm(`เอา "${bag[+n.dataset.drop].name}" ออกจากกระเป๋า?`)) run(n, 'dm_bag_drop', { cid: char.id, n: +n.dataset.drop });
    }));
  };

  function bind(b, total) {
    const on = (sel, ev, fn) => wrap.querySelectorAll(sel).forEach((n) => n.addEventListener(ev, () => fn(n)));
    const go = (s, at = 0) => { fall?.(); turn = s < step || (s === step && at < sub) ? -1 : 1; step = s; sub = at; bioOpen = facing = false; noteFor = ''; draw(); if (isSmall()) root.scrollTop = 0; };
    const face = (left) => { fall?.(); facing = left; bioOpen = false; draw(); root.scrollTop = 0; };
    on('[data-me]', 'click', () => face(true));
    on('[data-right]', 'click', () => face(false));
    on('[data-step]', 'click', (n) => go(Number(n.dataset.step)));
    on('[data-turn]', 'click', (n) => {
      const by = Number(n.dataset.turn);
      if (sub + by >= 0 && sub + by < total) go(step, sub + by);
      else if (!char || filling || editing) {
        const all = stepsOf(b);
        go(all[all.indexOf(step) + by], by < 0 ? 999 : 0);
      } // ย้อนกลับไปหน้าย่อยสุดท้ายของขั้นก่อน
    });
    on('[data-name]', 'input', (n) => { name = n.value; });
    on('[data-name]', 'change', () => setTimeout(() => draw())); // รอให้ช่องหลุดโฟกัสก่อนค่อยวาดใหม่
    on('[data-face]', 'click', (n) => busy(n, async () => { icon = (await pickImage(ctx.user.id)) || icon; draw(); }));
    on('[data-face2]', 'click', (n) => busy(n, async () => { p.pic2 = (await pickImage(ctx.user.id)) || p.pic2; draw(); }));
    on('[data-pick]', 'click', (n) => pick(n.dataset.pick, n.dataset.id));
    on('[data-info]', 'click', (n) => info(n.dataset.info, byId(n.dataset.id), b));
    // กดการ์ด = เลือก, ปุ่ม "ดูรายละเอียด" = เปิดเต็มจอ
    wrap.querySelectorAll('.brows .ecard').forEach((card) => card.addEventListener('click', (ev) => {
      const kind = card.parentElement.dataset.kind;
      const e = byId(card.querySelector('[data-view]').dataset.view);
      if (ev.target.closest('footer button')) return info(kind, e, b);
      const st = stateOf(kind, e, b);
      if (st.off) return toast('อันนี้ยังเลือกไม่ได้');
      if (!st.on || kind.startsWith('m:')) return pick(kind, e.id);
      noteFor = noteFor === e.id || kind === 'branch' ? '' : e.id;
      draw();
    }));
    on('[data-nonote]', 'click', () => { noteFor = ''; draw(); });
    on('[data-draw]', 'click', (n) => openDraws(n.dataset.draw));
    on('[data-swap]', 'click', (n) => { choose(n.dataset.kind, n.dataset.swap); draw(); });
    on('[data-special]', 'click', () => { noteFor = noteFor ? '' : p.cls; draw(); });
    bindDeck(wrap, themeOf(room.rules?.theme), (x) => { const e = byId(x); if (e) info('view', e, b); return !!e; });
    on('[data-hist]', 'click', () => { fall?.(); bioOpen = !bioOpen; turn = bioOpen ? 1 : -1; draw(); if (isSmall()) root.scrollTop = 0; });
    on('[data-bio]', 'input', (n) => { bio = n.value; });
    on('[data-savebio]', 'click', (n) => busy(n, async () => {
      char.picks = await db.patchPicks(char.id, { past: p.past || {} });
      await save({ bio });
      p = structuredClone(char.picks);
      toast('บันทึกแล้ว'); draw(); }));
    const past = (patch) => { p.past = { ...p.past, ...patch }; };
    on('[data-topic]', 'click', (n) => {
      const picks = { ...p.past?.picks }, { topic, opt } = n.dataset, top = wrap.querySelector('.past').scrollTop;
      if (picks[topic] === opt) delete picks[topic]; else picks[topic] = opt;
      past({ picks }); draw(); wrap.querySelector('.past').scrollTop = top;
    });
    on('[data-said]', 'input', (n) => past({ said: { ...p.past?.said, [n.dataset.said]: n.value } }));
    on('[data-beasts]', 'click', (n) => busy(n, () => openBeasts(root, { roomId: id, name: room.name, stats: b.stats.map((s) => s.name), seen: playerSees })));
    on('[data-lore]', 'click', (n) => { stop = openRoll(root, lore, { from: n }); });
    on('[data-story]', 'click', (n) => { stop = openRoll(root, story, { from: n, label: 'เนื้อเรื่อง' }); });
    wrap.querySelector('[data-noshop]')?.addEventListener('click', (e) => { e.preventDefault(); toast('ตัวอย่างยังเข้าร้านไม่ได้ ผู้เล่นกดแล้วจะเข้าร้านของโลกนี้'); });
    on('[data-demo]', 'click', (n) => busy(n, async () => {
      fall?.();
      if (char) { db.drop(); drawn = { used: 0, got: {} }; char = undefined; p = { level: 1 }; name = icon = bio = ''; } else {
        p = sample(data); name = 'ตัวละครตัวอย่าง';
        char = structuredClone(await db.addCharacter({ name, icon_url: '', bio: '', picks: p }));
      }
      facing = !!char; filling = bioOpen = false; step = sub = 0; turn = 1; skin(); draw();
    }));
    on('[data-cover]', 'click', () => coverDialog());
    on('[data-purse]', 'click', () => purse());
    on('[data-stat]', 'click', (n) => {
      const s = b.stats.find((x) => x.name === n.dataset.stat);
      p.stats = { ...p.stats, [s.name]: s.base + Number(n.dataset.by) };
      draw();
    });
    on('[data-save]', 'click', (n) => busy(n, async () => {
      if (filling) {
        const { race, sub, cls, profs, skills, spells, special, branch, more, start, pic2 } = p;
        const stats = Object.fromEntries(b.stats.map((s) => [s.name, s.base]));
        if (free('look')) await save({ name: name.trim().slice(0, 60) || char.name, icon_url: icon });
        char.picks = await db.patchPicks(char.id, { profs, skills, spells, special, branch, ...(more && { more }), ...(start && { start }), ...(free('race') && { race, sub }), ...(free('cls') && { cls }), ...(free('stats') && { stats }), ...(free('look') && { pic2 }) });
        p = structuredClone(char.picks);
      }
      else if (editing) {
        const picks = { ...p, stats: Object.fromEntries(b.stats.map((s) => [s.name, s.base])) };
        // ช่องเวทที่ใช้ไปเป็นของผู้เล่น ไม่เอาค่าเก่าไปทับ
        delete picks.used;
        await save({ name: name.trim().slice(0, 60), icon_url: icon });
        char.picks = await api.patchPicks(char.id, picks);
        p = structuredClone(char.picks);
      } else {
        const picks = { ...p, level: 1, stats: Object.fromEntries(b.stats.map((s) => [s.name, s.base])) };
        char = await db.addCharacter({ room_id: id, owner_id: ctx.user.id, name: name.trim().slice(0, 60), icon_url: icon, bio, picks, visible: false });
        p = structuredClone(picks);
      }
      filling = false;
      editing = false;
      sub = 0;
      toast('บันทึกแล้ว');
      draw();
    }));
    on('[data-suggest]', 'click', (n) => busy(n, () => preview ? toast('ตัวอย่างส่งข้อเสนอไม่ได้ ของผู้เล่นจะส่งมาหา DM') : openScroll(root, { roomId: id, cats: cats.filter((c) => !data.rules.hideCats?.includes(c.id)), userId: ctx.user.id, onSent: () => {
      const tab = wrap.querySelector('.btab.dm');
      tab.textContent = '✓ ส่งแล้ว';
      tab.classList.add('bump');
      setTimeout(() => { tab.textContent = 'เสนอ DM'; tab.classList.remove('bump'); }, 2000);
    } })));
    // ปุ่มของ DM: อ่านค่าล่าสุดก่อนเขียน จะได้ไม่ทับช่องเวทที่ผู้เล่นเพิ่งติ๊ก
    const dmSet = (n, patch) => busy(n, async () => {
      const fresh = (await api.characters(id)).find((c) => c.id === char.id)?.picks || char.picks;
      const picks = { ...fresh, ...patch(fresh) };
      await save({ picks });
      p = structuredClone(picks);
      draw();
    });
    on('[data-level]', 'click', (n) => {
      const level = Math.min(20, Math.max(1, b.level + Number(n.dataset.level)));
      if (editing) { p.level = level; draw(); } else dmSet(n, () => ({ level }));
    });
    bindUnlock(root, wrap, char?.name, free, (n, ks) => dmSet(n, (now) => ({ unlock: { ...now.unlock, ...ks } })));
    on('[data-edit]', 'click', () => {
      editing = !editing;
      p = structuredClone(char.picks); name = char.name; icon = char.icon_url || '';
      go(ORDER[0]);
    });
    on('[data-fill]', 'click', () => { filling = true; const g = b.groups.findIndex((x) => x.got.length < x.count); go(g >= 0 ? g + 8 : b.branches.length && !b.branch ? 7 : free('race') ? 0 : free('cls') ? 1 : b.kits.some((k) => k.got.length < k.count) && (p.profs || []).length >= b.profCount && (p.skills || []).length >= b.skillCount && (p.spells || []).length >= b.spellCount ? 6 : FILL_FROM); if (isSmall() && UNLOCKS().filter(([k]) => free(k)).every(([k]) => k === 'stats' || k === 'look') && (free('stats') || free('look'))) face(true); });
    const cast = (used, n) => busy(n, async () => { char.picks = await db.patchPicks(char.id, { used }); p = { ...structuredClone(char.picks), past: p.past }; draw(); });
    on('[data-cast]', 'change', (n) => {
      const used = { ...p.used, [n.dataset.cast]: wrap.querySelectorAll(`[data-cast="${n.dataset.cast}"]:checked`).length };
      cast(used, n);
    });
    on('[data-rest]', 'click', (n) => cast({}, n));
  }
  draw();
  // ตัวหนังสือโหลดเสร็จทีหลัง ความสูงแถวเปลี่ยน แบ่งหน้าอีกรอบ (เฉพาะหน้าอ่าน ไม่มีช่องกำลังพิมพ์ให้หลุด)
  document.fonts.ready.then(() => { if (root.isConnected && char && !filling && !editing && !bioOpen) draw(); });
  const greet = preview || !greeted.has(id); // DM ดูตัวอย่าง: เห็นหนังสือปิด คัมภีร์ แล้วเปิดเล่ม เหมือนผู้เล่นเข้าครั้งแรกทุกครั้ง
  if (!preview) greeted.add(id);
  const begin = () => { if (!root.isConnected) return; if (root.querySelector('.lover')) return setTimeout(begin, 300); ready = true; drop(); };
  if (!opened && greet && !peek) stop = bookIntro(root, book(), (next) => openRoll(root, lore, { done: next }), begin, !!char);
  else if (!peek) setTimeout(begin, opened ? 900 : 300);
}
