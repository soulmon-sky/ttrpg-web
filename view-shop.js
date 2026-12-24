// ร้านค้าของโลก + ตลาดมืด (ตามแบบร่าง ShopPlayer / ShopDm / ShopDark)
import * as api from './api.js';
import { busy, esc, fullScreen, toast } from './ui.js';
import { coins, copper, mayBuy, parseRules } from './logic.js';
import { ribbons } from './book.js';

const PER = 8;
const ofKind = (entries, cats, kind) => entries.filter((e) => cats.find((c) => c.id === e.category_id)?.kind === kind);
const thumb = (e) => (e?.data?.image ? `<img src="${esc(e.data.image)}" alt="">` : '<div class="noimg" aria-hidden="true">รูปของ</div>');
const line = (e) => e?.description?.split('\n')[0] || '';
const bagPanel = (bag, slots) => `<b class="big">กระเป๋าของฉัน ${bag.length}/${slots}</b>${Array.from({ length: Math.max(slots, bag.length) }, (_, i) => `<div class="slot">${esc(bag[i]?.name || 'ว่าง')}</div>`).join('')}`;

export async function renderPlayer({ ctx, alive, go, id }) {
  const root = fullScreen('shop', '<div class="wrap"></div>');
  const wrap = root.querySelector('.wrap');
  let pg = 0, room, cats, entries, char, people;

  const load = async () => {
    let chars;
    [room, cats, entries, chars, people] = await Promise.all([api.getRoom(id), api.categories(id), api.entries(id), api.characters(id), api.wallets(id)]);
    char = chars.find((c) => c.owner_id === ctx.user.id && !c.is_npc);
  };
  // ทำรายการเสร็จ (หรือพลาด) อ่านของจริงจากฐานข้อมูลใหม่เสมอ
  const act = (b, fn) => busy(b, async () => {
    try { await fn(); } finally { await load(); if (alive()) draw(); }
  });

  const draw = () => {
    if (!char) return go(`#/room/${id}`);
    const rules = parseRules(room.rules);
    const picks = char.picks;
    const money = picks.money || 0;
    const bag = picks.bag || [];
    const slots = rules.itemSlots;
    const byId = (x) => entries.find((e) => e.id === x);
    root.classList.toggle('dark', !!picks.market);
    if (picks.market) return drawDark({ rules, picks, money, bag, slots, byId });

    const items = ofKind(entries, cats, 'item').filter((e) => copper(e.data, 'p') > 0 && e.data.dark !== '1' && !(e.data.lock === 'hide' && !mayBuy(e.data, picks)));
    const pages = Math.max(1, Math.ceil(items.length / PER));
    pg = Math.min(pg, pages - 1);
    const card = (e) => {
      const price = copper(e.data, 'p');
      const no = !mayBuy(e.data, picks) && { race: 'เผ่าของคุณซื้อไม่ได้', class: 'คลาสของคุณซื้อไม่ได้', level: 'เลเวลยังไม่ถึง' }[e.data.who];
      const wait = (picks.orders || []).some((o) => o.item === e.id);
      const why = no || (wait && 'รอ DM อนุมัติ') || (bag.length >= slots && 'กระเป๋าเต็ม') || (money < price && 'เงินไม่พอ');
      return `<article class="good">${thumb(e)}<b>${esc(e.name)}</b><small>${esc(line(e))}${e.data.ask === '1' ? ' · ต้องรอ DM' : ''}</small><span class="price">${coins(price)}</span>
        <button type="button" data-buy="${e.id}" ${why ? 'disabled' : ''}>${why || (e.data.ask === '1' ? 'ขอซื้อ' : 'ซื้อ')}</button></article>`;
    };
    wrap.innerHTML = `<div class="awning" aria-hidden="true"></div>
      <div class="stop"><a class="sbtn" href="#/room/${id}">← กลับสมุดตัวละคร</a><h1>ร้านค้าของโลก</h1>
        ${rules.darkOpen ? '<button type="button" class="sbtn night" data-enter>เข้าตลาดมืด</button>' : ''}
        <div class="pills">${money < 0 ? `<span class="g">ติดลบ ${coins(-money)}</span>` : `<span class="g">ทอง ${Math.floor(money / 100)}</span><span class="s">เงิน ${Math.floor(money / 10) % 10}</span><span class="c">ทองแดง ${money % 10}</span>`}</div></div>
      <div class="floor">
        <div class="shelves">${!rules.shopOpen ? '<p class="closed">ร้านปิดอยู่ รอ DM เปิด</p>' : `<div class="goods">${items.slice(pg * PER, (pg + 1) * PER).map(card).join('') || '<p class="closed">ยังไม่มีของขาย</p>'}</div>
          ${pages > 1 ? `<div class="pager"><button type="button" class="sbtn" data-pg="-1" ${pg ? '' : 'disabled'}>◀</button><span>หน้า ${pg + 1} / ${pages}</span><button type="button" class="sbtn" data-pg="1" ${pg < pages - 1 ? '' : 'disabled'}>▶</button></div>` : ''}`}</div>
        <aside>${bagPanel(bag, slots)}
          <div class="people"><b>เงินของแต่ละคน</b>${people.map((m) => `<div><span>${esc(m.name)}</span><span>${coins(m.money)}</span></div>`).join('')}</div></aside>
      </div>`;
    on('[data-pg]', (b) => { pg += +b.dataset.pg; draw(); });
    on('[data-enter]', (b) => {
      if (!confirm('เข้าตลาดมืด?\nเข้าแล้วต้องซื้อของอย่างน้อย 1 ชิ้นถึงจะออกได้ เงินอาจติดลบ')) return;
      act(b, () => api.rpc('dark_enter', { cid: char.id }));
    });
    on('[data-buy]', (b) => {
      const e = byId(b.dataset.buy);
      if (!confirm(`${e.data.ask === '1' ? 'ขอซื้อ' : 'ซื้อ'} "${e.name}" ราคา ${coins(copper(e.data, 'p'))}?`)) return;
      act(b, async () => {
        const r = await api.rpc('shop_buy', { cid: char.id, iid: e.id });
        toast(r === 'ask' ? 'ส่งคำขอให้ DM แล้ว' : 'ซื้อแล้ว');
      });
    });
  };

  const drawDark = ({ rules, picks, money, bag, slots, byId }) => {
    const { stock, bought } = picks.market;
    const full = bag.length >= slots;
    const fee = rules.darkFee || 0;
    const canLeave = bought || full || !rules.darkOpen;
    wrap.innerHTML = `<div class="stop"><button type="button" class="sbtn" data-leave ${canLeave ? '' : 'disabled'}>← ออกจากตลาดมืด</button><h1>ตลาดมืด</h1>
        <div class="pills"><span class="g">เงินของฉัน ${coins(money)}</span></div></div>
      <p class="warn" role="status">${canLeave ? (bought ? 'ซื้อของแล้ว กดออกได้' : 'ซื้อต่อไม่ได้ กดออกได้') : 'คำเตือน: ต้องซื้อของอย่างน้อย 1 ชิ้นถึงจะออกได้ เงินไม่พอก็ซื้อได้ แต่เงินจะติดลบ'}</p>
      <div class="floor">
        <div class="shelves"><div class="goods">${stock.map((x, i) => `<article class="good ${x.dark ? 'cursed' : ''}">${thumb(byId(x.id))}<b>${esc(x.name)}</b><small>${x.dark ? esc(line(byId(x.id))) : 'ของร้านปกติ · ราคา 2 เท่า'}</small><span class="price">${coins(x.price)}</span>
            <button type="button" data-take="${i}" ${x.sold || full || !rules.darkOpen ? 'disabled' : ''}>${x.sold ? 'ซื้อแล้ว' : full ? 'กระเป๋าเต็ม' : money < x.price ? 'ซื้อ (ติดลบ)' : 'ซื้อ'}</button></article>`).join('')}</div>
          <button type="button" class="reroll" data-reroll ${!rules.darkOpen || money < fee ? 'disabled' : ''}>สุ่มใหม่ (เสีย ${coins(fee)})</button></div>
        <aside>${bagPanel(bag, slots)}<small>กระเป๋าเต็มหรือเงินติดลบ เข้าตลาดมืดครั้งต่อไปไม่ได้</small></aside>
      </div>`;
    on('[data-leave]', (b) => act(b, () => api.rpc('dark_leave', { cid: char.id })));
    on('[data-reroll]', (b) => act(b, () => api.rpc('dark_reroll', { cid: char.id })));
    on('[data-take]', (b) => {
      const x = stock[+b.dataset.take];
      if (!confirm(`ซื้อ "${x.name}" ราคา ${coins(x.price)}?${money < x.price ? `\nเงินจะติดลบเป็น ${coins(money - x.price)}` : ''}`)) return;
      act(b, () => api.rpc('dark_buy', { cid: char.id, n: +b.dataset.take }));
    });
  };

  const on = (sel, fn) => wrap.querySelectorAll(sel).forEach((n) => n.addEventListener('click', () => fn(n)));
  await load();
  if (alive()) draw();
}

export async function renderDm({ alive, id }) {
  const root = fullScreen('shop dmshop', '<div class="wrap"></div>');
  const wrap = root.querySelector('.wrap');
  const [room, cats, entries, chars] = await Promise.all([api.getRoom(id), api.categories(id), api.entries(id), api.characters(id)]);
  if (!alive()) return;
  const rules = parseRules(room.rules);
  const itemCat = cats.find((c) => c.kind === 'item');
  const edit = (e) => `#/room/${id}/add?from=shop&cat=${e.category_id}&entry=${e.id}`;
  const add = (extra = '') => (itemCat ? `#/room/${id}/add?from=shop&cat=${itemCat.id}${extra}` : '');
  const name = (x) => entries.find((e) => e.id === x)?.name;

  const draw = () => {
    const items = ofKind(entries, cats, 'item');
    const normal = items.filter((e) => e.data.dark !== '1');
    const dark = items.filter((e) => e.data.dark === '1');
    const givers = [...ofKind(entries, cats, 'race'), ...ofKind(entries, cats, 'class')];
    const who = (d) => (d.who === 'level' ? `เลเวล ${d.whoLevel || 1}+` : d.who ? `${(d.whoList || []).map(name).filter(Boolean).join(', ') || '?'}เท่านั้น` : 'ทุกคน');
    const price = (e) => (copper(e.data, 'p') ? coins(copper(e.data, 'p')) : 'ยังไม่ตั้งราคา (ไม่ขาย)');
    wrap.innerHTML = `${ribbons(id, true)}
      <div class="stop"><a class="sbtn" href="#/room/${id}">← ห้อง DM</a><h1>ร้านค้า (หน้าของ DM)</h1>
        <button type="button" class="sbtn ${rules.shopOpen ? 'yes' : 'no'}" data-open="shopOpen">${rules.shopOpen ? 'ร้านเปิดอยู่ (กดเพื่อปิด)' : 'ร้านปิดอยู่ (กดเพื่อเปิด)'}</button></div>
      <div class="floor">
        <section class="card grow">
          <div class="chead"><b class="big">ของในร้าน (ดึงจากหมวดไอเทม)</b>${itemCat ? `<a class="sbtn red" href="${add()}">+ เพิ่มของ</a>` : ''}</div>
          ${itemCat ? '' : '<p>ยังไม่มีหมวดไอเทมในโลกนี้</p>'}
          <div class="tbl"><table><thead><tr><th>ชื่อ</th><th>ราคา</th><th>วิธีซื้อ</th><th>ใครซื้อได้</th></tr></thead>
            <tbody>${normal.map((e) => `<tr><td><a href="${edit(e)}">${esc(e.name)}</a>${e.visible ? '' : ' <small>(ซ่อนอยู่)</small>'}</td><td>${price(e)}</td>
              <td><button type="button" class="sbtn ${e.data.ask === '1' ? 'gold' : ''}" data-ask="${e.id}">${e.data.ask === '1' ? 'ต้องรอ DM' : 'ซื้อได้เลย'}</button></td><td><a class="sbtn" href="${edit(e)}">${esc(who(e.data))}</a></td></tr>`).join('') || '<tr><td colspan="4">ยังไม่มีของ</td></tr>'}</tbody></table></div>
          <b>ของฟรีและเงินเริ่มต้นตามคลาส/เผ่า</b> <small>(ได้ตอนสร้างตัวละครใหม่)</small>
          ${givers.map((e) => `<div class="giver"><b>${esc(e.name)}</b><span>เงินเริ่ม ${coins(copper(e.data, 'm'))} · ของฟรี: ${esc((e.data.gear || []).map(name).filter(Boolean).join(', ') || 'ไม่มี')}</span><a class="sbtn" href="${edit(e)}">แก้</a></div>`).join('') || '<p>ยังไม่มีเผ่าหรือคลาส</p>'}
        </section>
        <div class="col">
          <section class="card"><b class="big">เงินของแต่ละคน</b>
            ${chars.filter((c) => !c.is_npc).map((c) => `<div class="wal"><b>${esc(c.name)}</b><span>${coins(c.picks.money || 0)}</span></div>`).join('') || '<p>ยังไม่มีตัวละคร</p>'}
            <a class="sbtn" href="#/room/${id}/books">เพิ่ม/ลดเงิน: เปิดสมุดผู้เล่น</a></section>
          <section class="card night">
            <div class="chead"><b class="big">ตลาดมืด</b><button type="button" class="sbtn ${rules.darkOpen ? 'yes' : 'no'}" data-open="darkOpen">${rules.darkOpen ? 'เปิดอยู่ (กดเพื่อปิด)' : 'ปิดอยู่ (กดเพื่อเปิด)'}</button></div>
            <div class="wal"><span>ค่าสุ่มใหม่</span><span class="step"><button type="button" class="sbtn" data-fee="-100" aria-label="ลดค่าสุ่ม">−</button><b>${coins(rules.darkFee ?? 500)}</b><button type="button" class="sbtn" data-fee="100" aria-label="เพิ่มค่าสุ่ม">+</button></span></div>
            <b>ความอวยพรจากพระเจ้า</b>
            ${dark.map((e) => `<div class="wal"><a href="${edit(e)}">${esc(e.name)} <small>${esc(line(e))}</small></a><span>${price(e)}</span></div>`).join('') || '<p>ยังไม่มีของมืด</p>'}
            ${itemCat ? `<a class="sbtn" href="${add('&dark=1')}">+ เพิ่มของมืด</a>` : ''}
            <small>ของในร้านปกติที่โผล่ในตลาดมืด ราคา 2 เท่าให้เอง</small></section>
        </div>
      </div>`;
    const on = (sel, fn) => wrap.querySelectorAll(sel).forEach((n) => n.addEventListener('click', () => busy(n, async () => { await fn(n); draw(); })));
    // อ่านกฎล่าสุดก่อนเขียน จะได้ไม่ทับที่แก้จากหน้าอื่น
    const setRules = async (patch) => {
      const fresh = (await api.getRoom(id)).rules || {};
      await api.updateRoom(id, { rules: { darkFee: 500, ...fresh, ...patch } });
      Object.assign(rules, { darkFee: 500, ...fresh, ...patch });
    };
    on('[data-open]', (b) => setRules({ [b.dataset.open]: !rules[b.dataset.open] }));
    on('[data-fee]', (b) => setRules({ darkFee: Math.max(0, (rules.darkFee ?? 500) + +b.dataset.fee) }));
    on('[data-ask]', async (b) => {
      const e = entries.find((x) => x.id === b.dataset.ask);
      const data = { ...e.data, ask: e.data.ask === '1' ? '' : '1' };
      await api.updateEntry(e.id, { data });
      e.data = data;
    });
  };
  draw();
}
