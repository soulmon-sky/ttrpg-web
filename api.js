// คุยกับ Supabase ทั้งหมดอยู่ที่ไฟล์นี้
import { setWords } from './words.js';
import { SUPABASE_URL, SUPABASE_ANON_KEY } from './config.js';
import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.39.7/+esm';

export const configured = /^https:\/\/.+\.supabase\.co\/?$/.test(SUPABASE_URL) && SUPABASE_ANON_KEY.length > 40;
// ลิงก์อีเมลหมดอายุกลับมาพร้อม #error=... ต้องเอาออกก่อน createClient ไม่งั้นไลบรารีจะล็อกเอาต์คนที่ล็อกอินอยู่
if (/[#&]error(_code)?=/.test(location.hash)) history.replaceState(null, '', '#/login?expired=1');
export const sb = configured ? createClient(SUPABASE_URL, SUPABASE_ANON_KEY) : null;

async function q(p) {
  const { data, error } = await p;
  if (error) throw error;
  return data;
}

// ---- บัญชี ----
export const getSession = async () => (await sb.auth.getSession()).data.session;
export const onAuth = (fn) => sb.auth.onAuthStateChange((_e, s) => fn(s));
export async function signUp(email, password, displayName) {
  const { data, error } = await sb.auth.signUp({ email, password, options: { data: { display_name: displayName }, emailRedirectTo: location.origin } });
  if (error) throw error;
  return data;
}
export async function resendConfirm(email) {
  const { error } = await sb.auth.resend({ type: 'signup', email, options: { emailRedirectTo: location.origin } });
  if (error) throw error;
}
export async function signIn(email, password) {
  const { data, error } = await sb.auth.signInWithPassword({ email, password });
  if (error) throw error;
  return data;
}
export const signOut = () => sb.auth.signOut();
export const myProfile = (uid) => q(sb.from('profiles').select('id, display_name, can_dm').eq('id', uid).single());

// ---- ห้อง ----
export const myRooms = (uid) =>
  q(sb.from('room_members').select('role, rooms(id, name, invite_code, theme:rules->>theme, book:rules->book, room_members(role))').eq('user_id', uid).order('joined_at', { ascending: false }));
export const myCovers = (uid) =>
  q(sb.from('characters').select('id, name, room_id, cover:picks->cover').eq('owner_id', uid).eq('is_npc', false).order('created_at'));
export const createRoom = (name) => q(sb.rpc('create_room', { room_name: name }));
export const joinRoom = (code) => q(sb.rpc('join_room', { code }));
export const getRoom = (id) => q(sb.from('rooms').select('id, name, invite_code, owner_id, rules').eq('id', id).single());
export const members = (roomId) => q(sb.from('room_members').select('user_id, role, profiles(display_name)').eq('room_id', roomId).order('joined_at'));
export const updateRoom = (id, patch) => q(sb.from('rooms').update(patch).eq('id', id));
export const deleteRoom = async (id) => {
  if (!(await q(sb.from('rooms').delete().eq('id', id).select('id'))).length) throw new Error('ลบไม่ได้ บัญชีนี้ไม่ใช่ DM ของโลกนี้');
};
export const myRole = async (roomId, uid) =>
  (await q(sb.from('room_members').select('role').eq('room_id', roomId).eq('user_id', uid).maybeSingle()))?.role || null;

// ---- ข้อมูลเกม (DM กด + เพิ่ม) ----
// สารานุกรม (kind = beast) มีหน้าของตัวเอง ไม่ปนกับหมวดข้อมูลตัวละคร
export const categories = (roomId) =>
  q(sb.from('categories').select('*').eq('room_id', roomId).neq('kind', 'beast').order('sort').order('created_at')).then(setWords);
export const beasts = async (roomId) => {
  const cat = (await q(sb.from('categories').select('*').eq('room_id', roomId).eq('kind', 'beast').order('created_at')))[0];
  return { cat, list: cat ? await q(sb.from('entries').select('*').eq('category_id', cat.id).order('sort').order('created_at').order('id')) : [] };
};
export const addCategory = (row) => q(sb.from('categories').insert(row).select().single());
export const updateCategory = (id, patch) => q(sb.from('categories').update(patch).eq('id', id));
export const deleteCategory = (id) => q(sb.from('categories').delete().eq('id', id));

export const entries = async (roomId) => {
  const all = [];
  // Supabase returns at most 1000 rows per request
  for (;;) {
    const page = await q(sb.from('entries').select('*').eq('room_id', roomId)
      .order('sort').order('created_at').order('id').range(all.length, all.length + 999));
    all.push(...page);
    if (page.length < 1000) return all;
  }
};
export const addEntry = (row) => q(sb.from('entries').insert(row).select().single());
export const saveEntries = (rows) => q(sb.from('entries').upsert(rows)); // id ซ้ำ = ทับ
export const updateEntry = (id, patch) => q(sb.from('entries').update(patch).eq('id', id));
export const deleteEntry = (id) => q(sb.from('entries').delete().eq('id', id));

// ---- ตัวละคร ----
export const characters = (roomId) =>
  q(sb.from('characters').select('*, profiles(display_name)').eq('room_id', roomId).order('created_at'));
export const getCharacter = (id) => q(sb.from('characters').select('*, profiles(display_name)').eq('id', id).single());
export const addCharacter = (row) => q(sb.from('characters').insert(row).select().single());
export const updateCharacter = (id, patch) => q(sb.from('characters').update(patch).eq('id', id));

// อ่านล่าสุดก่อนเขียนเสมอ จะได้ไม่ทับที่แก้จากหน้าอื่น
export const patchRules = async (roomId, patch) => {
  const rules = { ...((await getRoom(roomId)).rules || {}), ...patch };
  await updateRoom(roomId, { rules });
  return rules;
};
export const patchPicks = async (charId, patch) => {
  const picks = { ...(await getCharacter(charId)).picks, ...patch };
  await updateCharacter(charId, { picks });
  return (await getCharacter(charId)).picks; // ฐานข้อมูลใส่ของเข้ากระเป๋าให้ตอนบันทึก
};

// ---- ข้อความ/ข้อเสนอจากผู้เล่น ----
export const proposals = (roomId) =>
  q(sb.from('proposals').select('*, profiles(display_name)').eq('room_id', roomId).order('created_at', { ascending: false }));
export const addProposal = (row) => q(sb.from('proposals').insert(row));
export const updateProposal = (id, patch) => q(sb.from('proposals').update(patch).eq('id', id));

// ---- ร้านค้า/ตลาดมืด (เงินกับกระเป๋าแก้ได้ผ่านฟังก์ชันในฐานข้อมูลเท่านั้น) ----
export const rpc = (fn, args) => q(sb.rpc(fn, args));
export const wallets = (roomId) => rpc('shop_wallets', { rid: roomId });

// ---- ระบบสุ่ม (เขียนได้ผ่าน draw_roll เท่านั้น) ----
export const myDraws = async (roomId, uid) => (await q(sb.from('draws').select('used, got').eq('room_id', roomId).eq('user_id', uid).maybeSingle())) || { used: 0, got: {} };
export const countDraws = async (roomId) => (await q(sb.from('draws').select('user_id').eq('room_id', roomId))).length;
export const clearDraws = (roomId) => q(sb.from('draws').delete().eq('room_id', roomId));
export const roll = (roomId, k, pool, n, m) => rpc('draw_roll', { rid: roomId, k, pool, n, m });

// ---- รูปไอคอน ----
export async function uploadIcon(blob, uid) {
  const path = `${uid}/${crypto.randomUUID()}.webp`;
  const { error } = await sb.storage.from('icons').upload(path, blob, { contentType: blob.type, cacheControl: '31536000' });
  if (error) throw error;
  return sb.storage.from('icons').getPublicUrl(path).data.publicUrl;
}
