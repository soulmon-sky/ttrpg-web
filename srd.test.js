import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import { eng, gather, plan } from './srd-plan.js';
import { TIERS, books } from './library.js';
import { build, missing } from './char.js';
import { parseRules } from './logic.js';
const pack = JSON.parse(readFileSync(new URL('./srd.json', import.meta.url)));
assert.deepEqual(['บาร์ด (Bard)', 'Fireball (ลูกไฟ)', "Cloud's Jaunt (ยักษ์เมฆ)", 'เผ่าลับ'].map(eng), ['bard', 'fireball', "cloud's jaunt", 'เผ่าลับ']);
const cats = ['race', 'class', 'prof', 'skill', 'spell', 'item'].map((k) => ({ id: k, kind: k, name: k })).concat(['bg', 'origin', 'style', 'feat', 'boon'].map((k) => ({ id: k, kind: 'other', name: k, is_character_pick: true, field_defs: { parts: ['traits', 'profs', 'money', 'about', 'cond'], pick: 1 } })));
const names = { bg: 'bg', origin: 'origin', style: 'style', feat: 'feat', boon: 'boon' };
let n = 0;
const opt = { cats, room: 'r', names, newId: () => `n${++n}` };
const all = plan(pack, { ...opt, entries: [] });
assert.equal(all.add.length, 921);
assert.ok(!JSON.stringify(all.add).includes('null'), 'ลิงก์ไปคลาส/ทักษะ/เผ่าต้องครบ');
assert.equal(plan(pack, { ...opt, entries: all.add }).add.length + plan(pack, { ...opt, entries: all.add }).grow.length, 0); // กดซ้ำไม่เพิ่ม
assert.deepEqual(plan(pack, { ...opt, cats: cats.slice(0, 5), entries: [] }).lost, ['item', 'bg', 'origin', 'style', 'feat', 'boon']);
// เลเวล 20 เล่นได้จริงทุกคลาส
const data = { cats, entries: all.add, rules: parseRules({}) };
const id = (name) => all.add.find((e) => eng(e.name) === name).id;
const at = (cls, level) => build({ cls: id(cls), race: id('human'), level }, data);
for (const c of pack.class.filter((x) => !x.data.parent)) for (const level of [1, 8, 15, 20]) {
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
assert.deepEqual([b.id, b.visible, b.data.die, b.data.slots.slice(0, 2), b.data.slots.at(-1).level, b.data.ups[0]], ['mine', false, '4', old.data.slots, '20', old.data.ups[0]]);
assert.ok(b.description.startsWith(old.description) && b.description.includes('Countercharm') && b.description.length <= 4000);
assert.ok(g.add.find((e) => eng(e.name) === 'vicious mockery').data.condClasses.includes('mine'));
// ชั้นหนังสือ: ที่คั่นทุกอันรวมกันครบทุกรายการ ไม่ซ้ำ และหยิบอันเดียวลิงก์ก็ไม่ขาด
const mons = Object.values(JSON.parse(readFileSync(new URL('./guide.json', import.meta.url))).mons).filter((m) => m.data.rows.some((r) => r.k === 'CR'));
const src = { ...pack, mons }, shelf = books(pack);
const spines = TIERS.flatMap(([, , bs, solo = []]) => bs.concat(solo).flatMap((b) => shelf[b].parts));
for (const list of [spines, shelf.all.parts]) for (const k of Object.keys(src)) {
  const hit = list.filter(([, kind]) => kind === k).flatMap(([, , test]) => src[k].filter(test));
  assert.deepEqual([hit.length, new Set(hit).size], [src[k].length, src[k].length], k);
}
for (const [name, kind, test] of spines.filter(([, k]) => k !== 'mons')) {
  const p = plan(gather(pack, [[kind, test]]), { ...opt, entries: [] }), ids = new Set(p.add.map((e) => e.id));
  assert.ok(p.add.length && !JSON.stringify(p.add).includes('null'), name);
  for (const e of p.add) for (const x of [...(e.data.condClasses || []), ...(e.data.chooseFrom || []), ...(e.data.profs || []), ...(e.data.condRaces || []), e.data.parent].filter(Boolean)) assert.ok(ids.has(x), e.name);
}
const bard = gather(pack, [['class', (e) => eng(e.name) === 'bard']]);
assert.deepEqual([bard.class.length, bard.spell, bard.race], [1, undefined, undefined]);
// คลาสย่อย: ชี้ไปคลาสแม่ ขึ้นให้เลือกตอนเลเวล 3 และความสามารถไม่ปนในคลาสหลัก
const kids = all.add.filter((e) => e.category_id === 'class' && e.data.parent), lore = id('college of lore');
assert.equal(new Set(kids.map((e) => e.data.parent)).size, 12);
assert.ok(all.add.every((e) => e.visible === (e.data.pack !== 'a5e'))); // ของเสริมเริ่มแบบซ่อน
// คลาสย่อยเสริม (A5E): ครบทุกคลาส ถึงเลเวล 20 มีเครดิตในตัว ไม่ติดไปกับเล่มคลาส D&D
const extra = pack.class.filter((e) => e.data.pack === 'a5e');
assert.deepEqual([extra.length, new Set(extra.map((e) => e.data.parent)).size], [32, 12]);
for (const e of extra) assert.ok(e.description.includes('CC-BY 4.0') && e.description.length <= 4000 && e.data.ups[0].level === 3 && e.data.ups.at(-1).level <= 20, e.name);
// ความสามารถช่วงท้ายของคลาสย่อยครบตามคลาส (เลเวลสุดท้ายที่คลาสนั้นได้)
const LAST = { Barbarian: 14, Bard: 14, Cleric: 17, Druid: 14, Fighter: 18, Monk: 17, Paladin: 20, Ranger: 15, Rogue: 17, Sorcerer: 18, Warlock: 14, Wizard: 14 };
for (const e of pack.class.filter((x) => x.data.parent)) assert.equal(Number(e.data.ups.at(-1).level), LAST[Object.keys(LAST).find((c) => e.data.parent.includes(`(${c})`))], e.name);
assert.ok(!pack.class.filter((e) => shelf.class.parts.some(([, , t]) => t(e))).some((e) => extra.includes(e)));
const bardAt = (level, branch = []) => build({ cls: id('bard'), race: id('human'), level, branch }, data);
assert.deepEqual([bardAt(2, [lore]).branches.length, bardAt(2, [lore]).branch, bardAt(3).branches.length, bardAt(3, [lore]).branch.id], [0, undefined, 3, lore]);
const cut = (b) => b.levelNotes.filter((t) => t.includes('Cutting Words')).length;
assert.deepEqual([cut(bardAt(3)), cut(bardAt(3, [lore]))], [0, 1]);
// คลาสเดิมที่มีความสามารถของคลาสย่อยปนอยู่: ไม่ขึ้นถ้าไม่ได้เลือก และไม่ขึ้นซ้ำ
const mixed = { ...data, entries: data.entries.map((e) => (e.id === id('bard') ? { ...e, data: { ...e.data, ups: [...e.data.ups, ...kids.find((k) => k.id === lore).data.ups] } } : e)) };
assert.deepEqual([[], [lore]].map((branch) => cut(build({ cls: id('bard'), race: id('human'), level: 3, branch }, mixed))), [0, 1]);
// ภูมิหลังและ Feat เลือกแล้วมีผลจริง
const pt = (p) => build(p, data), base = { race: id('human'), cls: id('fighter'), level: 1 }, more = (o) => ({ ...base, more: o });
const plain0 = pt(base), aco = pt(more({ bg: [id('acolyte')] }));
assert.deepEqual([aco.points - plain0.points, aco.autoProfs.length, aco.spellCount], [3, 2, 2]);
const show = (p) => pt(p).groups.map((g) => g.options.length);
assert.deepEqual([show(base), show({ ...base, race: id('elf'), cls: id('bard') }), show({ ...base, race: id('elf'), cls: id('rogue'), level: 19 })], [[4, 6, 4, 0, 0], [4, 0, 0, 0, 0], [4, 0, 0, 2, 6]]);
const skilled = all.add.find((e) => e.name.startsWith('Skilled')).id, grap = all.add.find((e) => e.name.startsWith('Grappler')).id;
assert.equal(pt(more({ origin: [skilled] })).profCount - plain0.profCount, 3);
assert.equal(pt({ ...more({ feat: [grap] }), level: 4 }).points - pt({ ...base, level: 4 }).points, -1);
const st = (cls, level, s) => at(cls, level).stats.find((x) => x.name === s).total;
assert.deepEqual([st('monk', 20, 'DEX') - st('monk', 19, 'DEX'), st('barbarian', 20, 'CON') - st('barbarian', 19, 'CON')], [4, 4]);
assert.deepEqual(at('wizard', 20).casts.map((c) => c.count), [4, 3, 3, 3, 3, 2, 2, 1, 1]);
console.log('srd ok');
// ทักษะเพิ่มจากเลเวลและคลาสย่อย
{
  const n = (cls, level, branch = []) => build({ race: id('elf'), cls: id(cls), level, branch }, data);
  assert.deepEqual([n('barbarian', 3).profCount - n('barbarian', 2).profCount, n('bard', 3, [lore]).profCount - n('bard', 3).profCount], [1, 3]);
  const bonus = (rules) => [1, 4, 5, 9, 13, 17, 20].map((level) => build({ race: id('elf'), cls: id('rogue'), level }, { ...data, rules: { ...data.rules, ...rules } }).profBonus);
  assert.deepEqual(bonus({ profBonus: 2, profUp: true }), [2, 2, 3, 4, 5, 6, 6]);
  assert.deepEqual([bonus({ profBonus: 3 })[6], bonus({})[0]], [3, 0]); // DM ไม่ได้ตั้ง = ไม่มีโบนัส
  assert.equal(n('rogue', 3, [all.add.find((e) => e.name.startsWith('Investigator')).id]).autoProfs.length, 3);
}
console.log('prof growth ok');
