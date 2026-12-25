-- PIZZA-BAR | שאלוני משוב: סדנאות ואירועים
-- להריץ פעם אחת: Supabase → SQL Editor → New query → להדביק → Run (בטוח להריץ שוב)
--
-- המשתתף/הלקוח ממלא שאלון בדף ציבורי (feedback.html) ויכול רק לשלוח – דרך פונקציה אחת.
-- רק בעל החשבון (ובצוות – גם השותפים) רואים את התשובות. תשובה חדשה שולחת התראה, אם הוגדרה (ntfy / וואטסאפ).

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

drop policy if exists "owner reads feedback" on public.pb_feedback;
drop policy if exists "owner deletes feedback" on public.pb_feedback;
do $$
declare
  who text := case when to_regprocedure('public.pb_owner()') is not null then '(select public.pb_owner())' else 'auth.uid()' end;
begin
  execute format('create policy "owner reads feedback" on public.pb_feedback for select to authenticated using (owner_id = %s)', who);
  execute format('create policy "owner deletes feedback" on public.pb_feedback for delete to authenticated using (owner_id = %s)', who);
end;
$$;

revoke all on public.pb_feedback from anon;
grant select, delete on public.pb_feedback to authenticated;

-- שליחת שאלון (מהדף הציבורי, בלי כניסה)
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
  -- הגנה מהצפה: לא יותר מ-30 שאלונים בדקה לחשבון
  if (select count(*) from public.pb_feedback f where f.owner_id = owner and f.created_at > now() - interval '1 minute') >= 30 then
    raise exception 'too many';
  end if;

  insert into public.pb_feedback (owner_id, kind, ref, label, data)
    values (owner, kind, left(ref, 80), left(label, 120), answers);

  -- התראה לבעל העסק (ראו pb_notify ב-supabase-forms.sql). כשל בהתראה לא מבטל את השמירה.
  begin
    if to_regprocedure('public.pb_notify(uuid,text)') is not null then
      msg := '⭐ משוב חדש על ' || case when kind = 'workshop' then 'הסדנה' else 'האירוע' end
        || coalesce(' "' || nullif(left(label, 60), '') || '"', '')
        || ' – דירוג כללי ' || overall || '/5'
        || coalesce(' מ' || nullif(left(answers ->> 'name', 40), ''), '')
        || '. פתחו את המערכת ← משובים.';
      execute 'select public.pb_notify($1, $2)' using owner, msg;
    end if;
  exception when others then
    null;
  end;
  return 'ok';
end;
$$;

revoke all on function public.pb_submit_feedback(uuid, text, text, text, jsonb) from public;
grant execute on function public.pb_submit_feedback(uuid, text, text, text, jsonb) to anon, authenticated;
