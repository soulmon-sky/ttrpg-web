import * as api from './api.js';
import { SITE_NAME } from './config.js';
import { closeFullScreen, esc, page, thaiError, toast } from './ui.js';
import * as landingView from './view-landing.js';
import * as authView from './view-auth.js';
import * as welcomeView from './view-welcome.js';
import * as roomsView from './view-rooms.js';
import * as dmRoomView from './view-dmroom.js';
import * as dmAddView from './view-dmadd.js';
import * as storyView from './view-story.js';
import * as charView from './view-char.js';
import * as booksView from './view-books.js';
import * as shopView from './view-shop.js';
import * as loreView from './view-lore.js';
import * as pastView from './view-past.js';
import * as modesView from './view-modes.js';
import * as partyView from './view-party.js';
import * as libraryView from './view-library.js';

const ctx = { user: null, profile: null };
let runId = 0;

export const go = (hash) => { location.hash = hash; };

function parseHash() {
  const [path, qs] = (location.hash || '#/').slice(1).split('?');
  return { parts: path.split('/').filter(Boolean), qs: new URLSearchParams(qs || '') };
}

function message(title, text) {
  page().querySelector('.wrap').innerHTML = `<section class="board narrow"><h1>${esc(title)}</h1><p>${esc(text)}</p>
    <p><a class="main" href="#/">กลับหน้าแรก</a></p></section>`;
}

async function route() {
  const id = ++runId;
  const alive = () => id === runId;
  document.title = SITE_NAME;
  try {
    if (!api.configured) return message('ยังไม่ได้ตั้งค่าเว็บ', 'ใส่ค่า Supabase ในไฟล์ config.js ก่อน');
    const session = await api.getSession();
    if (!alive()) return;
    ctx.user = session?.user || null;
    if (ctx.user && ctx.profile?.id !== ctx.user.id) ctx.profile = await api.myProfile(ctx.user.id);
    if (!ctx.user) ctx.profile = null;
    if (!alive()) return;

    const { parts, qs } = parseHash();
    const [a, b, c] = parts;
    // กดลิงก์ในอีเมลที่ใช้ไปแล้วหรือไม่ใช่ฉบับล่าสุด Supabase ส่งกลับมาพร้อม #error=...
    if (/[#&]error(_code)?=/.test(location.hash)) { toast('ลิงก์นี้หมดอายุหรือใช้ไปแล้ว ลองล็อกอินดู ถ้าเข้าไม่ได้กดส่งอีเมลอีกครั้ง', true); return go(ctx.user ? '#/' : '#/login'); }
    if (!ctx.user) { if (a && a !== 'login') return go('#/'); }
    else if (a === 'login') return go('#/welcome');

    // มาจากการกดสมุด: ค้างหน้าเดิมไว้จนหน้าใหม่พร้อม ปกจะได้ไม่หายวับ
    if (!document.body.dataset.book) closeFullScreen();
    const env = { ctx, alive, go, id: b, qs };
    if (!ctx.user) return a === 'login' ? authView.render(env) : landingView.render(env);
    if (a === 'welcome') return welcomeView.render(env);
    if (a === 'room' && b) {
      const role = await api.myRole(b, ctx.user.id);
      if (!alive()) return;
      if (!role) return message('เข้าห้องนี้ไม่ได้', 'ใส่รหัสเชิญจาก DM ที่หน้าแรกก่อน');
      if (c === 'shop') return await (role === 'dm' ? shopView.renderDm : shopView.renderPlayer)(env);
      if (role !== 'dm' || c === 'player') return await charView.render({ ...env, preview: role === 'dm' });
      if (c === 'sheet') return await charView.render({ ...env, peek: qs.get('c') });
      await ({ add: dmAddView, story: storyView, books: booksView, lore: loreView, past: pastView, modes: modesView, party: partyView, library: libraryView }[c] || dmRoomView).render(env);
    } else await roomsView.render(env);
  } catch (e) {
    if (!alive()) return;
    console.error(e);
    message('มีบางอย่างผิดพลาด', thaiError(e));
  }
}

addEventListener('hashchange', route);
if (api.configured) api.onAuth(() => { if (location.hash.startsWith('#/login')) route(); });
route();
