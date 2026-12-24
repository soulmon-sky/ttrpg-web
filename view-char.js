// หน้าสร้างตัวละคร + สมุดตัวละครของผู้เล่น (ตามแบบร่างหน้า 8, 15, 18)
import * as api from './api.js';
import { busy, esc, page, pickImage, toast } from './ui.js';
import { formatInvite, parseRules, speedText } from './logic.js';
import { build, twoLine, playerSees, bySlot, canAdd, missing, prune, richDesc, usable, fxText } from './char.js';
import { openScroll } from './suggest.js';
import { bindSearch, entryCard, matches, openEntry, overlay, rowHint, searchBox, slotTabs } from './book.js';
import { takeCover } from './fx.js';
import { coins, copper } from './logic.js';
import { COVERS, coverEdge, coverKey, coverSrc, paintCovers } from './cover.js';

const STEPS = [['เผ่า', 'เลือกเผ่า', 'กดที่การ์ดเพื่อเลือก'], ['คลาส', 'เลือกคลาส', 'คลาสกำหนดเลือดและช่องเวท'],
  ['ทักษะ', 'ทักษะ', 'ทักษะมี +2 ตอนเล่น เว็บไม่บวกให้'], ['สกิล', 'สกิล', 'เลือกได้ตามจำนวนช่อง'], ['เวท', 'เวท', 'เลือกได้ตามจำนวนช่อง'], ['สรุป', 'สรุปตัวละคร', 'เลือกแล้วจะเปลี่ยนเองไม่ได้ ต้องให้ DM แก้']];
const FILL_FROM = 2; // เติมช่องว่างทีหลังเริ่มที่ขั้นทักษะ
const SPELL_STEP = 4;
const TAB_COLORS = ['#c9a24a', '#921929', '#7a5a8a', '#a06a3a', '#4f7a8a', '#5a5a6a'];
const ROOM_PX = 380; // ความสูงที่หน้าขวาใส่แถวได้ เกินนี้ขึ้นหน้าใหม่ (ไม่เลื่อน)

// แบ่งแถวเป็นหน้าๆ ตามความสูง หัวข้อไม่ค้างอยู่ท้ายหน้า
export function paginate(blocks, room = ROOM_PX) {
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

// preview = DM ดูมุมมองผู้เล่นใหม่: ลองเลือกได้ แต่ไม่บันทึกและไม่อัปโหลดอะไร
// peek = DM เปิดสมุดของผู้เล่น (id ตัวละคร): อ่านอย่างเดียว
export async function render({ ctx, alive, id, preview, peek }) {
  const [room, cats, entries, chars, members] = await Promise.all([api.getRoom(id), api.categories(id), api.entries(id), api.characters(id), api.members(id)]);
  if (!alive()) return;
  delete document.body.dataset.book;
  const root = page('story bookstage');
  if (preview) entries.splice(0, entries.length, ...playerSees(entries));
  const data = { cats, entries, rules: parseRules(room.rules) };
  const noSave = () => toast('โหมดดูมุมมองผู้เล่น ไม่บันทึกอะไร');
  let char = preview ? undefined : chars.find((c) => (peek ? c.id === peek : c.owner_id === ctx.user.id && !c.is_npc));
  if (peek && !char) { location.hash = `#/room/${id}/books`; return; }
  // อยู่ในตลาดมืด: ออกไปไหนไม่ได้จนกว่าจะซื้อ
  if (!preview && !peek && char?.picks.market) { location.hash = `#/room/${id}/shop`; return; }
  let p = structuredClone(char?.picks || { level: 1 });
  let name = char?.name || '';
  let icon = char?.icon_url || '';
  let step = 0, sub = 0, first = true, turn = 0;
  let bio = char?.bio || '', bioOpen = false;
  let noteFor = ''; // การ์ดที่กำลังมีโน้ตเผ่าย่อย/คลาสพิเศษแปะข้างๆ
  let filling = false; // เติมช่องว่างหลังสร้างแล้ว: ของที่เลือกไปแล้วเปลี่ยนไม่ได้ (เว้นแต่ DM ปลดล็อก)
  let editing = false; // DM แก้ตัวละครของผู้เล่น (เฉพาะตอน peek)
  let spellUse = '', find = '';
  const wrap = root.querySelector('.wrap');
  const fit = () => root.style.setProperty('--k', Math.min(innerWidth / 1280, innerHeight / 820));
  fit();
  addEventListener('resize', fit);
  root.cleanup = () => removeEventListener('resize', fit);

  const locked = (kind, x) => filling && !char.picks.unlock?.[kind] && (char.picks[kind] || []).includes(x);
  const names = (ids) => (ids || []).map((x) => entries.find((e) => e.id === x)?.name).filter(Boolean);
  const byId = (x) => entries.find((e) => e.id === x);
  const traits = (e) => (e?.data?.traits || []).map((t) => `<li><i class="dot ${esc(t.color)}" aria-hidden="true"></i>${esc(t.text)}${fxText(t) ? ` <em class="fx">${esc(fxText(t))}</em>` : ''}</li>`).join('');
  const sign = (n) => (n > 0 ? `+${n}` : String(n));

  const stateOf = (kind, e, b) => {
    const one = ['race', 'sub', 'cls'].includes(kind);
    const on = one ? p[kind] === e.id : (p[kind] || []).includes(e.id);
    const can = one ? usable(e, { raceIds: [p.race, p.sub].filter(Boolean), classIds: [e.id], level: b.level }) : on ? !locked(kind, e.id) : canAdd(kind, e.id, p, b);
    const off = one ? !can : on ? locked(kind, e.id) : !can;
    return { on, off, label: on ? 'เลือกแล้ว' : can ? 'เลือก' : '🔒 ล็อก' };
  };
  const hint = (kind, e) => {
    if (kind === 'race' || kind === 'sub') return [e.data?.bonusStat && `${e.data.bonusStat} ${e.data.bonus || ''}`, e.data?.speed && speedText(data.rules, e.data.speed), e.description].filter(Boolean).join(' · ');
    if (kind === 'cls' || kind === 'special') return `เลือด d${e.data?.die || 8} · ${e.data?.slots?.length ? 'ใช้เวท' : 'ไม่ใช้เวท'}${e.data?.condRace ? ' · เฉพาะบางเผ่า' : ''}`;
    return rowHint(e, kind === 'spells');
  };
  const row = (kind, e, b, base) => {
    const s = stateOf(kind, e, b);
    const h = base + (twoLine(e.name) === e.name ? 0 : 18);
    return { px: h, html: `<div class="brow ${s.on ? 'on' : ''} ${s.off && !s.on ? 'off' : ''}" style="min-height:${h}px">
      <button type="button" class="bmain" data-info="${kind}" data-id="${e.id}"><b>${twoLine(esc(e.name))}</b><small>${esc(hint(kind, e))}</small></button>
      <button type="button" class="bbtn" data-pick="${kind}" data-id="${e.id}" aria-pressed="${s.on}" ${s.off ? 'disabled' : ''}>${s.label}</button></div>` };
  };
  const got = (title, from) => ({ px: 40, html: `<div class="brow on" style="min-height:40px"><div class="bmain"><b>${esc(title)}</b><small>${from}</small></div><span class="bbtn">ได้แล้ว</span></div>` });
  const headRow = (title, n = '') => ({ px: 22, head: true, html: `<div class="bhead"><span>${esc(title)}</span><span>${n}</span></div>` });
  const note = (text) => ({ px: 40, html: `<p class="muted">${text}</p>` });
  const list = (kind, items, b, h) => (items.length ? items.map((e) => row(kind, e, b, h)) : [note('ยังไม่มีรายการ')]);
  const count = (kind, n) => `${(p[kind] || []).length} / ${n}`;

  const chip = (kind, e) => (kind === 'race' || kind === 'sub' ? (e.data?.speed ? speedText(data.rules, e.data.speed) : '') : `เลือด d${e.data?.die || 8} · AC ${e.data?.ac || 10}`);
  // โน้ตแปะข้างการ์ด: เลือกเผ่าย่อย หรือคลาสพิเศษของเผ่า
  const sticky = (b) => {
    const [kind, title, items] = step === 0 ? ['sub', 'เลือกเผ่าพันธุ์', b.subs] : ['special', `เลือกคลาสพิเศษ ${count('special', b.specialCount)}`, b.specialCount ? b.specialOptions : []];
    return items.length ? `<div class="sticky"><div class="shd"><b>${title}</b><button type="button" data-nonote aria-label="ปิดโน้ต">✕</button></div>
      ${items.map((e) => {
        const st = stateOf(kind, e, b);
        return `<div class="srow ${st.on ? 'on' : ''}"><button type="button" data-pick="${kind}" data-id="${e.id}" aria-pressed="${st.on}" ${st.off ? 'disabled' : ''}>${st.on ? '✓ ' : st.off ? '🔒 ' : ''}${esc(e.name)}</button><button type="button" data-info="${kind}" data-id="${e.id}" aria-label="ดูรายละเอียด ${esc(e.name)}">ดู</button></div>`;
      }).join('')}</div>` : '';
  };
  // หน้าละ 4 ใบ
  const cardPages = (b) => {
    const [kind, items] = step === 0 ? ['race', b.races] : ['cls', b.classes];
    const pages = Array.from({ length: Math.ceil(items.length / 4) }, (_, i) => [`<div class="ecards">${items.slice(i * 4, i * 4 + 4).map((e) => {
      const st = stateOf(kind, e, b);
      return `<div data-kind="${kind}">${entryCard(e, { on: st.on, off: st.off, act: 'เลือก', chip: chip(kind, e), mark: st.on ? '✓ เลือกแล้ว' : st.off ? '🔒 ล็อก' : '' })}${st.on && noteFor === e.id ? sticky(b) : ''}</div>`;
    }).join('')}</div>`]);
    return pages.length ? pages : [['<p class="muted">ยังไม่มีรายการ</p>']];
  };

  // ข้อดี/ข้อเสียของเผ่าและเผ่าย่อย
  const traitBlocks = (b) => {
    const lines = [b.race, b.sub].flatMap((e) => e?.data?.traits || []);
    return lines.length ? [headRow('ข้อดี / ข้อเสียของเผ่า'), ...lines.map((t) => ({ px: 26 + 22 * Math.floor(t.text.length / 45), html: `<ul class="traits">${traits({ data: { traits: [t] } })}</ul>` }))] : [];
  };

  const blocks = (b) => [
    null, null,
    () => [...(b.autoProfs.length ? [headRow('ได้อัตโนมัติ'), ...b.autoProfs.map((e) => got(e.name, 'จากเผ่า/คลาส'))] : []),
      ...(b.profCount ? [headRow('เลือกเพิ่ม', count('profs', b.profCount)), ...list('profs', b.profOptions, b, 40)] : [note('คลาสนี้ไม่มีทักษะให้เลือกเพิ่ม')])],
    () => (b.skillCount ? [headRow('สกิล', `${count('skills', b.skillCount)} ช่อง`), ...list('skills', b.skillOptions, b, 42)] : [note(b.cls ? 'ไม่มีสกิลให้เลือก' : 'เลือกคลาสก่อน')]),
    () => (b.spellCount ? [headRow('เวท', `${count('spells', b.spellCount)} ช่อง`), { px: 44, html: searchBox(find) }, { px: 36, html: slotTabs(spellUse) }, ...list('spells', bySlot(b.spellOptions, spellUse).filter(matches(find)), b, 42)] : [note('เลือกคลาสก่อน')]),
    () => {
      const lack = missing(p, name, icon, b);
      return [...[['เผ่า', [b.race?.name, b.sub?.name].filter(Boolean).join(' · ')], ['คลาส', [b.cls?.name, ...b.special.map((e) => e.name)].filter(Boolean).join(' · ')],
        ['ทักษะ', [...b.autoProfs.map((e) => e.name), ...names(p.profs)].join(', ')], ['สกิล', names(p.skills).join(', ')], ...(b.spellCount ? [['เวท', names(p.spells).join(', ')]] : [])]
        .map(([k, v]) => ({ px: 46, html: `<div class="bsum"><span>${k}</span><b>${esc(v || 'ยังว่าง')}</b></div>` })),
      ...traitBlocks(b),
      { px: 84, html: `${filling || editing ? '' : lack.length ? `<p class="lack">ยังขาด: ${lack.join(', ')}</p>` : ''}
        <button type="button" class="bdone" data-save ${preview || (editing ? !name.trim() : lack.length && !filling) ? 'disabled' : ''}>${preview ? 'DM ดูตัวอย่าง กดสร้างไม่ได้' : editing ? 'บันทึกการแก้ไข' : filling ? 'บันทึกที่เลือกเพิ่ม' : 'สร้างเสร็จ'}</button>` }];
    },
  ][step]();

  // สมุดตัวละครหลังสร้าง: แบ่งหน้า ไม่ต้องเลื่อน
  const sheetBlocks = (b) => {
    const used = p.used || {};
    const picked = (title, ids) => [headRow(title), ...((ids || []).length ? (ids || []).map(byId).filter(Boolean).map((e) => {
      const h = twoLine(e.name) === e.name ? 42 : 60;
      return { px: h, html: `<div class="brow on" style="min-height:${h}px"><button type="button" class="bmain" data-info="view" data-id="${e.id}"><b>${twoLine(esc(e.name))}</b><small>${esc(rowHint(e, title === 'เวท'))}</small></button></div>` };
    }) : [{ px: 24, html: '<p class="muted">ไม่มี</p>' }])];
    const open = p.unlock?.spells || p.unlock?.skills;
    const empty = (p.profs || []).length < b.profCount || (p.skills || []).length < b.skillCount || (p.spells || []).length < b.spellCount;
    return [...((empty || open) && !peek ? [{ px: 46, html: `<button type="button" class="bdone slim" data-fill>${open ? 'DM ปลดล็อกให้เปลี่ยนได้ กดเพื่อเลือก' : 'มีช่องว่าง กดเพื่อเลือกเพิ่ม'}</button>` }] : []),
      ...(b.casts.length ? [headRow('ช่องร่ายเวท'), ...b.casts.map((c) => ({ px: 34, html: `<div class="casts"><span>ระดับ ${c.tier}</span>${Array.from({ length: c.count }, (_, i) => `<label><input type="checkbox" data-cast="${c.tier}" ${i < (used[c.tier] || 0) ? 'checked' : ''} ${peek ? 'disabled' : ''} aria-label="ใช้เวทระดับ ${c.tier} ครั้งที่ ${i + 1}"></label>`).join('')}</div>` })),
        ...(peek ? [] : [{ px: 44, html: '<button type="button" class="bdone slim" data-rest>พักยาว (คืนช่องทั้งหมด)</button>' }])] : []),
      ...(char.picks.money !== undefined ? [headRow(`กระเป๋า ${(char.picks.bag || []).length} / ${data.rules.itemSlots}`, coins(char.picks.money)),
        ...((char.picks.bag || []).length ? char.picks.bag.map((x) => ({ px: 34, html: `<div class="brow on" style="min-height:34px">${byId(x.id) ? `<button type="button" class="bmain" data-info="view" data-id="${x.id}"><b>${esc(x.name)}</b></button>` : `<div class="bmain"><b>${esc(x.name)}</b></div>`}</div>` })) : [{ px: 24, html: '<p class="muted">ว่าง</p>' }])] : []),
      ...(b.spellCount || p.spells?.length ? picked('เวท', p.spells) : []), ...picked('สกิล', p.skills), ...picked('ทักษะ', [...b.autoProfs.map((e) => e.id), ...(p.profs || [])]),
      ...(b.levelNotes.length ? [headRow('ได้จากเลเวล'), ...b.levelNotes.map((t) => note(esc(t)))] : []),
      ...traitBlocks(b)];
  };
  const bioBody = () => `<div class="kick">STORY</div><h2>ประวัติตัวละคร</h2>
    <textarea class="bio" data-bio maxlength="4000" placeholder="เขียนที่มา นิสัย เป้าหมายของตัวละคร" aria-label="ประวัติตัวละคร" ${peek ? 'readonly' : ''}>${esc(bio)}</textarea>
    ${peek ? '' : char ? `<button type="button" class="bdone slim" data-savebio>บันทึกประวัติ</button>` : `<div class="help">${preview ? 'โหมดดูตัวอย่าง ไม่บันทึก' : 'จะบันทึกตอนกด "สร้างเสร็จ" ในหน้าสรุป'}</div>`}`;

  const draw = () => {
    const b = build(p, data);
    const sheet = char && !filling && !editing;
    const c = coverKey(p.cover?.c);
    const pages = bioOpen ? [[]] : sheet ? paginate(sheetBlocks(b)) : step < 2 ? cardPages(b) : paginate(blocks(b));
    sub = Math.max(0, Math.min(sub, pages.length - 1));
    const lo = filling ? FILL_FROM : 0;
    const photo = !(sheet || filling);
    const toggle = (k, label) => `<button type="button" data-unlock="${k}" aria-pressed="${!!p.unlock?.[k]}">${p.unlock?.[k] ? '●' : '○'} ${label}</button>`;
    const dmbar = peek ? `<div class="dmbar"><span>เลเวล <button type="button" data-level="-1" aria-label="ลดเลเวล" ${b.level > 1 ? '' : 'disabled'}>−</button><b>${b.level}</b><button type="button" data-level="1" aria-label="เพิ่มเลเวล" ${b.level < 20 ? '' : 'disabled'}>+</button></span>
      ${editing ? '' : toggle('spells', 'สลับเวท') + toggle('skills', 'ปลดล็อกสกิล') + '<button type="button" data-purse>เงิน/กระเป๋า</button>'}<button type="button" data-edit>${editing ? '✕ ยกเลิกการแก้' : '✎ แก้ตัวละคร (DM)'}</button></div>` : '';
    // คลาสที่ไม่มีเวท: ไม่แสดงแถบและขั้นเวท
    const tabs = STEPS.map((_, i) => i).filter((i) => i >= lo && !(i === SPELL_STEP && b.cls && !b.spellCount));
    const at = tabs.indexOf(step);
    wrap.innerHTML = `<div class="stage ${first ? 'open' : ''}" style="--edge:linear-gradient(90deg,${coverEdge(c)[0]},${coverEdge(c)[1]} 50%,${coverEdge(c)[0]})">
      <a class="bbar bback" href="${peek ? `#/room/${id}/books` : preview ? `#/room/${id}` : '#/'}">${peek ? '← กลับสมุดผู้เล่น' : preview ? '← กลับห้อง DM (มุมมองผู้เล่น)' : '← กลับ'}</a>${peek ? '' : '<button type="button" class="bbar bcover" data-cover>แต่งปกสมุด</button>'}${!peek && !preview && char && room.rules?.shopOpen ? `<a class="bbar bshop" href="#/room/${id}/shop">ร้านค้า</a>` : ''}${dmbar}
      <div class="bwrap">
        <div class="shell" aria-hidden="true"></div>
        <div class="bpages">
          <section class="lp">
            <div class="polaroid p1"><button type="button" data-face ${photo ? '' : 'disabled'}>${icon ? `<img src="${esc(icon)}" alt="รูปตัวละคร">` : 'รูปตัวละคร (ต้องมี)'}</button><span>รูปตัวละคร</span></div>
            ${p.pic2 ? `<div class="polaroid p2"><button type="button" data-face2 ${photo ? '' : 'disabled'}><img src="${esc(p.pic2)}" alt="รูปที่ 2"></button><span>รูปที่ 2</span></div>`
    : photo ? '<button type="button" class="addpic" data-face2 aria-label="เพิ่มรูปที่สอง" title="เพิ่มรูปที่สอง">+</button>' : ''}
            <div class="linfo">
              <label>ชื่อตัวละคร<input type="text" data-name maxlength="60" value="${esc(name)}" placeholder="ตั้งชื่อ" ${photo ? '' : 'disabled'}></label>
              <div class="chips"><div><span>เผ่า</span> <b>${esc([b.race?.name, b.sub?.name].filter(Boolean).join(' · ') || '—')}</b></div><div><span>คลาส</span> <b>${esc([b.cls?.name, ...b.special.map((e) => e.name)].filter(Boolean).join(' · ') || '—')}</b></div></div>
              <div class="hpbar"><b>เลือด (HP) ${b.hp || '—'}</b><b>AC ${b.ac}</b><span>${b.hp ? `${b.hpBase === b.die ? 'd' : ''}${b.hpBase} · CON ${sign(b.mod)}` : ''}</span></div>
              ${photo ? `<div class="points">แต้มเหลือ <b>${b.left}</b> / ${b.points}</div>` : ''}
              <div class="bstats">${b.stats.map((s) => `<div><span>${esc(s.name)}${s.from.map(([k, n]) => ` <small class="${n < 0 ? 'neg' : ''}">${k} ${sign(n)}</small>`).join('')}</span><div>${photo ? `<button type="button" data-stat="${esc(s.name)}" data-by="-1" aria-label="ลด ${esc(s.name)}" ${s.base > s.start ? '' : 'disabled'}>−</button>` : ''}<b>${s.total}</b>${photo ? `<button type="button" data-stat="${esc(s.name)}" data-by="1" aria-label="เพิ่ม ${esc(s.name)}" ${b.left > 0 && s.base < s.max ? '' : 'disabled'}>+</button>` : ''}</div><em>${s.mod < 0 ? s.mod : '+' + s.mod}</em></div>`).join('')}</div>
            </div>
          </section>
          <section class="rp">
            ${bioOpen ? bioBody() : `${sheet ? `<div class="kick">CHARACTER</div><h2>${esc(name)}</h2><div class="help">อยู่ในโลก ${esc(room.name)} · เลเวล ${b.level}</div>`
    : `<div class="kick">STEP ${lo + at + 1} / ${lo + tabs.length}</div><h2>${STEPS[step][1]}</h2><div class="help">${STEPS[step][2]}</div>`}
              <div class="brows">${pages[sub].join('')}</div>
              <div class="bnav"><button type="button" data-turn="-1" ${(!sheet && at > 0) || sub ? '' : 'disabled'}>◀ ก่อนหน้า</button><span>หน้า ${sub + 1} / ${pages.length}</span><button type="button" data-turn="1" ${(!sheet && at < tabs.length - 1) || sub < pages.length - 1 ? '' : 'style="visibility:hidden"'}>ถัดไป ▶</button></div>`}
          </section>
        </div>
        ${[60, 170, 280, 390, 500].map((y) => `<div class="ring" aria-hidden="true" style="top:${y}px"></div>`).join('')}
        ${turn && !first ? `<div class="leaf ${turn < 0 ? 'back' : ''}" aria-hidden="true"></div>` : ''}
        ${first ? `<div class="lf" aria-hidden="true"></div><div class="cv" aria-hidden="true"><div><img src="${coverSrc(c)}" data-tint="${c}" alt=""><b>${esc(name || 'ตัวละครใหม่')}</b></div><div></div></div>` : ''}
      </div>
      ${sheet ? '' : tabs.map((i, n) => `<button type="button" class="btab ${i === step && !bioOpen ? 'on' : ''}" data-step="${i}" style="top:${116 + (lo + n) * 68}px;background:${TAB_COLORS[i]}">${lo + n + 1} ${STEPS[i][0]}</button>`).join('')}
      ${peek ? '' : '<button type="button" class="btab dm" data-suggest>เสนอ DM</button>'}
      <button type="button" class="btab dm hist" data-hist aria-pressed="${bioOpen}">ประวัติตัวละคร</button>
    </div>`;
    paintCovers(wrap);
    if (first) takeCover(wrap);
    first = false;
    turn = 0;
    wrap.querySelectorAll('[data-use]').forEach((n) => n.addEventListener('click', () => { spellUse = n.dataset.use; draw(); }));
    bind(b, pages.length);
    bindSearch(wrap, (v) => { find = v; sub = 0; draw(); });
  };

  const save = (patch) => api.updateCharacter(char.id, patch).then(() => Object.assign(char, structuredClone(patch)));

  const pick = (kind, x) => {
    if (['race', 'sub', 'cls'].includes(kind)) {
      p = prune({ ...p, [kind]: x }, data);
      const b = build(p, data);
      noteFor = (kind === 'race' && b.subs.length) || (kind === 'cls' && b.specialCount) ? x : '';
    } else {
      const l = p[kind] || [];
      p[kind] = l.includes(x) ? l.filter((y) => y !== x) : [...l, x];
      if (kind === 'special') p = prune(p, data);
    }
    draw();
  };

  // รายละเอียดเต็มจอ กดเลือกได้จากในนั้น
  const info = (kind, e, b) => {
    const st = kind === 'view' ? null : stateOf(kind, e, b);
    const o = openEntry(root, e, st ? `<button type="button" class="go" data-take ${st.off || st.on ? 'disabled' : ''}>${st.on ? 'เลือกแล้ว' : st.off ? '🔒 ล็อก' : 'เลือก'}</button>` : '', { full: true });
    o.querySelector('[data-take]')?.addEventListener('click', () => { o.remove(); pick(kind, e.id); });
  };

  const coverDialog = () => {
    const c = coverKey(p.cover?.c);
    const art = p.cover?.art;
    const o = overlay(root, `<div class="cbook"><img src="${coverSrc(c)}" data-tint="${c}" alt="">${art ? `<img class="art" src="${esc(art)}" alt="รูปปก">` : '<div class="art">+ ใส่รูป<br>900 × 1670 px</div>'}
        <span style="left:29%;top:7.5%;width:42%">${esc(name || '[ชื่อตัวละคร]')}</span><span style="left:41%;top:71.5%;width:27%">${members.filter((m) => m.role === 'player').length} คน</span>
        <span style="left:32.4%;top:79.6%;width:43%">โลก: ${esc(room.name)}</span><span style="left:32.4%;top:87.8%;width:43%">รหัส: ${esc(formatInvite(room.invite_code))}</span></div>
      <div class="cpanel"><h2>แต่งปกสมุด</h2><b>สีสมุด</b><label class="anycolor"><input type="color" data-anycolor value="${coverEdge(c)[1]}" aria-label="เลือกสีสมุด"></label>
        <b>รูปปก <small>(คนละรูปกับรูปตัวละคร)</small></b><button type="button" data-art>เลือกรูปปก</button><small>ขนาดแนะนำ 900 × 1670 px<br>PNG พื้นโปร่งใส จะเห็นหนังของปกด้านหลัง</small>
        ${art ? '<button type="button" data-noart>เอารูปปกออก</button>' : ''}<button type="button" class="go" data-close>เสร็จแล้ว</button></div>`, 'แต่งปกสมุด');
    o.firstChild.classList.add('coverbox');
    paintCovers(o);
    const set = async (patch) => {
      const cover = { c, art, ...patch };
      if (char && !filling && !editing) await save({ picks: { ...p, cover } });
      p.cover = cover;
      draw();
      coverDialog();
    };
    o.querySelector('[data-anycolor]').addEventListener('change', (e) => busy(e.target, () => set({ c: e.target.value })));
    o.querySelector('[data-art]').addEventListener('click', (e) => busy(e.target, async () => { if (preview) return noSave(); const url = await pickImage(ctx.user.id); if (url) await set({ art: url }); }));
    o.querySelector('[data-noart]')?.addEventListener('click', (e) => busy(e.target, () => set({ art: '' })));
  };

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
    const go = (s, at = 0) => { turn = s < step || (s === step && at < sub) ? -1 : 1; step = s; sub = at; bioOpen = false; noteFor = ''; draw(); };
    on('[data-step]', 'click', (n) => go(Number(n.dataset.step)));
    on('[data-turn]', 'click', (n) => {
      const by = Number(n.dataset.turn);
      if (sub + by >= 0 && sub + by < total) go(step, sub + by);
      else if (!char || filling || editing) {
        let to = step + by;
        if (to === SPELL_STEP && b.cls && !b.spellCount) to += by;
        go(to, by < 0 ? 999 : 0);
      } // ย้อนกลับไปหน้าย่อยสุดท้ายของขั้นก่อน
    });
    on('[data-name]', 'input', (n) => { name = n.value; });
    on('[data-name]', 'change', () => setTimeout(draw)); // รอให้ช่องหลุดโฟกัสก่อนค่อยวาดใหม่
    on('[data-face]', 'click', (n) => busy(n, async () => { if (preview) return noSave(); icon = (await pickImage(ctx.user.id)) || icon; draw(); }));
    on('[data-face2]', 'click', (n) => busy(n, async () => { if (preview) return noSave(); p.pic2 = (await pickImage(ctx.user.id)) || p.pic2; draw(); }));
    on('[data-pick]', 'click', (n) => pick(n.dataset.pick, n.dataset.id));
    on('[data-info]', 'click', (n) => info(n.dataset.info, byId(n.dataset.id), b));
    // กดการ์ด = เลือก, ปุ่ม "ดูรายละเอียด" = เปิดเต็มจอ
    wrap.querySelectorAll('.brows .ecard').forEach((card) => card.addEventListener('click', (ev) => {
      const kind = card.parentElement.dataset.kind;
      const e = byId(card.querySelector('[data-view]').dataset.view);
      if (ev.target.closest('footer button')) return info(kind, e, b);
      const st = stateOf(kind, e, b);
      if (st.off) return toast('อันนี้ยังเลือกไม่ได้');
      if (!st.on) return pick(kind, e.id);
      noteFor = noteFor === e.id ? '' : e.id;
      draw();
    }));
    on('[data-nonote]', 'click', () => { noteFor = ''; draw(); });
    on('[data-hist]', 'click', () => { bioOpen = !bioOpen; turn = bioOpen ? 1 : -1; draw(); });
    on('[data-bio]', 'input', (n) => { bio = n.value; });
    on('[data-savebio]', 'click', (n) => busy(n, async () => { await save({ bio }); toast('บันทึกแล้ว'); }));
    on('[data-cover]', 'click', () => coverDialog());
    on('[data-purse]', 'click', () => purse());
    on('[data-stat]', 'click', (n) => {
      const s = b.stats.find((x) => x.name === n.dataset.stat);
      p.stats = { ...p.stats, [s.name]: s.base + Number(n.dataset.by) };
      draw();
    });
    on('[data-save]', 'click', (n) => busy(n, async () => {
      if (preview) return noSave();
      if (filling) await save({ picks: p });
      else if (editing) {
        const picks = { ...p, stats: Object.fromEntries(b.stats.map((s) => [s.name, s.base])) };
        await save({ name: name.trim().slice(0, 60), icon_url: icon, picks });
        p = structuredClone(picks);
      } else {
        const picks = { ...p, level: 1, stats: Object.fromEntries(b.stats.map((s) => [s.name, s.base])) };
        char = await api.addCharacter({ room_id: id, owner_id: ctx.user.id, name: name.trim().slice(0, 60), icon_url: icon, bio, picks, visible: false });
        p = structuredClone(picks);
      }
      filling = false;
      editing = false;
      toast('บันทึกแล้ว');
      draw();
    }));
    on('[data-suggest]', 'click', (n) => busy(n, () => preview ? noSave() : openScroll(root, { roomId: id, cats, userId: ctx.user.id, onSent: () => {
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
    on('[data-unlock]', 'click', (n) => dmSet(n, (now) => ({ unlock: { ...now.unlock, [n.dataset.unlock]: !now.unlock?.[n.dataset.unlock] } })));
    on('[data-edit]', 'click', () => {
      editing = !editing;
      p = structuredClone(char.picks); name = char.name; icon = char.icon_url || '';
      go(0);
    });
    on('[data-fill]', 'click', () => { filling = true; go(FILL_FROM); });
    const cast = (used, n) => busy(n, async () => { await save({ picks: { ...p, used } }); p.used = used; draw(); });
    on('[data-cast]', 'change', (n) => {
      const used = { ...p.used, [n.dataset.cast]: wrap.querySelectorAll(`[data-cast="${n.dataset.cast}"]:checked`).length };
      cast(used, n);
    });
    on('[data-rest]', 'click', (n) => cast({}, n));
  }
  draw();
}
