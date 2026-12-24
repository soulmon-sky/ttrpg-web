// node name.test.js — ตัดบรรทัดชื่อก่อนวงเล็บ
import assert from 'node:assert/strict';
import { twoLine } from './char.js';
assert.equal(twoLine('Minor Illusion (ไมเนอร์ อิลลูชัน)'), 'Minor Illusion<br>(ไมเนอร์ อิลลูชัน)');
assert.equal(twoLine('ดาบ (เล็ก) ไฟ'), 'ดาบ (เล็ก) ไฟ');
assert.equal(twoLine('(ลับ)'), '(ลับ)');
assert.equal(twoLine('เวท'), 'เวท');
console.log('name ok');
