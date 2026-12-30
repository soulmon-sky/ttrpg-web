// คิดว่าต้องเพิ่มอะไรบ้าง (ฟังก์ชันล้วน ทดสอบด้วย node ได้)
// ชื่ออังกฤษของรายการ: "บาร์ด (Bard)" และ "Fireball (ลูกไฟ)" ได้ bard / fireball ใช้เทียบว่ามีแล้วหรือยัง
export const eng = (n) => (n.match(/^[\x20-\x7e’]+?(?= \(|$)/)?.[0] ?? n.match(/\(([A-Za-z' ]+)\)/)?.[1] ?? n).trim().toLowerCase();
const SAME = { drow: 'dark elf' }; // ชื่อที่เรียกต่างกันแต่เป็นอันเดียวกัน
const KINDS = ['prof', 'class', 'race', 'skill', 'spell', 'item', 'bg', 'origin', 'style', 'feat', 'boon']; // ทักษะและคลาสมาก่อน เพราะหมวดอื่นอ้างถึง
// หยิบเฉพาะส่วนที่คั่นไว้ [หมวด, เงื่อนไข]: เอาของที่ส่วนนั้นอ้างถึงมาด้วย (เวทต้องรู้จักคลาส คลาสต้องรู้จักทักษะ เผ่าย่อยต้องมีเผ่าหลัก)
export function gather(pack, parts) {
  const got = Object.fromEntries(KINDS.map((k) => [k, new Set()]));
  const take = (kind, e) => {
    if (!e || got[kind].has(e)) return;
    got[kind].add(e);
    const all = (k, names) => names?.forEach((n) => take(k, pack[k].find((x) => eng(x.name) === eng(n))));
    all('class', e.data.condClasses); all('race', e.data.condRaces); all('prof', e.data.chooseFrom); all('prof', e.data.profs); all(kind, e.data.parent && [e.data.parent]); all('class', e.data.traits?.map((t) => t.from).filter(Boolean));
  };
  for (const [kind, test] of parts) pack[kind].filter(test).forEach((e) => take(kind, e));
  return Object.fromEntries(KINDS.filter((k) => got[k].size).map((k) => [k, pack[k].filter((e) => got[k].has(e))]));
}
const top = (rows) => Math.max(0, ...(rows || []).map((r) => Number(r.level) || 0));

export function plan(pack, { cats, entries, room, feet = true, names = {}, newId }) {
  const catOf = (kind) => cats.find((c) => (names[kind] ? c.kind === 'other' && c.name === names[kind] : c.kind === kind));
  const add = [], grow = [], kinds = [], lost = [], ids = {};
  let sort = Math.max(0, ...entries.map((e) => e.sort || 0));
  for (const kind of KINDS.filter((k) => pack[k])) {
    const cat = catOf(kind), mine = cat ? entries.filter((e) => e.category_id === cat.id) : [];
    const have = new Map(mine.map((e) => [eng(e.name), e]));
    const id = (ids[kind] = new Map());
    const n = { kind, add: 0, skip: 0 };
    if (!cat) lost.push(kind);
    const ref = (k, name) => ids[k].get(eng(name));
    for (const e of pack[kind]) {
      const key = eng(e.name), old = have.get(key) || have.get(SAME[key]);
      if (old) {
        n.skip++;
        id.set(key, old.id);
        if (kind === 'class') { const g = growClass(old, e); if (g) grow.push(g); }
        continue;
      }
      const d = structuredClone(e.data);
      if (d.condClasses) d.condClasses = d.condClasses.map((c) => ref('class', c));
      if (d.condRaces) d.condRaces = d.condRaces.map((c) => ref('race', c));
      if (d.profs) d.profs = d.profs.map((p) => ref('prof', p));
      if (d.chooseFrom) d.chooseFrom = d.chooseFrom.map((p) => ref('prof', p));
      if (d.parent) d.parent = ref(kind, d.parent);
      if (d.speed && !feet) d.speed = String(d.speed / 5);
      d.traits?.forEach((t) => { if (t.from) t.from = ref('class', t.from); });
      const row = { id: newId(), room_id: room, category_id: cat?.id, name: e.name, description: e.description, data: d, visible: d.pack !== 'a5e', sort: ++sort };
      id.set(key, row.id);
      add.push(row);
      n.add++;
    }
    kinds.push(n);
  }
  return { add, grow, kinds, lost };
}

// คลาสที่ DM ทำไว้แล้ว: เติมช่องเวทของเลเวลที่ยังไม่มี และความสามารถที่ยังไม่ได้เขียน ไม่แตะของเดิม
function growClass(old, e) {
  const data = structuredClone(old.data || {});
  const text = old.description || '';
  const slots = data.slots?.length ? e.data.slots?.filter((r) => Number(r.level) > top(data.slots)) || [] : [];
  const had = new Set((data.ups || []).map((r) => Number(r.level)));
  const ups = e.data.ups.filter((r) => !had.has(r.level)).map((r) => ({ ...r, adds: r.adds.filter((a) => a.fx !== 'text' || !text.includes(nameOf(a.text))) })).filter((r) => r.adds.length);
  if (!slots.length && !ups.length) return null;
  if (slots.length) data.slots = [...data.slots, ...slots];
  if (ups.length) data.ups = [...(data.ups || []), ...ups];
  const lines = e.description.split('\n').filter((l) => /^เลเวล \d+ ·/.test(l) && !text.includes(l.match(/· (.+?) \(/)[1]));
  // คำอธิบายยาวได้ 4000 ตัวอักษร ที่เหลือไปอยู่ในรายละเอียดข้างใน
  let description = text + (lines.length && !text.includes('ความสามารถตามเลเวล') ? '\n\nความสามารถตามเลเวล' : '');
  const rest = [];
  for (const l of lines) if (!rest.length && description.length + l.length + 1 <= 4000) description += `\n${l}`; else rest.push({ text: l });
  if (rest.length) data.blocks = [...(data.blocks || []), ...rest];
  const { id, room_id, category_id, name, visible, sort } = old;
  return { id, room_id, category_id, name, visible, sort, description, data };
}
const nameOf = (t) => t.match(/: (.+?) \(/)[1];
