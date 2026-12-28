// ชั้นหนังสือแนะนำ (DM): ชุดข้อมูลสำเร็จรูปเป็นเล่มๆ หยิบเล่มไหนก็ใส่เข้าโลกนี้
import * as api from './api.js';
import { busy, esc, page } from './ui.js';
import { parseRules } from './logic.js';
import { dress, worldBook } from './cover.js';
import { loadSrd, openSrd, planSrd } from './srd.js';
import { addDnd, newMons } from './beasts.js';

// [หมวด, ชื่อบนปก, หมุนสีปก (องศาจากปกแดง)]
const TIERS = [
  ['D&D 5e · สร้างตัวละคร', [['', 'D&D 5e\nทั้งชุด', 0], ['race', 'เผ่า', 130], ['class', 'คลาส', 215], ['prof', 'ทักษะ', 270], ['ref', 'ภูมิหลัง\nและ Feat', 25]]],
  ['D&D 5e · เวท ของ และสัตว์', [['spell', 'เวท', 235], ['skill', 'สกิล\n(เวทเล็ก)', 170], ['item', 'ไอเทม\nและของวิเศษ', 35], ['mons', 'มอนสเตอร์\nและสัตว์', 100]]],
];

export async function render({ alive, id }) {
  const [room, pack, guide] = await Promise.all([api.getRoom(id), loadSrd(), fetch('./guide.json').then((r) => r.json())]);
  let cats, entries, beasts;
  const read = async () => { [cats, entries, beasts] = await Promise.all([api.categories(id), api.entries(id), api.beasts(id)]); };
  await read();
  if (!alive()) return;
  const rules = parseRules(room.rules), root = page('library');
  dress(root, rules.theme, worldBook({ id, name: room.name, book: rules.book, theme: rules.theme }));
  const wrap = root.querySelector('.wrap');

  const draw = () => {
    const kinds = planSrd(pack, { room, cats, entries, rules }).kinds;
    const left = Object.fromEntries(kinds.map((k) => [k.kind, k.add]));
    left[''] = kinds.reduce((n, k) => n + k.add, 0);
    left.mons = newMons(guide.mons, beasts.list).length;
    wrap.innerHTML = `<div class="stage"><header><a class="ln" href="#/room/${esc(id)}">← กลับห้อง DM</a><h1>ชั้นหนังสือแนะนำ</h1><p>กดหยิบเล่มที่อยากได้ ใส่เข้าโลก <b>${esc(room.name)}</b></p></header>
      <main class="case">${TIERS.map(([label, books]) => `<section class="tier" aria-label="${esc(label)}"><div class="row">${books.map(([k, name, hue]) => `<div class="bkz"><button type="button" class="vol" data-vol="${k}"><i aria-hidden="true" style="filter:hue-rotate(${hue}deg)"></i><b>${esc(name)}</b></button><small>${left[k] ? `เพิ่มได้ ${left[k]}` : '✓ มีครบแล้ว'}</small></div>`).join('')}</div><h2>${esc(label)}</h2></section>`).join('')}</main></div>`;
    wrap.querySelectorAll('[data-vol]').forEach((b) => b.addEventListener('click', () => busy(b, async () => {
      const done = async () => { await read(); if (alive()) draw(); };
      if (b.dataset.vol === 'mons') return await addDnd(id, beasts) && done();
      await openSrd(root, { room, cats, entries, rules, pack, kind: b.dataset.vol, done });
    })));
  };
  draw();
}
