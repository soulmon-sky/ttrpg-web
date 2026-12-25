import assert from 'node:assert';
import { levelSteps } from './logic.js';
const cs = [{ picks: {} }, { picks: { level: 20 } }, { is_npc: true, picks: { level: 3 } }, { picks: { level: '4' } }];
assert.deepStrictEqual(levelSteps(cs, 1).map((x) => x.level), [2, 5]);
assert.deepStrictEqual(levelSteps(cs, -1).map((x) => x.level), [19, 3]);
