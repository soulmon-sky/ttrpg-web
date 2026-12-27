import assert from 'node:assert';
import { coins, copper, mayBuy } from './logic.js';
assert.equal(copper({ pg: '4', ps: '5' }, 'p'), 450);
assert.equal(coins(450), '4 ทอง 5 เงิน');
assert.equal(coins(-9700), '−97 ทอง');
assert.equal(coins(0), '0 ทอง');
assert.ok(mayBuy({}, {}) && !mayBuy({ who: 'class', whoList: ['a'] }, { cls: 'b' }) && mayBuy({ who: 'race', whoList: ['s'] }, { race: 'r', sub: 's' }));
import { coverColor, themeOf, toBook } from './cover.js';
assert.equal(coverColor('javascript:x'), '#6d121d');
assert.equal(coverColor('__proto__'), '#6d121d');
assert.equal(coverColor('#3fa9f5'), '#3fa9f5');
assert.equal(themeOf('constructor'), 'fantasy');
assert.equal(toBook('a', 'b', '', { art: 'https://x/a.webp' }).fit, 'contain'); // รูปปกเดิมไม่โดนครอป
assert.equal(toBook('a', 'b', '', { art: 'https://x/"onload' }).art, '');
assert.equal(toBook('a', 'b', '', { art: 'https://x/a.webp' }).showName, false);
assert.equal(toBook('a', 'b', '', {}).showName, true);
assert.equal(toBook('a', 'b', '', { art: 'https://x/a.webp', mode: 'front' }).showName, true);
