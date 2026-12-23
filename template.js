// ไฟล์แม่แบบเผ่า (CSV เปิดด้วย Google Sheets ได้): สร้างหัวตาราง และอ่านไฟล์ที่กรอกแล้ว
export const HEAD = ['ชื่อ', 'ค่าพลังที่ 1', 'โบนัส 1', 'ค่าพลังที่ 2', 'โบนัส 2', 'ความเร็วเดิน', 'ช่องสกิล +', 'ช่องเวท +', 'ความสามารถทั่วไป', 'ข้อดี', 'ข้อเสีย'];
const KEYS = ['bonusStat', 'bonus', 'bonusStat2', 'bonus2', 'speed', 'skillSlots', 'spellSlots'];
const TRAITS = ['', 'good', 'bad'];

export const template = () => '\ufeff' + HEAD.join(',') + '\r\n';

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

// หลายข้อในช่องเดียวให้คั่นด้วย |
export const readRaces = (text, stats) => {
  const [head, ...rows] = parseCsv(text);
  if (!head || head[0].trim() !== HEAD[0]) throw new Error('ไฟล์ไม่ตรงแม่แบบ ให้โหลดไฟล์แม่แบบแล้วบันทึกเป็น CSV');
  if (!rows.length) throw new Error('ในไฟล์ยังไม่มีข้อมูล');
  if (rows.length > 100) throw new Error('อัปโหลดได้ครั้งละไม่เกิน 100 รายการ');
  return rows.map((r, n) => {
    const v = HEAD.map((_, i) => (r[i] || '').trim());
    if (!v[0]) throw new Error(`แถวที่ ${n + 2} ไม่มีชื่อ`);
    const data = { traits: TRAITS.flatMap((color, i) => v[8 + i].split('|').map((t) => t.trim()).filter(Boolean).map((t) => ({ color, text: t.slice(0, 500) }))) };
    KEYS.forEach((k, i) => { if (v[i + 1]) data[k] = v[i + 1].slice(0, 40); });
    for (const k of ['bonusStat', 'bonusStat2']) {
      if (data[k] && !stats.includes(data[k])) throw new Error(`แถวที่ ${n + 2}: โลกนี้ไม่มีค่าพลังชื่อ "${data[k]}"`);
    }
    return { name: v[0].slice(0, 80), data };
  });
};
