// หนังสือบนชั้นแนะนำ: แต่ละเล่มมีที่คั่นหลายส่วน ส่วนหนึ่ง = [หมวด, เงื่อนไข]
const first = (e) => e.description.split('\n')[0];
const cr = (m) => { const v = m.data.rows.find((r) => r.k === 'CR')?.v; return v?.includes('/') ? 0.25 : Number(v); };
const th = (n) => n.replace(/ \([A-Za-z' ]+\)$/, '');
const type = (t) => (m) => m.data.sub.endsWith(t);
const WORN = /^(เกราะ|ถือแล้ว AC)/, ARMS = /^(อาวุธ|กระสุนของ|ปาแทนการตี)/, KIT = /^(เครื่องมือ|เครื่องดนตรี|ชุดเกม)/, MAGIC = /^ของวิเศษ/;
const rare = (re) => (e) => MAGIC.test(first(e)) && re.test(first(e).split(' · ')[1]);
const all = () => true, a5e = (e) => e.data.pack === 'a5e';
const PICKS = [['ภูมิหลัง', 'bg', all], ['Feat เริ่มต้น', 'origin', all], ['Fighting Style', 'style', all], ['Feat ทั่วไป', 'feat', all], ['Epic Boon', 'boon', all]];

export function books(pack) {
  const level = (n) => (e) => (Number(e.data.fields.find((f) => f.label === 'เลเวลเวท').value) || 0) === n;
  return {
    all: { name: 'D&D 5e ทั้งชุด', c: 'red', desc: 'ของครบสำหรับเล่นเลเวล 1–20', parts: [['เผ่า', 'race', all], ['คลาส', 'class', (e) => !a5e(e)], ['คลาสย่อยเสริม', 'class', a5e], ['ทักษะ', 'prof', all], ...PICKS, ['เวท', 'spell', all], ['สกิล (เวทเล็ก)', 'skill', all], ['ไอเทม', 'item', all], ['มอนสเตอร์', 'mons', all]] },
    race: { name: 'เผ่า', c: 'green', desc: 'เผ่าหลัก 9 เผ่า พร้อมเผ่าย่อย', parts: pack.race.filter((e) => !e.data.parent).map((r) => [th(r.name), 'race', (e) => e.name === r.name || e.data.parent === r.name]) },
    class: { name: 'คลาส', c: 'navy', desc: 'พร้อมคลาสย่อย ความสามารถและช่องเวทถึงเลเวล 20', parts: pack.class.filter((e) => !e.data.parent).map((k) => [th(k.name), 'class', (e) => e.name === k.name || (e.data.parent === k.name && !a5e(e))]) },
    sub: { name: 'คลาสย่อยเสริม', c: 'brown', desc: 'จากชุดกติกา A5E ของ EN Publishing ไม่ใช่ของ D&D แต่เล่นด้วยกันได้ เริ่มแบบซ่อนจากผู้เล่น', parts: pack.class.filter((e) => !e.data.parent).map((k) => [`สาย${th(k.name)}`, 'class', (e) => a5e(e) && e.data.parent === k.name]) },
    spell: { name: 'เวท', c: 'purple', desc: 'กดดูรายละเอียดในห้องได้ว่ากี่ช่อง ใช้ยังไง', parts: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => [n ? `เวทระดับ ${n}` : 'เวทเล็ก (0)', 'spell', level(n)]) },
    basic: { name: 'พื้นฐานตัวละคร', c: 'brown', desc: 'ทักษะ สกิล ภูมิหลัง และ Feat', parts: [['ทักษะ', 'prof', all], ['สกิล (เวทเล็ก)', 'skill', all], ...PICKS] },
    item: { name: 'ไอเทมและของวิเศษ', c: 'black', desc: 'ใส่แล้วไปโผล่ในหมวดไอเทมและร้านค้า', parts: [['อาวุธ', 'item', (e) => ARMS.test(first(e))], ['เกราะและโล่', 'item', (e) => WORN.test(first(e))], ['เครื่องมือช่าง', 'item', (e) => KIT.test(first(e))], ['ของใช้เดินทาง', 'item', (e) => ![ARMS, WORN, KIT, MAGIC].some((r) => r.test(first(e)))],
      ...[['ไม่ธรรมดา', /^(Common|Uncommon)/], ['หายาก', /^Rare/], ['หายากมาก', /^Very/], ['ตำนาน', /^(Legendary|Artifact)/], ['หลายระดับ', /^ความหายาก/]].map(([t, k]) => [`วิเศษ · ${t}`, 'item', rare(k)])] },
    mons: { name: 'มอนสเตอร์และสัตว์', c: 'green', desc: 'ไปอยู่ในสารานุกรม เริ่มแบบซ่อนจากผู้เล่น', parts: [['สัตว์เล็ก (CR 0)', 'mons', (m) => type('สัตว์')(m) && !cr(m)], ['สัตว์ป่า (CR ¼–1)', 'mons', (m) => type('สัตว์')(m) && cr(m) > 0 && cr(m) <= 1], ['สัตว์ใหญ่ (CR 2+)', 'mons', (m) => type('สัตว์')(m) && cr(m) > 1], ['ผีดิบ', 'mons', type('ผีดิบ')], ['พืชมีชีวิต', 'mons', type('พืช')]] },
  };
}
// แต่ละชั้น: เล่มที่หันปก แล้วตามด้วยสันของแต่ละส่วน (กดสันไหน ที่คั่นส่วนนั้นถูกคั่นไว้ให้ก่อน) ตัวสุดท้าย = เล่มที่วางเป็นสันเดียว
export const TIERS = [['เผ่าและคลาส', 'all', ['race', 'class'], 'sub'], ['เวทและพื้นฐาน', 'spell', ['spell', 'basic']], ['ไอเทมและมอนสเตอร์', 'item', ['item', 'mons']]];
