// หน้าเพิ่ม/แก้ข้อมูล (ตามแบบร่าง): ช่องกรอกเปลี่ยนตามหมวด
import * as api from './api.js';
import { busy, esc, page, pickImage, toast } from './ui.js';
import { parseRules } from './logic.js';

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
  const wrap = root.querySelector('.wrap');
  const back = `#/room/${id}`;

  const input = (key, label, ph = '') => `<label><span>${label}</span><input data-k="${key}" value="${esc(d[key] ?? '')}" placeholder="${ph}"></label>`;
  const select = (key, label, opts) => `<label><span>${label}</span><select data-k="${key}">${opts.map(([v, t]) => `<option value="${esc(v)}" ${String(d[key] ?? '') === v ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select></label>`;
  const checks = (key, label, kind) => {
    const list = entries.filter((e) => cats.find((c) => c.id === e.category_id)?.kind === kind);
    return `<div class="checks"><span>${label}</span><div>${list.map((e) => `<label><input type="checkbox" data-list="${key}" value="${e.id}" ${(d[key] || []).includes(e.id) ? 'checked' : ''}>${esc(e.name)}</label>`).join('') || '<em>ยังไม่มีรายการให้เลือก เพิ่มในหมวดนั้นก่อน</em>'}</div></div>`;
  };
  const stats = [['', 'ไม่มี'], ...rules.stats.map((s) => [s, s])];
  const bonus = () => (rules.stats.length ? select('bonusStat', 'โบนัสค่าพลัง', stats) + input('bonus', 'ค่าโบนัส', '+1') : '<p class="muted">ถ้าจะใส่โบนัสค่าพลัง ให้ตั้งชื่อค่าพลังในแถบ "กฎของโลก" ก่อน</p>');
  const slots = () => input('skillSlots', 'ช่องสกิลเพิ่ม', '0') + input('spellSlots', 'ช่องเวทเพิ่ม', '0');
  const FIELDS = {
    race: () => bonus() + input('hp', 'เลือดบวก / ลด', '+1 หรือ -1') + slots() + checks('profs', 'ทักษะที่ได้เลย', 'prof'),
    class: () => select('die', 'เต๋าเลือด', ['6', '8', '10', '12'].map((v) => [v, 'd' + v])) + bonus() + slots()
      + checks('profs', 'ทักษะที่ได้เลย', 'prof') + input('choose', 'เลือกทักษะเพิ่มได้ (จำนวน)', '2') + checks('chooseFrom', 'เลือกจาก', 'prof'),
    skill: () => input('dice', 'ค่า / ลูกเต๋า', 'เช่น 1d6+2') + input('minLevel', 'ใช้ได้ตั้งแต่เลเวล', 'เว้นว่าง = ใช้ได้เลย'),
    item: () => input('dice', 'ค่า / ลูกเต๋า', 'เช่น 1d6+2')
      + select('stack', 'ซ้อนกันได้ไหม', [['', 'ไม่ได้ (ชิ้นละ 1 ช่อง)'], ['1', 'ได้ (1 ช่อง ×จำนวน)']])
      + select('who', 'ใครใช้ได้', [['', 'ทุกคน'], ['race', 'เฉพาะเผ่า'], ['class', 'เฉพาะคลาส'], ['level', 'ตั้งแต่เลเวล']])
      + (d.who === 'race' ? checks('whoList', 'เลือกเผ่า', 'race') : d.who === 'class' ? checks('whoList', 'เลือกคลาส', 'class') : d.who === 'level' ? input('whoLevel', 'เลเวลขั้นต่ำ', '3') : '')
      + (d.who ? select('lock', 'คนใช้ไม่ได้จะเห็น', [['', 'ล็อก (สีจาง + กุญแจ)'], ['hide', 'ซ่อน (มองไม่เห็นเลย)']]) : ''),
  };
  FIELDS.spell = FIELDS.skill;

  const draw = () => {
    const cat = cats.find((c) => c.id === catId);
    if (cat?.kind === 'class') d.die ||= '8';
    wrap.innerHTML = `
      <a class="ghost" href="${back}">← กลับห้อง</a>
      <form class="board narrow">
        <div class="head"><div><div class="kicker">${old ? 'EDIT' : 'NEW ENTRY'}</div><h1>${old ? 'แก้ไขข้อมูล' : 'เพิ่มข้อมูลใหม่'}</h1></div>
          <div class="tabs">${old ? '<button type="button" class="small danger" data-delete>ลบข้อมูลนี้</button>' : ''}<a class="small" href="${back}">ยกเลิก</a><button type="submit" class="main">บันทึก</button></div></div>
        <div class="rules">
          <label><span>หมวด</span><select data-cat ${old ? 'disabled' : ''}>${cats.map((c) => `<option value="${c.id}" ${c.id === catId ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select></label>
          <label><span>ชื่อข้อมูล</span><input data-name maxlength="80" required value="${esc(name)}"></label>
          ${FIELDS[cat?.kind]?.() || ''}
          <label><span>คำอธิบาย</span><textarea data-desc maxlength="4000" rows="3">${esc(desc)}</textarea></label>
          <label><span>รูป</span><button type="button" class="small" data-pic>${d.image ? 'เปลี่ยนรูป' : 'ใส่รูป'}</button>${d.image ? `<img class="thumb" src="${esc(d.image)}" alt="">` : ''}</label>
          <b>ช่องที่ DM เพิ่มเอง</b>
          ${d.fields.map((f, i) => `<div class="custom"><input data-fl="${i}" value="${esc(f.label)}" placeholder="ชื่อช่อง" aria-label="ชื่อช่อง"><input data-fv="${i}" value="${esc(f.value)}" placeholder="ค่า" aria-label="ค่า"><button type="button" class="small danger" data-rm="${i}" aria-label="ลบช่อง">✕</button></div>`).join('')}
          <button type="button" class="dash" data-add>+ เพิ่มช่อง</button>
          <button type="button" class="vis ${visible ? 'yes' : ''}" data-vis>${visible ? '● ผู้เล่นเห็นข้อมูลนี้' : '○ ซ่อนจากผู้เล่น (เห็นแค่ DM)'}</button>
        </div>
      </form>`;
    bind();
  };

  function bind() {
    const form = wrap.querySelector('form');
    const q = (s) => form.querySelector(s);
    const all = (s, ev, fn) => form.querySelectorAll(s).forEach((n) => n.addEventListener(ev, () => fn(n)));
    q('[data-cat]').addEventListener('change', (e) => { catId = e.target.value; draw(); });
    q('[data-name]').addEventListener('input', (e) => { name = e.target.value; });
    q('[data-desc]').addEventListener('input', (e) => { desc = e.target.value; });
    all('[data-k]', 'input', (n) => { d[n.dataset.k] = n.value; });
    all('select[data-k="who"]', 'change', () => { d.whoList = []; draw(); });
    all('[data-list]', 'change', (n) => {
      const set = new Set(d[n.dataset.list] || []);
      set[n.checked ? 'add' : 'delete'](n.value);
      d[n.dataset.list] = [...set];
    });
    all('[data-fl]', 'input', (n) => { d.fields[n.dataset.fl].label = n.value; });
    all('[data-fv]', 'input', (n) => { d.fields[n.dataset.fv].value = n.value; });
    all('[data-rm]', 'click', (n) => { d.fields.splice(+n.dataset.rm, 1); draw(); });
    q('[data-add]').addEventListener('click', () => { d.fields.push({ label: '', value: '' }); draw(); });
    q('[data-vis]').addEventListener('click', () => { visible = !visible; draw(); });
    q('[data-pic]').addEventListener('click', (e) => busy(e.target, async () => {
      const url = await pickImage(ctx.user.id);
      if (url) { d.image = url; draw(); }
    }));
    q('[data-delete]')?.addEventListener('click', (e) => busy(e.target, async () => {
      if (!confirm(`ลบ "${old.name}" ถาวร?`)) return;
      await api.deleteEntry(old.id); go(back);
    }));
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      if (!name.trim()) return;
      busy(q('[type=submit]'), async () => {
        const row = { name: name.trim(), description: desc, data: d, visible };
        if (old) await api.updateEntry(old.id, row);
        else await api.addEntry({ ...row, room_id: id, category_id: catId, sort: entries.length + 1 });
        toast('บันทึกแล้ว'); go(back);
      });
    });
  }
  draw();
}
