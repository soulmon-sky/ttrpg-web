// หน้าห้องของ DM (ตามแบบร่าง): หมวดข้อมูล / ขั้นตอนสร้างตัวละคร / กฎของโลก
import * as api from './api.js';
import { busy, esc, page, pickImage, toast } from './ui.js';
import { dmInbox, bindInbox } from './suggest.js';
import { formatInvite, loadStats, saveStats, parseRules } from './logic.js';

const HINT = {
  race: 'โบนัสค่าพลัง · เลือด · ช่องเพิ่ม · ทักษะที่ได้', class: 'เต๋าเลือด · ช่องเพิ่ม · ทักษะที่ได้และเลือกเพิ่ม',
  prof: 'ชื่อกับคำอธิบาย', skill: 'ค่า/ลูกเต๋า · เลเวลขั้นต่ำ', spell: 'ค่า/ลูกเต๋า · เลเวลขั้นต่ำ',
  item: 'ค่า/ลูกเต๋า · ใครใช้ได้ · ซ้อนได้ไหม', other: 'หมวดที่ตั้งเอง',
};
const TABS = ['หมวดข้อมูล', 'ขั้นตอนสร้างตัวละคร', 'กฎของโลก', 'กล่องข้อความ'];
let tab = 0;
let sel = null;
let pg = 0; // หน้าของรายการ (จำไว้ตอนกลับจากหน้าแก้ไข)
const PER = 5;

export async function render({ ctx, alive, go, id }) {
  const root = page();
  const [room, members, cats, entries, asks] = await Promise.all([api.getRoom(id), api.members(id), api.categories(id), api.entries(id), api.proposals(id)]);
  if (!alive()) return;
  const rules = parseRules(room.rules);
  let statRows = loadStats(rules);
  const save = async () => { await api.updateRoom(id, { rules }); };
  const wrap = root.querySelector('.wrap');

  const draw = () => {
    const cat = cats.find((c) => c.id === sel) || cats[0];
    const rows = entries.filter((e) => e.category_id === cat?.id);
    const players = members.filter((m) => m.role === 'player');
    wrap.innerHTML = `
      <aside>
        <a class="ghost" href="#/">← กลับโลกของฉัน</a>
        <div class="worldcard">
          <button type="button" class="pic" data-pic>${rules.image ? `<img src="${esc(rules.image)}" alt="">` : 'ภาพโลก (กดเพื่อใส่รูป)'}</button>
          <h2>${esc(room.name)}</h2>
          <div class="invite"><span>รหัสเชิญ: <b>${esc(formatInvite(room.invite_code))}</b></span><button type="button" class="small" data-copy>คัดลอก</button></div>
          <div class="worldbtns"><button type="button" class="small" data-renameworld>แก้ชื่อโลก</button><button type="button" class="small danger" data-delworld>ลบโลก</button></div>
        </div>
        <a class="storylink" href="#/room/${id}/story">✎ เขียนเนื้อเรื่อง</a>
        <div class="note"><b>ผู้เล่นในห้อง</b>
          ${players.map((m) => `<div class="row">${esc(m.profiles?.display_name || '')}</div>`).join('') || '<div class="muted">ยังไม่มีผู้เล่น ส่งรหัสเชิญให้เพื่อน</div>'}
        </div>
      </aside>
      <section class="board">
        <div class="head"><div><div class="kicker">DM · ROOM</div><h1>${esc(room.name)} · ข้อมูลของห้อง</h1></div>
          <div class="tabs">${TABS.map((t, i) => `<button type="button" data-tab="${i}" class="${i === tab ? 'on' : ''}">${t}${i === 3 && asks.some((a) => a.status === 'pending') ? ` (${asks.filter((a) => a.status === 'pending').length})` : ''}</button>`).join('')}</div></div>
        ${tab === 3 ? dmInbox({ rules, cats, asks }) : [dataTab, stepsTab, rulesTab][tab](cat, rows)}
        <p class="muted">ทุกอย่างในห้องนี้ DM แก้ได้หมด ชื่อหมวดและขั้นตอนตั้งเองได้ ไม่จำเป็นต้องมีเผ่าหรือคลาส</p>
      </section>`;
    bind(cat);
  };

  const pager = (n) => (n > 1 ? `<div class="pager"><button type="button" class="small" data-pg="-1" aria-label="หน้าก่อน" ${pg ? '' : 'disabled'}>◀</button><span>หน้า ${pg + 1} / ${n}</span><button type="button" class="small" data-pg="1" aria-label="หน้าถัดไป" ${pg < n - 1 ? '' : 'disabled'}>▶</button></div>` : '');
  const pages = (rows) => { const n = Math.max(1, Math.ceil(rows.length / PER)); pg = Math.min(pg, n - 1); return n; };
  const dataTab = (cat, rows, n = pages(rows)) => `
    <div class="split">
      <nav class="cats">
        ${cats.map((c) => `<button type="button" data-cat="${c.id}" class="${c.id === cat?.id ? 'on' : ''}"><span>${esc(c.name)}</span><small>${entries.filter((e) => e.category_id === c.id).length} รายการ</small></button>`).join('')}
        <button type="button" class="dash" data-newcat>+ หมวดใหม่</button>
      </nav>
      <div class="list">
        ${cat ? `<div class="head"><div><b class="big">${esc(cat.name)}</b> <button type="button" class="small" data-rename>แก้ชื่อหมวด</button></div>
          <a class="main" href="#/room/${id}/add?cat=${cat.id}">+ เพิ่มข้อมูล</a></div>` : ''}
        ${rows.slice(pg * PER, (pg + 1) * PER).map((r, i) => `<div class="entry"><i>${pg * PER + i + 1}</i>
            <div><b>${esc(r.name)}${r.data?.parent ? ` <em>(เผ่าย่อยของ ${esc(entries.find((e) => e.id === r.data.parent)?.name || '?')})</em>` : r.data?.special === true ? ' <em>(คลาสพิเศษ)</em>' : ''}</b><small class="brief">${esc(r.description?.trim().split('\n')[0] || HINT[cat.kind])}</small></div>
            ${r.data?.image ? `<img src="${esc(r.data.image)}" alt="">` : ''}
            <button type="button" class="vis ${r.visible ? 'yes' : ''}" data-vis="${r.id}">${r.visible ? '● ผู้เล่นเห็น' : '○ ซ่อนอยู่'}</button>
            <a class="small" href="#/room/${id}/add?cat=${cat.id}&entry=${r.id}">แก้ไข</a><button type="button" class="small danger" data-delentry="${r.id}">ลบ</button></div>`).join('') || '<p class="muted">ยังไม่มีข้อมูลในหมวดนี้ กด + เพิ่มข้อมูล</p>'}
        ${pager(n)}
      </div>
    </div>`;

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
      <label><span>ค่าพลังที่ช่วยเลือด</span><select name="hpStat"><option value="">ไม่ใช้</option>${statRows.map((r) => r.name).filter(Boolean).map((s) => `<option ${s === rules.hpStat ? 'selected' : ''}>${esc(s)}</option>`).join('')}</select></label>
      <label><span>ช่องสกิลพื้นฐาน</span>${num('skillSlots', rules.skillSlots, 'ช่องสกิล')}</label>
      <label><span>ช่องเวทพื้นฐาน</span>${num('spellSlots', rules.spellSlots, 'ช่องเวท')}</label>
      <label><span>ช่องเก็บไอเทม</span>${num('itemSlots', rules.itemSlots, 'ช่องไอเทม')}</label>
      <b>ตารางเลเวล <small>(เว้นว่าง = ไม่เพิ่ม)</small></b>
      <div class="levels"><span>ถึงเลเวล</span><span>ช่องสกิลเพิ่ม</span><span>ค่าพลังเพิ่ม</span>
        ${rules.levels.map((l, i) => `<b>${l.level}</b>${num('a' + i, l.skill, 'ช่องสกิลเพิ่ม')}${num('c' + i, l.stat, 'ค่าพลังเพิ่ม')}`).join('')}</div>
      <button type="button" class="dash" data-addlevel>+ เพิ่มเลเวล</button>
      <button type="submit" class="main">บันทึกกฎ</button>
    </form>`;

  const readRules = (form) => {
    const f = new FormData(form);
    const n = (k) => String(f.get(k) || '').trim();
    const int = (k) => Math.max(0, parseInt(n(k), 10) || 0);
    statRows = statRows.map((_, i) => ({ name: n('sn' + i), start: int('ss' + i), max: Math.max(int('ss' + i), int('sm' + i)) }));
    Object.assign(rules, saveStats(statRows));
    rules.points = int('points');
    rules.hpStat = n('hpStat');
    for (const k of ['skillSlots', 'spellSlots', 'itemSlots']) rules[k] = Math.max(0, parseInt(n(k), 10) || 0);
    rules.levels = rules.levels.map((l, i) => ({ level: l.level, skill: n('a' + i), spell: l.spell, stat: n('c' + i) }));
  };

  const on = (selector, fn) => wrap.querySelectorAll(selector).forEach((b) => b.addEventListener('click', () => busy(b, () => fn(b))));
  const stepsChanged = async () => { await save(); draw(); };
  function bind(cat) {
    on('[data-tab]', (b) => { tab = +b.dataset.tab; draw(); });
    on('[data-cat]', (b) => { sel = b.dataset.cat; pg = 0; draw(); });
    on('[data-pg]', (b) => { pg += +b.dataset.pg; draw(); });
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
      const c = await api.addCategory({ room_id: id, name: name.slice(0, 40), sort: cats.length + 1 });
      cats.push(c); sel = c.id; pg = 0; draw();
    });
    on('[data-rename]', async () => {
      const name = prompt('ชื่อหมวด', cat.name)?.trim();
      if (!name) return;
      await api.updateCategory(cat.id, { name: name.slice(0, 40) });
      cat.name = name.slice(0, 40); draw();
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
    if (tab === 3) bindInbox({ wrap, roomId: id, rules, cats, entries, asks, save, draw });
    const form = wrap.querySelector('.rules');
    on('[data-addstat]', () => { readRules(form); statRows.push({ name: '', start: 8, max: 20 }); draw(); });
    on('[data-delstat]', (b) => { readRules(form); statRows.splice(+b.dataset.delstat, 1); Object.assign(rules, saveStats(statRows)); draw(); });
    on('[data-addlevel]', () => {
      readRules(form);
      rules.levels.push({ level: (rules.levels.at(-1)?.level || 1) + 1, skill: '', spell: '', stat: '' });
      draw();
    });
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
