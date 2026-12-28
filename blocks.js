// ตัวแก้ข้อความสลับรูป (คัมภีร์โลก และรายละเอียดข้อมูล) + หน้าต่างให้ DM เขียนรายละเอียดของเผ่า คลาส ฯลฯ
import { busy, esc, pickImage, toast } from './ui.js';
import { isPic } from './scroll.js';
import { addGuide, cleanGuide, guideOf, SHAPES } from './guide.js';

// วาดช่องแก้ลงใน host; blocks ถูกแก้ในที่เดิม เรียก changed ทุกครั้งที่เปลี่ยน
export function blockEditor(host, blocks, uid, changed) {
  let ask = -1;
  const draw = () => {
    host.innerHTML = blocks.map((b, i) => `<div class="blk" data-i="${i}">
      ${b.pic ? `<figure><button type="button" class="ph" data-pic aria-label="${isPic(b.img) ? 'เปลี่ยนรูป' : 'ใส่รูป'}">${isPic(b.img) ? `<img src="${esc(b.img)}" alt="${esc(b.text)}">` : '<span class="nopic">กดเพื่อใส่รูป</span>'}</button><input type="text" class="cp" maxlength="120" value="${esc(b.text)}" placeholder="คำใต้รูป (ไม่ใส่ก็ได้)" aria-label="คำใต้รูป"></figure>`
    : `<textarea rows="2" maxlength="6000" placeholder="เขียนตรงนี้" aria-label="ข้อความ">${esc(b.text)}</textarea>`}
      <div class="ops">${i ? '<button type="button" class="ln" data-by="-1">ขึ้น</button>' : ''}${i < blocks.length - 1 ? '<button type="button" class="ln" data-by="1">ลง</button>' : ''}<button type="button" class="ln" data-rm>${ask === i ? 'กดอีกครั้งเพื่อลบ' : 'ลบ'}</button></div></div>`).join('');
    host.querySelectorAll('.blk').forEach((n) => {
      const i = +n.dataset.i, on = (s, ev, fn) => n.querySelector(s)?.addEventListener(ev, (e) => fn(e.currentTarget));
      on('textarea,.cp', 'input', (t) => { blocks[i].text = t.value; changed(); });
      on('[data-pic]', 'click', (t) => busy(t, async () => { const img = await pickImage(uid, 1100); if (img) { blocks[i].img = img; changed(); draw(); } }));
      n.querySelectorAll('[data-by]').forEach((t) => t.addEventListener('click', () => { const j = i + +t.dataset.by; [blocks[i], blocks[j]] = [blocks[j], blocks[i]]; ask = -1; changed(); draw(); }));
      on('[data-rm]', 'click', () => { if (ask === i) { blocks.splice(i, 1); ask = -1; changed(); } else ask = i; draw(); });
    });
  };
  draw();
  return {
    addText() { blocks.push({ text: '' }); changed(); draw(); host.lastElementChild.querySelector('textarea').focus(); },
    async addPic() { const img = await pickImage(uid, 1100); if (img) { blocks.push({ pic: true, img, text: '' }); changed(); draw(); host.lastElementChild.scrollIntoView({ block: 'nearest' }); } },
  };
}

// DM: รูปใหญ่ คำอธิบาย และรายละเอียดข้างใน; save(patch) บันทึกลงฐานข้อมูล
export function editDetail(root, e, uid, save, kind) {
  const d = document.createElement('div'), rest = [...root.children];
  let image = e.data?.image || '', guide = e.data?.guide, dirty = false;
  const blocks = structuredClone(e.data?.blocks || []);
  d.className = 'lover';
  d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true'); d.setAttribute('aria-label', e.name);
  d.innerHTML = `<div class="lbox"><div class="ent"><section><div class="frame"></div><div class="bar"><button type="button" class="ln" data-img></button><button type="button" class="ln" data-noimg>เอารูปออก</button></div></section>
    <section><h2>${esc(e.name)}</h2><div class="txt"><textarea data-desc rows="3" maxlength="6000" placeholder="คำอธิบาย (ขึ้นบนการ์ด)" aria-label="คำอธิบาย">${esc(e.description || '')}</textarea><div class="blks"></div><div class="mk" hidden></div></div>
      <div class="bar"><button type="button" class="ln" data-addtext>+ ข้อความ</button><button type="button" class="ln" data-addpic>+ รูป</button><button type="button" class="ln" data-mk aria-expanded="false">+ ภาพระยะ</button><span></span><button type="button" class="ln" data-x>ปิด</button><button type="button" class="ok">บันทึก</button></div></section></div></div>`;
  const $ = (s) => d.querySelector(s), touch = () => { dirty = true; };
  const face = () => { $('.frame').innerHTML = image ? `<img class="big" src="${esc(image)}" alt="${esc(e.name)}">` : ''; $('.ent').classList.toggle('bare', !image); $('[data-img]').textContent = image ? 'เปลี่ยนรูป' : '+ ใส่รูปใหญ่'; $('[data-noimg]').hidden = !image; };
  const kill = () => { rest.forEach((x) => { x.inert = false; }); d.remove(); };
  const close = () => { if (!dirty || confirm('ยังไม่ได้บันทึก ปิดเลยไหม')) kill(); };
  const ed = blockEditor($('.blks'), blocks, uid, touch);
  face();
  $('[data-desc]').addEventListener('input', touch);
  $('[data-img]').addEventListener('click', (ev) => busy(ev.target, async () => { const u = await pickImage(uid, 900); if (u) { image = u; touch(); face(); } }));
  $('[data-noimg]').addEventListener('click', () => { image = ''; touch(); face(); });
  $('[data-addtext]').addEventListener('click', ed.addText);
  $('[data-addpic]').addEventListener('click', (ev) => busy(ev.target, ed.addPic));
  // เครื่องมือทำภาพระยะ: เลือกแล้ววาดให้ดูทันที
  const mk = $('.mk'), show = () => addGuide(d, { ...e, data: { ...e.data, guide } }, kind, '.txt');
  $('[data-mk]').addEventListener('click', (ev) => busy(ev.target, async () => {
    mk.hidden = !mk.hidden; ev.target.setAttribute('aria-expanded', !mk.hidden);
    if (mk.hidden) return;
    const now = guide || cleanGuide(await guideOf(kind, e)), a = now.a || [], num = (k, v, max) => `<input type="number" inputmode="numeric" min="1" max="${max}" data-${k} value="${v || 1}">`;
    const opt = (list, on) => list.map(([v, t]) => `<option value="${v}"${v === on ? ' selected' : ''}>${t}</option>`).join('');
    mk.innerHTML = `<label>ไกลแค่ไหน<select data-r>${opt([['', 'ไม่บอกระยะ'], ['touch', 'ต้องแตะตัว'], ['n', 'บอกเป็นช่อง']], now.r > 0 ? 'n' : now.r === 'touch' ? 'touch' : '')}</select></label><label data-lr>ไกลสุดกี่ช่อง${num('rn', now.r > 0 ? now.r : 6, 999)}</label>
      <label>โดนเป็นรูปอะไร<select data-s>${opt([['', 'ไม่มีพื้นที่'], ...Object.entries(SHAPES).map(([v, [t]]) => [v, t])], a[0] || '')}</select></label><label data-la><span></span>${num('a', a[1] || 3, 60)}</label><label data-lb><span></span>${num('b', a[2], 60)}</label>`;
    const m = (s) => mk.querySelector(s);
    const lay = () => { const s = SHAPES[m('[data-s]').value]; m('[data-lr]').hidden = m('[data-r]').value !== 'n'; m('[data-la]').hidden = !s; m('[data-lb]').hidden = !s?.[2]; if (s) { m('[data-la] span').textContent = s[1]; m('[data-lb] span').textContent = s[2] || ''; } };
    mk.oninput = () => { lay(); const r = m('[data-r]').value; guide = cleanGuide({ r: r === 'n' ? +m('[data-rn]').value || 1 : r, a: [m('[data-s]').value, m('[data-a]').value, m('[data-b]').value] }); touch(); show(); };
    lay(); mk.scrollIntoView({ block: 'nearest' });
  }));
  $('[data-x]').addEventListener('click', close);
  $('.ok').addEventListener('click', (ev) => busy(ev.target, async () => {
    await save({ description: $('[data-desc]').value, image, guide, blocks: blocks.filter((b) => (b.pic ? isPic(b.img) : b.text.trim())) });
    toast('บันทึกแล้ว'); kill();
  }));
  d.addEventListener('click', (ev) => { if (ev.target === d || ev.target === d.firstChild) close(); });
  d.addEventListener('keydown', (ev) => { if (ev.key === 'Escape') { ev.stopPropagation(); close(); } });
  root.append(d);
  show();
  rest.forEach((x) => { x.inert = true; });
  $('[data-x]').focus({ preventScroll: true });
}
