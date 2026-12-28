import assert from 'node:assert';
import { partyOf } from './logic.js';
import { openTo } from './char.js';
import { toBook } from './cover.js';
const rules = { parties: [{ id: 'A', name: 'ลม' }], seats: { u1: 'A', u2: 'gone' } };
assert.deepEqual([partyOf(rules, 'u1')?.name, partyOf(rules, 'u2'), partyOf({}, 'u1')], ['ลม', undefined, undefined]);
const list = [{ id: 'e1', data: {} }, { id: 'e2', data: { parties: ['A'] } }, { id: 'e3', data: { parties: ['gone'] } }], see = (uid, picks) => openTo(list, rules, picks, uid).map((e) => e.id).join();
assert.deepEqual([see('u1'), see('u2'), see('u3', { skills: ['e2'] }), see('')], ['e1,e2', 'e1', 'e1,e2', 'e1,e2,e3']); // ของที่เลือกไปแล้วไม่หาย, มุมมอง DM เห็นหมด
assert.deepEqual([{}, { showSpine: true }, { showSpine: true, spine: ' เล่ม 1 ' }, { spine: 'x' }].map((c) => toBook('x', 'n', '', c).spine), ['', 'n', 'เล่ม 1', '']); // ชื่อบนสันปิดไว้ก่อน เปิดแล้วใช้ชื่อเล่มถ้าไม่ได้พิมพ์เอง
assert.deepEqual([toBook('x', 'n', '', { edge: 'red;x' }).edge, toBook('x', 'n', '', { edge: '#b98d46', smooth: true }).smooth, toBook('x', 'n', '', {}).smooth], ['', true, false]);
console.log('party ok');
