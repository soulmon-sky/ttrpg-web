// คำเรียกหมวดตามที่ DM ตั้งชื่อในโลกนั้น (เช่น เผ่า -> ช่วงอายุ) ทุกหน้าใช้ W แทนการเขียนคำตายตัว
const BASE = { race: 'เผ่า', class: 'คลาส', prof: 'ทักษะ', skill: 'สกิล', spell: 'เวท', item: 'ไอเทม' };
export const W = { ...BASE };
// "คลาส/อาชีพ" ใช้แค่คำหน้า; ตัดอักขระ HTML ทิ้ง เพราะ W ถูกแทรกลงหน้าเว็บตรงๆ
export const setWords = (cats) => {
  for (const k of Object.keys(BASE)) W[k] = cats.find((c) => c.kind === k)?.name.split(/\/|\(/)[0].replace(/[<>&"'`]/g, '').trim() || BASE[k];
  return cats;
};
