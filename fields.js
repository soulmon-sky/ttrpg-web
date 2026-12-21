import { esc } from './ui.js';

// แสดงช่องข้อมูลของรายการหนึ่ง (ข้ามช่องที่ว่าง)
export function fieldRows(cat, entry, byId) {
  const rows = [];
  for (const d of cat.field_defs || []) {
    const v = entry.data?.[d.key];
    let txt = '';
    if (d.type === 'link') txt = (Array.isArray(v) ? v : []).map((id) => byId.get(id)?.name).filter(Boolean).join(', ');
    else if (v !== null && v !== undefined && v !== '') txt = String(v);
    if (txt) rows.push(`<div class="kv"><span>${esc(d.label)}</span><b>${esc(txt)}</b></div>`);
  }
  return rows.join('');
}
