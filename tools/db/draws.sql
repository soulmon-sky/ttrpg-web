-- ระบบสุ่ม: ใส่ในฐานข้อมูลแล้ว (migration character_draws) เก็บไว้อ้างอิงและทดสอบ
create table public.draws (
  room_id uuid not null references public.rooms(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  used int not null default 0,
  got jsonb not null default '{}',
  primary key (room_id, user_id)
);
create index draws_user on public.draws (user_id);
alter table public.draws enable row level security;
revoke all on public.draws from anon, authenticated;
grant select, delete on public.draws to authenticated;
create policy draws_select on public.draws for select to authenticated using ((user_id = (select auth.uid()) and is_room_member(room_id)) or is_room_dm(room_id));
create policy draws_delete on public.draws for delete to authenticated using (is_room_dm(room_id));

-- สุ่มของสร้างตัวละคร: k = หมวด, pool = ที่มีสิทธิ์ออก, n = ต้องมีทั้งหมดกี่อัน, m = สุ่มครั้งละกี่อัน
-- ยังได้ไม่ครบ n = ฟรี, ครบแล้ว = สุ่มใหม่ ใช้สิทธิ์ 1 ครั้ง (นับรวมทุกหมวด); ของเก่าไม่หาย
create function public.draw_roll(rid uuid, k text, pool text[], n int, m int) returns jsonb
language plpgsql security definer set search_path = public as $$
declare d jsonb; mode text; row draws; had jsonb; have text[]; fresh text[]; take int; kd text;
begin
  if auth.uid() is null or not public.is_room_member(rid) then raise exception 'ยังไม่ได้อยู่ในห้องนี้'; end if;
  if k not in ('race','sub','class','stats','prof','skill','spell') or n not between 1 and 60 or m not between 1 and 2 or coalesce(cardinality(pool), 0) not between 1 and 2000 then raise exception 'สุ่มไม่ได้ ลองโหลดหน้าใหม่'; end if;
  select rules->'draw' into d from rooms where id = rid;
  mode := d->'how'->>(case when k = 'sub' then 'race' else k end);
  if mode is null or mode not in ('card','die') or not coalesce((d->>mode)::boolean, false) then raise exception 'DM ปิดการสุ่มหมวดนี้แล้ว'; end if;
  if exists (select 1 from characters where room_id = rid and owner_id = auth.uid() and not is_npc) then raise exception 'สร้างตัวละครไปแล้ว'; end if;
  if k = 'stats' then
    if exists (select 1 from unnest(pool) x where x !~ '^s[0-9a-z]{1,20}x[0-9]{1,2}$') then raise exception 'สุ่มไม่ได้ ลองโหลดหน้าใหม่'; end if;
  else
    kd := case when k = 'sub' then 'race' else k end;
    select coalesce(array_agg(distinct e.id::text), '{}') into pool from entries e join categories c on c.id = e.category_id
      where e.room_id = rid and e.id::text = any(pool) and c.kind = kd and e.visible
        and coalesce(e.data->>'onlyUser', auth.uid()::text) = auth.uid()::text;
  end if;
  insert into draws (room_id, user_id) values (rid, auth.uid()) on conflict do nothing;
  select * into row from draws where room_id = rid and user_id = auth.uid() for update;
  had := coalesce(row.got->k, '[]');
  select coalesce(array_agg(v), '{}') into have from jsonb_array_elements_text(had) v where v = any(pool);
  if cardinality(have) < n then take := least(m, n - cardinality(have));
  else
    if row.used >= public.shop_int(d->>'again') then raise exception 'ใช้สิทธิ์สุ่มใหม่หมดแล้ว'; end if;
    take := m; row.used := row.used + 1;
  end if;
  select coalesce(array_agg(x), '{}') into fresh from (select x from unnest(pool) x where not x = any(have) order by random() limit take) q;
  if cardinality(fresh) = 0 then raise exception 'ไม่มีอันใหม่ให้สุ่มแล้ว'; end if;
  row.got := row.got || jsonb_build_object(k, had || to_jsonb(fresh));
  update draws set used = row.used, got = row.got where room_id = rid and user_id = auth.uid();
  return jsonb_build_object('used', row.used, 'got', row.got, 'fresh', to_jsonb(fresh));
end $$;
revoke all on function public.draw_roll(uuid, text, text[], int, int) from public, anon;
grant execute on function public.draw_roll(uuid, text, text[], int, int) to authenticated;
