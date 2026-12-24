// หน้าสร้างตัวละคร + สมุดตัวละครของผู้เล่น (ตามแบบร่างหน้า 8, 15, 18)
import * as api from './api.js';
import { busy, esc, page, pickImage, toast } from './ui.js';
import { parseRules } from './logic.js';
import { build, canAdd, field, missing, prune, spellLevel, usable } from './char.js';
import { openScroll } from './suggest.js';

const STEPS = ['เผ่า', 'คลาส', 'ค่าพลัง', 'ทักษะ', 'สกิล / เวท', 'สรุป'];

export async function render({ ctx, alive, id }) {
  const root = page('story');
  const [room, cats, entries, chars] = await Promise.all([api.getRoom(id), api.categories(id), api.entries(id), api.characters(id)]);
  if (!alive()) return;
  const data = { cats, entries, rules: parseRules(room.rules) };
  let char = chars.find((c) => c.owner_id === ctx.user.id && !c.is_npc);
  let p = structuredClone(char?.picks || { level: 1 });
  let name = char?.name || '';
  let icon = char?.icon_url || '';
  let step = 0;
  let filling = false; // เติมช่องว่างหลังสร้างแล้ว: ของที่เลือกไปแล้วเปลี่ยนไม่ได้
  const wrap = root.querySelector('.wrap');
  const locked = (kind, x) => filling && (char.picks[kind] || []).includes(x);
  const names = (ids) => (ids || []).map((x) => entries.find((e) => e.id === x)?.name).filter(Boolean);

  const traits = (e) => (e?.data?.traits || []).map((t) => `<li><i class="dot ${esc(t.color)}" aria-hidden="true"></i>${esc(t.text)}</li>`).join('');
  const more = (e) => (e.description || e.data?.traits?.length
    ? `<details data-d="${e.id}"><summary>รายละเอียด</summary>${e.data?.traits?.length ? `<ul class="traits">${traits(e)}</ul>` : ''}<p>${esc(e.description)}</p></details>` : '');
  const opened = new Map(); // การ์ดที่ผู้เล่นกดเปิด/ปิดเอง
  const rowsOf = (kind, e) => {
    if (kind !== 'cls') return e.data?.speed ? [['ความเร็วเดิน', e.data.speed]] : [];
    const first = (e.data?.slots || []).find((r) => Number(r.level) === 1);
    const uses = Number(first?.use?.[0]) || 0;
    return [['เลือกสกิลได้', field(e, 'ที่เลือกได้') || data.rules.skillSlots + (Number(e.data?.skillSlots) || 0)],
      ['เลือกเวทได้', Number(first?.pick) || 0], ['HP พื้นฐาน', e.data?.die || 8],
      ['สล็อตเวท', uses ? `${'<i class="orb"></i>'.repeat(Math.min(uses, 9))} ${uses} ช่อง` : 'ไม่มี']];
  };
  const card = (kind, e, on, button, note) => `<div class="card ${on ? 'on' : ''}">
    <header>${e.data?.image ? `<img src="${esc(e.data.image)}" alt="">` : `<span aria-hidden="true">${esc(e.name[0])}</span>`}<div><b>${esc(e.name)}</b>${note ? `<small>${esc(note)}</small>` : ''}</div>${button}</header>
    <details data-d="${e.id}" ${opened.get(e.id) ?? on ? 'open' : ''}><summary>รายละเอียด</summary>
      ${e.description ? `<p>${esc(e.description)}</p>` : ''}${e.data?.traits?.length ? `<ul class="traits">${traits(e)}</ul>` : ''}
      ${rowsOf(kind, e).map(([k, v]) => `<div class="sumline"><span>${k}</span><span>${typeof v === 'string' && v.startsWith('<i') ? v : esc(v)}</span></div>`).join('')}</details></div>`;
  // แถวตัวเลือก: kind = race/sub/cls เลือกได้อันเดียว ที่เหลือเลือกหลายอันตามจำนวน
  const option = (kind, e, b, note = '') => {
    const one = ['race', 'sub', 'cls'].includes(kind);
    const on = one ? p[kind] === e.id : (p[kind] || []).includes(e.id);
    const can = one ? usable(e, { raceIds: [p.race, p.sub].filter(Boolean), classIds: [e.id], level: b.level }) : on ? !locked(kind, e.id) : canAdd(kind, e.id, p, b);
    const button = `<button type="button" data-pick="${kind}" data-id="${e.id}" aria-pressed="${on}" ${can || (on && !one) ? '' : 'disabled'} ${on && locked(kind, e.id) ? 'disabled' : ''}>${on ? '✓ เลือกแล้ว' : can ? 'เลือก' : '🔒'}</button>`;
    if (one || kind === 'special') return card(kind === 'special' ? 'cls' : kind, e, on, button, note);
    return `<div class="opt ${on ? 'on' : ''}"><div><b>${esc(e.name)}</b>${note ? `<small>${esc(note)}</small>` : ''}${more(e)}</div>${button}</div>`;
  };
  const group = (title, kind, list, b, note) => `<h3>${title}</h3>${list.map((e) => option(kind, e, b, note?.(e))).join('') || '<p class="muted">ยังไม่มีรายการ</p>'}`;
  const count = (kind, n) => `(${(p[kind] || []).length}/${n})`;

  const stepBody = (b) => [
    () => group('เผ่า', 'race', b.races, b) + (b.subs.length ? group('เผ่าย่อย', 'sub', b.subs, b) : ''),
    () => group('คลาส', 'cls', b.classes, b, (e) => `เต๋าเลือด d${e.data?.die || 8}${e.data?.condRace ? ' · เฉพาะบางเผ่า' : ''}`)
      + (b.specialCount ? group(`คลาสพิเศษของเผ่า ${count('special', b.specialCount)}`, 'special', b.specialOptions, b) : ''),
    () => `<p>เหลือแต้ม <b class="big">${b.left}</b> / ${b.points}</p>
      ${b.stats.map((s) => `<div class="statline"><b>${esc(s.name)}</b>
        <button type="button" data-stat="${esc(s.name)}" data-by="-1" aria-label="ลด ${esc(s.name)}" ${s.base > s.start ? '' : 'disabled'}>−</button><span>${s.base}</span>
        <button type="button" data-stat="${esc(s.name)}" data-by="1" aria-label="เพิ่ม ${esc(s.name)}" ${b.left > 0 && s.base < s.max ? '' : 'disabled'}>+</button>
        <small>${s.bonus ? `โบนัส ${s.bonus > 0 ? '+' : ''}${s.bonus} = ${s.total}` : ''}</small></div>`).join('')}`,
    () => (b.autoProfs.length ? `<h3>ได้อัตโนมัติ</h3><p>${b.autoProfs.map((e) => esc(e.name)).join(' · ')}</p>` : '')
      + (b.profCount ? group(`เลือกเพิ่ม ${count('profs', b.profCount)}`, 'profs', b.profOptions, b) : '<p class="muted">คลาสนี้ไม่มีทักษะให้เลือกเพิ่ม</p>'),
    () => (b.skillCount ? group(`สกิล ${count('skills', b.skillCount)}`, 'skills', b.skillOptions, b) : '<p class="muted">ไม่มีสกิลให้เลือก</p>')
      + (b.spellCount ? group(`เวท ${count('spells', b.spellCount)}`, 'spells', b.spellOptions, b, (e) => (spellLevel(e) ? `ระดับ ${spellLevel(e)}` : '')) : '<p class="muted">คลาสนี้ไม่มีเวทให้เลือก</p>'),
    () => {
      const lack = missing(p, name, icon, b);
      return `${[['เผ่า', [b.race?.name, b.sub?.name].filter(Boolean).join(' · ')], ['คลาส', [b.cls?.name, ...b.special.map((e) => e.name)].filter(Boolean).join(' · ')],
        ['ทักษะ', [...b.autoProfs.map((e) => e.name), ...names(p.profs)].join(' · ')], ['สกิล', names(p.skills).join(' · ')], ['เวท', names(p.spells).join(' · ')]]
        .map(([k, v]) => `<div class="sumline"><span>${k}</span><b>${esc(v || '—')}</b></div>`).join('')}
        ${lack.length ? `<p class="lack">ยังขาด: ${lack.join(', ')}</p>` : '<p>บันทึกแล้ว เผ่า คลาส ค่าพลัง และของที่เลือก จะแก้ได้โดย DM เท่านั้น</p>'}
        <button type="button" class="go" data-save ${lack.length ? 'disabled' : ''}>สร้างตัวละคร</button>`;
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
    const top = wrap.querySelector('.page2')?.scrollTop;
    wrap.innerHTML = `
      <div class="storybar"><a class="ghost" href="#/">← กลับ</a><button type="button" class="ghost" data-suggest>📜 ส่งให้ DM</button>${sheet ? '' : `<div class="marks">${STEPS.map((s, i) => (filling && i < 3 ? '' : `<button type="button" class="ghost ${i === step ? 'on' : ''}" data-step="${i}">${i + 1} ${s}</button>`)).join('')}</div>`}</div>
      <div class="spread char">
        <section class="page1">
          <button type="button" class="face" data-face ${sheet || filling ? 'disabled' : ''}>${icon ? `<img src="${esc(icon)}" alt="รูปตัวละคร">` : '+ ใส่รูปตัวละคร (ต้องมี)'}</button>
          ${sheet || filling ? `<h3>${esc(name)}</h3>` : `<label>ชื่อตัวละคร<input data-name maxlength="60" value="${esc(name)}" placeholder="ตั้งชื่อ"></label>`}
          <div class="sumline"><span>เผ่า</span><b>${esc([b.race?.name, b.sub?.name].filter(Boolean).join(' · ') || '—')}</b></div>
          <div class="sumline"><span>คลาส</span><b>${esc([b.cls?.name, ...b.special.map((e) => e.name)].filter(Boolean).join(' · ') || '—')}</b></div>
          <div class="sumline"><span>เลเวล</span><b>${b.level}</b></div>
          <div class="sumline"><span>เลือด (HP)</span><b>${b.hp || '—'}</b></div>
          <div class="statgrid">${b.stats.map((s) => `<div><span>${esc(s.name)}</span><b>${s.total}</b></div>`).join('')}</div>
        </section>
        <section class="page2">
          ${sheet ? sheetBody(b) : `<div class="kicker">STEP ${step + 1} / ${STEPS.length}</div><h2>${STEPS[step]}</h2>${stepBody(b)}
            <div class="turn">${step > (filling ? 3 : 0) ? `<button type="button" data-step="${step - 1}">◀ ก่อนหน้า</button>` : '<span></span>'}${step < STEPS.length - 1 ? `<button type="button" data-step="${step + 1}">ถัดไป ▶</button>` : ''}</div>`}
        </section>
      </div>`;
    wrap.querySelectorAll('details').forEach((d) => {
      if (opened.has(d.dataset.d)) d.open = opened.get(d.dataset.d);
      d.querySelector('summary').addEventListener('click', () => opened.set(d.dataset.d, !d.open));
    });
    if (top) wrap.querySelector('.page2').scrollTop = top;
    bind(b);
  };

  const save = (patch) => api.updateCharacter(char.id, patch).then(() => Object.assign(char, structuredClone(patch)));

  function bind(b) {
    const on = (sel, ev, fn) => wrap.querySelectorAll(sel).forEach((n) => n.addEventListener(ev, () => fn(n)));
    on('[data-step]', 'click', (n) => { step = Number(n.dataset.step); draw(); wrap.querySelector('.page2').scrollTop = 0; });
    on('[data-name]', 'input', (n) => { name = n.value; });
    on('[data-name]', 'change', () => draw());
    on('[data-face]', 'click', (n) => busy(n, async () => { icon = (await pickImage(ctx.user.id)) || icon; draw(); }));
    on('[data-pick]', 'click', (n) => {
      const { pick: kind, id: x } = n.dataset;
      opened.delete(x);
      if (['race', 'sub', 'cls'].includes(kind)) p = prune({ ...p, [kind]: x }, data);
      else {
        const list = p[kind] || [];
        p[kind] = list.includes(x) ? list.filter((y) => y !== x) : [...list, x];
        if (kind === 'special') p = prune(p, data);
      }
      draw();
      if (filling) wrap.querySelector('[data-done]')?.focus();
    });
    on('[data-stat]', 'click', (n) => {
      const s = b.stats.find((x) => x.name === n.dataset.stat);
      p.stats = { ...p.stats, [s.name]: s.base + Number(n.dataset.by) };
      draw();
    });
    on('[data-save]', 'click', (n) => busy(n, async () => {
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
    on('[data-suggest]', 'click', (n) => busy(n, () => openScroll(root, { roomId: id, cats, userId: ctx.user.id })));
    on('[data-fill]', 'click', () => { filling = true; step = 3; draw(); });
    const cast = (used, n) => busy(n, async () => { await save({ picks: { ...p, used } }); p.used = used; draw(); });
    on('[data-cast]', 'change', (n) => {
      const used = { ...p.used, [n.dataset.cast]: wrap.querySelectorAll(`[data-cast="${n.dataset.cast}"]:checked`).length };
      cast(used, n);
    });
    on('[data-rest]', 'click', (n) => cast({}, n));
    // ตอนเติมช่องว่าง ปุ่มหน้าสรุปเป็น "บันทึก" และไม่บังคับเติมให้ครบ
    const btn = wrap.querySelector('[data-save]');
    if (filling && btn) { btn.disabled = false; btn.textContent = 'บันทึกที่เลือกเพิ่ม'; wrap.querySelector('.lack')?.remove(); }
  }
  draw();
}
