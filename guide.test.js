// node guide.test.js
import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import { register } from 'node:module';
register('data:text/javascript,' + encodeURIComponent(`export async function load(u,c,n){return u.endsWith('/api.js')?{format:'module',shortCircuit:true,source:'export const uploadIcon=0'}:n(u,c)}`));
const { cells, cleanGuide, guideHtml, SHAPES } = await import('./guide.js');
const { eng } = await import('./srd-plan.js');
const read = (f) => JSON.parse(readFileSync(new URL(f, import.meta.url)));
const g = read('./guide.json'), srd = read('./srd.json');
const n = (a) => cells(a).out.length;
assert.deepEqual([n(['b', 1]), n(['q', 4]), n(['l', 20, 1]), n(['a', 1, 1]), n(['a', 1, 2]), n(['k', 3])], [4, 16, 20, 9, 16, 9]);
assert.ok(n(['b', 4]) === 52 && n(['c', 3]) >= 5 && cells(['c', 12]).out.every(([x]) => x >= 1 && x <= 12));
// ทุกชื่อในคู่มือต้องมีเวทจริงในชุดข้อมูล และทุกตัวที่อ้างต้องมีค่า
const names = new Set([...srd.spell, ...srd.skill].map((e) => eng(e.name)));
for (const [k, x] of Object.entries(g.spells)) { assert.ok(names.has(k), k); for (const m of x.m || []) assert.ok(g.mons[m]?.data.ac, m); }
for (const m of g.druid.m) assert.ok(g.mons[m], m);
const h = guideHtml(g, 'spell', { name: 'Animate Dead (ปลุกคนตาย)', data: {} });
assert.ok(h.text.includes('โครงกระดูก (Skeleton)') && h.text.includes('AC 14') && h.pic.includes('ไกลสุด 2 ช่อง'));
assert.equal(guideHtml(g, 'spell', { name: 'เวทของฉันเอง' }), null);
assert.equal(guideHtml(g, 'item', { name: 'Web' }), null);
for (const e of srd.spell) { const x = guideHtml(g, 'spell', e); assert.ok(!x || !/undefined|NaN/.test(x.pic + x.text), e.name); }
// ภาพที่ DM ทำเอง: ใช้ได้ทุกหมวด ทับของ D&D ได้ และค่าแปลกไม่หลุดเข้าหน้าเว็บ
const own = (guide, name = 'หอกสายฟ้า', pack = g) => guideHtml(pack, 'skill', { name, data: { guide } });
assert.ok(own({ r: 6, a: ['c', 3] }).pic.includes('ไกลสุด 6 ช่อง (30 ฟุต)') && own({ r: 6 }, undefined, null).pic);
assert.ok(own({ r: 9, a: ['s', 2] }, 'Web').pic.includes('2×2') && !own({}, 'Web').pic);
for (const s of Object.keys(SHAPES)) assert.ok(!/undefined|NaN/.test(own({ r: 'touch', a: [s, 60, 2] }).pic), s);
assert.deepEqual(cleanGuide({ r: '<img>', a: ['toString', 1] }), { r: 1, a: null });
assert.deepEqual(cleanGuide({ r: 1e9, a: ['l', '"><b>', 1e9] }), { r: 999, a: ['l', 1, 60] });
console.log('guide ok');
