import assert from 'node:assert';
import { HEAD, template, readRaces } from './template.js';
const [r] = readRaces(template() + 'เอลฟ์,STR,+2,,,30,1,,"พูดได้ ""สองภาษา""",ตาดี|หูดี,แพ้,แดด\r\n', ['STR']);
assert.equal(r.name, 'เอลฟ์');
assert.deepEqual(r.data.traits, [{ color: '', text: 'พูดได้ "สองภาษา"' }, { color: 'good', text: 'ตาดี' }, { color: 'good', text: 'หูดี' }, { color: 'bad', text: 'แพ้' }]);
assert.equal(r.data.bonus, '+2');
assert.throws(() => readRaces('x,y\n', []));
assert.throws(() => readRaces(HEAD.join(',') + '\nก,DEX\n', ['STR']));
console.log('template ok');
