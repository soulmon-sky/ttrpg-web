import assert from 'node:assert';
import { build, canAdd, missing, prune } from './char.js';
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

// AC = ค่าตั้งต้น + ตัวปรับของค่าที่ DM เลือก, ไม่เลือก = ไม่แสดง, เลือด "ไม่ใช้" = ไม่บวกตัวปรับ
assert.equal(build({ cls: 'bard' }, data).ac, null);
assert.equal(build({ race: 'elf', cls: 'bard', stats: { CON: 12 } }, { ...data, rules: parseRules({ acStat: 'CON', acBase: 10 }) }).ac, 12);
assert.equal(build({ cls: 'bard' }, { ...data, rules: parseRules({ hpStat: '' }) }).hp, 8);
// ตัวปรับ: 12 = +1, 14 = +2, 8 = -1 และคลาสตั้งค่าช่วยเลือด/AC ทับกฎของโลกได้
assert.deepEqual(['CON', 'STR'].map((n) => build({ race: 'elf', stats: { CON: 12 } }, data).stats.find((s) => s.name === n).mod), [2, -1]);
{
  const own = { ...data, entries: [...entries, e('class', 'rog', { die: '8', hpStat: 'DEX', acStat: 'DEX' })] };
  const r = build({ cls: 'rog', stats: { DEX: 14 } }, own);
  assert.deepEqual([r.hp, r.ac], [10, 12]);
}
