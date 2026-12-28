import assert from 'node:assert';
import { W, setWords } from './words.js';
import { FX, build, missing, prune } from './char.js';
import { hasSubs, parseRules } from './logic.js';
const cats = [{ id: 'r', kind: 'race', name: 'ช่วงอายุ' }, { id: 'c', kind: 'class', name: 'คลาส/อาชีพ' }, { id: 's', kind: 'spell', name: '<b>พลังจิต</b>' }];
setWords(cats);
assert.deepEqual([W.race, W.class, W.prof, W.spell.includes('<')], ['ช่วงอายุ', 'คลาส', 'ทักษะ', false]);
const data = { cats, entries: [{ id: 'x', category_id: 'r', name: 'เด็ก', data: {} }, { id: 'y', category_id: 'r', name: 'ทารก', data: { parent: 'x' } }], rules: parseRules({}) };
assert.deepEqual([missing({}, 'n', 'i', build({}, data), data.rules), missing({}, 'n', 'i', build({ race: 'x' }, data), data.rules)], [['ช่วงอายุ'], ['ช่วงอายุย่อย']]);
// ข้อมูลพิเศษใต้สกิล: เลือกได้เมื่อมีสกิลหลักแล้ว ถอดหลักออก ย่อยหลุดตาม
{
  const d = { cats: [{ id: 'k', kind: 'skill', name: 'สกิล' }], entries: [{ id: 'a', category_id: 'k', name: 'a', data: {} }, { id: 'b', category_id: 'k', name: 'b', data: { parent: 'a' } }], rules: parseRules({}) };
  assert.deepEqual([build({}, d), build({ skills: ['a'] }, d)].map((b) => b.skillOptions.length), [1, 2]);
  assert.deepEqual([prune({ skills: ['a', 'b'] }, d).skills, prune({ skills: ['b'] }, d).skills], [['a', 'b'], []]);
  assert.deepEqual([hasSubs({}, { id: '1', kind: 'race' }), hasSubs({}, { id: '2', kind: 'item' }), hasSubs({ subCats: { 1: false, 2: true } }, { id: '1', kind: 'race' })], [true, false, false]);
}
setWords([]);
assert.deepEqual([W.race, FX.spell], ['เผ่า', 'ช่องเวท']); // ห้องถัดไปที่ไม่ได้ตั้งชื่อ กลับเป็นคำเดิม
console.log('words ok');
