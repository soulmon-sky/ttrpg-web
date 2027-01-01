// ฟังก์ชันล้วนๆ (ไม่แตะหน้าเว็บ ไม่ต่อเน็ต) เพื่อให้ทดสอบได้ด้วย node
import { W } from './words.js';

function parseInvite(code) {
  return String(code || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);
}

export function formatInvite(code) {
  const c = parseInvite(code);
  return c.length > 4 ? c.slice(0, 4) + '-' + c.slice(4) : c;
}

// ---- กฎของโลก ----
const STEPS = () => [[W.race, `เลือกจากรายการ${W.race}`], [W.class, `เลือกจากรายการ${W.class}`], ['พื้นหลัง', 'เลือกจากรายการ (ซ่อนได้)'], ['ค่าพลัง', 'แจกแต้มตามกฎของโลก'], [W.prof, 'ได้อัตโนมัติ + เลือกเพิ่ม'], [`${W.skill} / ${W.spell}`, 'เลือกตามจำนวนช่อง'], ['สรุป', 'แล้วไปเขียนประวัติ']];
// แถวในตารางค่าพลัง ↔ ที่เก็บในกฎของโลก (โลกที่ยังไม่ตั้ง เติม 6 ค่าแบบชีตเดิมให้)
export const loadStats = (r) => (r.stats.length ? r.stats : ['STR', 'DEX', 'CON', 'INT', 'WIS', 'CHA'])
  .map((name) => ({ name, start: r.statStart[name] ?? 8, max: r.statMax[name] ?? 20 }));
export const saveStats = (rows) => {
  const named = rows.filter((s) => s.name);
  const pick = (k) => Object.fromEntries(named.map((s) => [s.name, s[k]]));
  return { stats: [...new Set(named.map((s) => s.name))], statStart: pick('start'), statMax: pick('max') };
};
export const speedText = (rules, v) => `เดิน ${v} ${rules.speedUnit}`;
// ปาร์ตี้ของผู้เล่น: rules.parties [{id,name}] + rules.seats {id ผู้เล่น: id ปาร์ตี้}
export const partyOf = (rules, uid) => (rules?.parties || []).find((p) => p.id === rules.seats?.[uid]);
// หมวดนี้มี "ข้อมูลพิเศษ" (รายการย่อยใต้รายการหลัก) ไหม: เผ่า/คลาสเปิดไว้ก่อน หมวดอื่น DM เปิดเอง
export const hasSubs = (rules, c) => rules.subCats?.[c.id] ?? ['race', 'class'].includes(c.kind);
// หมวดที่ DM สร้างเอง (kind other): ติ๊กได้ว่ารายการในหมวดมีส่วนไหนให้กรอก และผู้เล่นเลือกได้กี่อัน (field_defs {parts, pick} + is_character_pick)
export const PARTS = () => ({ base: ['ค่าพลังและความเร็ว', `โบนัสค่าพลัง ความเร็ว ช่อง${W.prof} ${W.skill} และ${W.spell}เพิ่ม`], traits: ['ข้อความผล', 'ข้อดี ข้อเสีย บวกเลือด AC หรือค่าอื่นได้'], profs: [`${W.prof}ที่ได้เลย`, `ได้${W.prof}ทันทีเมื่อเลือก`],
  money: ['เงินเริ่มต้น', 'ได้ตอนสร้างตัวละครใหม่'], gear: ['ของฟรีเมื่อเริ่ม', 'ได้ตอนสร้างตัวละครใหม่'], about: ['คำอธิบายและรูป', ''], own: ['ช่องที่ DM เพิ่มเอง', ''], cond: ['เงื่อนไข', `เลเวลขั้นต่ำ หรือเฉพาะ${W.race} ${W.class}`] });
export const catSet = (c) => ({ parts: Array.isArray(c?.field_defs?.parts) ? c.field_defs.parts : ['about', 'own', 'cond'], pick: c?.kind === 'other' && c.is_character_pick ? Math.min(20, Math.max(1, Number(c.field_defs?.pick) || 1)) : 0 });
export const plain = (t) => String(t || '').replace(/[<>&"'`]/g, '').trim(); // ชื่อหมวดที่แทรกลงหน้าเว็บตรงๆ
// โบนัสค่าพลังกี่ช่องก็ได้: bonusStat/bonus, bonusStat2/bonus2, bonusStat3/bonus3, … คืนค่า [[ค่าพลัง, โบนัส]]
const BONUS = /^bonus(Stat)?\d*$/;
export const bonuses = (data) => Object.keys(data || {}).filter((k) => /^bonusStat\d*$/.test(k)).sort((a, b) => (a.slice(9) || 1) - (b.slice(9) || 1)).map((k) => [data[k], data[k.replace('Stat', '')]]).filter(([s, n]) => s && n);
const KEYS = { base: ['speed', 'profSlots', 'skillSlots', 'spellSlots'], traits: ['traits'], profs: ['profs'], cond: ['condLevel', 'condClass', 'condRace'] };
// ส่วนที่ DM เอาติ๊กออกแล้ว ค่าที่เคยกรอกไว้ไม่มีผล (แต่ไม่ลบทิ้ง ติ๊กกลับมาก็ใช้ต่อได้)
export const onlyParts = (e, parts) => ({ ...e, data: Object.fromEntries(Object.entries(e.data || {}).filter(([k]) => !Object.entries(KEYS).some(([part, keys]) => (keys.includes(k) || (part === 'base' && BONUS.test(k))) && !parts.includes(part)))) });
export const parseRules = (r = {}) => ({
  stats: [], statStart: {}, statMax: {}, points: 24, hpBase: '', speedUnit: 'ฟุต', skillSlots: 2, itemSlots: 4, profBonus: '', profUp: false, subLevel: 3, levels: [],
  steps: STEPS().map(([title, kind]) => ({ title, kind })), ...structuredClone(r || {}),
});

// เงินเก็บเป็นทองแดง: 1 ทอง = 10 เงิน = 100 ทองแดง (ต้องคิดตรงกับ shop_money ในฐานข้อมูล)
const digits = (v) => +String(v ?? '').replace(/\D/g, '') || 0;
export const copper = (d, k) => digits(d?.[k + 'g']) * 100 + digits(d?.[k + 's']) * 10 + digits(d?.[k + 'c']);
export function coins(n) {
  const a = Math.abs(n);
  const t = [[Math.floor(a / 100), 'ทอง'], [Math.floor(a / 10) % 10, 'เงิน'], [a % 10, 'ทองแดง']].filter((x) => x[0]).map((x) => x.join(' ')).join(' ');
  return t ? (n < 0 ? '−' : '') + t : '0 ทอง';
}
// ใครใช้/ซื้อได้ (ตรงกับ shop_allowed)
export const mayBuy = (d, p) => (d?.who === 'race' ? (d.whoList || []).some((x) => x === p.race || x === p.sub)
  : d?.who === 'class' ? (d.whoList || []).includes(p.cls)
    : d?.who === 'level' ? (+p.level || 1) >= digits(d.whoLevel) : true);

// เลเวลทั้งปาร์ตี้ (by = 1 หรือ -1): ไม่รวม NPC และคนที่สุดช่วง 1-20 แล้ว
export const levelSteps = (chars, by) => chars.filter((c) => !c.is_npc)
  .map((c) => ({ c, from: +c.picks?.level || 1 })).map((x) => ({ ...x, level: x.from + by })).filter((x) => x.level >= 1 && x.level <= 20);
