// หน้าเพิ่ม/แก้ข้อมูล (ตามแบบร่าง): ช่องกรอกเปลี่ยนตามหมวด
import { richDesc, FX } from './char.js';
import * as api from './api.js';
import { busy, esc, page, pickImage, toast } from './ui.js';
import { parseRules, loadStats } from './logic.js';
import { template, readTemplate, mergeRows } from './template.js';

export async function render({ ctx, alive, go, id, qs }) {
  const root = page();
  const [room, cats, entries] = await Promise.all([api.getRoom(id), api.categories(id), api.entries(id)]);
  if (!alive()) return;
  const rules = parseRules(room.rules);
  const old = entries.find((e) => e.id === qs.get('entry'));
  let catId = old?.category_id || qs.get('cat') || cats[0]?.id;
  let name = old?.name || '';
  let desc = old?.description || '';
  let visible = old?.visible ?? true;
  const d = structuredClone(old?.data || {});
  d.fields ||= [];
  d.traits ||= [];
  if (!old && qs.get('parent')) d.parent = qs.get('parent');
  const specialFor = !old && entries.find((e) => e.id === qs.get('special'));
  if (specialFor) d.special = true;
  const asSub = !old && qs.get('sub'); // มาจากปุ่ม + ข้อมูลพิเศษ: ต้องเลือกเผ่าหลักก่อน
  const kindOf = (e) => cats.find((c) => c.id === e.category_id)?.kind;
  let dirty = false;
  const wrap = root.querySelector('.wrap');
  const back = `#/room/${id}`;

  const input = (key, label, ph = '') => `<label><span>${label}</span><input data-k="${key}" value="${esc(d[key] ?? '')}" placeholder="${ph}"></label>`;
  const select = (key, label, opts) => `<label><span>${label}</span><select data-k="${key}">${opts.map(([v, t]) => `<option value="${esc(v)}" ${String(d[key] ?? '') === v ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select></label>`;
  const checks = (key, label, kind) => {
    const list = entries.filter((e) => kindOf(e) === kind);
    return `<div class="checks"><span>${label}</span><div>${list.map((e) => `<label><input type="checkbox" data-list="${key}" value="${e.id}" ${(d[key] || []).includes(e.id) ? 'checked' : ''}>${esc(e.name)}</label>`).join('') || '<em>ยังไม่มีรายการให้เลือก เพิ่มในหมวดนั้นก่อน</em>'}</div></div>`;
  };
  const stats = [['', 'ไม่มี'], ...loadStats(rules).map((s) => [s.name, s.name])];
  const plus = [['', 'ไม่มี'], ...stats.slice(1).filter(([v]) => v !== 'DEX')];
  const fxList = [['', 'ไม่บวกอะไร'], ...Object.entries(FX), ...stats.slice(1)];
  const box = (key, aria, ph, cls = '') => `<input class="${cls}" data-k="${key}" value="${esc(d[key] ?? '')}" placeholder="${ph}" aria-label="${aria}">`;
  const drop = (key, aria, opts) => `<select data-k="${key}" aria-label="${aria}">${opts.map(([v, t]) => `<option value="${esc(v)}" ${String(d[key] ?? '') === v ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select>`;
  const line = (label, html) => `<div class="line"><span>${label}</span>${html}</div>`;
  const bonus = (two) => line('โบนัสค่าพลัง', drop('bonusStat', 'ค่าพลังที่ได้โบนัส', stats) + box('bonus', 'ค่าโบนัส', '+2', 'num')
      + (two ? drop('bonusStat2', 'ค่าพลังที่ 2', stats) + box('bonus2', 'ค่าโบนัสที่ 2', '+1', 'num') : ''));
  const slotBoxes = () => `<b>ช่องสกิล +</b>${box('skillSlots', 'ช่องสกิลเพิ่ม', '0', 'num')}<b>ช่องเวท +</b>${box('spellSlots', 'ช่องเวทเพิ่ม', '0', 'num')}`;
  // ช่องเวทของคลาส (แบบร่างหน้า 19): หนึ่งเลเวลหนึ่งกล่อง
  let stash = [];
  const step = (act, i, k, v, label) => `<button type="button" class="sb" data-sp="${act}" data-i="${i}" data-n="${k}" data-by="-1" aria-label="ลด${label}">−</button><b>${v}</b><button type="button" class="sb" data-sp="${act}" data-i="${i}" data-n="${k}" data-by="1" aria-label="เพิ่ม${label}">+</button>`;
  const spellBox = () => {
    d.slots ||= [];
    const on = d.slots.length > 0;
    return `<div class="line spellask"><span>คลาสนี้ใช้เวทมั้ย</span><button type="button" class="${on ? '' : 'on'}" data-sp="off">ไม่ใช้</button><button type="button" class="${on ? 'on' : ''}" data-sp="on">ใช้เวท</button></div>
      ${d.slots.map((r, i) => `<div class="lvbox">
        <div class="line"><strong>เลเวล ${esc(r.level)}</strong>ได้เลือกเวทใหม่ <span class="chip">${step('pick', i, 0, Number(r.pick) || 0, 'จำนวนบท')} บท</span></div>
        <div class="line">ร่ายได้ ${r.use.map((v, k) => `<span class="chip">ระดับ ${k + 1} ${step('use', i, k, Number(v) || 0, 'จำนวนครั้ง')}</span>`).join('')}
          ${r.use.length < 9 ? `<button type="button" class="dash" data-sp="tier" data-i="${i}">+ เวทระดับ ${r.use.length + 1}</button>` : ''}${r.use.length > 1 ? `<button type="button" class="dash" data-sp="untier" data-i="${i}">ลบระดับ ${r.use.length}</button>` : ''}</div>
        <small>สรุป: เลือกเวทใหม่ ${Number(r.pick) || 0} บท${r.use.map((v, k) => (Number(v) ? ` · ร่ายระดับ ${k + 1} ได้ ${Number(v)} ครั้ง` : '')).join('')}</small></div>`).join('')}
      ${on ? `<div class="line"><button type="button" class="dash" data-sp="add">+ เลเวล ${(Number(d.slots.at(-1).level) || 0) + 1} (ก๊อปจากเลเวลก่อน)</button>${d.slots.length > 1 ? '<button type="button" class="dash" data-sp="drop">ลบเลเวลล่าสุด</button>' : ''}</div>` : ''}`;
  };
  const spellAct = ({ sp, i, n, by }) => {
    const r = d.slots[i], last = d.slots.at(-1);
    const bump = (v) => String(Math.max(0, (Number(v) || 0) + Number(by)));
    if (sp === 'on' && !d.slots.length) d.slots = stash.length ? stash : [{ level: '1', pick: '1', use: ['1'] }];
    if (sp === 'off' && d.slots.length) { stash = d.slots; d.slots = []; }
    if (sp === 'pick') r.pick = bump(r.pick);
    if (sp === 'use') r.use[n] = bump(r.use[n]);
    if (sp === 'tier') r.use.push('1');
    if (sp === 'untier') r.use.pop();
    if (sp === 'add') d.slots.push({ level: String((Number(last.level) || 0) + 1), pick: '1', use: [...last.use] });
    if (sp === 'drop') d.slots.pop();
  };
  const COLORS = [['', 'ไม่มีสี'], ['good', 'เขียว (ข้อดี)'], ['bad', 'แดง (ข้อเสีย)']];
  const opt = (list, cur) => list.map(([v, n]) => `<option value="${esc(v)}" ${(cur || '') === v ? 'selected' : ''}>${esc(n)}</option>`).join('');
  const traits = () => {
    const classes = [['', 'คลาสตัวเอง'], ...entries.filter((e) => kindOf(e) === 'class').map((e) => [e.id, e.name])];
    return `<b>ข้อความผลของเผ่า</b>
    ${d.traits.map((t, i) => `<div class="trait"><div class="custom"><select data-tc="${i}" aria-label="สี">${opt(COLORS, t.color)}</select><i class="dot ${esc(t.color)}" aria-hidden="true"></i><input data-tt="${i}" value="${esc(t.text)}" placeholder="ความสามารถ / ข้อดี / ข้อเสีย" aria-label="ข้อความ"><button type="button" class="small danger" data-trm="${i}" aria-label="ลบข้อ">✕</button></div>
      <div class="custom tfx"><span>บวกค่า</span><select data-tf="${i}" aria-label="บวกค่าอะไร">${opt(fxList, t.fx)}</select>${t.fx ? `<input class="num" data-tn="${i}" value="${esc(t.n ?? '')}" placeholder="+1" aria-label="บวกเท่าไร">` : ''}${t.fx === 'cantrip' ? `<span>จาก</span><select data-tfrom="${i}" aria-label="เวทเล็กของคลาส">${opt(classes, t.from)}</select>` : ''}</div></div>`).join('')}
    <button type="button" class="dash" data-tadd>+ เพิ่มข้อ</button>`;
  };
  const pickOne = (key, label, kind) => drop(key, label, [['', kind === 'race' ? 'ทุกเผ่า' : 'ทุกคลาส'], ...entries.filter((e) => kindOf(e) === kind && e.id !== old?.id).map((e) => [e.id, e.name])]);
  // ไอเทมมีช่อง "ใครใช้ได้" ของตัวเอง จึงมีแค่ปุ่มการมองเห็น
  const conditions = (kind) => `<fieldset><legend>${kind === 'item' ? 'การมองเห็น' : 'เงื่อนไขและการมองเห็น'}</legend>
    ${kind === 'item' ? '' : line('ใช้ได้เมื่อ', box('condLevel', 'เลเวลขั้นต่ำ', 'เลเวลขั้นต่ำ') + pickOne('condClass', 'คลาส', 'class') + pickOne('condRace', 'เผ่า', 'race'))}
    ${line('ปาร์ตี้', (rules.parties || []).map((p) => `<label class="tick"><input type="checkbox" data-list="parties" value="${esc(p.id)}" ${(d.parties || []).includes(p.id) ? 'checked' : ''}>${esc(p.name)}</label>`).join('') + '<button type="button" class="small" data-party>+ ปาร์ตี้</button><em class="muted">ไม่ติ๊ก = ทุกปาร์ตี้</em>')}
    ${d.onlyUser ? '<button type="button" class="small" data-everyone>เห็นเฉพาะคนที่เสนอ (กดเพื่อให้ทุกคนเห็น)</button>' : ''}
    <button type="button" class="vis ${visible ? 'yes' : ''}" data-vis>${visible ? '● ผู้เล่นเห็น' : '○ ซ่อนจากผู้เล่น'}</button></fieldset>`;
  const fileHelp = '<fieldset><legend>อัปโหลดไฟล์แม่แบบ</legend><p class="muted">1. กดโหลดไฟล์แม่แบบ (ชีต)<br>2. กรอกเอง หรือให้ AI ช่วยแปลงข้อมูลลงแบบ (หลายข้อในช่องเดียวคั่นด้วย |) แล้วบันทึกเป็น CSV<br>3. อัปโหลด แล้วดูรายการก่อนกดยืนยัน<br>ชื่อซ้ำกับของเดิมจะถูกทับ ช่องที่เว้นว่างจะคงของเดิมไว้</p></fieldset>';
  const fileButtons = '<button type="button" class="small" data-up>อัปโหลดไฟล์แม่แบบ</button><button type="button" class="small" data-down>โหลดไฟล์แม่แบบ</button><input type="file" accept=".csv,text/csv" data-file hidden>';
  const raceSide = () => {
    const subs = old ? entries.filter((e) => e.data?.parent === old.id) : [];
    const specials = entries.filter((e) => kindOf(e) === 'class' && e.data?.special);
    const classCat = cats.find((c) => c.kind === 'class');
    return `<div class="side">
      <fieldset><legend>เผ่าย่อย</legend>
        ${subs.map((s) => `<div class="custom"><span>${esc(s.name)}</span><a class="small" data-leave href="#/room/${id}/add?cat=${catId}&entry=${s.id}">แก้ไข</a></div>`).join('')}
        <button type="button" class="dash" data-then="sub">+ เพิ่มเผ่าย่อย</button>
      </fieldset>
      <fieldset><legend>คลาสพิเศษของเผ่านี้</legend>
        ${line('เลือกได้', box('specialPick', 'เลือกคลาสพิเศษได้กี่อัน', '1', 'num') + 'อัน')}
        ${specials.map((e) => `<label class="tick"><input type="checkbox" data-list="special" value="${e.id}" ${(d.special || []).includes(e.id) ? 'checked' : ''}>${esc(e.name)}</label>`).join('') || '<p class="muted">ยังไม่มีคลาสพิเศษ</p>'}
        ${classCat ? '<button type="button" class="dash" data-then="special">+ สร้างคลาสพิเศษ</button>' : ''}
      </fieldset>
      ${fileHelp}
    </div>`;
  };
  const preview = () => {
    const rows = [['โบนัส', d.bonusStat && `${d.bonusStat} ${d.bonus || ''}`], ['เต๋าเลือด', d.die && 'd' + d.die], ['ค่า / ลูกเต๋า', d.dice], ['เลเวล', d.minLevel || d.condLevel], ...d.fields.map((f) => [f.label, f.value])];
    return `<b>${esc(name || 'ชื่อข้อมูล')}</b>${d.image ? `<img src="${esc(d.image)}" alt="">` : ''}${richDesc(desc, esc)}${rows.filter(([l, v]) => l && v).map(([l, v]) => `<div><span>${esc(l)}</span><span>${esc(v)}</span></div>`).join('')}`;
  };
  const FIELDS = {
    race: () => bonus(true) + line(`ความเร็วเดิน (${rules.speedUnit})`, box('speed', 'ความเร็วเดิน', '30', 'num') + slotBoxes()) + traits(),
    class: () => line('เต๋าเลือด', drop('die', 'เต๋าเลือด', ['6', '8', '10', '12'].map((v) => [v, 'd' + v]))) + bonus(true) + line('AC', box('ac', 'AC ตั้งต้นของคลาส', '10', 'num') + '<b>+ DEX อัตโนมัติ</b>')
      + line('AC พิเศษ', `<b>บวกอีกค่า</b>${drop('acPlus', 'ค่าพลังที่บวก AC เพิ่ม', plus)}`) + line('ช่องเพิ่ม', slotBoxes())
      + checks('profs', 'ทักษะที่ได้เลย', 'prof') + input('choose', 'เลือกทักษะเพิ่มได้ (จำนวน)', '2') + checks('chooseFrom', 'เลือกจาก', 'prof') + spellBox(),
    skill: () => input('dice', 'ค่า / ลูกเต๋า', 'เช่น 1d6+2') + input('minLevel', 'ใช้ได้ตั้งแต่เลเวล', 'เว้นว่าง = ใช้ได้เลย'),
    item: () => input('dice', 'ค่า / ลูกเต๋า', 'เช่น 1d6+2')
      + select('stack', 'ซ้อนกันได้ไหม', [['', 'ไม่ได้ (ชิ้นละ 1 ช่อง)'], ['1', 'ได้ (1 ช่อง ×จำนวน)']])
      + select('who', 'ใครใช้ได้', [['', 'ทุกคน'], ['race', 'เฉพาะเผ่า'], ['class', 'เฉพาะคลาส'], ['level', 'ตั้งแต่เลเวล']])
      + (d.who === 'race' ? checks('whoList', 'เลือกเผ่า', 'race') : d.who === 'class' ? checks('whoList', 'เลือกคลาส', 'class') : d.who === 'level' ? input('whoLevel', 'เลเวลขั้นต่ำ', '3') : '')
      + (d.who ? select('lock', 'คนใช้ไม่ได้จะเห็น', [['', 'ล็อก (สีจาง + กุญแจ)'], ['hide', 'ซ่อน (มองไม่เห็นเลย)']]) : ''),
  };
  FIELDS.spell = FIELDS.skill;

  const common = () => `
    <label><span>คำอธิบาย</span><textarea data-desc maxlength="4000" rows="2">${esc(desc)}</textarea></label>
    <label><span>รูป</span><button type="button" class="small" data-pic>${d.image ? 'เปลี่ยนรูป' : 'ใส่รูป'}</button>${d.image ? `<img class="thumb" src="${esc(d.image)}" alt="">` : ''}</label>
    <b>ช่องที่ DM เพิ่มเอง</b>
    ${d.fields.map((f, i) => `<div class="custom"><input data-fl="${i}" value="${esc(f.label)}" placeholder="ชื่อช่อง" aria-label="ชื่อช่อง"><input data-fv="${i}" value="${esc(f.value)}" placeholder="ค่า" aria-label="ค่า"><button type="button" class="small danger" data-rm="${i}" aria-label="ลบช่อง">✕</button></div>`).join('')}
    <button type="button" class="dash" data-add>+ เพิ่มช่อง</button>`;

  const draw = () => {
    const top = root.scrollTop;
    const cat = cats.find((c) => c.id === catId);
    if (cat?.kind === 'class') d.die ||= '8';
    const isRace = cat?.kind === 'race';
    const isSub = isRace && (asSub || d.parent);
    const parent = entries.find((e) => e.id === d.parent);
    const mains = entries.filter((e) => e.category_id === catId && !e.data?.parent);
    const what = isRace ? (isSub ? `เผ่าย่อย${parent ? 'ของ ' + esc(parent.name) : ''}` : 'เผ่า') : d.special === true ? 'คลาสพิเศษ' : '';
    wrap.innerHTML = `
      <a class="ghost" href="${back}">← กลับห้อง</a>
      <form class="board wide">
        <div class="head"><div><div class="kicker">${old ? 'EDIT' : 'NEW ENTRY'}</div><h1>${old ? 'แก้ไขข้อมูล' : isRace ? 'เพิ่มข้อมูล' : 'เพิ่มข้อมูลใหม่'}${what ? ': ' + what : ''}</h1></div>
          <div class="tabs">${old ? '<button type="button" class="small danger" data-delete>ลบข้อมูลนี้</button>' : ''}${old ? '' : fileButtons}${isRace ? '' : `<a class="small" href="${back}">ยกเลิก</a>`}<button type="submit" class="main">บันทึก</button></div></div>
        <div class="cols"><div class="rules">
          ${isRace
            ? `${asSub ? `<label><span>เผ่าหลัก</span><select data-parent required><option value="">เลือกเผ่าหลัก</option>${mains.map((e) => `<option value="${e.id}" ${e.id === d.parent ? 'selected' : ''}>${esc(e.name)}</option>`).join('')}</select></label>` : ''}<label><span>ชื่อ</span><input data-name maxlength="80" required value="${esc(name)}" placeholder="ชื่อเผ่า"></label>`
            : `${line('หมวด / ชื่อ', `<select data-cat aria-label="หมวด" ${old ? 'disabled' : ''}>${cats.map((c) => `<option value="${c.id}" ${c.id === catId ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select><input class="grow" data-name maxlength="80" required value="${esc(name)}" placeholder="ชื่อข้อมูล" aria-label="ชื่อข้อมูล">`)}`}
          ${FIELDS[cat?.kind]?.() || ''}
          ${isRace ? conditions(cat.kind)
            : common() + conditions(cat?.kind)}
        </div>
        ${isRace ? (isSub ? '' : raceSide()) : `<div class="side"><span class="muted">ตัวอย่างที่ผู้เล่นจะเห็น</span><div class="preview">${preview()}</div>${old ? '' : fileHelp}</div>`}
        </div>
      </form>`;
    root.scrollTop = top;
    bind();
  };

  function bind() {
    const form = wrap.querySelector('form');
    const q = (s) => form.querySelector(s);
    const all = (s, ev, fn) => form.querySelectorAll(s).forEach((n) => n.addEventListener(ev, () => fn(n)));
    const live = () => { dirty = true; const p = q('.preview'); if (p) p.innerHTML = preview(); };
    form.addEventListener('input', live);
    form.querySelectorAll('[data-leave]').forEach((a) => a.addEventListener('click', (e) => { if (dirty && !confirm('ยังไม่ได้บันทึก ออกจากหน้านี้เลยไหม')) e.preventDefault(); }));
    all('[data-tc]', 'change', (n) => { d.traits[n.dataset.tc].color = n.value; n.nextElementSibling.className = 'dot ' + n.value; });
    all('[data-tt]', 'input', (n) => { d.traits[n.dataset.tt].text = n.value; });
    all('[data-tf]', 'change', (n) => { d.traits[n.dataset.tf].fx = n.value; dirty = true; draw(); });
    all('[data-tn]', 'input', (n) => { d.traits[n.dataset.tn].n = n.value; });
    all('[data-tfrom]', 'change', (n) => { d.traits[n.dataset.tfrom].from = n.value; dirty = true; });
    all('[data-trm]', 'click', (n) => { d.traits.splice(+n.dataset.trm, 1); dirty = true; draw(); });
    q('[data-tadd]')?.addEventListener('click', () => { d.traits.push({ color: '', text: '' }); dirty = true; draw(); });
    q('[data-cat]')?.addEventListener('change', (e) => { catId = e.target.value; draw(); });
    q('[data-parent]')?.addEventListener('change', (e) => { d.parent = e.target.value; draw(); });
    q('[data-name]').addEventListener('input', (e) => { name = e.target.value; });
    q('[data-desc]')?.addEventListener('input', (e) => { desc = e.target.value; });
    all('[data-k]', 'input', (n) => { d[n.dataset.k] = n.value; });
    all('select[data-k="who"]', 'change', () => { d.whoList = []; draw(); });
    all('[data-list]', 'change', (n) => {
      const set = new Set(d[n.dataset.list] || []);
      set[n.checked ? 'add' : 'delete'](n.value);
      d[n.dataset.list] = [...set];
    });
    all('[data-sp]', 'click', (n) => { spellAct(n.dataset); dirty = true; draw(); });
    all('[data-fl]', 'input', (n) => { d.fields[n.dataset.fl].label = n.value; });
    all('[data-fv]', 'input', (n) => { d.fields[n.dataset.fv].value = n.value; });
    all('[data-rm]', 'click', (n) => { d.fields.splice(+n.dataset.rm, 1); draw(); });
    q('[data-add]')?.addEventListener('click', () => { d.fields.push({ label: '', value: '' }); draw(); });
    q('[data-everyone]')?.addEventListener('click', () => { delete d.onlyUser; dirty = true; draw(); });
    q('[data-vis]').addEventListener('click', () => { visible = !visible; draw(); });
    q('[data-pic]')?.addEventListener('click', (e) => busy(e.target, async () => {
      const url = await pickImage(ctx.user.id);
      if (url) { d.image = url; draw(); }
    }));
    q('[data-delete]')?.addEventListener('click', (e) => busy(e.target, async () => {
      const subs = entries.filter((x) => x.data?.parent === old.id);
      if (!confirm(`ลบ "${old.name}"${subs.length ? ` และเผ่าย่อย ${subs.length} อัน` : ''} ถาวร?`)) return;
      for (const s of subs) await api.deleteEntry(s.id);
      await api.deleteEntry(old.id); go(back);
    }));
    const save = async () => {
      const row = { name: name.trim(), description: desc, data: d, visible };
      if (old) { await api.updateEntry(old.id, row); return old.id; }
      const made = await api.addEntry({ ...row, room_id: id, category_id: catId, sort: entries.length + 1 });
      if (specialFor) await api.updateEntry(specialFor.id, { data: { ...specialFor.data, special: [...(specialFor.data.special || []), made.id] } });
      return made.id;
    };
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      if (!name.trim()) return;
      busy(q('[type=submit]'), async () => { await save(); toast('บันทึกแล้ว'); go(back); });
    });
    // เผ่าย่อย/คลาสพิเศษต้องมีเผ่าแม่ก่อน จึงบันทึกเผ่าให้เองแล้วพาไปต่อ
    all('[data-then]', 'click', (b) => {
      if (!name.trim()) { toast('ใส่ชื่อเผ่าก่อน'); q('[data-name]').focus(); return; }
      busy(b, async () => {
        const saved = await save();
        const classCat = cats.find((c) => c.kind === 'class');
        go(b.dataset.then === 'sub' ? `#/room/${id}/add?cat=${catId}&parent=${saved}` : `#/room/${id}/add?cat=${classCat.id}&special=${saved}`);
      });
    });
    q('[data-party]')?.addEventListener('click', (e) => busy(e.target, async () => {
      const label = prompt('ชื่อปาร์ตี้')?.trim().slice(0, 40);
      if (!label) return;
      const fresh = (await api.getRoom(id)).rules || {};
      const made = { id: crypto.randomUUID(), name: label };
      rules.parties = [...(fresh.parties || []), made];
      await api.updateRoom(id, { rules: { ...fresh, parties: rules.parties } });
      d.parties = [...(d.parties || []), made.id];
      draw();
    }));
    const cat = cats.find((c) => c.id === catId);
    q('[data-down]')?.addEventListener('click', () => {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([template(cat.kind)], { type: 'text/csv;charset=utf-8' }));
      a.download = `แม่แบบ ${cat.name.replace(/[\\/]/g, ' ')}.csv`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    });
    q('[data-up]')?.addEventListener('click', () => q('[data-file]').click());
    q('[data-file]')?.addEventListener('change', (e) => busy(q('[data-up]'), async () => {
      const file = e.target.files[0];
      e.target.value = '';
      if (!file) return;
      if (file.size > 2000000) throw new Error('ไฟล์ใหญ่เกินไป');
      const names = (kind) => new Map(entries.filter((x) => kindOf(x) === kind && !x.data?.parent).map((x) => [x.name, x.id]));
      const notes = new Set();
      const rows = readTemplate(await file.text(), cat.kind, { stats: loadStats(rules).map((s) => s.name), races: names('race'), classes: names('class'), newId: () => crypto.randomUUID(), warn: (t) => notes.add(t) });
      const { out, added, replaced } = mergeRows(rows, entries.filter((x) => x.category_id === catId), { room_id: id, category_id: catId, sort: entries.length });
      if (!out.length) throw new Error([...notes][0] || 'ไม่มีแถวที่ใส่ได้');
      const skipped = notes.size ? `\n\nที่เว็บข้าม/อ่านไม่ออก ${notes.size} อย่าง:\n${[...notes].slice(0, 8).join('\n')}` : '';
      if (!confirm(`หมวด "${cat.name}": เพิ่มใหม่ ${added} · ทับของเดิม ${replaced}${skipped}\n\n${out.map((r) => r.name).join(', ').slice(0, 500)}`)) return;
      await api.saveEntries(out);
      toast(`เพิ่มใหม่ ${added} · ทับ ${replaced} รายการ`); go(back);
    }));
  }
  draw();
}
