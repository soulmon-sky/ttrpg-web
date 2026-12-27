// ระบบประวัติตัวละคร (ฟังก์ชันล้วน ทดสอบด้วย node ได้): หัวข้อที่ DM ตั้งให้บวก/ลบค่า + คำถามแนะนำ เปิดปิดแยกกัน
// เก็บที่ rules.past { on, guide, topics:[{id,name,need,opts:[{id,name,desc,to,val}]}], ask:[{id,text,need}] } และ picks.past { picks:{หัวข้อ:ตัวเลือก}, said:{คำถาม:คำตอบ} }
const list = (v) => (Array.isArray(v) ? v.filter((x) => x && typeof x === 'object') : []);
export const pastRules = (rules) => {
  const p = rules?.past || {};
  return { on: !!p.on, guide: !!p.guide, topics: list(p.topics).map((t) => ({ ...t, opts: list(t.opts) })), ask: list(p.ask) };
};
// เฉพาะที่ผู้เล่นเห็น: หัวข้อที่มีตัวเลือก และคำถามที่ไม่ว่าง
export const pastShown = (rules) => {
  const p = pastRules(rules);
  return { topics: p.on ? p.topics.filter((t) => t.opts.some((o) => o.name?.trim())) : [], ask: p.guide ? p.ask.filter((q) => q.text?.trim()) : [] };
};
export const pastChosen = (rules, picks) => pastShown(rules).topics.map((t) => ({ topic: t, opt: t.opts.find((o) => o.id === picks?.past?.picks?.[t.id]) })).filter((x) => x.opt);
export const pastBonus = (rules, picks, to) => pastChosen(rules, picks).reduce((n, { opt }) => n + (opt.to === to ? Number(opt.val) || 0 : 0), 0);
export const pastLack = (rules, picks) => {
  const s = pastShown(rules), m = picks?.past || {};
  return [...s.topics.filter((t) => t.need && !t.opts.some((o) => o.id === m.picks?.[t.id])).map((t) => t.name), ...s.ask.filter((q) => q.need && !m.said?.[q.id]?.trim()).map((q) => q.text)];
};
