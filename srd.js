// ปุ่ม "ใส่ D&D 5e ทั้งชุด" ในห้อง DM: เอา srd.json (สร้างจาก tools/srd) ใส่โลกนี้ โดยไม่ทับของที่มีอยู่
// ข้อมูลจาก SRD 5.2.1 ของ Wizards of the Coast LLC (CC-BY 4.0) ต้องแสดงเครดิตนี้ไว้เสมอ
import * as api from './api.js';
import { busy, esc, toast } from './ui.js';
import { overlay } from './book.js';
import { pick, plan } from './srd-plan.js';

const NAMES = { race: 'เผ่าและเผ่าย่อย', class: 'คลาส', prof: 'ทักษะ', skill: 'สกิล (เวทเล็ก)', spell: 'เวทระดับ 0–8', item: 'ไอเทมและของวิเศษ', ref: 'ภูมิหลังและ Feat' };
const NEW = { race: 'เผ่า', class: 'คลาส/อาชีพ', prof: 'ทักษะ', skill: 'สกิล', spell: 'เวท', item: 'ไอเทม', ref: 'ภูมิหลังและ Feat (D&D)' };

export async function loadSrd() {
  const res = await fetch('./srd.json');
  if (!res.ok) throw new Error('โหลดชุดข้อมูลไม่สำเร็จ ลองใหม่อีกครั้ง');
  return res.json();
}
export const planSrd = (pack, { room, cats, entries, rules }, kind) => {
  const p = plan(pick(pack, kind), { cats, entries, room: room.id, feet: rules.speedUnit !== 'ช่อง', refName: NEW.ref, newId: () => crypto.randomUUID() });
  if (kind && kind !== 'class') p.grow = []; // หยิบเล่มอื่น ไม่ไปเติมคลาสที่มีอยู่
  return p;
};

// kind = หยิบเล่มเดียวจากชั้น; ไม่ใส่ = ทั้งชุด
export async function openSrd(root, { room, cats, entries, rules, done, pack, kind }) {
  const make = (list, fresh) => planSrd(pack, { room, cats: list, entries: fresh, rules }, kind);
  const p = make(cats, entries);
  const total = p.add.length + p.grow.length;
  const o = overlay(root, `<h2>ใส่ข้อมูล D&amp;D 5e ${kind ? NAMES[kind] : 'ทั้งชุด'}</h2>
    <p>${kind ? (p.kinds.length > 1 ? 'เล่มนี้อ้างถึงหมวดอื่น จึงใส่หมวดที่ยังขาดให้ด้วย ' : '') : 'ของครบสำหรับเล่นเลเวล 1–15 '}ชื่อที่โลกนี้มีอยู่แล้วจะข้าม ไม่ทับของเดิม</p>
    <table class="srdt"><tr><th>หมวด</th><th>เพิ่มใหม่</th><th>มีแล้ว</th></tr>${p.kinds.map((k) => `<tr><td>${NAMES[k.kind]}</td><td>${k.add}</td><td>${k.skip}</td></tr>`).join('')}</table>
    ${p.grow.length ? `<p><b>คลาสที่มีอยู่แล้ว ${p.grow.length} คลาส</b> จะเติมเฉพาะของที่ยังขาดจนถึงเลเวล 15 (${p.grow.map((e) => esc(e.name)).join(', ')}) ค่าที่ตั้งไว้เดิมไม่ถูกแก้</p>` : ''}
    <p class="srdc">This work includes material from the System Reference Document 5.2.1 (“SRD 5.2.1”) by Wizards of the Coast LLC, available at https://www.dndbeyond.com/srd. The SRD 5.2.1 is licensed under the Creative Commons Attribution 4.0 International License, available at https://creativecommons.org/licenses/by/4.0/legalcode. สรุปและแปลเป็นไทย</p>
    <div class="srdb"><button type="button" class="go" data-run ${total ? '' : 'disabled'}>${total ? `ใส่เข้าโลก ${esc(room.name)}` : 'มีครบแล้ว'}</button><button type="button" data-close>ปิด</button></div>`, 'ใส่ข้อมูล D&D 5e');
  o.firstChild.classList.add('srdbox');
  o.querySelector('[data-run]').addEventListener('click', (ev) => busy(ev.currentTarget, async () => {
    const b = o.querySelector('[data-run]');
    // อ่านของล่าสุดก่อนเขียน กดซ้ำหลังเน็ตหลุดจะเติมเฉพาะที่ยังขาด
    let list = await api.categories(room.id);
    for (const c of make(list, []).lost) await api.addCategory({ room_id: room.id, name: NEW[c], kind: c === 'ref' ? 'other' : c, sort: list.length + 1 }).then((x) => { list = [...list, x]; });
    const now = make(list, await api.entries(room.id)), rows = [...now.add, ...now.grow];
    for (let i = 0; i < rows.length; i += 200) {
      b.textContent = `กำลังใส่ ${Math.min(i + 200, rows.length)} / ${rows.length}`;
      await api.saveEntries(rows.slice(i, i + 200));
    }
    o.remove();
    toast(`ใส่ข้อมูล D&D แล้ว ${rows.length} รายการ`);
    await done();
  }));
}
