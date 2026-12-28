// node demo.test.js — ตัวอย่างของ DM ต้องเลือกครบทุกช่องกับชุด D&D ทุกครั้ง
import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import { plan } from './srd-plan.js';
import { build, missing } from './char.js';
import { parseRules } from './logic.js';
import { demoOf, demoStore, sample } from './demo.js';
const pack = JSON.parse(readFileSync(new URL('./srd.json', import.meta.url)));
const cats = ['race', 'class', 'prof', 'skill', 'spell', 'item'].map((k) => ({ id: k, kind: k, name: k })).concat({ id: 'ref', kind: 'other', name: 'R' });
let n = 0;
const data = { cats, entries: plan(pack, { cats, entries: [], room: 'r', refName: 'R', newId: () => `n${++n}` }).add, rules: parseRules({}) };
for (let i = 0; i < 60; i++) { const p = sample(data), b = build(p, data); assert.deepEqual([missing(p, 'x', 'u', b, data.rules), b.left], [[], 0]); }
assert.ok(sample({ cats: [], entries: [], rules: parseRules({}) }));
const db = demoStore('r');
await db.addCharacter({ name: 'ก', picks: { level: 1 } });
assert.deepEqual([(await db.patchPicks('', { used: { 1: 1 } })).level, demoOf('r').picks.used[1]], [1, 1]);
db.drop(); assert.equal(demoOf('r'), undefined);
console.log('demo ok');
