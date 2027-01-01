// ตัวละครตัวอย่างของ DM ในมุมมองผู้เล่น: ทำงานเหมือนเก็บลงฐานข้อมูล แต่จำไว้ในเครื่องจนกว่าจะรีเฟรชหน้า
import { build, prune } from './char.js';
import { drawRules, rollLocal } from './draw.js';

const kept = new Map(), drawn = new Map();
export const demoOf = (roomId) => kept.get(roomId);
// ของเริ่มต้นที่เลือกเข้ากระเป๋า (ของจริงฐานข้อมูลทำให้)
const pack = (c, entries) => { if (c.picks?.start?.length) Object.assign(c.picks, { money: c.picks.money || 0, bag: c.picks.start.map((id) => ({ id, name: entries.find((e) => e.id === id)?.name || '' })) }); };
export const demoStore = (roomId, rules, entries = []) => ({
  myDraws: async () => drawn.get(roomId) || { used: 0, got: {} },
  roll: async (_, k, pool, n, m) => { const r = rollLocal(drawn.get(roomId) || { used: 0, got: {} }, k, pool, n, m, drawRules(rules).again); drawn.set(roomId, r); return r; },
  addCharacter: async (row) => { kept.set(roomId, { ...structuredClone(row), id: 'demo' }); pack(kept.get(roomId), entries); return kept.get(roomId); },
  updateCharacter: async (_, patch) => { kept.set(roomId, { ...kept.get(roomId), ...structuredClone(patch) }); },
  patchPicks: async (_, patch) => { const c = kept.get(roomId); c.picks = { ...c.picks, ...structuredClone(patch) }; pack(c, entries); return structuredClone(c.picks); },
  drop: () => { kept.delete(roomId); drawn.delete(roomId); },
});

// เลือกให้ครบทุกช่องเอง DM จะได้เห็นสมุดที่สร้างเสร็จแล้วทันที
export function sample(data) {
  const any = (l) => l[Math.floor(Math.random() * l.length)];
  let p = { level: 1 }, b = build(p, data);
  p.race = any(b.races)?.id; b = build(p, data);
  p.sub = any(b.subs)?.id; p.cls = any(b.classes)?.id; b = build(p, data);
  p.branch = b.branches.length ? [any(b.branches).id] : [];
  p.special = b.specialOptions.slice(0, b.specialCount).map((e) => e.id); b = build(p, data);
  if (b.groups.length) { p.more = Object.fromEntries(b.groups.map((g) => [g.id, [...g.options].sort(() => Math.random() - 0.5).slice(0, g.count).map((e) => e.id)])); p = prune(p, data); b = build(p, data); }
  p.stats = Object.fromEntries(b.stats.map((s) => [s.name, s.base]));
  for (let left = b.left, tries = 0; left > 0 && tries < 999; tries++) { const s = any(b.stats); if (s && p.stats[s.name] < s.max) { p.stats[s.name]++; left--; } }
  for (const [k, list, n] of [['profs', b.profOptions, b.profCount], ['skills', b.skillOptions, b.skillCount], ['spells', b.spellOptions, b.spellCount]]) {
    p[k] = [];
    for (const e of [...list].sort(() => Math.random() - 0.5)) { if (p[k].length === n) break; const next = prune({ ...p, [k]: [...p[k], e.id] }, data); if (next[k].length > p[k].length) p[k] = next[k]; }
  }
  p.start = build(p, data).kits.flatMap((g) => [...g.options].sort(() => Math.random() - 0.5).slice(0, g.count).map((e) => e.id));
  return p;
}
