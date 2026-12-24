// หน้าห้องของ DM (ตามแบบร่าง): หมวดข้อมูล / ขั้นตอนสร้างตัวละคร / กฎของโลก
import * as api from './api.js';
import { busy, esc, page, pickImage, toast } from './ui.js';
import { dmInbox, bindInbox } from './suggest.js';
import { bySlot, twoLine } from './char.js';
import { formatInvite, loadStats, saveStats, parseRules, speedText, levelUps } from './logic.js';
import { takeCover } from './fx.js';
import { bindLevels, levelsTab } from './view-levels.js';
import { bindSearch, ribbons, entryCard, matches, openEntry, rowHint, searchBox, slotTabs } from './book.js';

const HINT = {
  race: 'โบนัสค่าพลัง · เลือด · ช่องเพิ่ม · ทักษะที่ได้', class: 'เต๋าเลือด · ช่องเพิ่ม · ทักษะที่ได้และเลือกเพิ่ม',
  prof: 'ชื่อกับคำอธิบาย', skill: 'ค่า/ลูกเต๋า · เลเวลขั้นต่ำ', spell: 'ค่า/ลูกเต๋า · เลเวลขั้นต่ำ',
  item: 'ค่า/ลูกเต๋า · ใครใช้ได้ · ซ้อนได้ไหม', other: 'หมวดที่ตั้งเอง',
};
const TABS = ['หมวดข้อมูล', 'ขั้นตอนสร้างตัวละคร', 'กฎของโลก', 'กล่องข้อความ', 'ระบบขึ้นเลเวล'];
let tab = 0;
let sel = null;
let pg = 0; // หน้าของรายการ (จำไว้ตอนกลับจากหน้าแก้ไข)
const PER = 4;
const ROWS = ['prof', 'skill', 'spell']; // หมวดที่แสดงเป็นแถว
let spellUse = '';
let find = ''; // คำค้นเวท
let subRaces = false; // หมวดเผ่า: หน้าแรก = เผ่าหลัก, เพิ่มเติม = เผ่าย่อย
const TAB_COLORS = ['#c9a24a', '#921929', '#4f7a8a', '#7a5a8a', '#a06a3a', '#5a5a6a', '#4a6b45'];
const catColor = (c, i) => c.color || TAB_COLORS[i % TAB_COLORS.length];
// พื้นสีอ่อนใช้ตัวหนังสือเข้ม จะได้อ่านออกทุกสีที่เลือก
const inkOn = (hex) => ([1, 3, 5].reduce((n, at, k) => n + parseInt(hex.slice(at, at + 2), 16) * [0.299, 0.587, 0.114][k], 0) > 150 ? '#2b1d12' : '#fff6e0');

export async function render({ ctx, alive, go, id }) {
  const opening = !!document.body.dataset.book; // มาจากการกดปกสมุดในหน้าเลือกโลก
  delete document.body.dataset.book;
  const [room, members, cats, entries, asks, chars] = await Promise.all([api.getRoom(id), api.members(id), api.categories(id), api.entries(id), api.proposals(id), api.characters(id)]);
  if (!alive()) return;
  const root = page('story bookstage dmbook');
  const rules = parseRules(room.rules);
  let statRows = loadStats(rules);
  const save = async () => { await api.updateRoom(id, { rules }); };
  const wrap = root.querySelector('.wrap');
  let first = opening;
  const fit = () => root.style.setProperty('--k', Math.min(innerWidth / 1280, innerHeight / 820));
  fit();
  addEventListener('resize', fit);
  root.cleanup = () => removeEventListener('resize', fit);

  const ofKind = (kind) => entries.filter((e) => cats.find((c) => c.id === e.category_id)?.kind === kind);
  const lvItems = () => ({ race: ofKind('race'), class: ofKind('class') });
  let shownTab = tab;
  const draw = () => {
    const scrolled = shownTab === tab ? wrap.querySelector('.dscroll')?.scrollTop : 0;
    shownTab = tab;
    const cat = cats.find((c) => c.id === sel) || cats[0];
    const rows = entries.filter((e) => e.category_id === cat?.id);
    const players = members.filter((m) => m.role === 'player');
    const waiting = asks.filter((a) => a.status === 'pending').length + chars.reduce((n, c) => n + (c.picks.orders?.length || 0), 0);
    wrap.innerHTML = `<div class="stage ${first ? 'open' : ''}" style="--edge:linear-gradient(90deg,#6d121d,#921929 50%,#6d121d)">
      <a class="bbar bback" href="#/">← กลับโลกของฉัน</a>
      ${ribbons(id)}
      <button type="button" class="lvall" data-lvall>⬆ เลเวลอัปทุกคน</button>
      <div class="bwrap">
        <div class="shell" aria-hidden="true"></div>
        <div class="bpages board">
          <section class="lp">
            <div class="worldcard">
              <button type="button" class="pic" data-pic>${rules.image ? `<img src="${esc(rules.image)}" alt="">` : 'ภาพโลก (กดเพื่อใส่รูป)'}</button>
              <h2>${esc(room.name)}</h2>
              <div class="invite"><span>รหัสเชิญ: <b>${esc(formatInvite(room.invite_code))}</b></span><button type="button" class="small" data-copy>คัดลอก</button></div>
              <div class="worldbtns"><button type="button" class="small" data-renameworld>แก้ชื่อโลก</button><button type="button" class="small danger" data-delworld>ลบโลก</button></div>
            </div>
            <div class="note"><div class="notehead"><b>ผู้เล่นในห้อง</b><a class="small" href="#/room/${id}/books">📖 สมุดผู้เล่น</a></div>
              ${players.map((m) => `<div class="row">${esc(m.profiles?.display_name || '')}</div>`).join('') || '<div class="muted">ยังไม่มีผู้เล่น ส่งรหัสเชิญให้เพื่อน</div>'}
            </div>
          </section>
          <section class="rp">
            <div class="kick">DM · ROOM</div><div class="rtitle"><h2>${esc(tab === 0 ? cat?.name || 'ข้อมูลของห้อง' : TABS[tab])}</h2>${tab === 0 && cat ? `<button type="button" class="small" data-rename>แก้ชื่อหมวด</button><a class="main" href="#/room/${id}/add?cat=${cat.id}">+ เพิ่มข้อมูล</a>` : ''}</div>
            <div class="dscroll">${tab === 3 ? dmInbox({ rules, cats, asks, chars }) : tab === 4 ? levelsTab({ rules, items: lvItems() }) : [dataTab, stepsTab, rulesTab][tab](cat, rows)}</div>
            ${tab === 0 && cat ? `<div class="catfoot">${cat.kind === 'other' ? '<button type="button" class="small danger" data-delcat>ลบหมวด</button>' : ''}<label class="catcolor">สี<input type="color" data-catcolor value="${catColor(cat, cats.indexOf(cat))}"></label></div>` : ''}
          </section>
        </div>
        ${[60, 170, 280, 390, 500].map((y) => `<div class="ring" aria-hidden="true" style="top:${y}px"></div>`).join('')}
        ${first ? `<div class="lf" aria-hidden="true"></div><div class="cv" aria-hidden="true"><div><img src="img/world-white.webp" alt=""><b>${esc(room.name)}</b></div><div></div></div>` : ''}
      </div>
      <nav class="dtabs">
        ${cats.map((c, i) => `<button type="button" data-cat="${c.id}" class="${tab === 0 && c.id === cat?.id ? 'on' : ''}" style="background:${catColor(c, i)};color:${inkOn(catColor(c, i))}">${esc(c.name)} <small>${entries.filter((e) => e.category_id === c.id).length}</small></button>`).join('')}
        <button type="button" class="plus" data-newcat>+ หมวดใหม่</button>
      </nav>
      <nav class="dtabs dleft">
        ${[1, 2, 4, 3].map((i) => `<button type="button" data-tab="${i}" class="plain ${i === tab ? 'on' : ''}">${TABS[i]}${i === 3 && waiting ? ` (${waiting})` : ''}</button>`).join('')}
      </nav>
    </div>`;
    if (scrolled) wrap.querySelector('.dscroll').scrollTop = scrolled;
    if (first) takeCover(wrap);
    first = false;
    bind(cat);
    bindSearch(wrap, (v) => { find = v; pg = 0; draw(); });
  };

  const pager = (n) => (n > 1 ? `<div class="pager"><button type="button" class="small" data-pg="-1" aria-label="หน้าก่อน" ${pg ? '' : 'disabled'}>◀</button><span>หน้า ${pg + 1} / ${n}</span><button type="button" class="small" data-pg="1" aria-label="หน้าถัดไป" ${pg < n - 1 ? '' : 'disabled'}>▶</button></div>` : '');
  const pages = (rows, per) => { const n = Math.max(1, Math.ceil(rows.length / per)); pg = Math.min(pg, n - 1); return n; };
  const chipOf = (kind, e) => {
    if (e.data?.parent) return `เผ่าย่อยของ ${entries.find((x) => x.id === e.data.parent)?.name || '?'}`;
    if (kind === 'race') return e.data?.speed ? speedText(rules, e.data.speed) : '';
    if (kind === 'class') return `${e.data?.special === true ? 'คลาสพิเศษ · ' : ''}เลือด d${e.data?.die || 8} · AC ${e.data?.ac || 10}`;
    return '';
  };
  const acts = (cat, r) => `<div class="eacts"><button type="button" class="vis ${r.visible ? 'yes' : ''}" data-vis="${r.id}">${r.visible ? '● เห็น' : '○ ซ่อน'}</button>
    <a class="small" href="#/room/${id}/add?cat=${cat.id}&entry=${r.id}">แก้ไข</a><button type="button" class="small danger" data-delentry="${r.id}">ลบ</button></div>`;
  const dataTab = (cat, rows) => {
    if (!cat) return '<p class="muted">ยังไม่มีหมวด กด + หมวดใหม่</p>';
    const asRows = ROWS.includes(cat.kind);
    const shown = cat.kind === 'spell' ? bySlot(rows, spellUse).filter(matches(find)) : cat.kind === 'race' ? rows.filter((e) => !!e.data?.parent === subRaces) : rows;
    const per = cat.kind === 'spell' ? 4 : asRows ? 5 : PER;
    const n = pages(shown, per);
    const part = shown.slice(pg * per, (pg + 1) * per);
    return `
    ${cat.kind === 'spell' ? searchBox(find) + slotTabs(spellUse) : ''}
    ${cat.kind === 'race' ? `<div class="rgroups">${[['', 'หน้าแรก'], ['1', 'เพิ่มเติม']].map(([v, t]) => `<button type="button" class="small" data-grp="${v}" aria-pressed="${!!v === subRaces}">${t}</button>`).join('')}
      <a class="special" href="#/room/${id}/add?cat=${cat.id}&sub=1">+ ข้อมูลพิเศษ</a></div>` : ''}
    ${asRows ? part.map((r) => `<div class="brow"><button type="button" class="bmain" data-view="${r.id}"><b>${twoLine(esc(r.name))}</b><small>${esc(rowHint(r, cat.kind === 'spell'))}</small></button>${acts(cat, r)}</div>`).join('')
    : `<div class="ecards">${part.map((r) => entryCard(r, { on: false, chip: chipOf(cat.kind, r), foot: acts(cat, r) })).join('')}</div>`}
    ${shown.length ? '' : '<p class="muted">ยังไม่มีข้อมูลในหมวดนี้ กด + เพิ่มข้อมูล</p>'}
    ${pager(n)}`;
  };

  const stepsTab = () => `
    <div class="list">
      <p class="muted">ขั้นตอนที่ผู้เล่นจะผ่านตอนสร้างตัวละครในห้องนี้ DM ตั้งชื่อ เรียงลำดับ เพิ่ม หรือลบได้เอง</p>
      ${rules.steps.map((s, i) => `<div class="entry"><i>${i + 1}</i><div><b>${esc(s.title)}</b><small>${esc(s.kind)}</small></div>
        <button type="button" class="small" data-up="${i}" aria-label="เลื่อนขึ้น">▲</button><button type="button" class="small" data-down="${i}" aria-label="เลื่อนลง">▼</button>
        <button type="button" class="small" data-edit="${i}">แก้ไข</button><button type="button" class="small danger" data-del="${i}">ลบ</button></div>`).join('')}
      <button type="button" class="dash" data-addstep>+ เพิ่มขั้นตอน</button>
    </div>`;

  const num = (name, value, label) => `<input name="${name}" inputmode="numeric" value="${esc(value)}" aria-label="${label}">`;
  const rulesTab = () => `
    <form class="rules list">
      <b>ค่าพลัง <small>(ผู้เล่นแจกแต้มเอง · เพิ่ม 1 ใช้ 1 แต้ม)</small></b>
      <div class="stats"><span>ชื่อ</span><span>เริ่มที่</span><span>สูงสุด</span><span></span>
        ${statRows.map((s, i) => `<input name="sn${i}" value="${esc(s.name)}" maxlength="20" aria-label="ชื่อค่าพลัง">${num('ss' + i, s.start, 'ค่าเริ่มต้น')}${num('sm' + i, s.max, 'ค่าสูงสุด')}<button type="button" class="small danger" data-delstat="${i}" aria-label="ลบค่าพลัง">✕</button>`).join('')}</div>
      <button type="button" class="dash" data-addstat>+ เพิ่มค่าพลัง</button>
      <label><span>แต้มให้แจก</span>${num('points', rules.points, 'แต้มให้แจก')}</label>
      <label class="hpline"><span>เลือด</span>${num('hpBase', rules.hpBase, 'เลือดตั้งต้น')}<b>+ CON อัตโนมัติ</b><small>เว้นว่าง = ตามเต๋าคลาส</small></label>
      <label><span>หน่วยความเร็ว</span><select name="speedUnit">${['ฟุต', 'ช่อง'].map((u) => `<option ${u === rules.speedUnit ? 'selected' : ''}>${u}</option>`).join('')}</select></label>
      <label><span>ช่องสกิลพื้นฐาน</span>${num('skillSlots', rules.skillSlots, 'ช่องสกิล')}</label>
      <label><span>ช่องเก็บไอเทม</span>${num('itemSlots', rules.itemSlots, 'ช่องไอเทม')}</label>
      <button type="submit" class="main">บันทึกกฎ</button>
    </form>`;

  const readRules = (form) => {
    const f = new FormData(form);
    const n = (k) => String(f.get(k) || '').trim();
    const int = (k) => Math.max(0, parseInt(n(k), 10) || 0);
    statRows = statRows.map((_, i) => ({ name: n('sn' + i), start: int('ss' + i), max: Math.max(int('ss' + i), int('sm' + i)) }));
    Object.assign(rules, saveStats(statRows));
    rules.points = int('points');
    rules.hpBase = n('hpBase') && int('hpBase') ? int('hpBase') : '';
    rules.speedUnit = n('speedUnit');
    for (const k of ['skillSlots', 'itemSlots']) rules[k] = int(k);
  };

  const on = (selector, fn) => wrap.querySelectorAll(selector).forEach((b) => b.addEventListener('click', () => busy(b, () => fn(b))));
  const stepsChanged = async () => { await save(); draw(); };
  function bind(cat) {
    on('[data-tab]', (b) => { tab = +b.dataset.tab; draw(); });
    on('[data-cat]', (b) => { tab = 0; sel = b.dataset.cat; pg = 0; draw(); });
    on('[data-view]', (b) => { openEntry(root, entries.find((x) => x.id === b.dataset.view)); });
    on('[data-pg]', (b) => { pg += +b.dataset.pg; draw(); });
    on('[data-grp]', (b) => { subRaces = !!b.dataset.grp; pg = 0; draw(); });
    on('[data-use]', (b) => { spellUse = b.dataset.use; pg = 0; draw(); });
    on('[data-lvall]', async () => {
      const ups = levelUps(await api.characters(id)); // อ่านล่าสุด จะได้ไม่ทับของที่ผู้เล่นเพิ่งแก้
      if (!ups.length) return toast('ไม่มีตัวละครผู้เล่นให้เลเวลอัป', true);
      if (!confirm(`เลเวลอัปทุกคน?\n${ups.map(({ c, level }) => `${c.name}: ${level - 1} → ${level}`).join('\n')}`)) return;
      const done = [];
      try {
        for (const { c, level } of ups) { await api.updateCharacter(c.id, { picks: { ...c.picks, level } }); done.push(c.name); }
        toast(`เลเวลอัปแล้ว ${done.length} คน`);
      } catch (e) {
        // บอกชื่อคนที่ขึ้นแล้ว จะได้ไม่กดซ้ำแล้วขึ้นสองรอบ
        toast(`${thaiError(e)} · ขึ้นแล้ว: ${done.join(', ') || 'ยังไม่มีใคร'}`, true);
      }
    });
    on('[data-copy]', async () => { await navigator.clipboard.writeText(formatInvite(room.invite_code)); toast('คัดลอกแล้ว'); });
    on('[data-pic]', async () => {
      const url = await pickImage(ctx.user.id);
      if (url) { rules.image = url; await save(); draw(); }
    });
    on('[data-renameworld]', async () => {
      const name = prompt('ชื่อโลก', room.name)?.trim().slice(0, 60);
      if (!name) return;
      await api.updateRoom(id, { name });
      room.name = name; draw();
    });
    on('[data-delworld]', async () => {
      const typed = prompt(`ลบโลก "${room.name}" ถาวร\nข้อมูล ตัวละคร และสมาชิกในโลกนี้จะหายทั้งหมด กู้คืนไม่ได้\n\nพิมพ์ชื่อโลกให้ตรง เพื่อยืนยัน`);
      if (typed === null) return;
      if (typed.trim() !== room.name) return toast('ชื่อไม่ตรง ยังไม่ได้ลบ', true);
      await api.deleteRoom(id);
      toast('ลบโลกแล้ว'); go('#/');
    });
    on('[data-newcat]', async () => {
      const name = prompt('ชื่อหมวดใหม่')?.trim();
      if (!name) return;
      const c = await api.addCategory({ room_id: id, name: name.slice(0, 40), sort: cats.length + 1, kind: 'other' });
      cats.push(c); tab = 0; sel = c.id; pg = 0; draw();
    });
    on('[data-rename]', async () => {
      const name = prompt('ชื่อหมวด', cat.name)?.trim();
      if (!name) return;
      await api.updateCategory(cat.id, { name: name.slice(0, 40) });
      cat.name = name.slice(0, 40); draw();
    });
    on('[data-delcat]', async () => {
      const n = entries.filter((e) => e.category_id === cat.id).length;
      if (!confirm(`ลบหมวด "${cat.name}" ถาวร${n ? `\nข้อมูลในหมวดนี้ ${n} รายการจะหายด้วย กู้คืนไม่ได้` : ''}`)) return;
      await api.deleteCategory(cat.id);
      cats.splice(cats.indexOf(cat), 1);
      for (let i = entries.length - 1; i >= 0; i--) if (entries[i].category_id === cat.id) entries.splice(i, 1);
      sel = cats[0]?.id; pg = 0; toast('ลบหมวดแล้ว'); draw();
    });
    wrap.querySelector('[data-catcolor]')?.addEventListener('change', async (ev) => {
      const color = ev.target.value;
      try { await api.updateCategory(cat.id, { color }); cat.color = color; } catch (e) { toast(thaiError(e), true); }
      draw();
    });
    on('[data-vis]', async (b) => {
      const e = entries.find((x) => x.id === b.dataset.vis);
      await api.updateEntry(e.id, { visible: !e.visible });
      e.visible = !e.visible; draw();
    });
    on('[data-delentry]', async (b) => {
      const e = entries.find((x) => x.id === b.dataset.delentry);
      const subs = entries.filter((x) => x.data?.parent === e.id);
      if (!confirm(`ลบ "${e.name}"${subs.length ? ` และเผ่าย่อย ${subs.length} อัน` : ''} ถาวร? กู้คืนไม่ได้`)) return;
      for (const x of [...subs, e]) { await api.deleteEntry(x.id); entries.splice(entries.indexOf(x), 1); }
      draw(); toast('ลบแล้ว');
    });
    const s = rules.steps;
    const move = (i, j) => { if (s[j]) [s[i], s[j]] = [s[j], s[i]]; return stepsChanged(); };
    on('[data-up]', (b) => move(+b.dataset.up, +b.dataset.up - 1));
    on('[data-down]', (b) => move(+b.dataset.down, +b.dataset.down + 1));
    on('[data-edit]', (b) => {
      const t = prompt('ชื่อขั้นตอน', s[+b.dataset.edit].title)?.trim();
      if (t) { s[+b.dataset.edit].title = t; return stepsChanged(); }
    });
    on('[data-del]', (b) => { if (confirm('ลบขั้นตอนนี้?')) { s.splice(+b.dataset.del, 1); return stepsChanged(); } });
    on('[data-addstep]', () => {
      const t = prompt('ชื่อขั้นตอนใหม่')?.trim();
      if (t) { s.push({ title: t, kind: 'ขั้นตอนที่ตั้งเอง' }); return stepsChanged(); }
    });
    if (tab === 3) bindInbox({ wrap, roomId: id, rules, cats, entries, asks, chars, save, draw });
    const form = wrap.querySelector('.rules');
    on('[data-addstat]', () => { readRules(form); statRows.push({ name: '', start: 8, max: 20 }); draw(); });
    on('[data-delstat]', (b) => { readRules(form); statRows.splice(+b.dataset.delstat, 1); Object.assign(rules, saveStats(statRows)); draw(); });
    if (tab === 4) bindLevels({ wrap, roomId: id, rules, items: lvItems(), draw });
    form?.addEventListener('submit', (e) => {
      e.preventDefault();
      busy(form.querySelector('[type=submit]'), async () => {
        readRules(form);
        await save(); draw();
        toast('บันทึกกฎแล้ว');
      });
    });
  }
  draw();
}
