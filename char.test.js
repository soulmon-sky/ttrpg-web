import assert from 'node:assert';
import { build, canAdd, missing, openTo, prune } from './char.js';
import { parseRules } from './logic.js';
const cats = ['race', 'class', 'prof', 'skill', 'spell'].map((k) => ({ id: k, kind: k }));
const e = (category_id, id, data = {}, name = id) => ({ category_id, id, data, name });
const lv = (n) => ({ fields: [{ label: 'เลเวลเวท', value: String(n) }], condClass: 'bard' });
const entries = [
  e('race', 'elf', { bonusStat: 'CON', bonus: '+2' }), e('race', 'high', { parent: 'elf', fields: [{ label: 'เวทเล็กเพิ่ม', value: '1' }, { label: 'เลือกจากคลาส', value: 'wiz' }] }),
  e('class', 'bard', { die: '8', choose: '1', slots: [{ level: '1', pick: '2', use: ['2'] }, { level: '3', pick: '1', use: ['4', '2'] }], fields: [{ label: 'สกินที่เลือกได้', value: '1' }] }),
  e('class', 'wiz', { die: '6' }), e('class', 'gun', { condRace: 'nobody' }),
  e('prof', 'p1'), e('skill', 's1', { condClass: 'bard' }), e('skill', 'w1', { condClass: 'wiz' }), e('skill', 'w2', { condClass: 'wiz' }),
  e('spell', 'a', lv(1)), e('spell', 'b', lv(1)), e('spell', 'c', lv(2)), e('spell', 'd', { ...lv(1), condLevel: '3' }),
];
const data = { cats, entries, rules: parseRules({}) };
const p = { race: 'elf', sub: 'high', cls: 'bard', stats: { CON: 12 } };
let b = build(p, data);
assert.equal(b.left, 20);
assert.equal(b.stats.find((s) => s.name === 'CON').total, 14);
assert.equal(b.hp, 10);
assert.deepEqual([b.skillCount, b.spellCount, b.profCount], [2, 2, 1]);
assert.deepEqual(b.spellOptions.map((x) => x.id), ['a', 'b']); // ระดับ 2 และเลเวล 3 ยังไม่ปลด
assert.ok(canAdd('skills', 'w1', { skills: [] }, b));
assert.ok(!canAdd('skills', 'w2', { skills: ['w1'] }, b)); // เผ่าให้จากคลาสอื่นได้แค่ 1
assert.ok(canAdd('skills', 's1', { skills: ['w1'] }, b));
b = build({ ...p, level: 3 }, data);
assert.deepEqual([b.spellCount, b.casts.length], [3, 2]);
assert.deepEqual(prune({ ...p, cls: 'wiz', spells: ['a'], skills: ['s1', 'w1'] }, data).skills, ['w1']);
assert.equal(prune({ ...p, cls: 'gun' }, data).cls, '');
assert.deepEqual(missing({ ...p, profs: ['p1'], skills: ['s1', 'w1'], spells: ['a', 'b'] }, 'x', 'u', build(p, data)), []);
{
  const { richDesc } = await import('./char.js');
  const h = richDesc('เกริ่น\n\nลูกเต๋า: D12\nความสามารถติดตัว\n• Rage — คลั่ง • <x>\nความสามารถตามเลเวล\nเลเวล 2 · A — b', (s) => s.replace(/</g, '&lt;'));
  if (h !== '<p>เกริ่น</p><div class="kv"><b>ลูกเต๋า:</b> D12</div><h4>ความสามารถติดตัว</h4><ul class="abil"><li><b>Rage</b> — คลั่ง</li><li>&lt;x></li></ul><details><summary>ความสามารถตามเลเวล</summary><ul class="abil"><li><b>เลเวล 2 · A</b> — b</li></ul></details>') throw new Error(h);
}
console.log('char ok');

// เลือด + CON, AC (ของคลาส หรือ 10) + DEX เสมอ
assert.equal(build({ cls: 'bard' }, data).ac, 9); // DEX 8 = -1
assert.equal(build({ cls: 'bard', stats: { CON: 12 } }, { ...data, rules: parseRules({ hpBase: 20 }) }).hp, 21);
// ตัวปรับ: 12 = +1, 14 = +2, 8 = -1
assert.deepEqual(['CON', 'STR'].map((n) => build({ race: 'elf', stats: { CON: 12 } }, data).stats.find((s) => s.name === n).mod), [2, -1]);
{
  const own = { ...data, entries: [...entries,
    e('class', 'monk', { die: '8', ac: '12', acPlus: 'WIS' }),
    e('race', 'tough', { traits: [{ fx: 'ac', n: '+1' }, { fx: 'hplv', n: '1' }, { fx: 'DEX', n: '2' }, { fx: 'cantrip', n: '1', from: 'wiz' }] }),
    e('spell', 'z1', { fields: [{ label: 'เลเวลเวท', value: '0' }], condClass: 'wiz' }),
    e('spell', 'z2', { fields: [{ label: 'เลเวลเวท', value: '0' }], condClass: 'wiz' })] };
  const r = build({ race: 'tough', cls: 'monk', stats: { DEX: 12, WIS: 14 } }, own);
  assert.deepEqual([r.ac, r.hp], [12 + 2 + 2 + 1, 8 - 1 + 1]); // DEX 14, WIS 14, เผ่า +1 · CON 8
  assert.deepEqual([r.spellCount, r.spellOptions.map((x) => x.id)], [1, ['z1', 'z2']]);
  assert.ok(canAdd('spells', 'z1', { spells: [] }, r));
  assert.ok(!canAdd('spells', 'z2', { spells: ['z1'] }, r));
}
// ของที่ได้ตามเลเวล: จากทุกคลาส + จากคลาส ปลดเมื่อถึงเลเวลเท่านั้น
{
  const own = { ...data, entries: [...entries, e('skill', 'k1'), e('skill', 'k2'), e('skill', 'k3'), e('class', 'knight', { choose: '1',  die: '8', ups: [{ level: 3, adds: [{ fx: 'hp', n: '+4' }, { fx: 'ac', n: '1' }, { fx: 'text', text: 'ท่าฟันคู่' }] }] })],
    rules: parseRules({ levels: [{ level: 2, adds: [{ fx: 'skill', n: '1' }, { fx: 'points', n: '2' }, { fx: 'STR', n: '1' }] }] }) };
  const one = build({ cls: 'knight' }, own), three = build({ cls: 'knight', level: 3 }, own);
  assert.deepEqual([one.levelNotes, three.levelNotes], [[], ['ท่าฟันคู่']]);
  assert.deepEqual([one.skillCount, three.skillCount], [2, 3]);
  assert.equal(three.left - one.left, 2);
  assert.equal(three.ac - one.ac, 1);
  assert.equal(three.stats.find((s) => s.name === 'STR').total - one.stats.find((s) => s.name === 'STR').total, 1);
  assert.equal(three.hp - one.hp, 4 + 2 * (4 + 1 - 1)); // +4 ของคลาส + d8 อีกสองเลเวล CON 8
}
console.log('levels ok');

// โลกที่ไม่มีเผ่า/คลาส (สยองขวัญ เอาชีวิตรอด): สร้างได้ เลือดมาจากกฎของโลก
{
  const bare = { cats, entries: [], rules: parseRules({ stats: ['CON', 'ใจ'], hpBase: 8 }) };
  const b = build({ stats: { CON: 14 } }, bare);
  assert.deepEqual([missing({}, 'x', 'u', b, bare.rules), b.hp], [[], 10]);
  assert.deepEqual(missing({}, 'x', 'u', build({}, { ...bare, entries: [e('race', 'elf')] }), bare.rules), ['เผ่า']);
  assert.equal(build({}, data).hp, 0); // โลกที่มีคลาสแต่ยังไม่เลือก: ยังไม่มีเลือด
}
// หมวดที่ปิด: ไม่เห็นตอนเลือก แต่ของที่เลือกไปแล้วยังอยู่
{
  const list = [{ id: 'aa', category_id: 'c1' }, { id: 'bb', category_id: 'c1' }, { id: 'cc', category_id: 'c2' }], ids = (r, p) => openTo(list, r, p).map((e) => e.id).join();
  assert.deepEqual([ids({}), ids({ hideCats: ['c1'] }), ids({ hideCats: ['c1'] }, { spells: ['bb'] })], ['aa,bb,cc', 'cc', 'bb,cc']);
}
// หมวดที่ DM สร้างเอง: ติ๊กแล้วมีผล ไม่ติ๊กไม่มีผล ผู้เล่นเลือกได้ตามจำนวน
{
  const age = { id: 'age', kind: 'other', name: 'อายุ', is_character_pick: true, field_defs: { parts: ['base', 'traits'], pick: 1 } };
  const mk = (c) => ({ ...data, cats: [...cats, c], entries: [...entries, e('age', 'old', { bonusStat: 'WIS', bonus: '+2', skillSlots: '1', condLevel: '9', traits: [{ fx: 'hp', n: '+3', text: 'อึด' }] }), e('age', 'kid')] });
  const q = { ...p, more: { age: ['old'] } }, d = mk(age), wis = (b) => b.stats.find((s) => s.name === 'WIS').total;
  const a = build(p, d), b = build(q, d);
  assert.deepEqual([wis(b) - wis(a), b.hp - a.hp, b.skillCount - a.skillCount], [2, 3, 1]);
  assert.ok(missing(p, 'x', 'u', a, d.rules).includes('อายุ') && !missing(q, 'x', 'u', b, d.rules).includes('อายุ'));
  assert.deepEqual(prune({ ...p, more: { age: ['old', 'kid'], gone: ['z'] } }, d).more, { age: ['old'], gone: ['z'] });
  const cut = (f) => mk({ ...age, ...f });
  assert.equal(wis(build(q, cut({ field_defs: { parts: ['traits'], pick: 1 } }))), wis(a)); // เอาติ๊กค่าพลังออก
  assert.deepEqual(prune(q, cut({ field_defs: { parts: ['cond'], pick: 1 } })).more.age, []); // ติ๊กเงื่อนไข เลเวล 9 ยังไม่ถึง
  assert.equal(wis(build(q, cut({ is_character_pick: false }))), wis(a)); // ปิดไม่ให้เลือก
  assert.deepEqual(build(p, mk({ id: 'age', kind: 'other', name: 'x', field_defs: [] })).groups, []); // หมวดเดิมไม่เปลี่ยน
}
console.log('custom category ok');
// โบนัสค่าพลังเกิน 2 ช่อง
{
  const d = { ...data, entries: [...entries, e('race', 'many', { bonusStat: 'STR', bonus: '+1', bonusStat2: 'DEX', bonus2: '-1', bonusStat3: 'WIS', bonus3: '+2', bonusStat4: '', bonus4: '+9', bonusStat10: 'STR', bonus10: '+1' })] };
  assert.deepEqual(['STR', 'DEX', 'WIS', 'CON'].map((n) => build({ race: 'many' }, d).stats.find((s) => s.name === n).bonus), [2, -1, 2, 0]);
}
console.log('many bonuses ok');
// ช่องทักษะเพิ่มจากเผ่า + ข้อความผล: เลือกนอกรายการของคลาสได้เท่าที่เผ่าให้
{
  const d = { ...data, entries: [...entries, e('prof', 'p2'), e('prof', 'p3'), e('prof', 'p4'), e('class', 'mage', { die: '6', choose: '1', chooseFrom: ['p1', 'p2'] }), e('race', 'smart', { profSlots: '1', traits: [{ fx: 'prof', n: '1' }] })] };
  const b = build({ race: 'smart', cls: 'mage' }, d), c = build({ race: 'elf', cls: 'mage' }, d);
  assert.deepEqual([c.profCount, c.profOptions.length, b.profCount, b.profOptions.length], [1, 2, 3, 4]);
  assert.ok(canAdd('profs', 'p4', { profs: ['p3'] }, b) && canAdd('profs', 'p1', { profs: ['p3', 'p4'] }, b));
  assert.equal(build({ race: 'smart' }, d).profCount, 2);
  const e3 = { ...b, profOwn: b.profOwn.slice(0, 1) }; assert.ok(!canAdd('profs', 'p2', { profs: ['p3', 'p4'] }, e3));
}
console.log('prof slots ok');
// ไอเทมเริ่มต้นตามชุด: เลือกได้ตามจำนวน เฉพาะของคลาสตัวเอง เปลี่ยนคลาสแล้วของคลาสเก่าหลุด
{
  const cats = [{ id: 'c', kind: 'class' }, { id: 'i', kind: 'item' }], it = (id, set, who) => ({ id, name: id, category_id: 'i', data: { fields: [{ label: 'ชุด', value: set }], ...(who && { who: 'class', whoList: [who] }) } });
  const entries = [{ id: 'A', name: 'A', category_id: 'c', data: {} }, { id: 'B', name: 'B', category_id: 'c', data: {} }, it('a1', 'บทบาท-เลือก 1', 'A'), it('a2', 'บทบาท-เลือก 1', 'A'), it('b1', 'บทบาท-เลือก 1', 'B'), it('g1', 'ทั่วไป - เลือก 2'), it('g2', 'ทั่วไป - เลือก 2'), it('g3', 'ทั่วไป - เลือก 2'), it('x', 'ของจากจุดอ่อน')];
  const d = { cats, entries, rules: parseRules({}) }, p = { level: 1, cls: 'A', start: ['a1', 'g1'] }, b = build(p, d);
  assert.deepEqual(b.kits.map((g) => [g.name, g.count, g.options.length, g.got.length]), [['บทบาท', 1, 2, 1], ['ทั่วไป', 2, 3, 1]]);
  assert.deepEqual(['a2', 'b1', 'g1', 'g2', 'x'].map((x) => canAdd('start', x, p, b)), [false, false, false, true, false]);
  assert.deepEqual(prune({ ...p, cls: 'B' }, d).start, ['g1']);
  assert.deepEqual(prune({ ...p, start: ['g1', 'g2', 'g3'] }, d).start, ['g1', 'g2']);
  assert.ok(missing(p, 'n', 'i', b, d.rules).includes('ไอเทม'));
}
console.log('kits ok');
