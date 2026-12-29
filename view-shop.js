// ร้านค้าของโลก + ตลาดมืด (ตามแบบร่าง ShopPlayer / ShopDm / ShopDark)
import { W } from './words.js';
import * as api from './api.js';
import { busy, esc, isSmall, page, toast } from './ui.js';
import { catSet, coins, copper, mayBuy, parseRules } from './logic.js';
import { openTo } from './char.js';
import { dress, toBook, worldBook } from './cover.js';

const PER = 8;
const ofKind = (entries, cats, kind) => entries.filter((e) => cats.find((c) => c.id === e.category_id)?.kind === kind);
// ของที่ยังไม่ใส่รูป: ใช้รูปวาดตามชื่อ (items.webp 5×2) ไม่เข้าพวกไหน = ถุง
const DRAWN = [/ดาบ|มีด|กริช|sword|dagger|blade/i, /ธนู|หน้าไม้|bow/i, /โล่|shield/i, /ยา|น้ำ|potion|elixir/i, /เชือก|rope/i, /คบ|ไฟ|ตะเกียง|torch/i, /แหวน|สร้อย|ring/i, /เกราะ|เสื้อ|ชุด|armou?r/i, /พร|ปีก|เทพ|bless/i];
const art = (e, name = e?.name || '') => {
  if (e?.data?.image) return `background:url('${esc(encodeURI(decodeURI(e.data.image)))}') center/contain no-repeat`;
  const n = DRAWN.findIndex((x) => x.test(name)), k = n < 0 ? 9 : n;
  return `background:url(img/items.webp) ${(k % 5) * 25}% ${Math.floor(k / 5) * 100}%/500% 200%`;
};
const CREDIT = '<div class="credit">รูปของตัวอย่างดัดแปลงจาก game-icons.net (CC BY 3.0)</div>';
const line = (e) => e?.description?.split('\n')[0] || '';
const purse = (m) => `<div class="purse2" aria-label="เงินของฉัน">${m < 0 ? `<b>ติดลบ ${coins(-m)}</b>` : [['#e8b53a', '#8a5a10', Math.floor(m / 100), 'ทอง'], ['#c9d0d8', '#6b747e', Math.floor(m / 10) % 10, 'เงิน'], ['#d1824c', '#77401d', m % 10, 'ทองแดง']].map(([c, d, n, t]) => `<span class="coin" style="--c:${c};--d:${d}">${n} ${t}</span>`).join('')}</div>`;
const bagPanel = (bag, slots, byId) => `<h3><span>กระเป๋าของฉัน</span><span>${bag.length} / ${slots}</span></h3><div class="slots">${Array.from({ length: Math.max(slots, bag.length) }, (_, i) => `<div><i>${bag[i] ? `<span style="${art(byId(bag[i].id), bag[i].name)}"></span>` : ''}</i>${esc(bag[i]?.name || 'ว่าง')}</div>`).join('')}</div>`;
// ตู้ไม้ แถวละ 4 ชิ้น; cells = [{key,name,price,style,off}]
const cabinet = (cells, on, rows) => Array.from({ length: rows }, (_, r) => `<div class="shelfrow"><div>${cells.slice(r * 4, r * 4 + 4).map((x) => `<button type="button" class="it ${x.off ? 'no' : ''}" data-sel="${esc(x.key)}" aria-pressed="${x.key === on}"><span class="ipic" style="${x.style}"></span><span class="tag"><b>${esc(x.name)}</b><span>${x.price}</span></span></button>`).join('')}</div></div>`).join('');
const chosen = (x) => (x ? `<div class="sel"><div class="art" style="${x.style}"></div><h2>${esc(x.name)}</h2><div class="nb">${esc(x.note)}</div><b class="pr">${x.price}</b><button type="button" class="buy" data-buy ${x.why ? 'disabled' : ''}>${x.why || x.act}</button></div>` : '<div class="sel"></div>');

export async function renderPlayer({ ctx, alive, go, id }) {
  const root = page('shopx');
  const wrap = root.querySelector('.wrap');
  let pg = 0, sel = '', dressed = false, room, cats, entries, char, people;

  const load = async () => {
    let chars;
    [room, cats, entries, chars, people] = await Promise.all([api.getRoom(id), api.categories(id), api.entries(id), api.characters(id), api.wallets(id)]);
    char = chars.find((c) => c.owner_id === ctx.user.id && !c.is_npc);
    entries = openTo(entries, parseRules(room.rules), char?.picks, ctx.user.id);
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
    root.classList.toggle('dk', !!picks.market);
    if (!dressed) { dressed = true; dress(root, rules.theme, toBook('me', char.name, '', picks.cover, rules.theme, true)); }
    if (picks.market) return drawDark({ rules, picks, money, bag, slots, byId });

    const items = ofKind(entries, cats, 'item').filter((e) => copper(e.data, 'p') > 0 && e.data.dark !== '1' && !(e.data.lock === 'hide' && !mayBuy(e.data, picks)));
    const pages = Math.max(1, Math.ceil(items.length / PER));
    pg = Math.min(pg, pages - 1);
    const cells = items.slice(pg * PER, (pg + 1) * PER).map((e) => {
      const price = copper(e.data, 'p');
      const no = !mayBuy(e.data, picks) && { race: `${W.race}ของคุณซื้อไม่ได้`, class: `${W.class}ของคุณซื้อไม่ได้`, level: 'เลเวลยังไม่ถึง' }[e.data.who];
      const wait = (picks.orders || []).some((o) => o.item === e.id);
      const why = no || (wait && 'รอ DM อนุมัติ') || (bag.length >= slots && 'กระเป๋าเต็ม') || (money < price && 'เงินไม่พอ') || '';
      return { key: e.id, name: e.name, price: coins(price), style: art(e), off: !!no, why, act: e.data.ask === '1' ? 'ขอซื้อ' : 'ซื้อ', note: [line(e), e.data.ask === '1' && 'ต้องรอ DM อนุมัติ'].filter(Boolean).join(' · ') };
    });
    const x = rules.shopOpen ? cells.find((c) => c.key === sel) || cells[0] : null;
    sel = x?.key || '';
    wrap.innerHTML = `<div class="stage"><header><a class="ln" href="#/room/${id}">← สมุดของฉัน</a><h1>ร้านค้าของ ${esc(room.name)}</h1>${rules.darkOpen ? '<button type="button" class="ln red" data-enter>เข้าตลาดมืด</button>' : ''}${purse(money)}</header>
      <main class="cab">${cabinet(rules.shopOpen ? cells : [], sel, 2)}${rules.shopOpen ? (cells.length ? '' : '<div class="shutsign">ยังไม่มีของขาย</div>') : '<div class="shutsign" role="status">ร้านปิดอยู่<small>รอ DM เปิดร้าน</small></div>'}</main>
      ${pages > 1 && rules.shopOpen ? `<div class="pg2"><button type="button" class="ln" data-pg="-1" ${pg ? '' : 'disabled'}>◀ หน้าก่อน</button><span>${pg + 1} / ${pages}</span><button type="button" class="ln" data-pg="1" ${pg < pages - 1 ? '' : 'disabled'}>หน้าถัดไป ▶</button></div>` : ''}
      <aside class="slipnote" data-paper>${chosen(x)}${bagPanel(bag, slots, byId)}<h3>เงินของแต่ละคน</h3><div class="folk2">${people.map((m) => `<div class="pp"><span>${esc(m.name)}</span><b>${coins(m.money)}</b></div>`).join('')}</div></aside>${CREDIT}</div>`;
    on('[data-sel]', (b) => { sel = b.dataset.sel; draw(); wrap.querySelector(`[data-sel="${CSS.escape(sel)}"]`)?.focus({ preventScroll: true }); if (isSmall()) wrap.querySelector('.sel').scrollIntoView({ block: 'center', behavior: 'smooth' }); });
    on('[data-pg]', (b) => { pg += +b.dataset.pg; sel = ''; draw(); });
    on('[data-enter]', (b) => {
      if (!confirm('เข้าตลาดมืด?\nเข้าแล้วต้องซื้อของอย่างน้อย 1 ชิ้นถึงจะออกได้ เงินอาจติดลบ')) return;
      act(b, () => api.rpc('dark_enter', { cid: char.id }));
    });
    on('[data-buy]', (b) => {
      const e = byId(sel);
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
    const cells = stock.map((x, i) => ({ key: String(i), name: x.name, price: coins(x.price), style: art(byId(x.id), x.name), off: x.sold, note: x.dark ? line(byId(x.id)) : 'ของร้านปกติ ราคา 2 เท่า',
      why: x.sold ? 'ซื้อแล้ว' : full ? 'กระเป๋าเต็ม' : rules.darkOpen ? '' : 'ตลาดมืดปิดแล้ว', act: money < x.price ? 'ซื้อ (เงินจะติดลบ)' : 'ซื้อ' }));
    const x = cells.find((c) => c.key === sel) || cells[0];
    sel = x?.key || '';
    wrap.innerHTML = `<div class="stage"><header><button type="button" class="ln" data-leave ${canLeave ? '' : 'disabled'}>${canLeave ? '← ออกจากตลาดมืด' : 'ยังออกไม่ได้'}</button><h1>ตลาดมืด</h1>${purse(money)}</header>
      <div role="status" class="dwarn">${canLeave ? (bought ? 'ซื้อของแล้ว กดออกได้' : 'ซื้อต่อไม่ได้ กดออกได้') : 'ต้องซื้อของอย่างน้อย 1 ชิ้นถึงจะออกได้ เงินไม่พอก็ซื้อได้ แต่เงินจะติดลบ'}</div>
      <main class="cab">${cabinet(cells, sel, Math.max(1, Math.ceil(cells.length / 4)))}</main>
      <div class="dreroll"><button type="button" class="buy" data-reroll ${!rules.darkOpen || money < fee ? 'disabled' : ''}>สุ่มใหม่ (เสีย ${coins(fee)})</button></div>
      <aside class="slipnote" data-paper>${chosen(x)}${bagPanel(bag, slots, byId)}<small>กระเป๋าเต็มหรือเงินติดลบ เข้าตลาดมืดครั้งต่อไปไม่ได้</small></aside>${CREDIT}</div>`;
    on('[data-sel]', (b) => { sel = b.dataset.sel; draw(); wrap.querySelector(`[data-sel="${sel}"]`)?.focus({ preventScroll: true }); if (isSmall()) wrap.querySelector('.sel').scrollIntoView({ block: 'center', behavior: 'smooth' }); });
    on('[data-leave]', (b) => act(b, () => api.rpc('dark_leave', { cid: char.id })));
    on('[data-reroll]', (b) => act(b, () => api.rpc('dark_reroll', { cid: char.id })));
    on('[data-buy]', (b) => {
      const x = stock[+sel];
      if (!confirm(`ซื้อ "${x.name}" ราคา ${coins(x.price)}?${money < x.price ? `\nเงินจะติดลบเป็น ${coins(money - x.price)}` : ''}`)) return;
      act(b, () => api.rpc('dark_buy', { cid: char.id, n: +sel }));
    });
  };

  const on = (sel, fn) => wrap.querySelectorAll(sel).forEach((n) => n.addEventListener('click', () => fn(n)));
  await load();
  if (alive()) draw();
}

export async function renderDm({ alive, id }) {
  const [room, cats, entries, chars] = await Promise.all([api.getRoom(id), api.categories(id), api.entries(id), api.characters(id)]);
  if (!alive()) return;
  const root = page('shopx');
  const wrap = root.querySelector('.wrap');
  const rules = parseRules(room.rules);
  dress(root, rules.theme, worldBook({ id, name: room.name, book: rules.book, theme: rules.theme }));
  const itemCat = cats.find((c) => c.kind === 'item');
  const edit = (e) => `#/room/${id}/add?from=shop&cat=${e.category_id}&entry=${e.id}`;
  const add = (extra = '') => (itemCat ? `#/room/${id}/add?from=shop&cat=${itemCat.id}${extra}` : '');
  const name = (x) => entries.find((e) => e.id === x)?.name;

  const draw = () => {
    const items = ofKind(entries, cats, 'item');
    const normal = items.filter((e) => e.data.dark !== '1');
    const dark = items.filter((e) => e.data.dark === '1');
    const givers = [...ofKind(entries, cats, 'race'), ...ofKind(entries, cats, 'class'), ...cats.filter((c) => catSet(c).pick && catSet(c).parts.some((k) => k === 'money' || k === 'gear')).flatMap((c) => entries.filter((e) => e.category_id === c.id))];
    const who = (d) => (d.who === 'level' ? `เลเวล ${d.whoLevel || 1}+` : d.who ? `${(d.whoList || []).map(name).filter(Boolean).join(', ') || '?'}เท่านั้น` : 'ทุกคน');
    const price = (e) => (copper(e.data, 'p') ? coins(copper(e.data, 'p')) : 'ยังไม่ตั้งราคา (ไม่ขาย)');
    const waiting = chars.reduce((n, c) => n + (c.picks.orders?.length || 0), 0);
    const top = wrap.querySelector('.ledger')?.scrollTop || 0;
    wrap.innerHTML = `<div class="stage"><header><a class="ln" href="#/room/${id}">← ห้อง DM</a><h1>ร้านค้าของ ${esc(room.name)}</h1><span class="end">${rules.shopOpen ? 'ร้านเปิดอยู่' : 'ร้านปิดอยู่'}</span><button type="button" class="ln" data-open="shopOpen">${rules.shopOpen ? 'ปิดร้าน' : 'เปิดร้าน'}</button></header>
      <main class="slipnote book" data-paper>
        <div class="lh"><h2>สมุดบัญชีของในร้าน</h2>${itemCat ? `<a class="ln" href="${add()}">+ เพิ่มของ</a>` : ''}</div>
        <div class="lr hd"><span></span><span>ของ</span><span>ราคา</span><span>วิธีซื้อ</span><span>ใครซื้อได้</span><span></span></div>
        <div class="ledger">${normal.map((e) => `<div class="lr"><i style="${art(e)}"></i><b>${esc(e.name)}${e.visible ? '' : ' <small>(ซ่อนอยู่)</small>'}</b><span>${price(e)}</span><button type="button" class="ln ${e.data.ask === '1' ? 'wait' : ''}" data-ask="${e.id}">${e.data.ask === '1' ? 'ต้องรอ DM' : 'ซื้อได้เลย'}</button><span>${esc(who(e.data))}</span><a class="ln" href="${edit(e)}">แก้</a></div>`).join('') || `<p>${itemCat ? 'ยังไม่มีของ กด + เพิ่มของ' : `ยังไม่มีหมวด${W.item}ในโลกนี้`}</p>`}
          <h3>เงินและของเริ่มต้น <small>(ได้ตอนสร้างตัวละครใหม่)</small></h3>${givers.map((e) => `<div class="gv"><b>${esc(e.name)}</b><span>เงินเริ่ม ${coins(copper(e.data, 'm'))} · ของฟรี: ${esc((e.data.gear || []).map(name).filter(Boolean).join(', ') || 'ไม่มี')}</span><a class="ln" href="${edit(e)}">แก้</a></div>`).join('') || `<p>ยังไม่มี${W.race}หรือ${W.class}</p>`}</div>
      </main>
      <aside class="slipnote cash" data-paper><h2>เงินของแต่ละคน</h2><div class="folk2">${chars.filter((c) => !c.is_npc).map((c) => `<div class="pp"><span>${esc(c.name)}</span><b>${coins(c.picks.money || 0)}</b></div>`).join('') || '<p>ยังไม่มีตัวละคร</p>'}</div>
        <a class="ln" href="#/room/${id}/books">ให้เงินหรือหักเงินที่สมุดผู้เล่น</a>${waiting ? `<a class="ln wait" href="#/room/${id}">มีคำขอซื้อรออยู่ ${waiting} รายการ</a>` : ''}</aside>
      <aside class="curtain"><div class="lh"><h2>ตลาดมืด</h2><button type="button" class="ln" data-open="darkOpen">${rules.darkOpen ? 'ปิดตลาดมืด' : 'เปิดตลาดมืด'}</button></div>
        <div>${rules.darkOpen ? 'เปิดอยู่ ผู้เล่นเข้าได้จากหน้าร้าน' : 'ปิดอยู่'}</div>
        <div class="fee"><span>ค่าสุ่มใหม่</span><button type="button" class="ln" data-fee="-100" aria-label="ลดค่าสุ่ม">−</button><b>${coins(rules.darkFee ?? 500)}</b><button type="button" class="ln" data-fee="100" aria-label="เพิ่มค่าสุ่ม">+</button></div>
        <div class="folk2">${dark.map((e) => `<div class="pp"><i style="${art(e)}"></i><a href="${edit(e)}">${esc(e.name)}</a><b>${price(e)}</b></div>`).join('') || '<p>ยังไม่มีของมืด</p>'}</div>
        <small>ของร้านปกติที่โผล่ในตลาดมืด คิดราคา 2 เท่าให้เอง</small>${itemCat ? `<a class="ln" href="${add('&dark=1')}">+ เพิ่มของมืด</a>` : ''}</aside>${CREDIT}</div>`;
    wrap.querySelector('.ledger').scrollTop = top;
    const on = (sel, fn) => wrap.querySelectorAll(sel).forEach((n) => n.addEventListener('click', () => busy(n, async () => { await fn(n); draw(); })));
    const setRules = async (patch) => { Object.assign(rules, await api.patchRules(id, { darkFee: rules.darkFee ?? 500, ...patch })); };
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
