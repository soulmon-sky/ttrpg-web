// แต่งหนังสือ (หน้า 5.1 ผู้เล่น / 10.2 DM): เห็นเล่ม 3 มิติเปลี่ยนตามทันที กดบันทึกแล้วค่อยเก็บ
import { busy, esc, pickImage } from './ui.js';
import { COVERS, THEMES, coverColor, coverText, toBook } from './cover.js';
import { mountBooks } from './shelf.js';

// o = { uid, name, desc, cover, theme, dm, save(cover, {name, theme}) } ; DM แก้ชื่อโลก คำอธิบาย และธีมได้ด้วย
export function editCover(root, o) {
  let c = { mode: 'front', zoom: 100, px: 50, py: 50, nx: 52, ny: 63, ns: 100, sy: 40, ss: 100, ...coverText(o.cover), ...(o.cover || {}) }, name = o.name, theme = o.theme, view = null, gone = false;
  if (o.cover?.art && !o.cover.mode) c.mode = ''; // รูปเดิมที่วางพอดีหน้าปก: คงไว้จนกว่าจะเปลี่ยนเอง
  if (o.dm) c.desc = o.cover?.desc || '';
  const d = document.createElement('div'), rest = [...root.children];
  d.className = 'cedit';
  d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true'); d.setAttribute('aria-label', 'แต่งหนังสือ');
  root.append(d);
  rest.forEach((x) => { x.inert = true; });
  const book = () => toBook('me', name || '[ชื่อโลก]', o.dm ? c.desc : o.desc, c, theme, !o.dm);
  // ลากแล้ววาดไม่ทัน: ข้ามไปวาดค่าล่าสุดทีเดียว
  let job = null, again = false;
  const show = () => { if (job) { again = true; return; } job = Promise.resolve(view?.update([book()], 0)).finally(() => { job = null; if (again && !gone) { again = false; show(); } }); };
  const close = () => { gone = true; view?.dispose(); rest.forEach((x) => { x.inert = false; }); d.remove(); };
  const tog = (k, t) => `<button type="button" class="ln" data-tog="${k}" aria-pressed="${c[k] !== false}">${t}</button>`;
  c.showSpine = !!c.showSpine;
  const slide = (k, t, lo, hi) => `<label class="sl"><span>${t}</span><input type="range" data-n="${k}" min="${lo}" max="${hi}" value="${c[k]}"></label>`;
  const tpl = () => (c.mode === 'wrap' ? 'wrap' : 'front');
  let how = false; // เปิดคู่มือแม่แบบค้างไว้ตอนวาดฟอร์มใหม่
  const form = () => {
    d.querySelector('form').innerHTML = `
      ${o.dm ? `<label>ชื่อโลก<input type="text" data-name maxlength="60" value="${esc(name)}"></label><label>คำอธิบาย<input type="text" data-desc maxlength="80" value="${esc(c.desc)}" placeholder="สั้น ๆ ไม่ใส่ก็ได้"></label>`
    : `<h2>${esc(name)}</h2><div class="gold">${esc(o.desc)}</div>`}
      <div class="ops">${tog('showName', 'ชื่อบนปก')}${tog('showDesc', o.dm ? 'คำอธิบายบนปก' : 'ชื่อโลกบนปก')}${tog('showSpine', 'ชื่อบนสัน')}</div>
      ${c.showName !== false || c.showDesc !== false ? `<div class="place"><p>ลากชื่อบนปกไปวางตรงไหนก็ได้ หรือเลื่อนแถบข้างล่าง</p>${slide('ns', 'ขนาดชื่อ', 40, 250) + slide('nx', 'ซ้าย ขวา', 0, 100) + slide('ny', 'ขึ้น ลง', 0, 100)}<button type="button" class="ln" data-center>กลับที่เดิม</button></div>` : ''}
      ${c.showSpine ? `<div class="place"><label>ข้อความบนสัน<input type="text" data-spine maxlength="40" value="${esc(c.spine || '')}" placeholder="${esc(name)}"></label>${slide('ss', 'ขนาดบนสัน', 40, 200) + slide('sy', 'ขึ้น ลง', 0, 100)}</div>` : ''}
      ${o.dm ? `<div class="ops"><span>ธีม</span>${Object.entries(THEMES).map(([k, t]) => `<button type="button" class="ln" data-theme="${k}" aria-pressed="${k === theme}">${t}</button>`).join('')}</div>` : `<div class="gold">ธีม${THEMES[theme]} (DM เลือก)</div>`}
      <div class="ops"><span>สีปก</span>${Object.entries(COVERS).map(([k, [hex, t]]) => `<button type="button" class="sw" data-c="${k}" style="background:${hex}" aria-label="${t}" title="${t}" aria-pressed="${coverColor(c.c) === hex}"></button>`).join('')}<input type="color" value="${coverColor(c.c)}" aria-label="เลือกสีเอง" title="เลือกสีเอง" data-hex="c"></div>
      <div class="ops"><span>สีขอบ</span><button type="button" class="ln" data-edge="" aria-pressed="${!c.edge}">เหมือนปก</button>${Object.entries({ ...COVERS, gold: ['#b98d46', 'ทอง'] }).map(([, [hex, t]]) => `<button type="button" class="sw" data-edge="${hex}" style="background:${hex}" aria-label="ขอบ${t}" title="${t}" aria-pressed="${c.edge === hex}"></button>`).join('')}<input type="color" value="${c.edge || coverColor(c.c)}" aria-label="เลือกสีขอบเอง" title="เลือกสีขอบเอง" data-hex="edge"></div>
      <div class="ops"><span>ผิวปก</span>${[['', 'มีลายหนัง'], ['1', 'เรียบ']].map(([v, t]) => `<button type="button" class="ln" data-smooth="${v}" aria-pressed="${!!c.smooth === !!v}">${t}</button>`).join('')}</div>
      <div class="two">${[['front', 'เฉพาะหน้าปก', 'แนะนำ 1500 × 2100 px'], ['wrap', 'ทั้งเล่ม', 'แนะนำ 3320 × 2100 px']].map(([k, t, s]) => `<button type="button" data-mode="${k}" aria-pressed="${c.mode === k}"><b>${t}</b><small>${s}</small></button>`).join('')}</div>
      ${c.mode === 'wrap' ? '<p>รูปเดียวพันรอบเล่ม ครึ่งซ้ายคือปกหลัง ตรงกลางคือสัน ครึ่งขวาคือหน้าปก</p>' : ''}
      <div class="ops"><button type="button" class="line" data-art>${c.art ? 'เปลี่ยนรูป' : 'ใส่รูปปก'}</button>${c.art ? '<button type="button" class="ln" data-noart>เอารูปออก</button>' : ''}</div>
      <details class="tpl"><summary>วาดปกเอง: แม่แบบและขนาด</summary><img src="img/template_${tpl()}.png" alt="แม่แบบปก${tpl() === 'wrap' ? 'ทั้งเล่ม' : 'หน้าเดียว'} บอกเส้นปลอดภัย สัน และที่วางชื่อ">
        <ol><li>โหลดแม่แบบ แล้ววางเป็นชั้นบนสุดใน Canva, Procreate หรือโปรแกรมที่ใช้ ขนาดงาน <b>${tpl() === 'wrap' ? '3320 × 2100' : '1500 × 2100'} px</b></li><li>วาดพื้นหลังให้เต็มแผ่น ตัวหนังสือและหน้าตัวละครอยู่ในกรอบเขียว</li><li>ลบชั้นแม่แบบออก บันทึกเป็น PNG หรือ JPG แล้วกดใส่รูปปก</li></ol>
        <div class="ops"><a class="ln" href="img/template_front.png" download="แม่แบบ หน้าปก 1500x2100.png">โหลดแบบหน้าปก</a><a class="ln" href="img/template_wrap.png" download="แม่แบบ ทั้งเล่ม 3320x2100.png">โหลดแบบทั้งเล่ม</a></div></details>
      ${c.art && c.mode ? slide('zoom', 'ขนาดรูป', 100, 250) + slide('px', 'ซ้าย ขวา', 0, 100) + slide('py', 'ขึ้น ลง', 0, 100) : ''}
      <button type="submit" class="openit">บันทึก</button>`;
    const $ = (s, ev, fn) => d.querySelectorAll('form ' + s).forEach((n) => n.addEventListener(ev, () => fn(n)));
    const tip = d.querySelector('.tpl'); tip.open = how; tip.addEventListener('toggle', () => { how = tip.open; });
    const set = (p) => { c = { ...c, ...p }; form(); show(); };
    $('[data-name]', 'input', (n) => { name = n.value; show(); });
    $('[data-desc]', 'input', (n) => { c.desc = n.value; show(); });
    $('[data-spine]', 'input', (n) => { c.spine = n.value; show(); });
    $('[data-tog]', 'click', (n) => set({ [n.dataset.tog]: c[n.dataset.tog] === false }));
    $('[data-theme]', 'click', (n) => { theme = n.dataset.theme; set({}); });
    $('[data-c]', 'click', (n) => set({ c: n.dataset.c }));
    $('[type=color]', 'change', (n) => set({ [n.dataset.hex]: n.value }));
    $('[data-edge]', 'click', (n) => set({ edge: n.dataset.edge }));
    $('[data-smooth]', 'click', (n) => set({ smooth: !!n.dataset.smooth }));
    $('[data-mode]', 'click', (n) => set({ mode: n.dataset.mode }));
    $('[data-n]', 'input', (n) => { c[n.dataset.n] = +n.value; show(); });
    $('[data-center]', 'click', () => set({ nx: 52, ny: 63, ns: 100 }));
    $('[data-noart]', 'click', () => set({ art: '' }));
    $('[data-art]', 'click', (n) => busy(n, async () => { const art = await pickImage(o.uid, c.mode === 'wrap' ? 2600 : 1500); if (art && !gone) set({ art, mode: c.mode || 'front', zoom: 100, px: 50, py: 50 }); }));
  };
  const moveName = (x, y) => {
    const fix = (v) => Math.round(Math.max(0, Math.min(100, v)));
    c.nx = fix(x); c.ny = fix(y);
    for (const k of ['nx', 'ny']) { const n = d.querySelector(`[data-n=${k}]`); if (n) n.value = c[k]; }
    show();
  };
  d.innerHTML = '<canvas tabindex="0" role="img" aria-label="ตัวอย่างหนังสือ ลากชื่อเพื่อย้ายที่ ลากส่วนอื่นเพื่อหมุนดูรอบเล่ม"></canvas><header><button type="button" class="ln" data-back>กลับ ไม่บันทึก</button><h1>แต่งหนังสือ</h1></header><form></form>';
  form();
  d.querySelector('[data-back]').addEventListener('click', close);
  d.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.stopPropagation(); close(); } });
  d.querySelector('form').addEventListener('submit', (e) => {
    e.preventDefault();
    if (!name.trim()) return d.querySelector('[data-name]')?.focus();
    busy(d.querySelector('[type=submit]'), async () => { const keep = { ...c }; if (!keep.mode) delete keep.mode; await o.save(keep, { name: name.trim(), theme }); close(); });
  });
  d.querySelector('[data-back]').focus({ preventScroll: true });
  const cv = d.querySelector('canvas'), w = cv.clientWidth, h = cv.clientHeight;
  mountBooks(cv, { mode: 'one', w, h, far: 11.5 * Math.max(1, 0.8 * h / w), size: 0.92, onText: moveName }).then((m) => { if (!m) return cv.remove(); if (gone) return m.dispose(); view = m; show(); });
  return close;
}
