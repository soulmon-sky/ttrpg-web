import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import { eng, pick, plan } from './srd-plan.js';
import { build, missing } from './char.js';
import { parseRules } from './logic.js';
const pack = JSON.parse(readFileSync(new URL('./srd.json', import.meta.url)));
assert.deepEqual(['บาร์ด (Bard)', 'Fireball (ลูกไฟ)', "Cloud's Jaunt (ยักษ์เมฆ)", 'เผ่าลับ'].map(eng), ['bard', 'fireball', "cloud's jaunt", 'เผ่าลับ']);
const cats = ['race', 'class', 'prof', 'skill', 'spell', 'item'].map((k) => ({ id: k, kind: k, name: k })).concat({ id: 'ref', kind: 'other', name: 'R' });
let n = 0;
const opt = { cats, room: 'r', refName: 'R', newId: () => `n${++n}` };
const all = plan(pack, { ...opt, entries: [] });
assert.equal(all.add.length, 852);
assert.ok(!JSON.stringify(all.add).includes('null'), 'ลิงก์ไปคลาส/ทักษะ/เผ่าต้องครบ');
assert.equal(plan(pack, { ...opt, entries: all.add }).add.length + plan(pack, { ...opt, entries: all.add }).grow.length, 0); // กดซ้ำไม่เพิ่ม
assert.deepEqual(plan(pack, { ...opt, cats: cats.slice(0, 5), entries: [] }).lost, ['item', 'ref']);
// เลเวล 15 เล่นได้จริงทุกคลาส
const data = { cats, entries: all.add, rules: parseRules({}) };
const id = (name) => all.add.find((e) => eng(e.name) === name).id;
const at = (cls, level) => build({ cls: id(cls), race: id('human'), level }, data);
for (const c of pack.class) for (const level of [1, 8, 15]) {
  const b = at(eng(c.name), level);
  assert.ok(b.hp > 0 && b.profOptions.length >= b.profCount && b.profCount >= 2, c.name);
  if (c.data.slots) assert.equal(b.spellCount, c.data.slots.filter((r) => r.level <= level).reduce((x, r) => x + +r.pick, 0), `${c.name} ${level}`);
}
assert.deepEqual([at('wizard', 15).skillCount, at('wizard', 15).casts.at(-1)], [5, { tier: 8, count: 1 }]);
assert.deepEqual(at('warlock', 11).casts, [{ tier: 5, count: 3 }, { tier: 6, count: 1 }]);
assert.ok(missing({ race: id('elf') }, 'x', 'u', build({ race: id('elf') }, data), data.rules).includes('เผ่าย่อย'));
// คลาสเดิม: เติมเฉพาะที่ขาด
const old = { id: 'mine', room_id: 'r', category_id: 'class', name: 'บาร์ด (Bard)', visible: false, sort: 3, description: 'ของฉัน\n\nความสามารถตามเลเวล\nเลเวล 2 · Expertise (เก่ง) — เดิม', data: { die: '4', bonus: '+2', slots: [{ level: '1', pick: '9', use: ['9'] }, { level: '5', pick: '1', use: ['1'] }], ups: [{ level: 4, adds: [] }] } };
const frozen = structuredClone(old);
const g = plan(pack, { ...opt, entries: [old] });
const b = g.grow[0];
assert.deepEqual(old, frozen);
assert.deepEqual([b.id, b.visible, b.data.die, b.data.slots.slice(0, 2), b.data.slots.at(-1).level, b.data.ups[0]], ['mine', false, '4', old.data.slots, '15', old.data.ups[0]]);
assert.ok(b.description.startsWith(old.description) && b.description.includes('Countercharm') && b.description.length <= 4000);
assert.ok(g.add.find((e) => eng(e.name) === 'vicious mockery').data.condClasses.includes('mine'));
// หยิบทีละเล่ม: ทุกลิงก์ต้องชี้ไปของที่ใส่มาด้วย
for (const k of Object.keys(pack)) {
  const p = plan(pick(pack, k), { ...opt, entries: [] }), ids = new Set(p.add.map((e) => e.id));
  assert.ok(!JSON.stringify(p.add).includes('null') && p.kinds.at(-1).kind === k, k);
  for (const e of p.add) for (const x of [...(e.data.condClasses || []), ...(e.data.chooseFrom || []), e.data.parent].filter(Boolean)) assert.ok(ids.has(x), e.name);
}
console.log('srd ok');
