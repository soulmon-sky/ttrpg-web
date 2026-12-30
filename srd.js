// ใส่ข้อมูลจากชั้นหนังสือแนะนำเข้าโลก: srd.json (สร้างจาก tools/srd) โดยไม่ทับของที่มีอยู่
// ข้อมูลจาก SRD 5.2.1 ของ Wizards of the Coast LLC (CC-BY 4.0) ต้องแสดงเครดิต CREDIT ไว้เสมอ
import * as api from './api.js';
import { eng, gather, plan } from './srd-plan.js';

const PICKS = { bg: 'ภูมิหลัง', origin: 'Feat เริ่มต้น', style: 'Fighting Style', feat: 'Feat ทั่วไป', boon: 'Epic Boon' };
export const NAMES = { race: 'เผ่าและเผ่าย่อย', class: 'คลาส', prof: 'ทักษะ', skill: 'สกิล (เวทเล็ก)', spell: 'เวท', item: 'ไอเทม', ...PICKS };
const NEW = { race: 'เผ่า', class: 'คลาส/อาชีพ', prof: 'ทักษะ', skill: 'สกิล', spell: 'เวท', item: 'ไอเทม', ...PICKS };
// ภูมิหลังและ Feat = หมวดที่ผู้เล่นเลือกได้ 1 อัน
const SET = { is_character_pick: true, field_defs: { parts: ['traits', 'profs', 'money', 'about', 'cond'], pick: 1 } };
export const CREDIT = 'This work includes material from the System Reference Document 5.2.1 (“SRD 5.2.1”) by Wizards of the Coast LLC, available at https://www.dndbeyond.com/srd. The SRD 5.2.1 is licensed under the Creative Commons Attribution 4.0 International License, available at https://creativecommons.org/licenses/by/4.0/legalcode. สรุปและแปลเป็นไทย';
export const CREDIT_A5E = 'This work includes material taken from the A5E System Reference Document (A5ESRD) by EN Publishing and available at A5ESRD.com, based on Level Up: Advanced 5th Edition, available at www.levelup5e.com. The A5ESRD is licensed under the Creative Commons Attribution 4.0 International License available at https://creativecommons.org/licenses/by/4.0/legalcode. สรุป แปลเป็นไทย และปรับให้เข้ากับ D&D 5e';

export async function loadSrd() {
  const res = await fetch('./srd.json');
  if (!res.ok) throw new Error('โหลดชุดข้อมูลไม่สำเร็จ ลองใหม่อีกครั้ง');
  return res.json();
}
// parts = [[หมวด, เงื่อนไข], ...]
export function planSrd(pack, { room, cats, entries, rules }, parts) {
  const p = plan(gather(pack, parts), { cats, entries, room: room.id, feet: rules.speedUnit !== 'ช่อง', names: PICKS, newId: () => crypto.randomUUID() });
  // คลาสที่มีอยู่แล้วจะเติมของที่ขาด เฉพาะคลาสที่คั่นไว้เอง ไม่ใช่คลาสที่ติดมากับเวท
  const mine = new Set(parts.filter(([k]) => k === 'class').flatMap(([, test]) => pack.class.filter(test).map((e) => eng(e.name))));
  p.grow = p.grow.filter((e) => mine.has(eng(e.name)));
  return p;
}
export async function runSrd(pack, { room, rules }, parts, say) {
  // อ่านของล่าสุดก่อนเขียน กดซ้ำหลังเน็ตหลุดจะเติมเฉพาะที่ยังขาด
  let cats = await api.categories(room.id);
  for (const c of planSrd(pack, { room, cats, entries: [], rules }, parts).lost) cats = [...cats, await api.addCategory({ room_id: room.id, name: NEW[c], kind: PICKS[c] ? 'other' : c, sort: cats.length + 1, ...(PICKS[c] && SET) })];
  const now = planSrd(pack, { room, cats, entries: await api.entries(room.id), rules }, parts), rows = [...now.add, ...now.grow];
  for (let i = 0; i < rows.length; i += 200) {
    say(`กำลังใส่ ${Math.min(i + 200, rows.length)} / ${rows.length}`);
    await api.saveEntries(rows.slice(i, i + 200));
  }
  return rows.length;
}
