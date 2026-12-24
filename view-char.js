// หน้าสร้างตัวละคร + สมุดตัวละครของผู้เล่น (ตามแบบร่างหน้า 8, 15, 18)
import * as api from './api.js';
import { busy, esc, page, pickImage, toast } from './ui.js';
import { formatInvite, parseRules } from './logic.js';
import { build, twoLine, playerSees, bySlot, canAdd, missing, prune, richDesc, usable } from './char.js';
import { openScroll } from './suggest.js';
import { entryCard, openEntry, overlay, rowHint, slotTabs } from './book.js';

const STEPS = [['เผ่า', 'เลือกเผ่า', 'ตัวเลขด้านซ้ายเปลี่ยนตามที่เลือก'], ['คลาส', 'เลือกคลาส', 'คลาสกำหนดเลือดและช่องเวท'], ['ค่าพลัง', 'แจกแต้มค่าพลัง', ''],
  ['ทักษะ', 'ทักษะ', 'ทักษะมี +2 ตอนเล่น เว็บไม่บวกให้'], ['สกิล / เวท', 'สกิล / เวท', 'เลือกได้ตามจำนวนช่อง'], ['สรุป', 'สรุปตัวละคร', 'เลือกแล้วจะเปลี่ยนเองไม่ได้ ต้องให้ DM แก้']];
const TAB_COLORS = ['#c9a24a', '#921929', '#4f7a8a', '#7a5a8a', '#a06a3a', '#5a5a6a'];
const COVERS = { red: ['#6d121d', '#921929', 'แดง'], navy: ['#17243c', '#233858', 'น้ำเงิน'], green: ['#173a2b', '#22523c', 'เขียว'], brown: ['#623015', '#87431e', 'น้ำตาล'], purple: ['#351645', '#4d2064', 'ม่วง'], black: ['#171413', '#34302d', 'ดำ'] };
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
export async function render({ ctx, alive, id, preview }) {
  const root = page('story bookstage');
  const [room, cats, entries, chars, members] = await Promise.all([api.getRoom(id), api.categories(id), api.entries(id), api.characters(id), api.members(id)]);
  if (!alive()) return;
  if (preview) entries.splice(0, entries.length, ...playerSees(entries));
  const data = { cats, entries, rules: parseRules(room.rules) };
  const noSave = () => toast('โหมดดูมุมมองผู้เล่น ไม่บันทึกอะไร');
  let char = preview ? undefined : chars.find((c) => c.owner_id === ctx.user.id && !c.is_npc);
  let p = structuredClone(char?.picks || { level: 1 });
  let name = char?.name || '';
  let icon = char?.icon_url || '';
  let step = 0, sub = 0, first = true, turn = false;
  let filling = false; // เติมช่องว่างหลังสร้างแล้ว: ของที่เลือกไปแล้วเปลี่ยนไม่ได้
  const opened = new Map();
  let spellUse = ''; // รายละเอียดที่กางไว้ ให้คงอยู่หลังวาดใหม่
  const wrap = root.querySelector('.wrap');
  const fit = () => root.style.setProperty('--k', Math.min(innerWidth / 1280, innerHeight / 820));
  fit();
  addEventListener('resize', fit);
  root.cleanup = () => removeEventListener('resize', fit);

  const locked = (kind, x) => filling && (char.picks[kind] || []).includes(x);
  const names = (ids) => (ids || []).map((x) => entries.find((e) => e.id === x)?.name).filter(Boolean);
  const byId = (x) => entries.find((e) => e.id === x);
  const traits = (e) => (e?.data?.traits || []).map((t) => `<li><i class="dot ${esc(t.color)}" aria-hidden="true"></i>${esc(t.text)}</li>`).join('');
  const more = (e) => (e.description || e.data?.traits?.length
    ? `<details data-d="${e.id}"><summary>รายละเอียด</summary>${e.data?.traits?.length ? `<ul class="traits">${traits(e)}</ul>` : ''}${richDesc(e.description, esc)}</details>` : '');
  const sign = (n) => (n > 0 ? `+${n}` : String(n));

  const stateOf = (kind, e, b) => {
    const one = ['race', 'sub', 'cls'].includes(kind);
    const on = one ? p[kind] === e.id : (p[kind] || []).includes(e.id);
    const can = one ? usable(e, { raceIds: [p.race, p.sub].filter(Boolean), classIds: [e.id], level: b.level }) : on ? !locked(kind, e.id) : canAdd(kind, e.id, p, b);
    const off = one ? !can : on ? locked(kind, e.id) : !can;
    return { on, off, label: on ? 'เลือกแล้ว' : can ? 'เลือก' : '🔒 ล็อก' };
  };
  const hint = (kind, e) => {
    if (kind === 'race' || kind === 'sub') return [e.data?.bonusStat && `${e.data.bonusStat} ${e.data.bonus || ''}`, e.data?.speed && `เดิน ${e.data.speed}`, e.description].filter(Boolean).join(' · ');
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

  const chip = (kind, e) => (kind === 'race' || kind === 'sub' ? (e.data?.speed ? `เดิน ${e.data.speed}` : '') : `เลือด d${e.data?.die || 8}`);
  const cardGroups = (b) => (step === 0
    ? [['', 'race', b.races], ['เผ่าย่อย', 'sub', b.subs]]
    : [['', 'cls', b.classes], [`คลาสพิเศษของเผ่า ${count('special', b.specialCount)}`, 'special', b.specialCount ? b.specialOptions : []]]);
  // หน้าละ 4 ใบ กลุ่มใหม่ขึ้นหน้าใหม่
  const cardPages = (b) => {
    const pages = cardGroups(b).flatMap(([title, kind, items]) => Array.from({ length: Math.ceil(items.length / 4) }, (_, i) => [
      `${title ? `<div class="bhead"><span>${esc(title)}</span></div>` : ''}<div class="ecards">${items.slice(i * 4, i * 4 + 4).map((e) => {
        const st = stateOf(kind, e, b);
        return `<div data-kind="${kind}">${entryCard(e, { on: st.on, off: st.off, chip: chip(kind, e), mark: st.on ? '✓ เลือกแล้ว' : st.off ? '🔒 ล็อก' : '' })}</div>`;
      }).join('')}</div>`]));
    return pages.length ? pages : [['<p class="muted">ยังไม่มีรายการ</p>']];
  };

  const blocks = (b) => [
    null, null,
    () => [{ px: 24, html: `<div>เหลือแต้ม <b class="big">${b.left}</b> / ${b.points}</div>` }, ...b.stats.map((s) => ({ px: 44, html: `<div class="bstat"><b>${esc(s.name)}</b>
        <button type="button" data-stat="${esc(s.name)}" data-by="-1" aria-label="ลด ${esc(s.name)}" ${s.base > s.start ? '' : 'disabled'}>−</button><span>${s.base}</span>
        <button type="button" data-stat="${esc(s.name)}" data-by="1" aria-label="เพิ่ม ${esc(s.name)}" ${b.left > 0 && s.base < s.max ? '' : 'disabled'}>+</button>
        <small>${s.bonus ? `โบนัส ${sign(s.bonus)}` : ''}</small><strong>${s.total}</strong></div>` }))],
    () => [...(b.autoProfs.length ? [headRow('ได้อัตโนมัติ'), ...b.autoProfs.map((e) => got(e.name, 'จากเผ่า/คลาส'))] : []),
      ...(b.profCount ? [headRow('เลือกเพิ่ม', count('profs', b.profCount)), ...list('profs', b.profOptions, b, 40)] : [note('คลาสนี้ไม่มีทักษะให้เลือกเพิ่ม')])],
    () => [...(b.skillCount ? [headRow('สกิล', `${count('skills', b.skillCount)} ช่อง`), ...list('skills', b.skillOptions, b, 42)] : [note('ไม่มีสกิลให้เลือก')]),
      ...(b.spellCount ? [{ ...headRow('เวท', `${count('spells', b.spellCount)} ช่อง`), brk: true }, { px: 36, html: slotTabs(spellUse) }, ...list('spells', bySlot(b.spellOptions, spellUse), b, 42)] : [note('คลาสนี้ไม่มีเวทให้เลือก')])],
    () => {
      const lack = missing(p, name, icon, b);
      return [...[['เผ่า', [b.race?.name, b.sub?.name].filter(Boolean).join(' · ')], ['คลาส', [b.cls?.name, ...b.special.map((e) => e.name)].filter(Boolean).join(' · ')],
        ['ทักษะ', [...b.autoProfs.map((e) => e.name), ...names(p.profs)].join(', ')], ['สกิล', names(p.skills).join(', ')], ['เวท', names(p.spells).join(', ')]]
        .map(([k, v]) => ({ px: 38, html: `<div class="bsum"><span>${k}</span><b>${esc(v || 'ยังว่าง')}</b></div>` })),
      { px: 84, html: `${filling ? '' : lack.length ? `<p class="lack">ยังขาด: ${lack.join(', ')}</p>` : ''}
        <button type="button" class="bdone" data-save ${lack.length && !filling ? 'disabled' : ''}>${filling ? 'บันทึกที่เลือกเพิ่ม' : 'สร้างเสร็จ'}</button>` }];
    },
  ][step]();

  const sheetBody = (b) => {
    const used = p.used || {};
    const list = (title, ids) => `<h3>${title}</h3>${(ids || []).map((x) => entries.find((e) => e.id === x)).filter(Boolean)
      .map((e) => `<div class="opt"><div><b>${esc(e.name)}</b>${more(e)}</div></div>`).join('') || '<p class="muted">ไม่มี</p>'}`;
    const empty = (p.profs || []).length < b.profCount || (p.skills || []).length < b.skillCount || (p.spells || []).length < b.spellCount;
    return `<h2>${esc(name)}</h2><p>อยู่ในโลก ${esc(room.name)}</p>
      ${empty ? '<button type="button" class="go" data-fill>มีช่องว่าง กดเพื่อเลือกเพิ่ม</button>' : ''}
      ${b.casts.length ? `<h3>ช่องร่ายเวท</h3>${b.casts.map((c) => `<div class="casts"><span>ระดับ ${c.tier}</span>${Array.from({ length: c.count }, (_, i) => `<label><input type="checkbox" data-cast="${c.tier}" ${i < (used[c.tier] || 0) ? 'checked' : ''} aria-label="ใช้เวทระดับ ${c.tier} ครั้งที่ ${i + 1}"></label>`).join('')}</div>`).join('')}
        <button type="button" data-rest>พักยาว (คืนช่องทั้งหมด)</button>` : ''}
      ${list('เวท', p.spells)}${list('สกิล', p.skills)}${list('ทักษะ', [...b.autoProfs.map((e) => e.id), ...(p.profs || [])])}
      <h3>ลักษณะเผ่า</h3><ul class="traits">${traits(b.race)}${traits(b.sub)}</ul>`;
  };

  const draw = () => {
    const b = build(p, data);
    const sheet = char && !filling;
    const c = COVERS[p.cover?.c] ? p.cover.c : 'red';
    const pages = sheet ? [[]] : step < 2 ? cardPages(b) : paginate(blocks(b));
    sub = Math.max(0, Math.min(sub, pages.length - 1));
    const lo = filling ? 3 : 0;
    const photo = !(sheet || filling);
    wrap.innerHTML = `<div class="stage ${first ? 'open' : ''}" style="--edge:linear-gradient(90deg,${COVERS[c][0]},${COVERS[c][1]} 50%,${COVERS[c][0]})">
      <a class="bbar bback" href="${preview ? `#/room/${id}` : '#/'}">${preview ? '← กลับห้อง DM (มุมมองผู้เล่น)' : '← กลับ'}</a><button type="button" class="bbar bcover" data-cover>แต่งปกสมุด</button>
      <div class="bwrap">
        <div class="shell" aria-hidden="true"></div>
        <div class="bpages">
          <section class="lp">
            <div class="polaroid p1"><button type="button" data-face ${photo ? '' : 'disabled'}>${icon ? `<img src="${esc(icon)}" alt="รูปตัวละคร">` : 'รูปตัวละคร (ต้องมี)'}</button><span>รูปตัวละคร</span></div>
            <div class="polaroid p2"><button type="button" data-face2 ${photo ? '' : 'disabled'}>${p.pic2 ? `<img src="${esc(p.pic2)}" alt="รูปที่ 2">` : '+ เพิ่มรูป'}</button><span>รูปที่ 2 (ไม่บังคับ)</span></div>
            <div class="linfo">
              <label>ชื่อตัวละคร<input type="text" data-name maxlength="60" value="${esc(name)}" placeholder="ตั้งชื่อ" ${photo ? '' : 'disabled'}></label>
              <div class="chips"><div><span>เผ่า</span> <b>${esc([b.race?.name, b.sub?.name].filter(Boolean).join(' · ') || '—')}</b></div><div><span>คลาส</span> <b>${esc([b.cls?.name, ...b.special.map((e) => e.name)].filter(Boolean).join(' · ') || '—')}</b></div></div>
              <div class="hpbar"><b>เลือด (HP) ${b.hp || '—'}</b><span>${b.hp ? `d${b.die}${b.hp !== Number(b.die) ? ' ' + sign(b.hp - b.die) : ''}` : ''}</span></div>
              <div class="bstats">${b.stats.map((s) => `<div><div><span>${esc(s.name)}</span><em>${s.bonus ? `โบนัส ${sign(s.bonus)}` : ''}</em></div><b>${s.total}</b></div>`).join('')}</div>
            </div>
          </section>
          <section class="rp ${turn ? 'pgflip' : ''} ${sheet ? 'page2 sheet' : ''}">
            ${sheet ? sheetBody(b) : `<div class="kick">STEP ${step + 1} / ${STEPS.length}</div><h2>${STEPS[step][1]}</h2><div class="help">${STEPS[step][2]}${pages.length > 1 ? ` · หน้าย่อย ${sub + 1}/${pages.length}` : ''}</div>
              <div class="brows">${pages[sub].join('')}</div>
              <div class="bnav"><button type="button" data-turn="-1" ${step > lo || sub ? '' : 'disabled'}>◀ ก่อนหน้า</button><span>หน้า ${step + 1} / ${STEPS.length}</span><button type="button" data-turn="1" ${step < STEPS.length - 1 || sub < pages.length - 1 ? '' : 'style="visibility:hidden"'}>ถัดไป ▶</button></div>`}
          </section>
        </div>
        ${[60, 170, 280, 390, 500].map((y) => `<div class="ring" aria-hidden="true" style="top:${y}px"></div>`).join('')}
        ${first ? `<div class="lf" aria-hidden="true"></div><div class="cv" aria-hidden="true"><div><img src="img/plain-${c}.webp" alt=""><b>${esc(name || 'ตัวละครใหม่')}</b></div><div></div></div>` : ''}
      </div>
      ${sheet ? '' : STEPS.map((s, i) => (i < lo ? '' : `<button type="button" class="btab ${i === step ? 'on' : ''}" data-step="${i}" style="top:${116 + i * 68}px;background:${TAB_COLORS[i]}">${i + 1} ${s[0]}</button>`)).join('')}
      <button type="button" class="btab dm" data-suggest>เสนอ DM</button>
    </div>`;
    first = false;
    turn = false;
    wrap.querySelectorAll('details[data-d]').forEach((d) => {
      if (opened.has(d.dataset.d)) d.open = opened.get(d.dataset.d);
      d.querySelector('summary').addEventListener('click', () => opened.set(d.dataset.d, !d.open));
    });
    wrap.querySelectorAll('[data-use]').forEach((n) => n.addEventListener('click', () => { spellUse = n.dataset.use; draw(); }));
    bind(b, pages.length);
  };

  const save = (patch) => api.updateCharacter(char.id, patch).then(() => Object.assign(char, structuredClone(patch)));

  const pick = (kind, x) => {
    if (['race', 'sub', 'cls'].includes(kind)) {
      p = prune({ ...p, [kind]: x }, data);
      const b = build(p, data);
      const more = kind === 'race' ? b.subs.length : kind === 'cls' && b.specialCount;
      if (more) { sub = Math.ceil((kind === 'race' ? b.races : b.classes).length / 4); turn = true; }
    }
    else {
      const l = p[kind] || [];
      p[kind] = l.includes(x) ? l.filter((y) => y !== x) : [...l, x];
      if (kind === 'special') p = prune(p, data);
    }
    draw();
  };

  // รายละเอียดแบบเปิดหนังสือ กดเลือกได้จากในนั้น
  const info = (kind, e, b) => {
    const st = stateOf(kind, e, b);
    const o = openEntry(root, e, `<button type="button" class="go" data-take ${st.off || st.on ? 'disabled' : ''}>${st.on ? 'เลือกแล้ว' : st.off ? '🔒 ล็อก' : 'เลือก'}</button>`);
    o.querySelector('[data-take]').addEventListener('click', () => { o.remove(); pick(kind, e.id); });
  };

  const coverDialog = () => {
    const c = COVERS[p.cover?.c] ? p.cover.c : 'red';
    const art = p.cover?.art;
    const o = overlay(root, `<div class="cbook"><img src="img/plain-${c}.webp" alt="">${art ? `<img class="art" src="${esc(art)}" alt="รูปปก">` : '<div class="art">+ ใส่รูป<br>900 × 1670 px</div>'}
        <span style="left:29%;top:7.5%;width:42%">${esc(name || '[ชื่อตัวละคร]')}</span><span style="left:41%;top:71.5%;width:27%">${members.filter((m) => m.role === 'player').length} คน</span>
        <span style="left:32.4%;top:79.6%;width:43%">โลก: ${esc(room.name)}</span><span style="left:32.4%;top:87.8%;width:43%">รหัส: ${esc(formatInvite(room.invite_code))}</span></div>
      <div class="cpanel"><h2>แต่งปกสมุด</h2><b>สีสมุด</b><div class="swatches">${Object.entries(COVERS).map(([k, v]) => `<button type="button" data-color="${k}" aria-label="สี${v[2]}" aria-pressed="${k === c}" style="background:${v[1]}"></button>`).join('')}</div>
        <b>รูปปก <small>(คนละรูปกับรูปตัวละคร)</small></b><button type="button" data-art>เลือกรูปปก</button><small>ขนาดแนะนำ 900 × 1670 px<br>PNG พื้นโปร่งใส จะเห็นหนังของปกด้านหลัง</small>
        ${art ? '<button type="button" data-noart>เอารูปปกออก</button>' : ''}<button type="button" class="go" data-close>เสร็จแล้ว</button></div>`, 'แต่งปกสมุด');
    o.firstChild.classList.add('coverbox');
    const set = async (patch) => {
      const cover = { c, art, ...patch };
      if (char && !filling) await save({ picks: { ...p, cover } });
      p.cover = cover;
      draw();
      coverDialog();
    };
    o.querySelectorAll('[data-color]').forEach((n) => n.addEventListener('click', () => busy(n, () => set({ c: n.dataset.color }))));
    o.querySelector('[data-art]').addEventListener('click', (e) => busy(e.target, async () => { if (preview) return noSave(); const url = await pickImage(ctx.user.id); if (url) await set({ art: url }); }));
    o.querySelector('[data-noart]')?.addEventListener('click', (e) => busy(e.target, () => set({ art: '' })));
  };

  function bind(b, total) {
    const on = (sel, ev, fn) => wrap.querySelectorAll(sel).forEach((n) => n.addEventListener(ev, () => fn(n)));
    const go = (s, at = 0) => { step = s; sub = at; turn = true; draw(); };
    on('[data-step]', 'click', (n) => go(Number(n.dataset.step)));
    on('[data-turn]', 'click', (n) => {
      const by = Number(n.dataset.turn);
      if (sub + by >= 0 && sub + by < total) go(step, sub + by);
      else go(step + by, by < 0 ? 999 : 0); // ย้อนกลับไปหน้าย่อยสุดท้ายของขั้นก่อน
    });
    on('[data-name]', 'input', (n) => { name = n.value; });
    on('[data-name]', 'change', () => draw());
    on('[data-face]', 'click', (n) => busy(n, async () => { if (preview) return noSave(); icon = (await pickImage(ctx.user.id)) || icon; draw(); }));
    on('[data-face2]', 'click', (n) => busy(n, async () => { if (preview) return noSave(); p.pic2 = (await pickImage(ctx.user.id)) || p.pic2; draw(); }));
    on('[data-pick]', 'click', (n) => pick(n.dataset.pick, n.dataset.id));
    on('[data-info]', 'click', (n) => info(n.dataset.info, byId(n.dataset.id), b));
    on('[data-view]', 'click', (n) => info(n.closest('[data-kind]').dataset.kind, byId(n.dataset.view), b));
    on('[data-cover]', 'click', () => coverDialog());
    on('[data-stat]', 'click', (n) => {
      const s = b.stats.find((x) => x.name === n.dataset.stat);
      p.stats = { ...p.stats, [s.name]: s.base + Number(n.dataset.by) };
      draw();
    });
    on('[data-save]', 'click', (n) => busy(n, async () => {
      if (preview) return noSave();
      if (filling) await save({ picks: p });
      else {
        const picks = { ...p, level: 1, stats: Object.fromEntries(b.stats.map((s) => [s.name, s.base])) };
        char = await api.addCharacter({ room_id: id, owner_id: ctx.user.id, name: name.trim().slice(0, 60), icon_url: icon, picks, visible: false });
        p = structuredClone(picks);
      }
      filling = false;
      toast('บันทึกแล้ว');
      draw();
    }));
    on('[data-suggest]', 'click', (n) => busy(n, () => preview ? noSave() : openScroll(root, { roomId: id, cats, userId: ctx.user.id, onSent: () => {
      const tab = wrap.querySelector('.btab.dm');
      tab.textContent = '✓ ส่งแล้ว';
      tab.classList.add('bump');
      setTimeout(() => { tab.textContent = 'เสนอ DM'; tab.classList.remove('bump'); }, 2000);
    } })));
    on('[data-fill]', 'click', () => { filling = true; go(3); });
    const cast = (used, n) => busy(n, async () => { await save({ picks: { ...p, used } }); p.used = used; draw(); });
    on('[data-cast]', 'change', (n) => {
      const used = { ...p.used, [n.dataset.cast]: wrap.querySelectorAll(`[data-cast="${n.dataset.cast}"]:checked`).length };
      cast(used, n);
    });
    on('[data-rest]', 'click', (n) => cast({}, n));
  }
  draw();
}
