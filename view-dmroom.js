// หน้าห้องของ DM (ตามแบบร่าง): หมวดข้อมูล / ขั้นตอนสร้างตัวละคร / กฎของโลก
import { W, setWords } from './words.js';
import * as api from './api.js';
import { busy, esc, melt, page, pickImage, thaiError, toast } from './ui.js';
import { dmInbox, bindInbox } from './suggest.js';
import { bySlot, twoLine } from './char.js';
import { PARTS, catSet, formatInvite, loadStats, saveStats, parseRules, speedText, hasSubs, partyOf } from './logic.js';
import { THEMES, dress, themeOf, worldBook } from './cover.js';
import { editDetail } from './blocks.js';
import { editWorld, removeWorld } from './view-rooms.js';
import { bindLevels, levelsTab } from './view-levels.js';
import { bindRope, rope } from './shelf.js';
import { lorePages, storyPages } from './scroll.js';
import { openBeasts } from './beasts.js';
import { bindSearch, matches, overlay, rowHint, searchBox, slotTabs } from './book.js';

const HINT = () => ({
  race: `โบนัสค่าพลัง · เลือด · ช่องเพิ่ม · ${W.prof}ที่ได้`, class: `เต๋าเลือด · ช่องเพิ่ม · ${W.prof}ที่ได้และเลือกเพิ่ม`,
  prof: 'ชื่อกับคำอธิบาย', skill: 'ค่า/ลูกเต๋า · เลเวลขั้นต่ำ', spell: 'ค่า/ลูกเต๋า · เลเวลขั้นต่ำ',
  item: 'ค่า/ลูกเต๋า · ใครใช้ได้ · ซ้อนได้ไหม', other: 'หมวดที่ตั้งเอง',
});
const TABS = ['หมวดข้อมูล', 'ขั้นตอนสร้างตัวละคร', 'กฎของโลก', 'ข้อเสนอผู้เล่น', 'ระบบขึ้นเลเวล'];
let tab = 0;
let sel = null;
let pg = 0; // หน้าของรายการ (จำไว้ตอนกลับจากหน้าแก้ไข)
const PER = 6;
const ROWS = ['prof', 'skill', 'spell']; // หมวดที่แสดงเป็นแถว
let spellUse = '';
let find = ''; // คำค้นเวทหรือไอเทม
let subRaces = false; // หมวดเผ่า: หน้าแรก = เผ่าหลัก, เพิ่มเติม = เผ่าย่อย
let mom = ''; // เพิ่มเติม: '' = หัวข้อรายการหลักทั้งหมด, id = เปิดดูของย่อยในหัวข้อนั้น
const TAB_COLORS = ['#c9a24a', '#921929', '#4f7a8a', '#7a5a8a', '#a06a3a', '#5a5a6a', '#4a6b45'];
const bare = (name) => name.replace(/\s*\([^()]*\)$/, ''); // ตัดวงเล็บท้ายชื่อ
const catColor = (c, i) => c.color || TAB_COLORS[i % TAB_COLORS.length];
// พื้นสีอ่อนใช้ตัวหนังสือเข้ม จะได้อ่านออกทุกสีที่เลือก
const inkOn = (hex) => ([1, 3, 5].reduce((n, at, k) => n + parseInt(hex.slice(at, at + 2), 16) * [0.299, 0.587, 0.114][k], 0) > 150 ? '#2b1d12' : '#fff6e0');

export async function render({ ctx, alive, go, id }) {
  const opened = !!document.body.dataset.book;
  delete document.body.dataset.book;
  const [room, members, cats, entries, asks, chars] = await Promise.all([api.getRoom(id), api.members(id), api.categories(id), api.entries(id), api.proposals(id), api.characters(id)]);
  if (opened) await melt();
  if (!alive()) return;
  const root = page('dmbook dmroom');
  const rules = parseRules(room.rules);
  let statRows = loadStats(rules);
  // คัมภีร์ ประวัติ เนื้อเรื่อง ปก และร้านค้า ระบบสุ่ม แก้จากหน้าอื่น: ไม่เอาค่าเก่าในหน้านี้ไปทับ
  const save = async () => { const { lore, past, story, book, theme, shopOpen, darkOpen, darkFee, parties, seats, draw: _, ...own } = rules; await api.patchRules(id, own); };
  const world = { id, name: room.name, book: rules.book, theme: rules.theme };
  dress(root, world.theme, worldBook(world));
  const wrap = root.querySelector('.wrap');
  const empty = { lore: !lorePages(room.rules, room.name).length, story: !storyPages(room.rules).length }; // ยังไม่ได้เขียน = ผู้เล่นไม่เห็นม้วนนั้น

  const ofKind = (kind) => entries.filter((e) => cats.find((c) => c.id === e.category_id)?.kind === kind);
  const lvItems = () => ({ race: ofKind('race'), class: ofKind('class') });
  let shownTab = tab;
  const draw = () => {
    setWords(cats);
    const scrolled = shownTab === tab ? wrap.querySelector('.dscroll')?.scrollTop : 0;
    shownTab = tab;
    const cat = cats.find((c) => c.id === sel) || cats[0];
    const rows = entries.filter((e) => e.category_id === cat?.id);
    const players = members.filter((m) => m.role === 'player');
    const waiting = asks.filter((a) => a.status === 'pending').length + chars.reduce((n, c) => n + (c.picks.orders?.length || 0), 0);
    const people = players.map((m) => ({ who: m.profiles?.display_name || '', char: chars.find((c) => c.owner_id === m.user_id && !c.is_npc), party: partyOf(rules, m.user_id)?.name }));
    wrap.innerHTML = `<div class="stage">
      <a class="bbar bback" href="#/?as=dm">← กลับโลกของฉัน</a>
      <aside class="desk">
        <div class="wcard">
          <button type="button" class="pic" data-pic>${rules.image ? `<img src="${esc(rules.image)}" alt="ภาพโลก กดเพื่อเปลี่ยน">` : 'ภาพโลก (กดเพื่อใส่รูป)'}</button>
          <h2>${esc(room.name)}</h2>
          <div class="acts"><button type="button" class="ink" data-book>แต่งหนังสือ</button><button type="button" class="ink" data-renameworld>แก้ชื่อโลก</button><button type="button" class="ink" data-delworld>ลบโลก</button></div>
          <div class="inv"><span>รหัสเชิญ: <b>${esc(formatInvite(room.invite_code))}</b></span><button type="button" data-copy>คัดลอก</button></div>
          <div class="ths"><b>ธีม</b>${Object.entries(THEMES).map(([k, t]) => `<button type="button" data-theme="${k}" aria-pressed="${k === themeOf(world.theme)}">${t}</button>`).join('')}</div>
        </div>
        <nav class="tools" aria-label="เครื่องมือ DM">${[['lore', 'คัมภีร์โลก'], ['past', 'ประวัติ'], ['story', 'เนื้อเรื่อง'], ['shop', 'ร้านค้า'], ['modes', 'ระบบสุ่ม'], ['player', 'มุมมองผู้เล่น']].map(([k, t]) => `<a class="tool" href="#/room/${id}/${k}">${t}${empty[k] ? '<small>ยังว่าง</small>' : ''}</a>`).join('')}<button type="button" class="tome" data-beasts><span>สารานุกรม</span></button></nav>
        <div class="folk"><div class="fh"><b>ผู้เล่น</b><a class="ink" href="#/room/${id}/party">แบ่งปาร์ตี้</a><a class="ink" href="#/room/${id}/books">สมุดผู้เล่น</a></div>
          ${people.map(({ who, char, party }) => `<${char ? `a href="#/room/${id}/sheet?c=${char.id}"` : 'div'} class="fr"><i ${char?.icon_url ? `style="background-image:url(${esc(char.icon_url)})"` : ''}></i><span><b>${esc(who)}</b><small>${party ? `[${esc(party)}] ` : ''}${esc(char?.name || 'ยังไม่สร้างตัวละคร')}</small></span>${char ? '<em aria-hidden="true">›</em></a>' : '</div>'}`).join('') || '<p>ยังไม่มีผู้เล่น ส่งรหัสเชิญให้เพื่อน</p>'}</div>
      </aside>${rope(id)}
      <div class="bd"><div aria-hidden="true" class="under" style="transform:rotate(1.2deg)"></div><div aria-hidden="true" class="under two" style="transform:rotate(-.6deg)"></div>
      <div class="sheetpaper board" data-paper>
        <nav class="strip" aria-label="ส่วนของห้อง">${[0, 1, 2, 4, 3].map((i) => `<button type="button" data-tab="${i}" aria-pressed="${i === tab}">${TABS[i]}${i === 3 && waiting ? ` (${waiting})` : ''}</button>`).join('')}</nav>
        ${tab === 0 ? dataTab(cat, rows) : `<div class="dscroll">${tab === 3 ? dmInbox({ rules, cats, asks, chars }) : tab === 4 ? levelsTab({ rules, items: lvItems() }) : [0, stepsTab, rulesTab][tab]()}</div>`}
      </div></div>
    </div>`;
    if (scrolled) wrap.querySelector('.dscroll').scrollTop = scrolled;
    bind(cat);
    bindSearch(wrap, (v) => { find = v; pg = 0; draw(); });
  };

  const chipOf = (kind, e) => {
    if (e.data?.parent) return `${{ race: W.race, class: W.class }[kind] || ''}ย่อยของ ${bare(entries.find((x) => x.id === e.data.parent)?.name || '?')}`;
    if (kind === 'race') return e.data?.speed ? speedText(rules, e.data.speed) : '';
    if (kind === 'class') return `${e.data?.special === true ? `${W.class}พิเศษ · ` : ''}เลือด d${e.data?.die || 8} · AC ${e.data?.ac || 10}`;
    return '';
  };
  const kids = (e) => entries.filter((x) => x.data?.parent === e.id);
  const card = (cat, r, asRow) => `<article class="ec ${r.visible ? '' : 'off'} ${r.data?.parent ? 'sub' : ''}"><b title="${esc(r.name)}">${r.data?.parent ? twoLine(esc(r.name)) : esc(r.name)}</b>
    <div class="eb">${asRow ? '' : `<span class="ei ${r.data?.image ? 'pic' : ''}" ${r.data?.image ? `style="background-image:url(${esc(r.data.image)})"` : 'aria-hidden="true"'}>${r.data?.image ? '' : esc(r.name[0] || '')}</span>`}<span><span class="ed">${esc(asRow ? rowHint(r, cat.kind === 'spell') : r.description || '')}</span>${asRow || mom || !chipOf(cat.kind, r) ? '' : `<span class="ch">${esc(chipOf(cat.kind, r))}</span>`}</span></div>
    <div class="ef"><button type="button" data-view="${r.id}">ดูรายละเอียด</button>${!r.data?.parent && (kids(r).length || hasSubs(rules, cat)) ? `<button type="button" data-mom="${r.id}">${subWord(cat)} ${kids(r).length} ▸</button>` : ''}</div>
    <div class="ef"><button type="button" class="${r.visible ? 'see' : 'hid'}" data-vis="${r.id}">${r.visible ? '● เห็น' : '○ ซ่อน'}</button><a href="#/room/${id}/add?cat=${cat.id}&entry=${r.id}">แก้ไข</a><button type="button" class="del" data-delentry="${r.id}">ลบ</button></div></article>`;
  const subWord = (cat) => (cat.kind === 'class' ? `${W.class}ย่อย` : cat.kind === 'race' ? `${W.race}ย่อย` : 'ข้อมูลพิเศษ');
  const shut = (c) => !!rules.hideCats?.includes(c.id);
  const dataTab = (cat, rows) => {
    const asRows = ROWS.includes(cat?.kind), subs = cat && hasSubs(rules, cat), split = subs || rows.some((e) => e.data?.parent), at = cats.indexOf(cat), gone = Object.keys(W).filter((k) => !cats.some((c) => c.kind === k));
    let shown = (cat?.kind === 'spell' ? bySlot(rows, spellUse) : rows).filter((e) => !split || !!e.data?.parent === subRaces).filter(['spell', 'item'].includes(cat?.kind) ? matches(find) : () => true);
    // หัวข้อของรายการหลัก กดแล้วเห็นของย่อยในหัวข้อนั้น; ของที่รายการหลักหายไปรวมไว้ท้ายสุด
    const topics = split && subRaces, heads = topics ? rows.filter((e) => !e.data?.parent && (['race', 'class'].includes(cat.kind) ? e.data?.special !== true : kids(e).length)) : [], lost = topics ? rows.filter((e) => e.data?.parent && !rows.some((x) => x.id === e.data.parent)) : [];
    if (topics && mom && mom !== '?' && !heads.some((e) => e.id === mom)) mom = '';
    const head = heads.find((e) => e.id === mom), index = topics && !mom && !find;
    if (topics && mom) shown = mom === '?' ? lost : shown.filter((e) => e.data.parent === mom);
    const topic = (key, name, list) => `<button type="button" class="tp" data-mom="${key}"><b>${esc(name)}</b><em>${list.length}</em><small>${esc(list.map((x) => bare(x.name)).join(' · ') || `ยังไม่มี${subWord(cat)}`)}</small></button>`;
    const per = asRows ? (split && cat.kind === 'spell' ? 7 : 8) : PER, n = Math.max(1, Math.ceil(shown.length / per));
    pg = Math.min(pg, n - 1);
    const color = cat ? catColor(cat, cats.indexOf(cat)) : '#921929';
    return `<div class="data">
      <div class="cl2"><h2>${esc(room.name)}</h2><div class="cl">${cats.map((c, i) => `<div class="ctr ${shut(c) ? 'shut' : ''}"><button type="button" class="rib" data-shut="${c.id}" aria-pressed="${!shut(c)}" title="${shut(c) ? 'ปิดอยู่ กดเพื่อให้ผู้เล่นเห็นหมวดนี้' : 'กดเพื่อปิดหมวดนี้ไม่ให้ผู้เล่นเห็น'}" aria-label="ผู้เล่นเห็นหมวด ${esc(c.name)}"><i aria-hidden="true" style="background:${catColor(c, i)}"></i></button><button type="button" class="ct" data-cat="${c.id}" aria-pressed="${c.id === cat?.id}"><span>${esc(c.name)}</span><small>${shut(c) ? 'ปิด' : entries.filter((e) => e.category_id === c.id).length}</small></button></div>`).join('')}</div>
        <p class="ribtip">กดที่คั่นหนังสือ เพื่อปิดหรือเปิดหมวดให้ผู้เล่นเลือก</p>
        ${cat ? `<div class="mv"><span>หมวดที่เลือก</span><button type="button" class="ink" data-mvcat="-1" ${at ? '' : 'disabled'}>▲ ขึ้น</button><button type="button" class="ink" data-mvcat="1" ${at < cats.length - 1 ? '' : 'disabled'}>▼ ลง</button><button type="button" class="ink" data-delcat>ลบ</button></div>` : ''}
        <button type="button" class="ink" data-newcat="other">+ เพิ่มหมวดใหม่</button>${gone.map((k) => `<button type="button" class="ink" data-newcat="${k}">+ เอาหมวด${W[k]}กลับมา</button>`).join('')}
        ${cat ? `<label class="cc">สีของหมวดนี้<input type="color" data-catcolor value="${color}"></label>` : ''}</div>
      <div class="dl">${!cat ? '<p>ยังไม่มีหมวด กด + เพิ่มหมวดใหม่</p>' : `
        <div class="dh"><h2>${esc(cat.name)}</h2><button type="button" class="ink" ${cat.kind === 'other' ? 'data-setcat>ตั้งค่าหมวด' : 'data-rename>แก้ชื่อหมวด'}</button><button type="button" class="ink" data-shut="${cat.id}">${shut(cat) ? '○ ปิดจากผู้เล่นอยู่' : '● ผู้เล่นเห็นหมวดนี้'}</button><button type="button" class="ink" data-subs aria-pressed="${subs}" title="รายการย่อยใต้รายการหลักของหมวดนี้">${subs ? '● มีข้อมูลพิเศษ' : '○ ไม่มีข้อมูลพิเศษ'}</button><a class="addb" href="#/room/${id}/add?cat=${cat.id}">+ เพิ่มข้อมูล</a></div>
        <div class="dt">${split ? `${(cat.kind === 'class' ? [['', W.class], ['1', `${W.class}ย่อย`]] : [['', 'หน้าแรก'], ['1', 'เพิ่มเติม']]).map(([v, t]) => `<button type="button" class="ink" data-grp="${v}" aria-pressed="${!!v === subRaces}">${t}</button>`).join('')}` : ''}${cat.kind === 'spell' ? searchBox(find) + slotTabs(spellUse) : cat.kind === 'item' ? searchBox(find, W.item) : split ? '' : `<span>${HINT()[cat.kind] || HINT().other}</span>`}${subs ? `<a class="special" href="#/room/${id}/add?cat=${cat.id}&${head ? `parent=${head.id}` : 'sub=1'}">+ ${cat.kind === 'class' ? `เพิ่ม${W.class}ย่อย` : 'ข้อมูลพิเศษ'}</a>` : ''}</div>
        ${topics && mom ? `<div class="tph"><button type="button" class="ink" data-mom="">← หัวข้อทั้งหมด</button><h3>${esc(head?.name || 'รายการหลักถูกลบไปแล้ว')}</h3><span>${subWord(cat)} ${shown.length} อัน</span></div>` : ''}${index ? `<div class="tps" style="--cat:${color}">${heads.map((e) => topic(e.id, e.name, kids(e))).join('')}${lost.length ? topic('?', 'รายการหลักถูกลบไปแล้ว', lost) : ''}${heads.length || lost.length ? '' : `<p>ยังไม่มีรายการหลักในหมวดนี้</p>`}</div>` : `
        <div class="${asRows ? 'rwl' : 'cg'}" style="--cat:${color};--catink:${inkOn(color)}">${shown.slice(pg * per, (pg + 1) * per).map((r) => card(cat, r, asRows)).join('') || (topics && mom ? `<p>ยังไม่มี${subWord(cat)}ในหัวข้อนี้ กดปุ่มเขียวด้านบนเพื่อเพิ่ม</p>` : '<p>ยังไม่มีข้อมูลในหมวดนี้ กด + เพิ่มข้อมูล</p>')}</div>
        <div class="pg"><button type="button" class="ink" data-pg="-1" aria-label="หน้าก่อน" ${pg ? '' : 'disabled'}>◀</button><span>หน้า ${pg + 1} / ${n}</span><button type="button" class="ink" data-pg="1" aria-label="หน้าถัดไป" ${pg < n - 1 ? '' : 'disabled'}>▶</button></div>`}`}</div></div>`;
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
      <label class="hpline"><span>เลือด</span>${num('hpBase', rules.hpBase, 'เลือดตั้งต้น')}<b>+ CON อัตโนมัติ</b><small>เว้นว่าง = ตามเต๋า${W.class} · โลกไม่มี${W.class}ต้องใส่เลข</small></label>
      <label><span>หน่วยความเร็ว</span><select name="speedUnit">${['ฟุต', 'ช่อง'].map((u) => `<option ${u === rules.speedUnit ? 'selected' : ''}>${u}</option>`).join('')}</select></label>
      <label><span>ช่อง${W.skill}พื้นฐาน</span>${num('skillSlots', rules.skillSlots, `ช่อง${W.skill}`)}</label>
      <label><span>${W.prof}ที่ชำนาญทอยบวก</span>${num('profBonus', rules.profBonus, `โบนัส${W.prof}`)}</label>
      <label><span>โบนัส${W.prof}ตามเลเวล</span><select name="profUp"><option value="">ไม่เพิ่ม</option><option value="1" ${rules.profUp ? 'selected' : ''}>+1 ทุก 4 เลเวล</option></select></label>
      <p class="muted">${W.prof}ทอยบวก: เว้นว่าง = ไม่มีโบนัส ผู้เล่นไม่เห็นข้อความนี้ · D&D ใช้ 2 และ +1 ทุก 4 เลเวล</p>
      <label><span>เลือก${W.class}ย่อยได้ตอนเลเวล</span>${num('subLevel', rules.subLevel, `เลเวลที่เลือก${W.class}ย่อยได้`)}</label>
      <label><span>ช่องเก็บ${W.item}</span>${num('itemSlots', rules.itemSlots, `ช่อง${W.item}`)}</label>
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
    rules.profBonus = int('profBonus') || '';
    rules.profUp = !!n('profUp');
    rules.speedUnit = n('speedUnit');
    rules.subLevel = Math.min(20, int('subLevel')) || 1;
    for (const k of ['skillSlots', 'itemSlots']) rules[k] = int(k);
  };

  // เพิ่ม/ตั้งค่าหมวดที่ DM สร้างเอง: ติ๊กว่ารายการในหมวดมีส่วนไหนให้กรอก
  const catForm = (cat) => {
    const set = catSet(cat), pick = cat ? set.pick : 1, mine = cat ? set.parts : ['base', 'traits', 'about', 'own', 'cond'];
    const o = overlay(root, `<form class="catf"><h2>${cat ? 'ตั้งค่าหมวด' : 'เพิ่มหมวดใหม่'}</h2>
      <label class="nm">ชื่อหมวด<input name="name" maxlength="40" required value="${esc(cat?.name || '')}" placeholder="เช่น อายุ อาชีพ พรสวรรค์"></label>
      <b>ในหมวดนี้มีอะไรให้กรอกบ้าง</b>
      ${Object.entries(PARTS()).map(([k, [t, tip]]) => `<label class="pt"><input type="checkbox" name="part" value="${k}" ${mine.includes(k) ? 'checked' : ''}><span>${t}${tip ? `<small>${tip}</small>` : ''}</span></label>`).join('')}
      <b>ตอนสร้างตัวละคร</b>
      <label class="pt"><input type="checkbox" name="choose" ${pick ? 'checked' : ''}><span>ให้ผู้เล่นเลือกจากหมวดนี้<small>ต้องติ๊ก ค่าพลังและผลต่างๆ ถึงจะบวกให้ตัวละคร</small></span></label>
      <label class="nm num">เลือกได้กี่อัน<input name="pick" inputmode="numeric" maxlength="2" value="${pick || 1}"></label>
      <div class="cf"><button type="button" data-close>ยกเลิก</button><button type="submit" class="go">${cat ? 'บันทึก' : 'เพิ่มหมวด'}</button></div></form>`, cat ? 'ตั้งค่าหมวด' : 'เพิ่มหมวดใหม่');
    o.firstChild.classList.add('pursebox');
    const form = o.querySelector('form');
    form.name.focus();
    form.addEventListener('submit', (ev) => {
      ev.preventDefault();
      const f = new FormData(form), name = String(f.get('name')).trim();
      if (!name) return;
      busy(form.querySelector('.go'), async () => {
        const row = { name, is_character_pick: f.has('choose'), field_defs: { parts: f.getAll('part'), pick: Math.min(20, Math.max(1, parseInt(f.get('pick'), 10) || 1)) } };
        if (cat) { await api.updateCategory(cat.id, row); Object.assign(cat, row); }
        else { const c = await api.addCategory({ room_id: id, sort: cats.length + 1, kind: 'other', ...row }); cats.push(c); tab = 0; sel = c.id; pg = 0; }
        o.remove(); draw(); toast(cat ? 'บันทึกแล้ว' : 'เพิ่มหมวดแล้ว กด + เพิ่มข้อมูล เพื่อใส่ตัวเลือก');
      });
    });
  };

  const on = (selector, fn) => wrap.querySelectorAll(selector).forEach((b) => b.addEventListener('click', () => busy(b, () => fn(b))));
  const stepsChanged = async () => { await save(); draw(); };
  function bind(cat) {
    on('[data-tab]', (b) => { tab = +b.dataset.tab; draw(); });
    on('[data-cat]', (b) => { tab = 0; sel = b.dataset.cat; pg = 0; find = ''; subRaces = false; mom = ''; draw(); });
    on('[data-view]', (b) => {
      const e = entries.find((x) => x.id === b.dataset.view);
      editDetail(root, e, ctx.user.id, async ({ description, image, blocks, guide }) => {
        // อ่านของล่าสุดก่อน จะได้ไม่ทับค่าที่แก้จากหน้าแก้ไข
        const now = (await api.entries(id)).find((x) => x.id === e.id) || e, data = { ...now.data, image, blocks, ...(guide && { guide }) };
        await api.updateEntry(e.id, { description, data });
        Object.assign(e, { description, data }); draw();
      }, cats.find((c) => c.id === e.category_id)?.kind);
    });
    on('[data-theme]', async (b) => { await api.patchRules(id, { theme: b.dataset.theme }); world.theme = rules.theme = b.dataset.theme; dress(root, world.theme, worldBook(world)); draw(); });
    on('[data-book]', () => { editWorld(root, Object.assign(world, { name: room.name }), ctx.user.id, () => { Object.assign(rules, { book: world.book, theme: world.theme }); room.name = world.name; dress(root, world.theme, worldBook(world)); draw(); }); });
    on('[data-pg]', (b) => { pg += +b.dataset.pg; draw(); });
    on('[data-grp]', (b) => { subRaces = !!b.dataset.grp; mom = ''; pg = 0; draw(); });
    on('[data-mom]', (b) => { subRaces = true; mom = b.dataset.mom; pg = 0; draw(); });
    on('[data-use]', (b) => { spellUse = b.dataset.use; pg = 0; draw(); });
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
    on('[data-delworld]', async () => { if (await removeWorld(room)) go('#/'); });
    on('[data-beasts]', () => openBeasts(root, { roomId: id, name: room.name, stats: loadStats(rules).map((s) => s.name), uid: ctx.user.id, dm: true }));
    on('[data-shut]', async (b) => {
      const x = b.dataset.shut, off = rules.hideCats || [], next = off.includes(x) ? off.filter((y) => y !== x) : [...off, x];
      await api.patchRules(id, { hideCats: next });
      rules.hideCats = next; draw();
      toast(next.includes(x) ? 'ปิดหมวดนี้แล้ว ผู้เล่นไม่เห็นตอนเลือก' : 'เปิดหมวดนี้ให้ผู้เล่นเห็นแล้ว');
    });
    bindRope(wrap);
    on('[data-mvcat]', async (b) => {
      const i = cats.indexOf(cat), j = i + Number(b.dataset.mvcat), look = new Map(cats.map((c, n) => [c, catColor(c, n)])); // สีอยู่กับหมวดเดิม ไม่เปลี่ยนตามลำดับ
      [cats[i], cats[j]] = [cats[j], cats[i]];
      for (const [n, c] of cats.entries()) if (c.sort !== n + 1 || !c.color) { const patch = { sort: n + 1, color: look.get(c) }; await api.updateCategory(c.id, patch); Object.assign(c, patch); }
      draw();
    });
    on('[data-subs]', async () => {
      const subCats = { ...rules.subCats, [cat.id]: !hasSubs(rules, cat) };
      await api.patchRules(id, { subCats });
      rules.subCats = subCats; subRaces = false; pg = 0; draw();
    });
    on('[data-newcat]', async (b) => {
      const kind = b.dataset.newcat;
      if (kind === 'other') return catForm();
      const name = prompt('ชื่อหมวด', W[kind])?.trim();
      if (!name) return;
      const c = await api.addCategory({ room_id: id, name: name.slice(0, 40), sort: cats.length + 1, kind });
      cats.push(c); tab = 0; sel = c.id; pg = 0; draw();
    });
    on('[data-setcat]', () => catForm(cat));
    on('[data-rename]', async () => {
      const name = prompt('ชื่อหมวด', cat.name)?.trim();
      if (!name) return;
      await api.updateCategory(cat.id, { name: name.slice(0, 40) });
      cat.name = name.slice(0, 40); draw();
    });
    on('[data-delcat]', async () => {
      const n = entries.filter((e) => e.category_id === cat.id).length;
      if (!confirm(`ลบหมวด "${cat.name}" ถาวร${n ? `\nข้อมูลในหมวดนี้ ${n} รายการจะหายด้วย กู้คืนไม่ได้` : ''}${cat.kind === 'other' ? '' : '\n\nผู้เล่นที่เลือกของในหมวดนี้ไว้ จะไม่มีของนั้นแล้ว ถ้าแค่ไม่อยากให้เห็น กดที่คั่นหนังสือเพื่อปิดหมวดแทนได้'}`)) return;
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
      if (!confirm(`ลบ "${e.name}"${subs.length ? ` และข้อมูลย่อย ${subs.length} อัน` : ''} ถาวร? กู้คืนไม่ได้`)) return;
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
    if (tab === 3) bindInbox({ wrap, roomId: id, rules, entries, asks, chars, save, draw });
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
