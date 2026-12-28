// สารานุกรมมอนสเตอร์และ NPC: DM เขียน ผู้เล่นเปิดอ่าน วางทับหน้าที่อยู่เหมือนหยิบหนังสือขึ้นมา
// เก็บเป็นรายการในหมวด kind = beast; ผู้เล่นได้เฉพาะรายการที่ visible (ฐานข้อมูลกรองให้)
import * as api from './api.js';
import { busy, esc, pickImage, toast } from './ui.js';
import { blocksHtml, isPic, still } from './scroll.js';
import { blockEditor } from './blocks.js';
import { eng } from './srd-plan.js';
import { bindSearch, matches, searchBox } from './book.js';

const TYPES = { mon: 'มอนสเตอร์', npc: 'NPC' };
const ROWS = ['ทักษะ', 'ต้านทานดาเมจ', 'ภูมิคุ้มกันดาเมจ', 'ภูมิคุ้มกันสถานะ', 'ประสาทสัมผัส', 'ภาษา', 'ระดับความยาก'];
const SECS = ['ความสามารถ', 'แอ็คชัน', 'รีแอ็คชัน'];
export const blank = () => ({ beast: 'mon', sub: '', ac: '', hp: '', speed: '', stats: {}, rows: ROWS.map((k) => ({ k, v: '' })), secs: SECS.map((t) => ({ t, items: [] })) });
// ช่องที่ DM ไม่ได้กรอก ไม่เก็บและไม่แสดง
const full = (...v) => v.some((x) => String(x ?? '').trim());
export function tidy(d) {
  return { ...d, stats: Object.fromEntries(Object.entries(d.stats || {}).filter(([, v]) => full(v))), rows: (d.rows || []).filter((r) => full(r.v)),
    secs: (d.secs || []).map((s) => ({ ...s, items: s.items.filter((i) => full(i.n, i.x)) })).filter((s) => s.items.length),
    blocks: (d.blocks || []).filter((b) => (b.pic ? isPic(b.img) : full(b.text))) };
}
const mod = (v) => { const n = Math.floor((Number(v) - 10) / 2); return Number.isFinite(n) ? ` (${n < 0 ? '−' + -n : '+' + n})` : ''; };

// กรอบข้อมูลบนแผ่นหนัง
export function statBlock(e, statNames = []) {
  const d = tidy(e.data || {});
  const kv = (list) => list.filter(([, v]) => full(v)).map(([k, v]) => `<p class="kv"><b>${esc(k)}</b> ${esc(v)}</p>`).join('');
  const names = [...statNames.filter((n) => d.stats[n]), ...Object.keys(d.stats).filter((n) => !statNames.includes(n))];
  const parts = [kv([['AC', d.ac], ['เลือด (HP)', d.hp], ['ความเร็ว', d.speed]]),
    names.length ? `<dl class="bs">${names.map((n) => `<div><dt>${esc(n)}</dt><dd>${esc(d.stats[n])}${mod(d.stats[n])}</dd></div>`).join('')}</dl>` : '',
    kv(d.rows.map((r) => [r.k, r.v]))].filter(Boolean);
  return `<div class="hd"><h2>${esc(e.name)}</h2>${d.sub ? `<em>${esc(d.sub)}</em>` : ''}</div>${parts.map((x) => `<i class="cut" aria-hidden="true"></i>${x}`).join('')}<i class="cut" aria-hidden="true"></i>
    ${e.description?.trim() ? `<p class="tale">${esc(e.description)}</p>` : ''}
    ${d.secs.map((s) => `${full(s.t) ? `<h3>${esc(s.t)}</h3>` : ''}${s.items.map((i) => `<p>${full(i.n) ? `<b><i>${esc(i.n)}</i></b> ` : ''}${esc(i.x)}</p>`).join('')}`).join('')}${blocksHtml(d.blocks)}`;
}
// มอนสเตอร์ D&D ที่เล่มนี้ยังไม่มี (guide.json มีตัวที่เวทเสกด้วย ตัวพวกนั้นไม่มีค่า CR จึงไม่เอา)
export const newMons = (mons, list) => { const have = new Set(list.map((e) => eng(e.name))); return Object.values(mons).filter((m) => m.data.rows.some((r) => r.k === 'CR') && !have.has(eng(m.name))); };

// ใส่ชุดมอนสเตอร์ D&D (จากในเล่ม หรือจากชั้นหนังสือ); คืน null ถ้าไม่ได้ใส่
export async function addDnd(roomId, { cat, list }) {
  const res = await fetch('./guide.json');
  if (!res.ok) throw new Error('โหลดชุดมอนสเตอร์ไม่สำเร็จ ลองใหม่อีกครั้ง');
  const add = newMons((await res.json()).mons, list);
  if (!add.length) { toast('มีครบแล้ว'); return null; }
  if (!confirm(`ใส่มอนสเตอร์ D&D 5e ${add.length} ตัวในสารานุกรม? เริ่มแบบซ่อนจากผู้เล่นทุกตัว ชื่อที่มีอยู่แล้วไม่ถูกทับ`)) return null;
  const got = await saveMons(roomId, { cat, list }, add);
  toast(`ใส่แล้ว ${got.rows.length} ตัว เปิดสารานุกรมเพื่อใส่รูปและแก้ค่าได้`);
  return got;
}
export async function saveMons(roomId, { cat, list }, add) {
  cat ||= await newShelf(roomId);
  const rows = add.map((m, i) => ({ id: crypto.randomUUID(), room_id: roomId, category_id: cat.id, name: m.name, description: '', visible: false, sort: list.length + i,
    data: { beast: 'mon', ...m.data, rows: [...m.data.rows, { k: 'ที่มา', v: 'D&D 5e SRD 5.2.1 (CC BY 4.0) แปลไทย' }] } }));
  await api.saveEntries(rows);
  return { cat, rows };
}
const newShelf = (roomId) => api.addCategory({ room_id: roomId, name: 'สารานุกรม', kind: 'beast', sort: 99 });

// ปากกาขนนกวางข้างหน้ากระดาษ
const QUILL = '<svg class="quill" viewBox="0 0 60 190" aria-hidden="true"><path d="M30 186 27 150C6 118 4 58 40 4c14 44 14 104-7 146z" fill="#efe6d0" stroke="#8a7a5a" stroke-width="1.5"/><path d="M29 182C26 120 28 62 39 8" fill="none" stroke="#8a6f45" stroke-width="2"/><path d="M27 128 13 112M27 108 10 90M28 88 12 68M30 68 18 48M31 128l12-18M31 106l15-20M32 84l15-22M34 62l13-20" stroke="#b9a983" stroke-width="1.4" fill="none"/><path d="M26 150h8l-3 38-2-6z" fill="#3a2417"/></svg>';
export async function openBeasts(root, { roomId, name, stats, uid, dm = false, seen = (l) => l }) {
  let { cat, list } = await api.beasts(roomId);
  list = seen(list);
  const layer = document.createElement('div'), rest = [...root.children], last = document.activeElement;
  let ed = null, fresh = !still(), at = -1, turn = 0, find = '', type = '', edit = null, dirty = false; // at = -1 คือสารบัญ
  layer.className = 'bst';
  layer.setAttribute('role', 'dialog'); layer.setAttribute('aria-modal', 'true'); layer.setAttribute('aria-label', 'สารานุกรม');
  layer.tabIndex = -1;
  const shown = () => list.filter((e) => (!type || e.data.beast === type) && matches(find)(e));
  const touch = () => { dirty = true; };
  const drop = () => !dirty || confirm('ยังไม่ได้บันทึก ออกเลยไหม');
  const kill = () => { rest.forEach((x) => { x.inert = false; }); layer.remove(); removeEventListener('beforeunload', warn); if (last?.isConnected) last.focus({ preventScroll: true }); };
  const warn = (ev) => { if (dirty) ev.preventDefault(); };
  addEventListener('beforeunload', warn);

  const eye = (e) => `<button type="button" class="bb ${e.visible ? 'yes' : ''}" data-eye aria-pressed="${e.visible}">${e.visible ? '● ผู้เล่นเห็น' : '○ ซ่อนอยู่'}</button>`;
  const art = (d) => (isPic(d.image) ? `<img class="${d.fit === 'all' ? 'all' : ''}" src="${esc(d.image)}" alt="">` : '');
  const index = () => {
    const rows = shown();
    return `<div class="toc"><div class="th"><h2>สารานุกรม</h2><span>${esc(name)}</span>
      <div class="tf">${[['', 'ทั้งหมด'], ...Object.entries(TYPES)].map(([v, t]) => `<button type="button" data-type="${v}" aria-pressed="${v === type}">${t}</button>`).join('')}${searchBox(find, 'ชื่อ')}</div></div>
      <div class="tl">${rows.map((e) => `<button type="button" class="tc ${e.visible ? '' : 'hid'}" data-open="${e.id}"><span class="tp">${isPic(e.data.image) ? `<img src="${esc(e.data.image)}" alt="" loading="lazy">` : esc(e.name[0])}</span><b>${esc(e.name)}</b><small>${e.visible ? esc(e.data.sub || TYPES[e.data.beast]) : 'ซ่อนจากผู้เล่น'}</small></button>`).join('')
        || (list.length ? '<p>ไม่พบชื่อนี้</p>' : dm ? '<div class="jot"><p>หน้ากระดาษยังว่าง จดตัวแรกลงเล่มได้เลย</p><button type="button" class="dash" data-new="mon">✎ จดมอนสเตอร์</button><button type="button" class="dash" data-new="npc">✎ จด NPC</button></div>' : '<p>DM ยังไม่ได้ใส่อะไรในเล่มนี้</p>')}</div></div>`;
  };
  const sheet = (e, n) => `<div class="art">${art(e.data)}</div><article class="blk2" tabindex="0">${statBlock(e, stats)}</article><footer>${esc(name)}<b>${n + 1}</b></footer>`;

  const inp = (p, v, label, ph = '', cls = '') => `<input type="text" class="${cls}" data-p="${p}" value="${esc(v)}" placeholder="${esc(ph)}" aria-label="${esc(label)}">`;
  const area = (p, v, label, ph) => `<textarea rows="2" maxlength="4000" data-p="${p}" placeholder="${esc(ph)}" aria-label="${esc(label)}">${esc(v)}</textarea>`;
  // กางสองหน้า: ซ้ายรูปกับค่า ขวาเรื่องราว ท่า และข้อความกับรูปเพิ่มเติม
  const form = () => {
    const d = edit.data, pic = isPic(d.image);
    return `<form class="ed" data-form><section class="fp"><p class="hint">กรอกเท่าที่มี ช่องที่เว้นว่างจะไม่แสดงในเล่ม</p>
      <div class="fpic">${pic ? `<img src="${esc(d.image)}" alt="">` : '<span>ยังไม่มีรูป</span>'}<div><button type="button" class="bb" data-pic>${pic ? 'เปลี่ยนรูป' : '+ ใส่รูป'}</button>${pic ? `<button type="button" class="bb" data-fit>${d.fit === 'all' ? 'ขยายเต็มหน้า' : 'ให้เห็นทั้งรูป'}</button><button type="button" class="bb" data-nopic>เอารูปออก</button>` : ''}</div></div>
      <input type="text" class="nm" data-p="name" maxlength="80" value="${esc(edit.name)}" placeholder="ชื่อ (ต้องมี)" aria-label="ชื่อ">
      <div class="r2"><select data-p="data.beast" aria-label="ประเภท">${Object.entries(TYPES).map(([v, t]) => `<option value="${v}" ${v === d.beast ? 'selected' : ''}>${t}</option>`).join('')}</select>${inp('data.sub', d.sub, 'บรรทัดใต้ชื่อ', 'ขนาด ชนิด ฝ่าย เช่น ขนาดกลาง ผีดิบ')}</div>
      <div class="r3">${[['ac', 'AC'], ['hp', 'เลือด (HP)'], ['speed', 'ความเร็ว']].map(([k, t]) => `<label>${t}${inp(`data.${k}`, d[k], t)}</label>`).join('')}</div>
      <div class="r6">${[...new Set([...stats, ...Object.keys(d.stats)])].map((n) => `<label>${esc(n)}${inp(`data.stats.${n}`, d.stats[n] ?? '', n)}</label>`).join('')}</div>
      ${d.rows.map((r, i) => `<div class="rk">${inp(`data.rows.${i}.k`, r.k, 'หัวข้อ', 'หัวข้อ')}${inp(`data.rows.${i}.v`, r.v, r.k || 'ข้อมูล')}</div>`).join('')}
      <button type="button" class="dash" data-row>+ เพิ่มหัวข้อ</button></section>
      <section class="fp"><b>เรื่องราว / คำอธิบาย</b>${area('description', edit.description, 'คำอธิบาย', 'เล่าว่าเป็นใคร เจอที่ไหน')}
      ${d.secs.map((s, i) => `<div class="sec">${inp(`data.secs.${i}.t`, s.t, 'ชื่อส่วน', 'ชื่อส่วน', 'st')}${s.items.map((x, j) => `<div class="it"><div>${inp(`data.secs.${i}.items.${j}.n`, x.n, 'ชื่อ', 'ชื่อท่าหรือความสามารถ')}<button type="button" class="bb" data-rm="${i}.${j}" aria-label="ลบข้อนี้">✕</button></div>${area(`data.secs.${i}.items.${j}.x`, x.x, 'รายละเอียด', 'ทำอะไรได้')}</div>`).join('')}
        <button type="button" class="dash" data-item="${i}">+ เพิ่มใน${esc(s.t || 'ส่วนนี้')}</button></div>`).join('')}
      <button type="button" class="dash" data-sec>+ เพิ่มส่วนใหม่</button>
      <b>ข้อความและรูปเพิ่มเติม</b><div class="blks"></div><div class="r2 two"><button type="button" class="dash" data-addtext>+ ข้อความ</button><button type="button" class="dash" data-addpic>+ รูป</button></div></section></form>`;
  };

  // ย่อตัวหนังสือทีละขั้นให้พอดีหน้า ถ้ายังยาวเกินจึงเลื่อนอ่าน
  const shrink = () => {
    const b = layer.querySelector('article.blk2');
    if (!b || innerWidth <= 800 || innerHeight <= 500) return;
    for (let s = 16; s >= 13; s -= 0.5) { b.style.fontSize = `${s}px`; if (b.scrollHeight <= b.clientHeight + 1) return; }
  };
  const draw = (keep) => {
    const tops = keep ? [...layer.querySelectorAll('.fp,.blk2')].map((x) => x.scrollTop) : [];
    const rows = shown(), e = edit || rows[at];
    layer.innerHTML = `<div class="bk ${fresh ? 'fresh' : ''}"><nav><button type="button" class="bb" data-off>${edit ? 'ยกเลิก' : 'ปิดหนังสือ'}</button>${!edit && e ? '<button type="button" class="bb" data-toc>สารบัญ</button>' : ''}<span></span>
      ${!dm ? '' : edit ? '<button type="button" class="bb go" data-save>บันทึก</button>' : e ? `${eye(e)}<button type="button" class="bb" data-edit>แก้ไข</button><button type="button" class="bb" data-del>ลบ</button>` : '<button type="button" class="bb" data-dnd>+ ใส่มอนสเตอร์ D&amp;D 5e</button><button type="button" class="bb go" data-new="mon">+ เพิ่มมอนสเตอร์</button><button type="button" class="bb go" data-new="npc">+ เพิ่ม NPC</button>'}</nav>
      <div class="cov"><div class="pgs" data-paper>${edit ? form() : e ? sheet(e, at) : index()}</div>${turn && !still() ? `<i class="bleaf ${turn < 0 ? 'back' : ''}" aria-hidden="true"></i>` : ''}</div>${fresh ? '<div class="flap" aria-hidden="true"><i><b>สารานุกรม</b></i><i></i></div>' : ''}${dm && (edit || !e) ? QUILL : ''}
      ${edit || !rows.length ? '' : `<button type="button" class="ar" data-by="-1" aria-label="หน้าก่อน" ${at >= 0 ? '' : 'disabled'}>◀</button><button type="button" class="ar nx" data-by="1" aria-label="หน้าถัดไป" ${at < rows.length - 1 ? '' : 'disabled'}>▶</button>`}</div>`;
    turn = 0; fresh = false;
    layer.querySelector('.bleaf')?.addEventListener('animationend', (ev) => ev.target.remove());
    shrink();
    if (edit) ed = blockEditor(layer.querySelector('.blks'), edit.data.blocks, uid, touch);
    if (keep) layer.querySelectorAll('.fp,.blk2').forEach((x, i) => { x.scrollTop = tops[i]; }); else layer.scrollTop = 0;
    // ปุ่มที่เพิ่งกดหายไปตอนวาดใหม่ ดึงโฟกัสกลับมาให้ Esc กับลูกศรยังใช้ได้
    if (layer.isConnected && !layer.contains(document.activeElement)) layer.focus({ preventScroll: true });
    if (!edit && !e) bindSearch(layer, (v) => { find = v; draw(); });
  };
  const to = (n) => { if (n === at) return; turn = n > at ? 1 : -1; at = n; draw(); layer.focus({ preventScroll: true }); };
  const start = (e) => { edit = structuredClone(e); const b = blank(), d = edit.data; edit.data = { ...b, ...d, blocks: d.blocks || [], rows: [...(d.rows || []), ...b.rows.filter((r) => !d.rows?.some((x) => x.k === r.k))], secs: [...(d.secs || []), ...b.secs.filter((s) => !d.secs?.some((x) => x.t === s.t))] }; dirty = false; draw(); };
  const save = async () => {
    const row = { name: edit.name.trim(), description: edit.description.trim(), data: tidy(edit.data) };
    if (!row.name) { layer.querySelector('.nm').focus(); return toast('ใส่ชื่อก่อน', true); }
    let e = list.find((x) => x.id === edit.id);
    if (e) { await api.updateEntry(e.id, row); Object.assign(e, row); }
    else {
      cat ||= await newShelf(roomId);
      // เริ่มแบบซ่อนไว้ก่อน DM กดเปิดให้ผู้เล่นเห็นเอง
      e = await api.addEntry({ room_id: roomId, category_id: cat.id, visible: false, sort: list.length, ...row });
      list.push(e);
    }
    edit = null; dirty = false; find = ''; type = ''; at = list.indexOf(e);
    draw(); toast(e.visible ? 'บันทึกแล้ว' : 'บันทึกแล้ว ผู้เล่นยังไม่เห็นจนกว่าจะกด "ซ่อนอยู่" ให้เป็น "ผู้เล่นเห็น"');
  };

  layer.addEventListener('input', (ev) => {
    const p = ev.target.dataset.p;
    if (!p || !edit) return;
    // ชื่อค่าพลังของโลกอาจมีจุดหรือเว้นวรรค จึงแยกออกมา
    if (p.startsWith('data.stats.')) edit.data.stats[p.slice(11)] = ev.target.value;
    else { const k = p.split('.'), end = k.pop(); k.reduce((o, x) => o[x], edit)[end] = ev.target.value; }
    touch();
  });
  layer.addEventListener('submit', (ev) => ev.preventDefault());
  layer.addEventListener('keydown', (ev) => {
    if (ev.key === 'Escape') { ev.stopPropagation(); return edit ? cancel() : kill(); }
    if (edit || ev.target.matches('input')) return;
    const by = { ArrowRight: 1, ArrowLeft: -1 }[ev.key];
    if (by && at + by >= -1 && at + by < shown().length) to(at + by);
  });
  const cancel = () => { if (drop()) { edit = null; dirty = false; draw(); } };
  const acts = {
    off: () => (edit ? cancel() : kill()), toc: () => to(-1), by: (v) => to(at + +v), open: (v) => to(shown().findIndex((e) => e.id === v)),
    type: (v) => { type = v; draw(); },
    new: (v) => start({ name: '', description: '', data: { beast: v } }), edit: () => start(shown()[at]), save,
    eye: async () => { const e = shown()[at]; await api.updateEntry(e.id, { visible: !e.visible }); e.visible = !e.visible; draw(true); toast(e.visible ? 'ผู้เล่นเห็นแล้ว' : 'ซ่อนจากผู้เล่นแล้ว'); },
    del: async () => { const e = shown()[at]; if (!confirm(`ลบ "${e.name}" ถาวร? กู้คืนไม่ได้`)) return; await api.deleteEntry(e.id); list.splice(list.indexOf(e), 1); at = -1; draw(); toast('ลบแล้ว'); },
    pic: async () => { const now = edit, u = await pickImage(uid, 1600); if (u && edit === now) { edit.data.image = u; touch(); draw(true); } },
    fit: () => { edit.data.fit = edit.data.fit === 'all' ? '' : 'all'; touch(); draw(true); },
    nopic: () => { delete edit.data.image; touch(); draw(true); },
    row: () => { edit.data.rows.push({ k: '', v: '' }); draw(true); }, sec: () => { edit.data.secs.push({ t: '', items: [{ n: '', x: '' }] }); draw(true); },
    addtext: () => ed.addText(), addpic: () => ed.addPic(),
    dnd: async () => {
      const got = await addDnd(roomId, { cat, list });
      if (!got) return;
      cat = got.cat; list.push(...got.rows); draw();
    },
    item: (v) => { edit.data.secs[v].items.push({ n: '', x: '' }); draw(true); },
    rm: (v) => { const [i, j] = v.split('.'); edit.data.secs[i].items.splice(j, 1); touch(); draw(true); },
  };
  layer.addEventListener('click', (ev) => {
    ev.stopPropagation();
    if (ev.composedPath().some((n) => n.classList?.contains('blks'))) return; // ตัวแก้ข้อความสลับรูปจัดการปุ่มของตัวเอง
    const b = ev.target.closest('button');
    const k = b && !b.disabled && Object.keys(b.dataset).find((x) => acts[x]);
    if (k) busy(b, () => acts[k](b.dataset[k]));
  });
  draw();
  root.append(layer);
  rest.forEach((x) => { x.inert = true; });
  shrink();
  layer.focus({ preventScroll: true });
  return kill;
}
