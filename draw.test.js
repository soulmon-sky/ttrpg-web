// node draw.test.js
import assert from 'node:assert';
import { capFor, dieRows, modeOf, numbers, rollLocal, spread, spreadIds } from './draw.js';
import { FACES } from './d20.js';
import { build } from './char.js';
import { parseRules } from './logic.js';
const rules = { draw: { card: true, die: false, lock: true, again: 1, how: { race: 'card', spell: 'die' }, caps: { orc: { INT: 10 }, bar: { INT: '12', STR: 0 } } } };
assert.deepEqual(['race', 'sub', 'spell', 'class'].map((k) => modeOf(rules, k)), ['card', 'card', '', '']);
assert.deepEqual(capFor(rules, [{ id: 'bar', name: 'บาร์บาเรียน' }, undefined, { id: 'orc', name: 'ออร์ค' }], 'INT'), { n: 10, by: 'ออร์ค' });
assert.equal(capFor(rules, [{ id: 'bar' }], 'STR'), null);
assert.equal(capFor({ draw: { ...rules.draw, lock: false } }, [{ id: 'orc' }], 'INT'), null);
// ครั้งแรกฟรี ครั้งต่อไปใช้สิทธิ์ ของเก่าไม่หาย
let r = rollLocal({ used: 0, got: {} }, 'race', ['a', 'b', 'c'], 1, 1, 1);
assert.deepEqual([r.used, r.got.race.length], [0, 1]);
r = rollLocal(r, 'race', ['a', 'b', 'c'], 1, 1, 1);
assert.deepEqual([r.used, new Set(r.got.race).size], [1, 2]);
assert.throws(() => rollLocal(r, 'race', ['a', 'b', 'c'], 1, 1, 1), /หมดแล้ว/);
// เปลี่ยนคลาสแล้วของเก่าใช้ไม่ได้: สุ่มเติมฟรี ไม่ติดค้าง
assert.equal(rollLocal(r, 'race', ['x', 'y'], 1, 1, 1).used, 1);
// ต้องมี 5 อัน สุ่มทีละ 2 ได้ครบโดยไม่เสียสิทธิ์
let s = { used: 0, got: {} }; const pool = [...'abcdefgh'];
for (let i = 0; i < 3; i++) s = rollLocal(s, 'spell', pool, 5, 2, 0);
assert.deepEqual([s.used, new Set(s.got.spell).size], [0, 5]);
for (const n of [1, 2, 3, 4, 7, 9, 10, 43]) { const rows = dieRows(Array.from({ length: n }, (_, i) => i), 'x'); assert.ok(20 % rows.length === 0 && rows.length <= n); assert.equal(numbers(rows.length - 1, rows.length)[1], 20); }
assert.deepEqual(dieRows([1, 2, 3, 4, 5], 'z'), dieRows([1, 2, 3, 4, 5], 'z'));
const st = [{ name: 'A', start: 8, max: 10 }, { name: 'B', start: 8, max: 20 }];
for (const id of spreadIds('q')) { assert.match(id, /^s[0-9a-z]{1,20}x[0-9]{1,2}$/); const v = spread(id, st, 9); assert.ok(v.A <= 10 && v.A + v.B === 25); }
assert.deepEqual(spread('s1x1', st, 99), { A: 10, B: 20 });
// เพดานมีผลเฉพาะตอนสร้าง ตัวละครที่สร้างไปแล้วค่าเท่าเดิม
const data = { cats: [{ id: 'race', kind: 'race' }], entries: [{ id: 'orc', category_id: 'race', name: 'ออร์ค', data: {} }], rules: parseRules(rules) }, p = { race: 'orc', stats: { INT: 14 } };
const int = (d) => build(p, d).stats.find((x) => x.name === 'INT');
assert.deepEqual([int(data).base, int({ ...data, fresh: true }).base, int({ ...data, fresh: true }).cap.n], [14, 10, 10]);
const dot = (a, b) => a.reduce((n, x, i) => n + x * b[i], 0);
assert.equal(FACES.length, 20);
for (const f of FACES) assert.equal(f.num + FACES.find((g) => dot(f.n, g.n) < -0.99).num, 21);
console.log('draw ok');
