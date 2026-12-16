-- ============================================================
-- Signr database setup
-- Paste this whole file into Supabase > SQL Editor > New query,
-- then press Run. It is safe to run more than once.
-- ============================================================

-- ---------- Tables ----------

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default 'Friend',
  created_at timestamptz not null default now()
);

create table if not exists public.lessons (
  id text primary key,
  position int not null unique,
  title text not null
);

create table if not exists public.pairs (
  id uuid primary key default gen_random_uuid(),
  invite_code text not null unique,
  user_a uuid not null references auth.users(id) on delete cascade,
  user_b uuid references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  paired_at timestamptz,
  constraint pair_needs_two_people check (user_b is null or user_a <> user_b)
);
create unique index if not exists one_pair_per_user_a on public.pairs(user_a);
create unique index if not exists one_pair_per_user_b on public.pairs(user_b);

create table if not exists public.lesson_progress (
  id uuid primary key default gen_random_uuid(),
  pair_id uuid not null references public.pairs(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  lesson_id text not null references public.lessons(id),
  score int not null default 0,
  completed_at timestamptz not null default now(),
  unique (pair_id, user_id, lesson_id)
);

create table if not exists public.nudges (
  id uuid primary key default gen_random_uuid(),
  pair_id uuid not null references public.pairs(id) on delete cascade,
  from_user uuid not null references auth.users(id) on delete cascade,
  lesson_id text,
  created_at timestamptz not null default now()
);

-- ---------- Helper functions ----------

create or replace function public.is_pair_member(p_pair uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.pairs
    where id = p_pair and (user_a = auth.uid() or user_b = auth.uid())
  );
$$;

create or replace function public.shares_pair_with(p_user uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.pairs
    where (user_a = auth.uid() and user_b = p_user)
       or (user_b = auth.uid() and user_a = p_user)
  );
$$;

-- Make a profile automatically when someone signs up
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, display_name)
  values (
    new.id,
    left(coalesce(nullif(trim(new.raw_user_meta_data->>'display_name'), ''), split_part(new.email, '@', 1), 'Friend'), 40)
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------- Pairing functions (the only way to create / join / leave a pair) ----------

create or replace function public.create_pair()
returns public.pairs language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  existing public.pairs;
  result public.pairs;
  code text;
  alphabet text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  i int;
begin
  if uid is null then raise exception 'Please sign in first.'; end if;

  select * into existing from public.pairs where user_a = uid or user_b = uid limit 1;
  if found then return existing; end if;

  loop
    code := '';
    for i in 1..6 loop
      code := code || substr(alphabet, 1 + floor(random() * length(alphabet))::int, 1);
    end loop;
    exit when not exists (select 1 from public.pairs where invite_code = code);
  end loop;

  insert into public.pairs (invite_code, user_a) values (code, uid) returning * into result;
  return result;
end;
$$;

create or replace function public.join_pair(p_code text)
returns public.pairs language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  mine public.pairs;
  target public.pairs;
begin
  if uid is null then raise exception 'Please sign in first.'; end if;

  select * into target from public.pairs
   where invite_code = upper(trim(p_code)) and user_b is null
   for update;
  if not found then
    raise exception 'That code was not found, or it has already been used.';
  end if;
  if target.user_a = uid then
    raise exception 'That is your own code. Send it to your friend instead.';
  end if;

  select * into mine from public.pairs where user_a = uid or user_b = uid limit 1;
  if found then
    if mine.user_b is not null then
      raise exception 'You already have a learning partner.';
    end if;
    -- you had an unused invite of your own; drop it and join your friend instead
    delete from public.pairs where id = mine.id;
  end if;

  update public.pairs set user_b = uid, paired_at = now()
   where id = target.id returning * into target;
  return target;
end;
$$;

create or replace function public.leave_pair()
returns void language plpgsql security definer set search_path = public as $$
begin
  delete from public.pairs where user_a = auth.uid() or user_b = auth.uid();
end;
$$;

-- ---------- The gate: no lesson until your partner has joined,
--            and no lesson until BOTH of you finished the one before ----------

create or replace function public.enforce_lesson_unlock()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  p public.pairs;
  pos int;
  prev text;
  both_done int;
begin
  select * into p from public.pairs where id = new.pair_id;
  if p.id is null or p.user_b is null then
    raise exception 'Your friend needs to join before you can start.';
  end if;
  if new.user_id not in (p.user_a, p.user_b) then
    raise exception 'You are not part of this pair.';
  end if;

  select position into pos from public.lessons where id = new.lesson_id;
  if pos is null then raise exception 'Unknown lesson.'; end if;

  if pos > 1 then
    select id into prev from public.lessons where position = pos - 1;
    select count(distinct user_id) into both_done
      from public.lesson_progress
     where pair_id = new.pair_id and lesson_id = prev;
    if both_done < 2 then
      raise exception 'This lesson opens when you have both finished the one before it.';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists lesson_unlock_gate on public.lesson_progress;
create trigger lesson_unlock_gate
  before insert on public.lesson_progress
  for each row execute function public.enforce_lesson_unlock();

-- ---------- Who can see and do what (Row Level Security) ----------

alter table public.profiles enable row level security;
alter table public.lessons enable row level security;
alter table public.pairs enable row level security;
alter table public.lesson_progress enable row level security;
alter table public.nudges enable row level security;

drop policy if exists "profiles: see yourself and your partner" on public.profiles;
create policy "profiles: see yourself and your partner" on public.profiles
  for select to authenticated using (id = auth.uid() or public.shares_pair_with(id));

drop policy if exists "profiles: create your own" on public.profiles;
create policy "profiles: create your own" on public.profiles
  for insert to authenticated with check (id = auth.uid());

drop policy if exists "profiles: edit your own" on public.profiles;
create policy "profiles: edit your own" on public.profiles
  for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

drop policy if exists "lessons: everyone signed in can read" on public.lessons;
create policy "lessons: everyone signed in can read" on public.lessons
  for select to authenticated using (true);

drop policy if exists "pairs: see your own pair" on public.pairs;
create policy "pairs: see your own pair" on public.pairs
  for select to authenticated using (user_a = auth.uid() or user_b = auth.uid());

drop policy if exists "progress: see your pair's progress" on public.lesson_progress;
create policy "progress: see your pair's progress" on public.lesson_progress
  for select to authenticated using (public.is_pair_member(pair_id));

drop policy if exists "progress: record your own" on public.lesson_progress;
create policy "progress: record your own" on public.lesson_progress
  for insert to authenticated with check (user_id = auth.uid() and public.is_pair_member(pair_id));

drop policy if exists "nudges: see your pair's nudges" on public.nudges;
create policy "nudges: see your pair's nudges" on public.nudges
  for select to authenticated using (public.is_pair_member(pair_id));

drop policy if exists "nudges: send your own" on public.nudges;
create policy "nudges: send your own" on public.nudges
  for insert to authenticated with check (from_user = auth.uid() and public.is_pair_member(pair_id));

-- ---------- Permissions on the functions ----------

revoke all on function public.create_pair() from public, anon;
revoke all on function public.join_pair(text) from public, anon;
revoke all on function public.leave_pair() from public, anon;
grant execute on function public.create_pair() to authenticated;
grant execute on function public.join_pair(text) to authenticated;
grant execute on function public.leave_pair() to authenticated;
grant execute on function public.is_pair_member(uuid) to authenticated;
grant execute on function public.shares_pair_with(uuid) to authenticated;

-- ---------- Live updates (so you see your friend finish a lesson instantly) ----------

do $$
begin
  begin alter publication supabase_realtime add table public.lesson_progress; exception when duplicate_object then null; end;
  begin alter publication supabase_realtime add table public.pairs; exception when duplicate_object then null; end;
  begin alter publication supabase_realtime add table public.nudges; exception when duplicate_object then null; end;
end $$;

-- ---------- The lesson list (must match course.js, in the same order) ----------

insert into public.lessons (id, position, title) values
  ('l01', 1, 'Hello and goodbye'),
  ('l02', 2, 'Yes, no and getting by'),
  ('l03', 3, 'Asking questions'),
  ('l04', 4, 'Fingerspelling, A to M'),
  ('l05', 5, 'Fingerspelling, N to Z'),
  ('l06', 6, 'Feelings'),
  ('l07', 7, 'Food and drink'),
  ('l08', 8, 'Family and friends'),
  ('l09', 9, 'Your first conversation')
on conflict (id) do update set position = excluded.position, title = excluded.title;
