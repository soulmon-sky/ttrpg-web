// ปกหนังสือ: แปลงค่าที่เก็บไว้ (rules.book ของโลก / picks.cover ของตัวละคร) เป็นเล่มให้ตัววาด 3 มิติและกรอบหน้าสมุด
export const COVERS = { red: ['#6d121d', 'แดง'], navy: ['#14385a', 'น้ำเงิน'], green: ['#1d4a33', 'เขียว'], brown: ['#623015', 'น้ำตาล'], purple: ['#4d2064', 'ม่วง'], black: ['#2b2630', 'ดำ'] };
export const THEMES = { fantasy: 'แฟนตาซี', horror: 'สยองขวัญ', scifi: 'ไซไฟ' };
const isHex = (c) => /^#[0-9a-f]{6}$/i.test(c || '');
export const coverColor = (c) => (Object.hasOwn(COVERS, c) ? COVERS[c][0] : isHex(c) ? c : COVERS.red[0]);
export const themeOf = (t) => (Object.hasOwn(THEMES, t) ? t : 'fantasy');
const isUrl = (u) => typeof u === 'string' && /^https:\/\/[^"'()\s\\]+$/.test(u);

// รูปปกเดิมมักมีตัวหนังสือในรูปอยู่แล้ว จึงไม่พิมพ์ชื่อทับจนกว่าเจ้าของจะเปิดเอง
export const coverText = (c) => { const own = !(c?.art && !c.mode); return { showName: c?.showName ?? own, showDesc: c?.showDesc ?? own }; };
// cover เดิม (ก่อนมีหนังสือ 3 มิติ) ไม่มี mode: รูปเป็นแบบวางพอดีหน้าปก จึงไม่ครอป
export function toBook(id, name, desc, cover, theme, plain) {
  const c = cover || {}, n = (v, d) => (Number.isFinite(+v) && v !== null && v !== '' && v !== undefined ? +v : d);
  return { id, name: name || '', desc: desc || '', theme: themeOf(theme), plain, color: coverColor(c.c), smooth: !!c.smooth, edge: isHex(c.edge) ? c.edge : '', art: isUrl(c.art) ? c.art : '',
    artMode: c.mode === 'wrap' ? 'wrap' : 'front', fit: c.art && !c.mode ? 'contain' : 'cover', zoom: n(c.zoom, 100), px: n(c.px, 50), py: n(c.py, 50), nx: n(c.nx, 52), ny: n(c.ny, 63), ns: n(c.ns, 100), ...coverText(c),
    spine: c.showSpine ? String(c.spine || name || '').trim().slice(0, 40) : '', sy: n(c.sy, 40), ss: n(c.ss, 100) }; // ชื่อบนสัน: ปิดไว้จนกว่าเจ้าของจะเปิด
}
export const worldBook = (r) => toBook(r.id, r.name, r.book?.desc, r.book, r.theme, false);

// ใส่ธีมกับปกให้หน้าที่เปิดอยู่: กระดาษตามธีม กรอบสมุดและพื้นหลังตามปก
export function dress(root, theme, book) {
  document.body.dataset.th = themeOf(theme);
  root.querySelector('.tint')?.remove();
  if (!book) return;
  const s = document.body.style, half = book.artMode === 'front';
  document.body.dataset.skin = '';
  s.setProperty('--ck', book.edge || book.color);
  for (const k of ['--ca', '--cs', '--cp', '--cl']) s.removeProperty(k);
  if (book.smooth) s.setProperty('--cl', 'none');
  if (book.art && book.fit !== 'contain' && !book.edge) {
    s.setProperty('--ca', `url("${book.art}")`);
    s.setProperty('--cs', half ? '50% 100%' : book.zoom > 100 ? `${book.zoom}% auto` : 'cover');
    s.setProperty('--cp', half ? '100% 50%' : `${book.px}% ${book.py}%`);
  }
  const d = document.createElement('div');
  d.className = 'tint';
  d.setAttribute('aria-hidden', 'true');
  d.style.background = book.art ? `url("${book.art}") center/cover` : `radial-gradient(ellipse 60% 70% at 30% 40%,${book.color},transparent 75%),radial-gradient(ellipse 50% 60% at 85% 70%,${book.color},transparent 70%)`;
  if (book.art) d.classList.add('art');
  root.prepend(d);
}
export function undress() {
  const b = document.body;
  b.dataset.th = 'fantasy';
  delete b.dataset.skin; delete b.dataset.intro;
  for (const k of ['--ck', '--ca', '--cs', '--cp', '--cl']) b.style.removeProperty(k);
}
