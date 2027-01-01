// กฎสร้างตัวละคร (ฟังก์ชันล้วน ทดสอบด้วย node ได้)
import { W } from './words.js';
import { bonuses, catSet, loadStats, mayBuy, onlyParts, partyOf, plain } from './logic.js';
import { pastBonus, pastLack } from './past.js';
import { capFor } from './draw.js';

const num = (v) => Number(v) || 0;
// ผลของข้อความเผ่าที่ DM ตั้ง (ต่อท้ายด้วยตัวเลข)
export const FX = { hp: 'เลือด', hplv: 'เลือดต่อเลเวล', ac: 'AC', points: 'แต้มค่าพลัง', get prof() { return `ช่อง${W.prof}`; }, get skill() { return `ช่อง${W.skill}`; }, get spell() { return `ช่อง${W.spell}`; }, get cantrip() { return `${W.spell}เล็ก`; } };
export const fxText = (t) => (t.fx && num(t.n) ? `${num(t.n) > 0 ? '+' : ''}${num(t.n)} ${FX[t.fx] || t.fx}` : '');
export const field = (e, label) => e?.data?.fields?.find((f) => f.label?.includes(label))?.value || '';
export const spellLevel = (e) => num(field(e, 'เลเวลเวท'));
// DM ดูมุมมองผู้เล่น: กรองแบบเดียวกับสิทธิ์ในฐานข้อมูล (ซ่อน หรือเห็นเฉพาะคนเสนอ = ไม่เห็น)
// หมวดที่ DM พับที่คั่นไว้ (rules.hideCats): ผู้เล่นไม่เห็นให้เลือก แต่ของที่ตัวละครเลือกไปแล้วยังอยู่ในสมุด
// uid = ผู้เล่นคนไหน: ของที่ DM ให้เฉพาะปาร์ตี้ เห็นแค่คนในปาร์ตี้นั้น
export const openTo = (list, rules, picks, uid) => {
  const off = new Set(rules.hideCats || []), mine = JSON.stringify(picks || {}), party = partyOf(rules, uid)?.id;
  return list.filter((e) => (!off.has(e.category_id) && (!uid || !e.data?.parties?.length || e.data.parties.includes(party))) || mine.includes(e.id));
};
export const playerSees = (list) => list.filter((e) => e.visible && !e.data?.onlyUser);
// ชื่อ "อังกฤษ (ไทย)" ขึ้นบรรทัดใหม่ก่อนวงเล็บ (ใส่ชื่อที่ escape แล้ว)
export const twoLine = (html) => html.replace(/\s*\((?=[^()]*\)$)/, (m, i) => (i ? '<br>(' : m));
// ปุ่มแยกเวท: ใช้ช่องเวท (ระดับ 1+) กับเวทเล็กที่ไม่ใช้
export const bySlot = (items, use) => (use ? items.filter((e) => (spellLevel(e) > 0) === (use === 'yes')) : items);

// ของที่เลือกไว้: หมวดปกติอยู่ที่ picks[kind] หมวดที่ DM สร้างเองใช้ kind = 'm:' + id หมวด เก็บที่ picks.more
export const chosen = (p, kind) => (kind.startsWith('m:') ? p?.more?.[kind.slice(2)] : p?.[kind]) || [];

// ไอเทมที่มีช่อง ชุด = "ชื่อชุด-เลือก 2": ผู้เล่นเลือกเป็นของเริ่มต้นได้ (ตรงกับ start_set ในฐานข้อมูล)
export const kitOf = (e) => {
  const m = String(e.data?.fields?.find((f) => f.label?.trim() === 'ชุด')?.value || '').trim().match(/^(.+?)\s*-\s*เลือก\s*(\d{1,2})$/);
  return m && { name: m[1], n: +m[2] };
};

export function usable(e, { raceIds, classIds, level }) {
  const d = e.data || {};
  const races = [d.condRace, ...(d.condRaces || [])].filter(Boolean);
  const classes = [d.condClass, ...(d.condClasses || [])].filter(Boolean);
  return num(d.minLevel) <= level && num(d.condLevel) <= level
    && (!races.length || races.some((x) => raceIds.includes(x)))
    && (!classes.length || classes.some((x) => classIds.includes(x)));
}

// fresh = กำลังสร้างใหม่: เพดานค่าพลังของ DM มีผลเฉพาะตอนนี้
export function build(p, { cats, entries, rules, fresh }) {
  const level = num(p.level) || 1;
  const of = (kind) => entries.filter((e) => cats.find((c) => c.id === e.category_id)?.kind === kind);
  const by = (id) => entries.find((e) => e.id === id);
  const race = by(p.race), sub = by(p.sub), cls = by(p.cls);
  const races = of('race').filter((e) => !e.data?.parent);
  const subs = race ? of('race').filter((e) => e.data?.parent === race.id) : [];
  const raceIds = [p.race, p.sub].filter(Boolean);
  const classes = of('class').filter((e) => !e.data?.special && !e.data?.parent);
  // คลาสย่อย: เลือกได้หนึ่งอันเมื่อถึงเลเวลที่ DM ตั้ง
  const kin = cls ? of('class').filter((e) => e.data?.parent === cls.id) : [];
  const branches = level >= num(rules.subLevel) ? kin : [], branch = branches.find((e) => p.branch?.includes(e.id));
  const specialOptions = of('class').filter((e) => e.data?.special && (race?.data?.special || []).includes(e.id));
  const specialCount = Math.min(specialOptions.length, specialOptions.length ? num(race?.data?.specialPick) || 1 : 0);
  const special = (p.special || []).map(by).filter(Boolean);
  const classIds = [p.cls, branch?.id, ...(p.special || [])].filter(Boolean);
  const who = { raceIds, classIds, level };
  const groups = cats.filter((c) => catSet(c).pick).map((c) => {
    const { parts, pick } = catSet(c), all = entries.filter((e) => e.category_id === c.id).map((e) => onlyParts(e, parts)), ids = p.more?.[c.id] || [];
    const options = all.filter((e) => usable(e, who) && (!e.data.parent || ids.includes(e.data.parent)));
    return { id: c.id, kind: `m:${c.id}`, name: plain(c.name), options, count: Math.min(pick, options.length), got: ids.map((x) => all.find((e) => e.id === x)).filter(Boolean) };
  });
  const mores = groups.flatMap((g) => g.got);
  const sources = [race, sub, cls, branch, ...special, ...mores].filter(Boolean);
  const sum = (key) => sources.reduce((n, e) => n + num(e.data?.[key]), 0);
  const ups = (rules.levels || []).filter((l) => num(l.level) > 1 && num(l.level) <= level);
  const upSum = (key) => ups.reduce((n, l) => n + num(l[key]), 0);

  const traitList = [race, sub].flatMap((e) => e?.data?.traits || []);
  const lvAdds = [...(rules.levels || []), ...[race, sub, cls, branch, ...special].flatMap((e) => e?.data?.ups || [])]
    .filter((r) => num(r.level) <= level).flatMap((r) => r.adds || []);
  const moreTraits = mores.flatMap((e) => e.data.traits || []);
  const extras = [...traitList, ...moreTraits, ...lvAdds];
  const fx = (key) => extras.reduce((n, t) => n + (t.fx === key ? num(t.n) : 0), 0);
  const stats = loadStats(rules).map((s) => {
    const cap = fresh ? capFor(rules, sources, s.name) : null, max = cap ? Math.max(s.start, Math.min(s.max, cap.n)) : s.max;
    const base = cap ? Math.min(max, p.stats?.[s.name] ?? s.start) : p.stats?.[s.name] ?? s.start;
    const own = (list) => list.filter(Boolean).reduce((n, e) => n + bonuses(e.data).reduce((m, [k, v]) => m + (k === s.name ? num(v) : 0), 0), 0);
    const fxOf = (list) => list.reduce((n, t) => n + (t.fx === s.name ? num(t.n) : 0), 0);
    // บอกที่มาของโบนัส จะได้รู้ว่าบวก/ลบมาจากไหน
    const from = [[W.race, own([race, sub]) + fxOf(traitList)], [W.class, own([cls, branch, ...special])], ...groups.map((g) => [g.name.slice(0, 12), own(g.got) + fxOf(g.got.flatMap((e) => e.data.traits || []))]), ['เลเวล', fxOf(lvAdds)], ['ประวัติ', pastBonus(rules, p, s.name)]].filter(([, n]) => n);
    const bonus = from.reduce((n, [, v]) => n + v, 0);
    return { ...s, max, cap, base, bonus, from, total: base + bonus, mod: Math.floor((base + bonus - 10) / 2) };
  });
  const points = num(rules.points) + upSum('stat') + fx('points');
  const left = points - stats.reduce((n, s) => n + s.base - s.start, 0);
  // เลือดบวก CON และ AC บวก DEX เสมอ คลาส/เผ่าเพิ่มพิเศษได้ตามที่ DM ตั้ง
  const modOf = (n) => stats.find((s) => s.name === n)?.mod || 0;
  const acPlus = cls?.data?.acPlus === 'DEX' ? 0 : modOf(cls?.data?.acPlus);
  const ac = (num(cls?.data?.ac) || 10) + modOf('DEX') + acPlus + fx('ac') + pastBonus(rules, p, 'ac');
  const die = num(cls?.data?.die) || 8;
  const hpBase = num(rules.hpBase) || die;
  // เลเวล 1 ได้ค่าตั้งต้นเต็ม เลเวลถัดไปได้ค่าเฉลี่ยของเต๋า บวก CON ทุกเลเวล
  const mod = modOf('CON');
  // โลกที่ไม่มีคลาส: ไม่มีเต๋าเลือด ใช้เลือดตั้งต้นของโลก + CON (เพิ่มตามเลเวลได้จากตารางเลเวลของ DM)
  const grown = cls ? Math.max(level, hpBase + mod + (level - 1) * (die / 2 + 1 + mod))
    : !classes.length && num(rules.hpBase) ? Math.max(1, hpBase + mod) : 0;
  const hp = grown && grown + fx('hp') + fx('hplv') * level + pastBonus(rules, p, 'hp');

  // รายการย่อย (data.parent): เลือกได้เมื่อมีรายการหลักของมันแล้ว
  const open = (key, more = []) => (e) => !e.data?.parent || (p[key] || []).includes(e.data.parent) || more.some((x) => x.id === e.data.parent);
  const profAll = of('prof');
  const autoProfs = [...new Set(sources.flatMap((e) => e.data?.profs || []))].map(by).filter(Boolean);
  const from = cls?.data?.chooseFrom || [];
  const profAny = profAll.filter((e) => usable(e, who) && open('profs', autoProfs)(e) && !autoProfs.includes(e));
  const profOwn = profAny.filter((e) => !from.length || from.includes(e.id));
  // ช่องที่ได้นอกเหนือจากคลาส (เผ่า คลาสย่อย หมวดที่ DM สร้าง เลเวล) เลือกนอกรายการของคลาสได้
  const profExtra = Math.max(0, sum('profSlots') + fx('prof'));
  const profOptions = profExtra ? profAny : profOwn;
  const profCount = Math.min(Math.min(num(cls?.data?.choose), profOwn.length) + profExtra, profOptions.length);

  // สกิล: จำนวนตาม "สกินที่เลือกได้" ของคลาส (จากชีต) ถ้าคลาสไม่ได้ตั้งใช้ค่าของโลก
  const own = field(cls, 'ที่เลือกได้');
  const extra = [race, sub].reduce((n, e) => n + num(field(e, 'เวทเล็กเพิ่ม')), 0);
  const extraFrom = [race, sub].map((e) => field(e, 'เลือกจากคลาส')).filter(Boolean)
    .map((name) => of('class').find((c) => c.name === name)?.id).filter(Boolean);
  const skillWide = of('skill').filter(open('skills')).filter((e) => usable(e, { ...who, classIds: [...classIds, ...extraFrom] }));
  const skillOwn = skillWide.filter((e) => usable(e, who));
  const skillCount = Math.min(skillWide.length,
    (own !== '' ? num(own) : num(rules.skillSlots) + num(cls?.data?.skillSlots)) + num(race?.data?.skillSlots) + num(sub?.data?.skillSlots) + num(branch?.data?.skillSlots) + mores.reduce((n, e) => n + num(e.data.skillSlots), 0) + upSum('skill') + extra + fx('skill'));

  const rows = ((cls?.data?.slots?.length ? cls : branch)?.data?.slots || []).filter((r) => num(r.level) <= level).sort((a, b) => num(a.level) - num(b.level));
  const casts = (rows.at(-1)?.use || []).map((v, i) => ({ tier: i + 1, count: num(v) })).filter((c) => c.count > 0);
  const maxTier = casts.at(-1)?.tier || 0;
  const bonusSpells = sum('spellSlots') + upSum('spell') + fx('spell');
  // เวทเล็กจากข้อความเผ่า: เลือกข้ามคลาสได้ตามคลาสที่ DM กำหนด
  const cantrips = extras.filter((t) => t.fx === 'cantrip' && num(t.n) > 0);
  const spellExtra = cantrips.reduce((n, t) => n + num(t.n), 0);
  const fromIds = cantrips.map((t) => t.from).filter(Boolean);
  const spellOwn = of('spell').filter(open('spells')).filter((e) => usable(e, who) && spellLevel(e) <= Math.max(maxTier, bonusSpells ? 1 : 0));
  const spellOptions = of('spell').filter(open('spells')).filter((e) => spellOwn.includes(e)
    || (spellExtra && spellLevel(e) === 0 && usable(e, { ...who, classIds: [...classIds, ...fromIds] })))
    .sort((a, b) => spellLevel(a) - spellLevel(b));
  const spellCount = Math.min(spellOptions.length, rows.reduce((n, r) => n + num(r.pick), 0) + bonusSpells + spellExtra);

  const kits = [];
  for (const e of of('item')) {
    const k = kitOf(e);
    if (!k || !usable(e, who) || !mayBuy(e.data, p)) continue;
    let g = kits.find((x) => x.name === k.name);
    if (!g) kits.push(g = { name: k.name, n: 0, options: [] });
    g.n = Math.max(g.n, k.n); g.options.push(e);
  }
  for (const g of kits) { g.count = Math.min(g.n, g.options.length); g.got = (p.start || []).filter((x) => g.options.some((e) => e.id === x)); }

  // คลาสที่เขียนความสามารถของคลาสย่อยปนไว้: บอกเฉพาะของคลาสย่อยที่เลือก และไม่ซ้ำ
  const words = (e) => (e?.data?.ups || []).flatMap((r) => r.adds || []).filter((t) => t.fx === 'text').map((t) => t.text), others = kin.filter((e) => e !== branch).flatMap(words), mine = words(branch);
  const levelNotes = [...new Set(lvAdds.filter((t) => t.fx === 'text' && t.text).map((t) => t.text))].filter((t) => mine.includes(t) || !others.includes(t));
  return { level, profBonus: num(rules.profBonus) && num(rules.profBonus) + (rules.profUp ? Math.floor((level - 1) / 4) : 0), levelNotes, groups, kits, race, sub, cls, branch, branches, kin, special, races, subs, classes, specialOptions, specialCount, stats, points, left, die, hpBase, mod, hp, ac,
    autoProfs, profOptions, profOwn, profExtra, profCount, skillOptions: skillWide, skillOwn, skillExtra: extra, skillCount, spellOptions, spellOwn, spellExtra, spellCount, casts };
}

// ติ๊กเลือกได้ไหม: ยังไม่เต็ม และสกิลที่ได้มาจากคลาสอื่น (เผ่าให้) ต้องไม่เกินจำนวนที่เผ่าให้
export function canAdd(kind, id, p, b) {
  const have = p[kind] || [];
  if (kind === 'start') return b.kits.some((g) => g.options.some((e) => e.id === id) && g.got.length < g.count && !g.got.includes(id));
  const max = { profs: b.profCount, skills: b.skillCount, spells: b.spellCount, special: b.specialCount, branch: 1 }[kind];
  if (have.includes(id) || have.length >= max) return false;
  const [own, extra] = { profs: [b.profOwn, b.profExtra], skills: [b.skillOwn, b.skillExtra], spells: [b.spellOwn, b.spellExtra] }[kind] || [];
  if (!own) return true;
  const outside = (x) => !own.some((e) => e.id === x);
  return !outside(id) || have.filter(outside).length < extra;
}

// ล้างตัวเลือกที่ใช้ไม่ได้แล้วหลังเปลี่ยนเผ่า/คลาส
export function prune(p, data) {
  let b = build(p, data);
  const keep = (list, options, max) => (list || []).filter((id) => options.some((e) => e.id === id)).slice(0, max);
  const out = { ...p, sub: b.subs.some((e) => e.id === p.sub) ? p.sub : '', special: keep(p.special, b.specialOptions, b.specialCount), branch: keep(p.branch, b.branches, 1) };
  if (b.cls && !usable(b.cls, { raceIds: [out.race, out.sub].filter(Boolean), classIds: [out.cls], level: b.level })) out.cls = '';
  b = build(out, data);
  // หมวดที่ DM ปิดการเลือกไปแล้ว คงของเดิมไว้
  if (b.groups.length) out.more = { ...p.more, ...Object.fromEntries(b.groups.map((g) => [g.id, keep(p.more?.[g.id], g.options, g.count)])) };
  b = build(out, data);
  return { ...out, ...(p.start && { start: b.kits.flatMap((g) => g.got.slice(0, g.count)) }), profs: keep(p.profs, b.profOptions, b.profCount), skills: keep(p.skills, b.skillOptions, b.skillCount), spells: keep(p.spells, b.spellOptions, b.spellCount) };
}

// สิ่งที่ยังขาดก่อนบันทึก
export function missing(p, name, icon, b, rules) {
  const short = (kind, n) => (p[kind] || []).length < n;
  return [
    !name.trim() && 'ชื่อตัวละคร', !icon && 'รูปตัวละคร', b.races.length && !b.race && W.race, b.subs.length && !b.sub && `${W.race}ย่อย`, b.classes.length && !b.cls && W.class,
    b.branches.length && !b.branch && `${W.class}ย่อย`, ...b.groups.filter((g) => g.got.length < g.count).map((g) => g.name), short('special', b.specialCount) && `${W.class}พิเศษ`, short('profs', b.profCount) && W.prof,
    short('skills', b.skillCount) && W.skill, short('spells', b.spellCount) && W.spell, b.kits.some((g) => g.got.length < g.count) && W.item, ...pastLack(rules, p),
  ].filter(Boolean);
}

// แบ่งคำอธิบายยาวๆ เป็นย่อหน้า หัวข้อ แถว "ชื่อ: ค่า" และจุดความสามารถ (ไม่แก้ข้อความที่เก็บไว้)
export function richDesc(text, esc) {
  let html = '', list = false, fold = false;
  const put = (s) => { if (list) { html += '</ul>'; list = false; } html += s; };
  for (const line of String(text || '').replace(/\s*•\s*/g, '\n• ').split('\n').map((l) => l.trim()).filter(Boolean)) {
    const item = line.match(/^(?:•\s*|(?=เลเวล\s*\d+\s*·))(.*)$/);
    const row = line.match(/^([^:•—]{2,60}):\s+(.+)$/);
    if (item) {
      if (!list) { html += '<ul class="abil">'; list = true; }
      const [head, ...rest] = item[1].split(' — ');
      html += rest.length ? `<li><b>${esc(head)}</b> — ${esc(rest.join(' — '))}</li>` : `<li>${esc(head)}</li>`;
    } else if (line === 'ความสามารถตามเลเวล' && !fold) { put(`<details><summary>${line}</summary>`); fold = true; }
    else if (/^ความสามารถ[^:]{0,30}$/.test(line)) put(`<h4>${esc(line)}</h4>`);
    else if (row) put(`<div class="kv"><b>${esc(row[1])}:</b> ${esc(row[2])}</div>`);
    else put(`<p>${esc(line)}</p>`);
  }
  put(fold ? '</details>' : '');
  return html;
}
