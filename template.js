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

// env: { stats, races: Map ชื่อ→id, classes: Map ชื่อ→id, newId }
export const readTemplate = (text, kind, env) => {
  const [first, ...rows] = parseCsv(text);
  const cols = (first || []).map((c) => c.trim());
  const want = head(kind);
  if (cols[0] !== want[0] || want.some((c) => c !== 'ช่องเวทต่อเลเวล' && !cols.includes(c))) throw new Error('ไฟล์ไม่ตรงแม่แบบของหมวดนี้ ให้เช็กว่าเลือกไฟล์ถูกหมวด');
  if (!rows.length) throw new Error('ในไฟล์ยังไม่มีข้อมูล');
  if (rows.length > 600) throw new Error('อัปโหลดได้ครั้งละไม่เกิน 600 รายการ');
  const races = new Map(env.races);
  const made = rows.map((r, n) => {
    const at = (c) => (cols.includes(c) ? (r[cols.indexOf(c)] || '').trim() : '');
    const fail = (why) => { throw new Error(`แถวที่ ${n + 2}: ${why}`); };
    const find = (map, name, what) => map.get(name) || fail(`ยังไม่มี${what}ชื่อ "${name}" ให้อัปโหลดหมวด${what}ก่อน`);
    const name = at('ชื่อ').slice(0, 80) || fail('ไม่มีชื่อ');
    const data = {};
    let description = at('คำอธิบาย');
    if (at('เลเวลขั้นต่ำ')) data.minLevel = at('เลเวลขั้นต่ำ');
    if (at('ค่า/ลูกเต๋า')) data.dice = at('ค่า/ลูกเต๋า').slice(0, 40);
    if (kind === 'race') {
      for (const [c, k] of Object.entries(RACE_KEYS)) if (at(c)) data[k] = at(c).slice(0, 40);
      for (const k of ['bonusStat', 'bonusStat2']) {
        if (data[k] && !env.stats.includes(data[k])) fail(`โลกนี้ยังไม่มีค่าพลังชื่อ "${data[k]}" ให้ใส่ในแถบ กฎของโลก ก่อน`);
      }
      data.traits = TRAITS.flatMap(([c, color]) => list(at(c)).map((t) => ({ color, text: t.slice(0, 600) })));
    }
    if (at('เต๋าเลือด')) data.die = at('เต๋าเลือด').replace(/^d/i, '');
    if (at('เลือกทักษะได้')) data.choose = at('เลือกทักษะได้');
    if (at('ซ้อนได้') === 'ได้') data.stack = '1';
    // ช่องเวทต่อเลเวล: เลเวล:เลือกเพิ่ม:ครั้งระดับ1,ระดับ2,...
    const slots = list(at('ช่องเวทต่อเลเวล')).map((t) => {
      const [level, pick = '', use = ''] = t.split(':').map((x) => x.trim());
      if (!/^\d+$/.test(level)) fail('ช่องเวทต่อเลเวล ให้กรอกแบบ 1:4:2|2:1:3');
      return { level, pick, use: use.split(',').map((x) => x.trim()).slice(0, 9) };
    });
    if (slots.length) data.slots = slots;
    const classes = list(at('คลาสที่ใช้ได้'));
    const byRace = list(at('เผ่าที่ใช้ได้'));
    const classIds = classes.map((c) => find(env.classes, c, 'คลาส'));
    const raceIds = byRace.map((c) => find(races, c, 'เผ่า'));
    if (kind === 'item' && classIds.length) { data.who = 'class'; data.whoList = classIds; }
    else {
      // หน้าเว็บเลือกเงื่อนไขได้อันเดียว ถ้ามีหลายอันจดไว้ในคำอธิบายด้วย
      if (classIds.length === 1) data.condClass = classIds[0];
      else if (classIds.length) { data.condClasses = classIds; description += `\nคลาสที่ใช้ได้: ${classes.join(', ')}`; }
      if (raceIds.length === 1) data.condRace = raceIds[0];
      else if (raceIds.length) { data.condRaces = raceIds; description += `\nเผ่าที่ใช้ได้: ${byRace.join(', ')}`; }
    }
    const fields = list(at(TAIL[0])).map((f) => { const i = f.indexOf('='); return { label: i < 0 ? f : f.slice(0, i).trim(), value: i < 0 ? '' : f.slice(i + 1).trim() }; });
    if (fields.length) data.fields = fields;
    if (at('ลิงก์รูป').startsWith('https://')) data.image = at('ลิงก์รูป');
    const id = env.newId();
    if (kind === 'race' && !at('เผ่าแม่')) races.set(name, id);
    if (at('เผ่าแม่')) data.parent = find(races, at('เผ่าแม่'), 'เผ่า');
    return { id, name, description: description.trim().slice(0, 4000), data, visible: at('ผู้เล่นเห็น') !== 'ไม่' };
  });
  return made;
};
