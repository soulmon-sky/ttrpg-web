import assert from 'node:assert';
import { coins, copper, mayBuy } from './logic.js';
import { tintPixel, coverKey, coverEdge } from './cover.js';
assert.equal(copper({ pg: '4', ps: '5' }, 'p'), 450);
assert.equal(coins(450), '4 ทอง 5 เงิน');
assert.equal(coins(-9700), '−97 ทอง');
assert.equal(coins(0), '0 ทอง');
assert.ok(mayBuy({}, {}) && !mayBuy({ who: 'class', whoList: ['a'] }, { cls: 'b' }) && mayBuy({ who: 'race', whoList: ['s'] }, { race: 'r', sub: 's' }));
assert.equal(coverKey('javascript:x'), 'red');
assert.equal(coverKey('__proto__'), 'red');
assert.equal(coverEdge('#ffffff')[0], '#b3b3b3');
assert.deepEqual(tintPixel(200, 160, 90, [0, 0, 255]), [200, 160, 90]); // ทองเหลืองไม่ถูกย้อม
assert.ok(tintPixel(90, 10, 20, [0, 0, 255])[2] > 150);
