// ระบบสุ่มสร้างตัวละคร (ฟังก์ชันล้วน ทดสอบด้วย node ได้)
// DM ตั้งที่ rules.draw { card, die, lock, again, how:{หมวด หรือ 'm:'+id หมวดที่ DM สร้างเอง:'card'|'die'}, caps:{id ข้อมูล:{ค่าพลัง:สูงสุด}} }
// ผลที่สุ่มได้เก็บในตาราง draws ผ่านฟังก์ชัน draw_roll ในฐานข้อมูล รีเฟรชแล้วสุ่มใหม่ฟรีไม่ได้
export const KINDS = { race: 'เผ่า', class: 'คลาส', stats: 'ค่าพลัง', prof: 'ทักษะ', skill: 'สกิล', spell: 'เวท' };
export const PICK = { race: 'race', sub: 'sub', class: 'cls', prof: 'profs', skill: 'skills', spell: 'spells' }; // หมวด -> ช่องใน picks
export const drawRules = (rules) => { const d = rules?.draw || {}; return { ...d, card: !!d.card, die: !!d.die, lock: !!d.lock, again: Math.max(0, Math.min(99, Number(d.again ?? 3) || 0)), how: d.how || {}, caps: d.caps || {} }; };
export const modeOf = (rules, k) => { const d = drawRules(rules), m = d.how[k === 'sub' ? 'race' : k]; return (m === 'card' || m === 'die') && d[m] ? m : ''; };
// ค่าพลังนี้อัปได้ถึงเท่าไร จากของที่เลือกไว้ (ล็อกซ้อนกัน ใช้อันที่ต่ำกว่า)
export function capFor(rules, chosen, stat) {
  const d = drawRules(rules);
  return !d.lock ? null : chosen.filter(Boolean).map((e) => ({ n: Number(d.caps[e.id]?.[stat]) || 0, by: e.name })).filter((c) => c.n > 0).sort((a, b) => a.n - b.n)[0] || null;
}

// สุ่มแบบมีเมล็ด: เมล็ดเดิมได้ลำดับเดิม
export function rng(seed) {
  let h = 2166136261;
  for (const c of String(seed)) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return () => { h = (h + 0x6d2b79f5) | 0; let t = Math.imul(h ^ (h >>> 15), 1 | h); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
export function shuffle(list, rand = Math.random) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
// d20: จำนวนชื่อต้องหาร 20 ลงตัว ทุกชื่อจะได้โอกาสเท่ากัน
export const dieRows = (ids, seed) => shuffle(ids, rng(seed)).slice(0, [10, 5, 4, 2, 1].find((n) => n <= ids.length) || 0);
export const numbers = (i, rows) => { const per = 20 / rows; return [i * per + 1, (i + 1) * per]; };

// ค่าพลังแบบสุ่ม: แจกแต้มทีละ 1 ตามเมล็ด ไม่เกินเพดาน
export const spreadIds = (seed, n = 10) => { const s = Math.floor(rng(seed)() * 4294967296).toString(36); return Array.from({ length: n }, (_, i) => `s${s}x${i}`); };
export function spread(id, stats, points) {
  const rand = rng(id), out = Object.fromEntries(stats.map((s) => [s.name, s.start]));
  for (let left = points; left > 0; left--) {
    const can = stats.filter((s) => out[s.name] < s.max);
    if (!can.length) break;
    out[can[Math.floor(rand() * can.length)].name]++;
  }
  return out;
}

// ต้องคิดตรงกับ draw_roll ในฐานข้อมูล (ใช้กับตัวอย่างของ DM ที่ไม่บันทึก)
export function rollLocal(row, k, pool, n, m, again) {
  const had = row.got[k] || [], have = had.filter((x) => pool.includes(x));
  let { used } = row, take = m;
  if (have.length < n) take = Math.min(m, n - have.length);
  else { if (used >= again) throw new Error('ใช้สิทธิ์สุ่มใหม่หมดแล้ว'); used++; }
  const fresh = shuffle(pool.filter((x) => !have.includes(x))).slice(0, take);
  if (!fresh.length) throw new Error('ไม่มีอันใหม่ให้สุ่มแล้ว');
  return { used, got: { ...row.got, [k]: [...had, ...fresh] }, fresh };
}
