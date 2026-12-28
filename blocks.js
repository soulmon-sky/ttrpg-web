// ตัวแก้ข้อความสลับรูป (คัมภีร์โลก และรายละเอียดข้อมูล) + หน้าต่างให้ DM เขียนรายละเอียดของเผ่า คลาส ฯลฯ
import { busy, esc, pickImage, toast } from './ui.js';
import { isPic } from './scroll.js';
import { addGuide } from './guide.js';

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
  let image = e.data?.image || '', dirty = false;
  const blocks = structuredClone(e.data?.blocks || []);
  d.className = 'lover';
  d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true'); d.setAttribute('aria-label', e.name);
  d.innerHTML = `<div class="lbox"><div class="ent"><section><div class="frame"></div><div class="bar"><button type="button" class="ln" data-img></button><button type="button" class="ln" data-noimg>เอารูปออก</button></div></section>
    <section><h2>${esc(e.name)}</h2><div class="txt"><textarea data-desc rows="3" maxlength="6000" placeholder="คำอธิบาย (ขึ้นบนการ์ด)" aria-label="คำอธิบาย">${esc(e.description || '')}</textarea><div class="blks"></div></div>
      <div class="bar"><button type="button" class="ln" data-addtext>+ ข้อความ</button><button type="button" class="ln" data-addpic>+ รูป</button><span></span><button type="button" class="ln" data-x>ปิด</button><button type="button" class="ok">บันทึก</button></div></section></div></div>`;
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
  $('[data-x]').addEventListener('click', close);
  $('.ok').addEventListener('click', (ev) => busy(ev.target, async () => {
    await save({ description: $('[data-desc]').value, image, blocks: blocks.filter((b) => (b.pic ? isPic(b.img) : b.text.trim())) });
    toast('บันทึกแล้ว'); kill();
  }));
  d.addEventListener('click', (ev) => { if (ev.target === d || ev.target === d.firstChild) close(); });
  d.addEventListener('keydown', (ev) => { if (ev.key === 'Escape') { ev.stopPropagation(); close(); } });
  root.append(d);
  addGuide(d, e, kind, '.txt');
  rest.forEach((x) => { x.inert = true; });
  $('[data-x]').focus({ preventScroll: true });
}
