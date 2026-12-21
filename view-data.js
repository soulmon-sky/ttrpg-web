import * as api from './api.js';
import { esc, busy, toast } from './ui.js';
import { fieldRows } from './fields.js';
import { normalizeFieldDefs, coerceFieldValue, cleanName, newKey } from './logic.js';

// หน้า "ข้อมูลเกม": DM กด + เพิ่มเผ่า/คลาส/อื่นๆ ได้เอง ผู้เล่นดูได้อย่างเดียว (เฉพาะที่ DM เปิดให้เห็น)
export async function render({ el, ctx, alive, id: roomId }) {
  const [room, role] = await Promise.all([api.getRoom(roomId), api.myRole(roomId, ctx.user.id)]);
  if (!role) throw new Error('คุณไม่ได้อยู่ในห้องนี้');
  const dm = role === 'dm';
  let cats = await api.categories(roomId);
  let ents = await api.entries(roomId);
  if (!alive()) return;
  let active = cats[0]?.id || null;
  let mode = null; // null | {t:'entry', entry|null} | {t:'cat', cat|null}

  const reload = async () => { [cats, ents] = await Promise.all([api.categories(roomId), api.entries(roomId)]); };
  const byId = () => new Map(ents.map((e) => [e.id, e]));

  const draw = () => {
    const cat = cats.find((c) => c.id === active) || null;
    if (!cat) active = null;
    el.innerHTML = `
      <p class="tag"><a href="#/room/${esc(roomId)}">← ${esc(room.name)}</a></p>
      <h1>ข้อมูลเกม</h1>
      <div class="tabs wrap">
        ${cats.map((c) => `<button class="tab ${c.id === active ? 'on' : ''}" data-c="${esc(c.id)}">${esc(c.name)}</button>`).join('')}
        ${dm ? '<button class="tab add" id="addcat">+ หมวดใหม่</button>' : ''}
      </div>
      <div id="body"></div>`;
    el.querySelectorAll('[data-c]').forEach((b) => b.addEventListener('click', () => { active = b.dataset.c; mode = null; draw(); }));
    el.querySelector('#addcat')?.addEventListener('click', () => { mode = { t: 'cat', cat: null }; draw(); });
    const body = el.querySelector('#body');
    if (mode?.t === 'cat') return drawCatForm(body, mode.cat);
    if (!cat) { body.innerHTML = '<p class="muted">ยังไม่มีหมวด</p>'; return; }
    if (mode?.t === 'entry') return drawEntryForm(body, cat, mode.entry);
    drawList(body, cat);
  };

  function drawList(body, cat) {
    const list = ents.filter((e) => e.category_id === cat.id);
    const m = byId();
    body.innerHTML = `
      <div class="actions">
        ${dm ? `<button class="btn" id="add">+ เพิ่ม${esc(cat.name)}</button><button class="btn ghost" id="ec">แก้หมวดนี้ / ช่องข้อมูล</button>` : ''}
      </div>
      ${cat.is_character_pick ? '<p class="muted small">หมวดนี้ใช้เลือกตอนสร้างตัวละคร</p>' : ''}
      <div class="list">
        ${list.map((e) => `
          <article class="card entry">
            <div class="row">
              <h3>${esc(e.name)}</h3>
              ${dm ? `<span class="stamp ${e.visible ? 'green' : 'red'}">${e.visible ? 'เปิดเผย' : 'ลับ'}</span>` : ''}
            </div>
            ${e.description ? `<p>${esc(e.description).replace(/\n/g, '<br>')}</p>` : ''}
            ${fieldRows(cat, e, m)}
            ${dm ? `<div class="actions"><button class="btn small ghost" data-vis="${esc(e.id)}">${e.visible ? 'ซ่อนจากผู้เล่น' : 'เปิดให้ผู้เล่นเห็น'}</button>
              <button class="btn small ghost" data-ed="${esc(e.id)}">แก้ไข</button>
              <button class="btn small danger" data-del="${esc(e.id)}">ลบ</button></div>` : ''}
          </article>`).join('') || `<p class="muted">ยังไม่มี${esc(cat.name)}${dm ? ' — กด "+ เพิ่ม" ด้านบน' : ''}</p>`}
      </div>`;
    body.querySelector('#add')?.addEventListener('click', () => { mode = { t: 'entry', entry: null }; draw(); });
    body.querySelector('#ec')?.addEventListener('click', () => { mode = { t: 'cat', cat }; draw(); });
    body.querySelectorAll('[data-ed]').forEach((b) => b.addEventListener('click', () => {
      mode = { t: 'entry', entry: ents.find((e) => e.id === b.dataset.ed) }; draw();
    }));
    body.querySelectorAll('[data-vis]').forEach((b) => b.addEventListener('click', () => busy(b, async () => {
      const e = ents.find((x) => x.id === b.dataset.vis);
      await api.updateEntry(e.id, { visible: !e.visible });
      await reload(); draw();
    })));
    body.querySelectorAll('[data-del]').forEach((b) => b.addEventListener('click', () => busy(b, async () => {
      const e = ents.find((x) => x.id === b.dataset.del);
      if (!confirm(`ลบ "${e.name}" ถาวร? (ตัวละครที่เลือกไว้จะเสียตัวเลือกนี้)`)) return;
      await api.deleteEntry(e.id);
      await reload(); draw(); toast('ลบแล้ว');
    })));
  }

  function drawEntryForm(body, cat, entry) {
    const defs = cat.field_defs || [];
    body.innerHTML = `
      <form class="card form" id="ef">
        <h2>${entry ? 'แก้ไข' : 'เพิ่ม'}${esc(cat.name)}</h2>
        <label>ชื่อ<input name="name" maxlength="80" required value="${esc(entry?.name || '')}"></label>
        <label>คำอธิบาย<textarea name="desc" rows="4" maxlength="4000">${esc(entry?.description || '')}</textarea></label>
        ${defs.map((d) => fieldInput(d, entry?.data?.[d.key])).join('')}
        <label class="check"><input type="checkbox" name="visible" ${(entry ? entry.visible : true) ? 'checked' : ''}> ให้ผู้เล่นเห็น</label>
        <div class="actions"><button class="btn" type="submit">บันทึก</button><button class="btn ghost" type="button" id="cancel">ยกเลิก</button></div>
      </form>`;
    body.querySelector('#cancel').addEventListener('click', () => { mode = null; draw(); });
    body.querySelector('#ef').addEventListener('submit', (ev) => {
      ev.preventDefault();
      const f = new FormData(ev.target);
      const data = {};
      for (const d of defs) {
        data[d.key] = d.type === 'link' ? coerceFieldValue(d, f.getAll('f_' + d.key)) : coerceFieldValue(d, f.get('f_' + d.key));
      }
      const row = { name: cleanName(f.get('name'), 80), description: String(f.get('desc') || '').trim(), data, visible: f.has('visible') };
      busy(ev.target.querySelector('[type=submit]'), async () => {
        if (!row.name) throw new Error('ใส่ชื่อก่อน');
        if (entry) await api.updateEntry(entry.id, row);
        else await api.addEntry({ ...row, room_id: roomId, category_id: cat.id });
        await reload(); mode = null; draw(); toast('บันทึกแล้ว');
      });
    });
  }

  function fieldInput(d, val) {
    const name = 'f_' + d.key;
    if (d.type === 'number') return `<label>${esc(d.label)}<input type="number" step="any" name="${name}" value="${esc(val ?? '')}"></label>`;
    if (d.type === 'link') {
      const opts = ents.filter((e) => e.category_id === d.target);
      const cur = Array.isArray(val) ? val : [];
      const tname = cats.find((c) => c.id === d.target)?.name || '?';
      return `<fieldset><legend>${esc(d.label)} <small class="muted">(เลือกจาก${esc(tname)})</small></legend>
        ${opts.map((o) => `<label class="check"><input type="checkbox" name="${name}" value="${esc(o.id)}" ${cur.includes(o.id) ? 'checked' : ''}> ${esc(o.name)}</label>`).join('')
          || `<span class="muted small">ยังไม่มีรายการใน "${esc(tname)}" — ไปเพิ่มก่อน</span>`}</fieldset>`;
    }
    return `<label>${esc(d.label)}<input name="${name}" maxlength="500" value="${esc(val ?? '')}"></label>`;
  }

  function drawCatForm(body, cat) {
    const defs = (cat?.field_defs || []).map((d) => ({ ...d }));
    let nm = cat?.name || '', pk = !!cat?.is_character_pick;
    const others = () => cats.filter((c) => c.id !== cat?.id);
    const paint = () => {
      body.innerHTML = `
        <form class="card form" id="cf">
          <h2>${cat ? 'แก้หมวด' : 'หมวดใหม่'}</h2>
          <label>ชื่อหมวด (เช่น เผ่า, คลาส, อาวุธ)<input name="name" maxlength="40" required value="${esc(nm)}"></label>
          <label class="check"><input type="checkbox" name="pick" ${pk ? 'checked' : ''}> ใช้เลือกตอนสร้างตัวละคร</label>
          <h3>ช่องข้อมูลของหมวดนี้</h3>
          <p class="muted small">ข้อความ = พิมพ์อะไรก็ได้ · ตัวเลข · เชื่อมโยง = เลือกจากรายการของอีกหมวด (เช่น คลาสย่อย → เชื่อมกับคลาส)</p>
          <div id="defs">${defs.map((d, i) => `
            <div class="defrow">
              <input data-i="${i}" data-k="label" placeholder="ชื่อช่อง" maxlength="40" value="${esc(d.label)}">
              <select data-i="${i}" data-k="type">
                ${[['text', 'ข้อความ'], ['number', 'ตัวเลข'], ['link', 'เชื่อมโยง']].map(([v, t]) => `<option value="${v}" ${d.type === v ? 'selected' : ''}>${t}</option>`).join('')}
              </select>
              ${d.type === 'link' ? `<select data-i="${i}" data-k="target"><option value="">เลือกหมวด…</option>
                ${others().map((c) => `<option value="${esc(c.id)}" ${d.target === c.id ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select>` : ''}
              <button type="button" class="btn small danger" data-rm="${i}" aria-label="ลบช่อง">✕</button>
            </div>`).join('')}</div>
          <button type="button" class="btn small ghost" id="adddef">+ เพิ่มช่อง</button>
          <div class="actions">
            <button class="btn" type="submit">บันทึก</button>
            <button class="btn ghost" type="button" id="cancel">ยกเลิก</button>
            ${cat ? '<button class="btn danger" type="button" id="delcat">ลบหมวดนี้</button>' : ''}
          </div>
        </form>`;
      const keep = () => { // เก็บค่าที่พิมพ์ค้างไว้ก่อนวาดใหม่
        nm = body.querySelector('[name=name]').value; pk = body.querySelector('[name=pick]').checked;
        body.querySelectorAll('[data-i]').forEach((x) => { defs[+x.dataset.i][x.dataset.k] = x.value; });
      };
      body.querySelectorAll('select[data-k=type]').forEach((s) => s.addEventListener('change', () => { keep(); if (defs[+s.dataset.i].type !== 'link') delete defs[+s.dataset.i].target; paint(); }));
      body.querySelector('#adddef').addEventListener('click', () => { keep(); defs.push({ key: newKey(), label: '', type: 'text' }); paint(); });
      body.querySelectorAll('[data-rm]').forEach((b) => b.addEventListener('click', () => { keep(); defs.splice(+b.dataset.rm, 1); paint(); }));
      body.querySelector('#cancel').addEventListener('click', () => { mode = null; draw(); });
      body.querySelector('#delcat')?.addEventListener('click', (e) => busy(e.currentTarget, async () => {
        const n = ents.filter((x) => x.category_id === cat.id).length;
        if (!confirm(`ลบหมวด "${cat.name}" พร้อมรายการข้างใน ${n} รายการ ถาวร?`)) return;
        await api.deleteCategory(cat.id);
        await reload(); active = cats[0]?.id || null; mode = null; draw(); toast('ลบหมวดแล้ว');
      }));
      body.querySelector('#cf').addEventListener('submit', (ev) => {
        ev.preventDefault();
        keep();
        const f = new FormData(ev.target);
        const row = { name: cleanName(f.get('name'), 40), is_character_pick: f.has('pick'), field_defs: normalizeFieldDefs(defs) };
        busy(ev.target.querySelector('[type=submit]'), async () => {
          if (!row.name) throw new Error('ใส่ชื่อหมวดก่อน');
          if (cat) { await api.updateCategory(cat.id, row); }
          else { const c = await api.addCategory({ ...row, room_id: roomId, sort: cats.length + 1 }); active = c.id; }
          await reload(); mode = null; draw(); toast('บันทึกแล้ว');
        });
      });
    };
    paint();
  }

  draw();
}
