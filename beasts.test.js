// node beasts.test.js
import assert from 'node:assert';
import { register } from 'node:module';
// api.js โหลดตัวเชื่อมฐานข้อมูลจากเว็บ เทสต์นี้ไม่ใช้
register('data:text/javascript,' + encodeURIComponent(`export async function load(u,c,n){return u.endsWith('/api.js')?{format:'module',shortCircuit:true,source:'export const uploadIcon=0'}:n(u,c)}`));
const { blank, newMons, statBlock, tidy } = await import('./beasts.js');
const d = { ...blank(), ac: '15', stats: { STR: '8', DEX: '15', INT: ' ' } };
d.rows[0].v = 'ซ่อนตัว +4'; d.secs[1].items.push({ n: 'กัด', x: 'โดน <b>5</b>' }, { n: '', x: ' ' });
const t = tidy(d);
assert.deepEqual([Object.keys(t.stats), t.rows.length, t.secs.length, t.secs[0].items.length], [['STR', 'DEX'], 1, 1, 1]);
const h = statBlock({ name: '<i>x', description: '', data: d }, ['DEX', 'STR']);
assert(h.includes('8 (−1)') && h.includes('15 (+2)') && h.indexOf('DEX') < h.indexOf('STR'));
assert(!h.includes('<i>x') && h.includes('&lt;b&gt;5'));
assert(!h.includes('เลือด (HP)') && !h.includes('รีแอ็คชัน'));
assert.deepEqual(tidy({ blocks: [{ text: ' ' }, { text: 'ก' }, { pic: true, img: '' }] }).blocks, [{ text: 'ก' }]);
const { mons } = JSON.parse((await import('node:fs')).readFileSync(new URL('./guide.json', import.meta.url)));
const all = newMons(mons, []);
assert.ok(all.length === 37 && all.every((m) => m.name.length <= 80), String(all.length));
assert.equal(newMons(mons, all.slice(0, 10)).length, 27);
console.log('beasts ok');
