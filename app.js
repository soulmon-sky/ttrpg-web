import * as api from './api.js';
import { SITE_NAME } from './config.js';
import { closeFullScreen, esc, thaiError } from './ui.js';
import * as authView from './view-auth.js';
import * as roomsView from './view-rooms.js';
import * as roomView from './view-room.js';
import * as dataView from './view-data.js';
import * as creatorView from './view-creator.js';
import * as bookView from './view-book.js';
import * as welcomeView from './view-welcome.js';

const view = document.getElementById('view');
const top = document.getElementById('top');
const ctx = { user: null, profile: null };
let runId = 0;

export const go = (hash) => { location.hash = hash; };

function drawTop() {
  top.innerHTML = `
    <a class="brand" href="#/"><svg width="40" height="40" viewBox="0 0 40 40" aria-hidden="true"><polygon points="20,2 36,11 36,29 20,38 4,29 4,11" fill="#f6ecd2" stroke="#1f130b" stroke-width="2"/><polygon points="20,2 36,29 4,29" fill="none" stroke="#1f130b" stroke-width="1.5"/><text x="20" y="25" text-anchor="middle" font-size="10" font-family="Cinzel,serif" fill="#1f130b">20</text></svg><span>${esc(SITE_NAME)}</span></a>
    ${ctx.user ? `<div class="who"><span>${esc(ctx.profile?.display_name || '')}</span><button class="btn small ghost" id="out">ออกจากระบบ</button></div>` : ''}`;
  document.getElementById('out')?.addEventListener('click', async () => { await api.signOut(); go('#/login'); });
}

function parseHash() {
  const [path, qs] = (location.hash || '#/').slice(1).split('?');
  return { parts: path.split('/').filter(Boolean), qs: new URLSearchParams(qs || '') };
}

async function route() {
  const id = ++runId;
  const alive = () => id === runId;
  document.title = SITE_NAME;
  try {
    if (!api.configured) {
      closeFullScreen();
      top.innerHTML = '';
      view.innerHTML = `<section class="notice"><h1>ยังไม่ได้ตั้งค่าเว็บ</h1>
        <p>เปิดไฟล์ <b>config.js</b> แล้วใส่ Project URL กับ anon public key จาก Supabase ตามคู่มือ</p></section>`;
      return;
    }
    const session = await api.getSession();
    if (!alive()) return;
    ctx.user = session?.user || null;
    if (ctx.user && ctx.profile?.id !== ctx.user.id) ctx.profile = await api.myProfile(ctx.user.id);
    if (!ctx.user) ctx.profile = null;
    if (!alive()) return;
    drawTop();

    const { parts, qs } = parseHash();
    const [a, b, c] = parts;
    if (!ctx.user) { if (a !== 'login') return go('#/login'); }
    else if (a === 'login') return go('#/welcome');

    closeFullScreen();
    const env = { el: view, ctx, alive, go, id: b, qs };
    if (a === 'login') authView.render(env);
    else if (a === 'welcome') welcomeView.render(env);
    else if (a === 'room' && b && !c) await roomView.render(env);
    else if (a === 'room' && b && c === 'data') await dataView.render(env);
    else if (a === 'room' && b && (c === 'new' || c === 'npc')) await creatorView.render({ ...env, roomId: b, npc: c === 'npc' });
    else if (a === 'char' && b && !c) await bookView.render(env);
    else if (a === 'char' && b && c === 'edit') await creatorView.render({ ...env, charId: b });
    else await roomsView.render(env);
  } catch (e) {
    if (!alive()) return;
    closeFullScreen();
    console.error(e);
    view.innerHTML = `<section class="notice"><h1>มีบางอย่างผิดพลาด</h1><p>${esc(thaiError(e))}</p>
      <p><a class="btn" href="#/">กลับหน้าแรก</a> <button class="btn ghost" id="retry">ลองใหม่</button></p></section>`;
    document.getElementById('retry')?.addEventListener('click', route);
  }
}

addEventListener('hashchange', route);
if (api.configured) api.onAuth(() => { if (!location.hash.startsWith('#/login')) return; route(); });
route();
