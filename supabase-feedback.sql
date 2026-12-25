-- PIZZA-BAR | שאלוני משוב: סדנאות ואירועים, כולל תמונות
-- להריץ פעם אחת: Supabase → SQL Editor → New query → להדביק → Run (בטוח להריץ שוב)
--
-- המשתתף/הלקוח ממלא שאלון בדף ציבורי (feedback.html), יכול רק לשלוח, ולצרף עד 30 תמונות וסרטונים.
-- הרשאות:
--   משובים ותמונות של אירועים – בעל החשבון והשותפים בצוות.
--   משובים ותמונות של סדנאות – בעל החשבון בלבד. שותפים בצוות לא רואים אותם בכלל.
-- התראות: אירוע – לערוץ ההתראות הרגיל. סדנה – לערוץ פרטי של בעל החשבון (אם הוגדר),
-- אחרת לערוץ הרגיל הודעה כללית בלי פרטים.

create table if not exists public.pb_feedback (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  owner_id uuid not null references auth.users (id) on delete cascade,
  kind text not null check (kind in ('workshop', 'event')),   -- סדנה או אירוע
  ref text check (char_length(ref) <= 80),                    -- באירוע: מזהה ההצעה
  label text check (char_length(label) <= 120),               -- שם הסדנה / תיאור האירוע
  data jsonb not null check (pg_column_size(data) <= 8000)    -- התשובות
);
create index if not exists pb_feedback_owner on public.pb_feedback (owner_id, kind, created_at desc);
alter table public.pb_feedback enable row level security;

-- הגדרות פרטיות של בעל החשבון (שותפים לא רואים): ערוץ ההתראות של הסדנאות
create table if not exists public.pb_private (
  user_id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  workshop_topic text check (char_length(workshop_topic) <= 64)
);
alter table public.pb_private enable row level security;
drop policy if exists "own private" on public.pb_private;
create policy "own private" on public.pb_private for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
revoke all on public.pb_private from anon;
grant select, insert, update, delete on public.pb_private to authenticated;

-- מי רשאי לראות משוב: סדנה – רק בעל החשבון עצמו; אירוע – גם השותפים בצוות
create or replace function public.pb_feedback_viewer(owner uuid, kind text)
returns boolean
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  me uuid := auth.uid();
  ws uuid;
begin
  if me is null or owner is null then
    return false;
  end if;
  if kind = 'workshop' then
    return owner = me;
  end if;
  if to_regprocedure('public.pb_owner()') is not null then
    execute 'select public.pb_owner()' into ws;
  else
    ws := me;
  end if;
  return owner = ws;
end;
$$;

drop policy if exists "owner reads feedback" on public.pb_feedback;
drop policy if exists "owner deletes feedback" on public.pb_feedback;
create policy "owner reads feedback" on public.pb_feedback for select to authenticated
  using (public.pb_feedback_viewer(owner_id, kind));
create policy "owner deletes feedback" on public.pb_feedback for delete to authenticated
  using (public.pb_feedback_viewer(owner_id, kind));
revoke all on public.pb_feedback from anon;
grant select, delete on public.pb_feedback to authenticated;

-- שליחת שאלון (מהדף הציבורי, בלי כניסה). מחזיר את מספר המשוב, להעלאת התמונות.
create or replace function public.pb_submit_feedback(owner uuid, kind text, ref text, label text, answers jsonb)
returns text
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  k text;
  v jsonb;
  overall int;
  msg text;
  topic text;
  new_id bigint;
begin
  if owner is null or not exists (select 1 from auth.users u where u.id = owner) then
    raise exception 'bad link';
  end if;
  if kind not in ('workshop', 'event') then
    raise exception 'bad kind';
  end if;
  if answers is null or jsonb_typeof(answers) <> 'object' or pg_column_size(answers) > 8000 then
    raise exception 'bad answers';
  end if;
  -- דירוגים 1–5 בלבד, ודירוג כללי חובה
  if jsonb_typeof(coalesce(answers -> 'ratings', '{}')) <> 'object' then
    raise exception 'bad ratings';
  end if;
  for k, v in select * from jsonb_each(coalesce(answers -> 'ratings', '{}')) loop
    if jsonb_typeof(v) <> 'number' or (v #>> '{}')::numeric not in (1, 2, 3, 4, 5) then
      raise exception 'bad rating';
    end if;
  end loop;
  overall := (answers -> 'ratings' ->> 'overall')::int;
  if overall is null then
    raise exception 'overall required';
  end if;
  if answers ? 'nps' and jsonb_typeof(answers -> 'nps') <> 'null'
     and (jsonb_typeof(answers -> 'nps') <> 'number' or (answers ->> 'nps')::numeric not between 0 and 10) then
    raise exception 'bad nps';
  end if;
  -- מספר הקבצים (תמונות וסרטונים) שיצורפו: 0–30
  if answers ? 'photos' and (jsonb_typeof(answers -> 'photos') <> 'number'
     or (answers ->> 'photos')::numeric <> trunc((answers ->> 'photos')::numeric)
     or (answers ->> 'photos')::numeric not between 0 and 30) then
    raise exception 'bad photos';
  end if;
  -- הגנה מהצפה: לא יותר מ-30 שאלונים בדקה לחשבון
  if (select count(*) from public.pb_feedback f where f.owner_id = owner and f.created_at > now() - interval '1 minute') >= 30 then
    raise exception 'too many';
  end if;

  insert into public.pb_feedback (owner_id, kind, ref, label, data)
    values (owner, kind, left(ref, 80), left(label, 120), answers - 'phone')
    returning id into new_id;

  -- התראה. כשל בהתראה לא מבטל את השמירה.
  begin
    msg := '⭐ משוב חדש על ' || case when kind = 'workshop' then 'הסדנה' else 'האירוע' end
      || coalesce(' "' || nullif(left(label, 60), '') || '"', '')
      || ' – דירוג כללי ' || overall || '/5'
      || coalesce(' מ' || nullif(left(answers ->> 'name', 40), ''), '')
      || '. פתחו את המערכת ← משובים.';
    if kind = 'workshop' then
      select nullif(trim(p.workshop_topic), '') into topic from public.pb_private p where p.user_id = owner;
      if topic is not null then
        perform net.http_post(
          url := 'https://ntfy.sh',
          body := jsonb_build_object('topic', topic, 'title', 'PIZZA-BAR – סדנאות', 'message', msg,
                                     'tags', jsonb_build_array('star'), 'priority', 4)
        );
      elsif to_regprocedure('public.pb_notify(uuid,text)') is not null then
        execute 'select public.pb_notify($1, $2)' using owner, '⭐ התקבל משוב חדש על סדנה.';
      end if;
    elsif to_regprocedure('public.pb_notify(uuid,text)') is not null then
      execute 'select public.pb_notify($1, $2)' using owner, msg;
    end if;
  exception when others then
    null;
  end;
  return new_id::text;
end;
$$;

revoke all on function public.pb_submit_feedback(uuid, text, text, text, jsonb) from public;
grant execute on function public.pb_submit_feedback(uuid, text, text, text, jsonb) to anon, authenticated;

-- ---------- תמונות וסרטונים ----------
-- תיקייה לכל משוב: <בעל החשבון>/<workshop|event>/<מספר משוב>/<קובץ>.jpg|mp4|mov|webm
-- העלאה מותרת רק למשוב שנשלח בשעה האחרונה, ועד מספר הקבצים שהוצהר בו (מקסימום 30). עד 50MB לקובץ.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('pb-feedback', 'pb-feedback', false, 52428800, array['image/jpeg', 'video/mp4', 'video/quicktime', 'video/webm'])
on conflict (id) do update set public = false, file_size_limit = 52428800,
  allowed_mime_types = array['image/jpeg', 'video/mp4', 'video/quicktime', 'video/webm'];

create or replace function public.pb_feedback_upload_ok(path text)
returns boolean
language plpgsql
stable
security definer
set search_path = public, storage
as $$
declare
  p text[] := string_to_array(path, '/');
  f public.pb_feedback;
  n int;
begin
  if path !~ '^[0-9a-f-]{36}/(workshop|event)/[0-9]{1,18}/[A-Za-z0-9_-]{1,40}\.(jpg|mp4|mov|webm)$' then
    return false;
  end if;
  select * into f from public.pb_feedback
    where id = p[3]::bigint and owner_id::text = p[1] and kind = p[2] and created_at > now() - interval '1 hour';
  if not found then
    return false;
  end if;
  select count(*) into n from storage.objects o
    where o.bucket_id = 'pb-feedback' and o.name like p[1] || '/' || p[2] || '/' || p[3] || '/%';
  return n < least(coalesce((f.data ->> 'photos')::int, 0), 30);
end;
$$;

create or replace function public.pb_feedback_photo_viewer(path text)
returns boolean
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  p text[] := string_to_array(path, '/');
begin
  if path !~ '^[0-9a-f-]{36}/(workshop|event)/' then
    return false;
  end if;
  return public.pb_feedback_viewer(p[1]::uuid, p[2]);
end;
$$;

revoke all on function public.pb_feedback_viewer(uuid, text) from public;
revoke all on function public.pb_feedback_upload_ok(text) from public;
revoke all on function public.pb_feedback_photo_viewer(text) from public;
grant execute on function public.pb_feedback_viewer(uuid, text) to authenticated;
grant execute on function public.pb_feedback_upload_ok(text) to anon, authenticated;
grant execute on function public.pb_feedback_photo_viewer(text) to authenticated;

drop policy if exists "pb feedback photo upload" on storage.objects;
drop policy if exists "pb feedback photo read" on storage.objects;
drop policy if exists "pb feedback photo delete" on storage.objects;
create policy "pb feedback photo upload" on storage.objects for insert to anon, authenticated
  with check (bucket_id = 'pb-feedback' and public.pb_feedback_upload_ok(name));
create policy "pb feedback photo read" on storage.objects for select to authenticated
  using (bucket_id = 'pb-feedback' and public.pb_feedback_photo_viewer(name));
create policy "pb feedback photo delete" on storage.objects for delete to authenticated
  using (bucket_id = 'pb-feedback' and public.pb_feedback_photo_viewer(name));
