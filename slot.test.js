// node slot.test.js — ปุ่มแยกเวท
import assert from 'node:assert/strict';
import { bySlot } from './char.js';
const s = (v) => ({ data: { fields: [{ label: 'เลเวลเวท', value: v }] } });
const all = [s('เวทเล็ก (0)'), s('1'), s('3')];
assert.equal(bySlot(all, '').length, 3);
assert.deepEqual(bySlot(all, 'yes'), [all[1], all[2]]);
assert.deepEqual(bySlot(all, 'no'), [all[0]]);
console.log('slot ok');
