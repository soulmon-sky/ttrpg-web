// ฟังก์ชันล้วนๆ (ไม่แตะหน้าเว็บ ไม่ต่อเน็ต) เพื่อให้ทดสอบได้ด้วย node

export const FIELD_TYPES = ['text', 'number', 'link'];

export function newKey() {
  return 'f' + Math.random().toString(36).slice(2, 8);
}

export function parseInvite(code) {
  return String(code || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);
}

export function formatInvite(code) {
  const c = parseInvite(code);
  return c.length > 4 ? c.slice(0, 4) + '-' + c.slice(4) : c;
}

// ช่องลิงก์ของหมวดนี้ที่ชี้ไปหาหมวดอื่นที่ใช้ตอนสร้างตัวละคร (เช่น คลาสย่อย -> คลาส)
export function parentLinkOf(category, pickCategoryIds) {
  return (category.field_defs || []).find(
    (f) => f.type === 'link' && pickCategoryIds.includes(f.target) && f.target !== category.id
  ) || null;
}

// รายการที่ผู้เล่นเลือกได้ในหมวดนี้ ตามสิ่งที่เลือกไว้แล้ว
export function optionsFor(category, entries, picks, pickCategories) {
  const ids = pickCategories.map((c) => c.id);
  const link = parentLinkOf(category, ids);
  const mine = entries.filter((e) => e.category_id === category.id);
  if (!link) return mine;
  const parent = picks[link.target];
  if (!parent) return [];
  return mine.filter((e) => Array.isArray(e.data?.[link.key]) && e.data[link.key].includes(parent));
}

// ล้างตัวเลือกที่ใช้ไม่ได้แล้ว (เช่น เปลี่ยนคลาสแล้ว คลาสย่อยเดิมไม่ตรง)
export function prunePicks(picks, pickCategories, entries) {
  const out = { ...picks };
  let changed = true;
  while (changed) {
    changed = false;
    for (const c of pickCategories) {
      const cur = out[c.id];
      if (!cur) continue;
      if (!optionsFor(c, entries, out, pickCategories).some((e) => e.id === cur)) {
        delete out[c.id];
        changed = true;
      }
    }
  }
  return out;
}

// หมวดที่มีตัวเลือกแต่ยังไม่ได้เลือก
export function missingPicks(picks, pickCategories, entries) {
  return pickCategories.filter(
    (c) => optionsFor(c, entries, picks, pickCategories).length > 0 && !picks[c.id]
  );
}

export function cleanName(s, max = 60) {
  return String(s || '').replace(/\s+/g, ' ').trim().slice(0, max);
}

export function normalizeFieldDefs(defs) {
  return (defs || [])
    .map((d) => ({
      key: d.key || newKey(),
      label: cleanName(d.label, 40),
      type: FIELD_TYPES.includes(d.type) ? d.type : 'text',
      ...(d.type === 'link' && d.target ? { target: d.target } : {}),
    }))
    .filter((d) => d.label && (d.type !== 'link' || d.target));
}

export function coerceFieldValue(def, raw) {
  if (def.type === 'number') {
    if (raw === '' || raw == null) return null;
    const n = Number(raw);
    return Number.isFinite(n) ? n : null;
  }
  if (def.type === 'link') return Array.isArray(raw) ? raw.filter(Boolean) : [];
  return String(raw ?? '').trim().slice(0, 500);
}

// ตัดรูปเป็นสี่เหลี่ยมจัตุรัสกลางภาพ
export function coverRect(w, h) {
  const s = Math.min(w, h);
  return { sx: Math.floor((w - s) / 2), sy: Math.floor((h - s) / 2), s };
}

// ---- กฎของโลก ----
export const numberList = (s) => String(s).split(/[\s,]+/).filter(Boolean).map(Number).filter(Number.isFinite);

const STEPS = [['เผ่า', 'เลือกจากรายการเผ่า'], ['คลาส/อาชีพ', 'เลือกจากรายการคลาส'], ['พื้นหลัง', 'เลือกจากรายการ (ซ่อนได้)'], ['ค่าพลัง', 'แจกแต้มตามกฎของโลก'], ['ทักษะ', 'ได้อัตโนมัติ + เลือกเพิ่ม'], ['สกิล / เวท', 'เลือกตามจำนวนช่อง'], ['สรุป', 'แล้วไปเขียนประวัติ']];
// แถวในตารางค่าพลัง ↔ ที่เก็บในกฎของโลก (โลกที่ยังไม่ตั้ง เติม 6 ค่าแบบชีตเดิมให้)
export const loadStats = (r) => (r.stats.length ? r.stats : ['STR', 'DEX', 'CON', 'INT', 'WIS', 'CHA'])
  .map((name) => ({ name, start: r.statStart[name] ?? 8, max: r.statMax[name] ?? 20 }));
export const saveStats = (rows) => {
  const named = rows.filter((s) => s.name);
  const pick = (k) => Object.fromEntries(named.map((s) => [s.name, s[k]]));
  return { stats: [...new Set(named.map((s) => s.name))], statStart: pick('start'), statMax: pick('max') };
};
export const speedText = (rules, v) => `เดิน ${v} ${rules.speedUnit}`;
export const parseRules = (r = {}) => ({
  stats: [], statStart: {}, statMax: {}, points: 24, hpBase: '', speedUnit: 'ฟุต', skillSlots: 2, itemSlots: 4, levels: [],
  steps: STEPS.map(([title, kind]) => ({ title, kind })), ...structuredClone(r || {}),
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
