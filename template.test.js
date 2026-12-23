import assert from 'node:assert';
import { head, template, readTemplate, mergeRows } from './template.js';
let n = 0;
const env = { stats: ['STR'], races: new Map(), classes: new Map([['ก', 'c1'], ['ข', 'c2']]), newId: () => 'id' + ++n };
const csv = (kind, o) => template(kind) + head(kind).map((h) => `"${(o[h] || '').replace(/"/g, '""')}"`).join(',') + '\n';
const two = csv('race', { ชื่อ: 'เอลฟ์', 'ค่าพลังที่ 1': 'STR', 'โบนัส 1': '+2', 'ข้อดี': 'ตาดี|หูดี', 'ข้อเสีย': 'แพ้ "ไฟ"' }) + csv('race', { ชื่อ: 'ไฮ', เผ่าแม่: 'เอลฟ์' }).split('\n')[1];
const [a, b] = readTemplate(two, 'race', env);
assert.equal(b.data.parent, a.id);
assert.deepEqual(a.data.traits.map((t) => t.color), ['good', 'good', 'bad']);
assert.equal(a.data.traits[2].text, 'แพ้ "ไฟ"');
const [s] = readTemplate(csv('spell', { ชื่อ: 'ไฟ', 'คลาสที่ใช้ได้': 'ก|ข', 'ช่องเพิ่ม (ชื่อ=ค่า)': 'เลเวลเวท=1', 'ผู้เล่นเห็น': 'ไม่' }), 'spell', env);
assert.deepEqual([s.data.condClasses, s.data.fields, s.visible], [['c1', 'c2'], [{ label: 'เลเวลเวท', value: '1' }], false]);
assert.deepEqual(readTemplate(csv('item', { ชื่อ: 'ดาบ', 'คลาสที่ใช้ได้': 'ก' }), 'item', env)[0].data, { who: 'class', whoList: ['c1'] });
assert.throws(() => readTemplate('x,y\n1,2', 'race', env));
{
  const notes = [];
  const [r] = readTemplate(csv('skill', { ชื่อ: 'x', 'คลาสที่ใช้ได้': 'ไม่มี' }), 'skill', { ...env, warn: (t) => notes.push(t) });
  assert.equal(notes.length, 1);
  assert.match(r.description, /คลาสที่ใช้ได้: ไม่มี/);
  const old = [{ id: 'o', name: 'x', description: 'เดิม', data: { image: 'i', condClass: 'c9' }, visible: false, sort: 7 }];
  const m = mergeRows(readTemplate(csv('skill', { ชื่อ: 'x', 'คลาสที่ใช้ได้': 'ก' }), 'skill', env), old, { sort: 1 });
  assert.equal(m.replaced, 1);
  assert.deepEqual([m.out[0].id, m.out[0].visible, m.out[0].sort, m.out[0].data.image, m.out[0].data.condClass], ['o', false, 7, 'i', 'c1']);
}
{
  const row = { 'ชื่อ': 'ค', 'ช่องเวทต่อเลเวล': '1:4:2|3:1:4,2' };
  const h = head('class');
  const out = readTemplate(h.join(',') + '\n' + h.map((c) => `"${row[c] || ''}"`).join(','), 'class', { stats: [], races: new Map(), classes: new Map(), newId: () => 'x' });
  assert.deepEqual(out[0].data.slots, [{ level: '1', pick: '4', use: ['2'] }, { level: '3', pick: '1', use: ['4', '2'] }]);
}
console.log('template ok');
