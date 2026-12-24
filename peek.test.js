// node peek.test.js — ของที่ผู้เล่นเห็นตอน DM ดูมุมมองผู้เล่น
import assert from 'node:assert/strict';
import { playerSees } from './char.js';
const list = [{ id: 1, visible: true }, { id: 2, visible: false }, { id: 3, visible: true, data: { onlyUser: 'u2' } }];
assert.deepEqual(playerSees(list).map((e) => e.id), [1]);
console.log('peek ok');
