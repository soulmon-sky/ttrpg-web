// ไฟล์แม่แบบ (CSV เปิดด้วย Google Sheets ได้): หัวตารางของแต่ละหมวด และอ่านไฟล์ที่กรอกแล้ว
// หลายค่าในช่องเดียวคั่นด้วย |
const TAIL = ['ช่องเพิ่ม (ชื่อ=ค่า)', 'ลิงก์รูป', 'ผู้เล่นเห็น'];
const USE = ['เลเวลขั้นต่ำ', 'ค่า/ลูกเต๋า', 'คลาสที่ใช้ได้', 'เผ่าที่ใช้ได้'];
const COLS = {
  race: ['เผ่าแม่', 'ค่าพลังที่ 1', 'โบนัส 1', 'ค่าพลังที่ 2', 'โบนัส 2', 'ความเร็วเดิน', 'ช่องสกิล +', 'ช่องเวท +', 'ความสามารถทั่วไป', 'ข้อดี', 'ข้อเสีย'],
  class: ['เต๋าเลือด', 'เลือกทักษะได้', 'เผ่าที่ใช้ได้', 'ช่องเวทต่อเลเวล'],
  skill: USE,
  spell: USE,
  item: ['ค่า/ลูกเต๋า', 'ซ้อนได้', 'คลาสที่ใช้ได้'],
};
const RACE_KEYS = { 'ค่าพลังที่ 1': 'bonusStat', 'โบนัส 1': 'bonus', 'ค่าพลังที่ 2': 'bonusStat2', 'โบนัส 2': 'bonus2', 'ความเร็วเดิน': 'speed', 'ช่องสกิล +': 'skillSlots', 'ช่องเวท +': 'spellSlots' };
const TRAITS = [['ความสามารถทั่วไป', ''], ['ข้อดี', 'good'], ['ข้อเสีย', 'bad']];

export const head = (kind) => ['ชื่อ', 'คำอธิบาย', ...(COLS[kind] || []), ...TAIL];
export const template = (kind) => '\ufeff' + head(kind).join(',') + '\r\n';

export const parseCsv = (text) => {
  const rows = [];
  let row = [], cell = '', quoted = false;
  const s = text.replace(/^\ufeff/, '').replace(/\r\n?/g, '\n');
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (quoted) {
      if (c !== '"') cell += c;
      else if (s[i + 1] === '"') { cell += c; i++; } else quoted = false;
    } else if (c === '"' && !cell) quoted = true;
    else if (c === ',') { row.push(cell); cell = ''; }
    else if (c === '\n') { row.push(cell); rows.push(row); row = []; cell = ''; }
    else cell += c;
  }
  if (cell || row.length) rows.push([...row, cell]);
  return rows.filter((r) => r.some((v) => v.trim()));
};

const list = (v) => v.split('|').map((t) => t.trim()).filter(Boolean);

// env: { stats, races: Map ชื่อ→id, classes: Map ชื่อ→id, newId, warn }
// อ่านเท่าที่อ่านได้: ช่องที่เว็บไม่รู้จักข้ามไปแล้วแจ้งผ่าน warn ไม่ล้มทั้งไฟล์
export const readTemplate = (text, kind, env) => {
  const [first, ...rows] = parseCsv(text);
  const cols = (first || []).map((c) => c.trim());
  const own = COLS[kind] || [];
  if (!cols.includes('ชื่อ') || (own.length && !own.some((c) => cols.includes(c)))) throw new Error('ไฟล์ไม่ตรงแม่แบบของหมวดนี้ ให้เช็กว่าเลือกไฟล์ถูกหมวด');
  if (!rows.length) throw new Error('ในไฟล์ยังไม่มีข้อมูล');
  if (rows.length > 600) throw new Error('อัปโหลดได้ครั้งละไม่เกิน 600 รายการ');
  const races = new Map(env.races);
  const made = rows.flatMap((r, n) => {
    const at = (c) => (cols.includes(c) ? (r[cols.indexOf(c)] || '').trim() : '');
    const warn = (why) => env.warn?.(why);
    const known = (map, names, what) => names.flatMap((x) => {
      if (map.has(x)) return [map.get(x)];
      warn(`ไม่มี${what}ชื่อ "${x}" (จดชื่อไว้ในคำอธิบายแทน)`);
      return [];
    });
    const name = at('ชื่อ').slice(0, 80);
    if (!name) { warn(`ข้ามแถวที่ ${n + 2}: ไม่มีชื่อ`); return []; }
    if (at('เผ่าแม่') && !races.has(at('เผ่าแม่'))) { warn(`ข้าม "${name}": ไม่มีเผ่าแม่ "${at('เผ่าแม่')}"`); return []; }
    const data = {};
    let description = at('คำอธิบาย');
    if (at('เลเวลขั้นต่ำ')) data.minLevel = at('เลเวลขั้นต่ำ');
    if (at('ค่า/ลูกเต๋า')) data.dice = at('ค่า/ลูกเต๋า').slice(0, 40);
    if (kind === 'race') {
      for (const [c, k] of Object.entries(RACE_KEYS)) if (at(c)) data[k] = at(c).slice(0, 40);
      for (const k of ['bonusStat', 'bonusStat2']) {
        if (data[k] && !env.stats.includes(data[k])) {
          warn(`โลกนี้ไม่มีค่าพลัง "${data[k]}" (เว้นโบนัสไว้)`);
          delete data[k];
          delete data[k.replace('Stat', '')];
        }
      }
      const traits = TRAITS.flatMap(([c, color]) => list(at(c)).map((t) => ({ color, text: t.slice(0, 600) })));
      if (traits.length) data.traits = traits;
    }
    if (at('เต๋าเลือด')) data.die = at('เต๋าเลือด').replace(/^d/i, '');
    if (at('เลือกทักษะได้')) data.choose = at('เลือกทักษะได้');
    if (at('ซ้อนได้') === 'ได้') data.stack = '1';
    // ช่องเวทต่อเลเวล: เลเวล:เลือกเพิ่ม:ครั้งระดับ1,ระดับ2,...
    const slots = list(at('ช่องเวทต่อเลเวล')).flatMap((t) => {
      const [level, pick = '', use = ''] = t.split(':').map((x) => x.trim());
      if (!/^\d+$/.test(level)) { warn(`"${name}": อ่านช่องเวท "${t}" ไม่ออก (เว้นไว้)`); return []; }
      return [{ level, pick, use: use.split(',').map((x) => x.trim()).slice(0, 9) }];
    });
    if (slots.length) data.slots = slots;
    const classes = list(at('คลาสที่ใช้ได้'));
    const byRace = list(at('เผ่าที่ใช้ได้'));
    const classIds = known(env.classes, classes, 'คลาส');
    const raceIds = known(races, byRace, 'เผ่า');
    // ชื่อที่หาไม่เจอห้ามหายเงียบ ไม่งั้นของที่จำกัดคลาสจะกลายเป็นใช้ได้ทุกคน
    const lost = [[classes, classIds, 'คลาสที่ใช้ได้'], [byRace, raceIds, 'เผ่าที่ใช้ได้']];
    const missing = lost.filter(([names, ids]) => names.length > ids.length);
    for (const [names, , label] of missing) if (kind === 'item' || names.length === 1) description += `\n${label}: ${names.join(', ')}`;
    if (kind === 'item' && classIds.length) { data.who = 'class'; data.whoList = classIds; }
    else {
      // หน้าเว็บเลือกเงื่อนไขได้อันเดียว ถ้ามีหลายอันจดไว้ในคำอธิบายด้วย
      if (classIds.length === 1) data.condClass = classIds[0];
      else if (classIds.length) data.condClasses = classIds;
      if (classes.length > 1) description += `\nคลาสที่ใช้ได้: ${classes.join(', ')}`;
      if (raceIds.length === 1) data.condRace = raceIds[0];
      else if (raceIds.length) data.condRaces = raceIds;
      if (byRace.length > 1) description += `\nเผ่าที่ใช้ได้: ${byRace.join(', ')}`;
    }
    const fields = list(at(TAIL[0])).map((f) => { const i = f.indexOf('='); return { label: i < 0 ? f : f.slice(0, i).trim(), value: i < 0 ? '' : f.slice(i + 1).trim() }; });
    if (fields.length) data.fields = fields;
    if (at('ลิงก์รูป').startsWith('https://')) data.image = at('ลิงก์รูป');
    const id = env.newId();
    if (kind === 'race' && !at('เผ่าแม่')) races.set(name, id);
    if (at('เผ่าแม่')) data.parent = races.get(at('เผ่าแม่'));
    const seen = at('ผู้เล่นเห็น');
    return [{ id, name, description: description.trim().slice(0, 4000), data, visible: seen ? seen !== 'ไม่' : undefined, noDesc: !at('คำอธิบาย') }];
  });
  return made;
};

// รวมแถวจากไฟล์กับของเดิมในหมวด: ชื่อซ้ำ = ทับ, ช่องที่เว้นว่างในไฟล์ = คงของเดิม
export const mergeRows = (rows, old, extra) => {
  const byName = new Map(old.map((e) => [e.name, e]));
  const unique = [...new Map(rows.map((r) => [r.name, r])).values()];
  const moved = new Map(rows.map((r) => [r.id, byName.get(r.name)?.id || unique.find((u) => u.name === r.name).id]));
  let added = 0;
  const out = unique.map(({ noDesc, ...r }) => {
    const was = byName.get(r.name);
    const data = { ...was?.data, ...r.data };
    if (r.data.condClass || r.data.condClasses || r.data.whoList) for (const k of ['condClass', 'condClasses', 'who', 'whoList']) if (!(k in r.data)) delete data[k];
    if (r.data.condRace || r.data.condRaces) for (const k of ['condRace', 'condRaces']) if (!(k in r.data)) delete data[k];
    if (data.parent) data.parent = moved.get(data.parent) || data.parent;
    return {
      ...extra,
      id: was?.id || r.id,
      name: r.name,
      description: was && noDesc ? was.description : r.description,
      data,
      visible: r.visible ?? was?.visible ?? true,
      sort: was ? was.sort : extra.sort + ++added,
    };
  });
  return { out, added, replaced: out.length - added };
};
