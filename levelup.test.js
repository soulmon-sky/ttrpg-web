import assert from 'node:assert';
import { levelUps } from './logic.js';
const r = levelUps([{ picks: {} }, { picks: { level: 20 } }, { is_npc: true, picks: { level: 3 } }, { picks: { level: '4' } }]);
assert.deepStrictEqual(r.map((x) => x.level), [2, 5]);
