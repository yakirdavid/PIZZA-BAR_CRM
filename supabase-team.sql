-- PIZZA-BAR | צוות: כמה משתמשים עובדים על אותם נתונים (למשל שני שותפים)
-- להריץ פעם אחת: Supabase → SQL Editor → New query → להדביק → Run
-- (בטוח להריץ שוב). צריך שכבר הורצו supabase.sql, ואם יש – גם supabase-forms.sql.
--
-- איך זה עובד: יש "בעל חשבון" (מי שהקים את המערכת) ו"חברי צוות" שהוא מוסיף ממסך ההגדרות.
-- חבר צוות רואה ועורך את הנתונים של בעל החשבון – הצעות, הזמנות, טפסים, מספור וקבצי PDF.
-- כל אחד נכנס עם אימייל וסיסמה משלו. הסרת חבר צוות מבטלת לו את הגישה מיד.

create table if not exists public.pb_team (
  member_id uuid primary key references auth.users (id) on delete cascade,
  owner_id uuid not null references auth.users (id) on delete cascade,
  email text,
  created_at timestamptz not null default now(),
  check (member_id <> owner_id)
);

alter table public.pb_team enable row level security;

drop policy if exists "team visible" on public.pb_team;
create policy "team visible" on public.pb_team
  for select to authenticated
  using (owner_id = auth.uid() or member_id = auth.uid());

drop policy if exists "owner removes member" on public.pb_team;
create policy "owner removes member" on public.pb_team
  for delete to authenticated
  using (owner_id = auth.uid());

revoke all on public.pb_team from anon;
grant select, delete on public.pb_team to authenticated;

-- של מי הנתונים: לחבר צוות – של בעל החשבון; לכל אחד אחר – שלו עצמו
create or replace function public.pb_owner()
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select coalesce((select t.owner_id from public.pb_team t where t.member_id = auth.uid()), auth.uid());
$$;

-- למערכת: מי בעל הנתונים, והאם המשתמש המחובר הוא חבר צוות
create or replace function public.pb_workspace()
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select jsonb_build_object(
    'owner_id', public.pb_owner(),
    'member', exists (select 1 from public.pb_team t where t.member_id = auth.uid())
  );
$$;

-- בעל החשבון מוסיף חבר צוות לפי אימייל (המשתמש צריך להיות קיים ב-Authentication → Users)
create or replace function public.pb_add_member(member_email text)
returns jsonb
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  me uuid := auth.uid();
  m uuid;
  mail text := lower(trim(coalesce(member_email, '')));
  current_owner uuid;
begin
  if me is null then
    raise exception 'not signed in';
  end if;
  if exists (select 1 from public.pb_team where member_id = me) then
    raise exception 'members cannot add members';
  end if;
  select u.id into m from auth.users u where lower(u.email) = mail;
  if m is null then
    raise exception 'user not found';
  end if;
  if m = me then
    raise exception 'cannot add yourself';
  end if;
  if exists (select 1 from public.pb_team where owner_id = m) then
    raise exception 'user has a team';
  end if;
  select owner_id into current_owner from public.pb_team where member_id = m;
  if current_owner is not null and current_owner <> me then
    raise exception 'user is in another team';
  end if;
  insert into public.pb_team (member_id, owner_id, email)
    values (m, me, mail)
    on conflict (member_id) do update set email = excluded.email;
  return jsonb_build_object('member_id', m, 'email', mail);
end;
$$;

revoke all on function public.pb_owner() from public;
revoke all on function public.pb_workspace() from public;
revoke all on function public.pb_add_member(text) from public;
grant execute on function public.pb_owner() to authenticated;
grant execute on function public.pb_workspace() to authenticated;
grant execute on function public.pb_add_member(text) to authenticated;

-- ---------------------------------------------------------------
-- הנתונים: הגישה לפי בעל החשבון במקום לפי המשתמש המחובר
alter table public.pb_docs alter column user_id set default public.pb_owner();

drop policy if exists "own rows" on public.pb_docs;
create policy "own rows" on public.pb_docs
  for all to authenticated
  using (user_id = (select public.pb_owner()))
  with check (user_id = (select public.pb_owner()));

-- מספור ההצעות משותף לכל הצוות
create or replace function public.pb_next_number(start_at int)
returns int
language plpgsql
security invoker
as $$
declare n int;
begin
  insert into public.pb_docs (user_id, kind, id, data)
  values (public.pb_owner(), 'counter', 'quote', to_jsonb(start_at))
  on conflict (user_id, kind, id) do update
    set data = to_jsonb(greatest((public.pb_docs.data)::int + 1, start_at)),
        updated_at = now()
  returning (data)::int into n;
  return n;
end;
$$;

grant execute on function public.pb_next_number(int) to authenticated;

-- טופסי בחירת המנות (אם הותקנו)
do $$
begin
  if to_regclass('public.pb_forms') is not null then
    execute 'alter table public.pb_forms alter column user_id set default public.pb_owner()';
    execute 'drop policy if exists "own forms" on public.pb_forms';
    execute 'create policy "own forms" on public.pb_forms for all to authenticated
             using (user_id = (select public.pb_owner())) with check (user_id = (select public.pb_owner()))';
  end if;
end;
$$;

-- קבצי ה-PDF לשליחה ללקוח: נשמרים בתיקייה של בעל החשבון
do $$
begin
  if exists (select 1 from storage.buckets where id = 'quotes') then
    execute 'drop policy if exists "pb upload own quote pdfs" on storage.objects';
    execute 'create policy "pb upload own quote pdfs" on storage.objects for insert to authenticated
             with check (bucket_id = ''quotes'' and (storage.foldername(name))[1] = (select public.pb_owner())::text)';
  end if;
end;
$$;
