-- daywise. baseline schema (Postgres 15+, Supabase)
-- Run once on a new project: Supabase dashboard > SQL Editor, or `supabase db push`.
-- Later changes go in supabase/migrations/ as numbered files; this file stays the baseline.
--
-- Conventions
--   * Every user-owned row carries user_id, defaulted from the session and enforced by RLS.
--   * Foreign keys between user tables include user_id, because foreign key checks bypass RLS.
--     Without it, a row could point at another person's subject, task or habit.
--   * Weekdays are ISO numbers: 1 = Monday ... 7 = Sunday.

begin;

-- 1. profiles ---------------------------------------------------------------
create table public.profiles (
  id               uuid primary key references auth.users (id) on delete cascade,
  display_name     text check (char_length(display_name) <= 80),
  theme_preference text check (theme_preference in ('light', 'dark')), -- null: follow the device
  timezone         text not null default 'UTC',
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

-- 2. subjects ---------------------------------------------------------------
create table public.subjects (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name        text not null check (char_length(trim(name)) between 1 and 120),
  code        text,
  color       text,
  description text,
  is_archived boolean not null default false,
  created_at  timestamptz not null default now(),
  unique (id, user_id)
);
create index subjects_user_idx on public.subjects (user_id, is_archived);

-- 3. syllabus_topics --------------------------------------------------------
create table public.syllabus_topics (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null default auth.uid() references auth.users (id) on delete cascade,
  subject_id   uuid not null,
  title        text not null check (char_length(trim(title)) between 1 and 300),
  is_completed boolean not null default false,
  sort_order   integer not null default 0,
  completed_at timestamptz,
  created_at   timestamptz not null default now(),
  foreign key (subject_id, user_id) references public.subjects (id, user_id) on delete cascade
);
create index syllabus_topics_user_idx on public.syllabus_topics (user_id);
create index syllabus_topics_subject_idx on public.syllabus_topics (subject_id, sort_order);

-- 4. tasks: the single task engine (general tasks, assignments and exams) ----
create table public.tasks (
  id                   uuid primary key default gen_random_uuid(),
  user_id              uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title                text not null check (char_length(trim(title)) between 1 and 300),
  description          text,
  task_type            text not null default 'general' check (task_type in ('general', 'assignment', 'exam')),
  priority             text not null default 'medium' check (priority in ('low', 'medium', 'high')),
  status               text not null default 'todo' check (status in ('todo', 'done')),
  due_date             date,
  due_time             time,
  subject_id           uuid,
  category             text,
  -- iCalendar subset, for example FREQ=DAILY or FREQ=WEEKLY;BYDAY=MO,WE
  recurrence_rule      text check (recurrence_rule ~ '^FREQ=(DAILY|WEEKLY(;BYDAY=(MO|TU|WE|TH|FR|SA|SU)(,(MO|TU|WE|TH|FR|SA|SU))*)?|MONTHLY)$'),
  -- A generated occurrence points at its series and keeps its original date, so the
  -- same occurrence can never be created twice, even after it is moved to another day.
  recurrence_parent_id uuid,
  recurrence_date      date,
  completed_at         timestamptz,
  created_at           timestamptz not null default now(),
  updated_at           timestamptz not null default now(),
  unique (id, user_id),
  unique (recurrence_parent_id, recurrence_date),
  check (due_time is null or due_date is not null),
  check (recurrence_rule is null or due_date is not null),
  check (recurrence_parent_id is null or recurrence_date is not null),
  foreign key (subject_id, user_id) references public.subjects (id, user_id) on delete set null (subject_id),
  foreign key (recurrence_parent_id, user_id) references public.tasks (id, user_id) on delete set null (recurrence_parent_id)
);
create index tasks_user_due_idx on public.tasks (user_id, status, due_date);
create index tasks_user_completed_idx on public.tasks (user_id, completed_at) where completed_at is not null;
create index tasks_subject_idx on public.tasks (subject_id) where subject_id is not null;

-- 5. events -----------------------------------------------------------------
create table public.events (
  id             uuid primary key default gen_random_uuid(),
  user_id        uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title          text not null check (char_length(trim(title)) between 1 and 300),
  description    text,
  date           date not null,
  start_time     time, -- null: all day
  end_time       time,
  subject_id     uuid,
  linked_task_id uuid,
  created_at     timestamptz not null default now(),
  check (end_time is null or (start_time is not null and end_time > start_time)),
  foreign key (subject_id, user_id) references public.subjects (id, user_id) on delete set null (subject_id),
  foreign key (linked_task_id, user_id) references public.tasks (id, user_id) on delete set null (linked_task_id)
);
create index events_user_date_idx on public.events (user_id, date);
create index events_subject_idx on public.events (subject_id) where subject_id is not null;
create index events_task_idx on public.events (linked_task_id) where linked_task_id is not null;

-- 6. habits -----------------------------------------------------------------
create table public.habits (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title           text not null check (char_length(trim(title)) between 1 and 120),
  description     text,
  icon            text not null default 'refresh-cw', -- Lucide icon name
  color           text,
  frequency_days  int[] not null default '{1,2,3,4,5,6,7}'
                  check (cardinality(frequency_days) > 0 and frequency_days <@ '{1,2,3,4,5,6,7}'::int[]),
  scheduled_time  time, -- places the habit on the Planner's time rows
  start_date      date not null default current_date,
  target_per_week smallint check (target_per_week between 1 and 7),
  is_paused       boolean not null default false,
  is_archived     boolean not null default false,
  created_at      timestamptz not null default now(),
  unique (id, user_id)
);
create index habits_user_idx on public.habits (user_id, is_archived);

-- 7. habit_logs -------------------------------------------------------------
create table public.habit_logs (
  id             uuid primary key default gen_random_uuid(),
  user_id        uuid not null default auth.uid() references auth.users (id) on delete cascade,
  habit_id       uuid not null,
  completed_date date not null,
  created_at     timestamptz not null default now(),
  unique (habit_id, completed_date),
  foreign key (habit_id, user_id) references public.habits (id, user_id) on delete cascade
);
create index habit_logs_user_date_idx on public.habit_logs (user_id, completed_date);

-- 8. notes ------------------------------------------------------------------
create table public.notes (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title       text not null default '',
  content     text not null default '', -- Markdown
  tags        text[] not null default '{}',
  category    text,
  is_pinned   boolean not null default false,
  is_archived boolean not null default false,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create index notes_user_idx on public.notes (user_id, is_archived, is_pinned desc, updated_at desc);
create index notes_tags_idx on public.notes using gin (tags);

-- 9. dashboard_preferences --------------------------------------------------
create table public.dashboard_preferences (
  id             uuid primary key default gen_random_uuid(),
  user_id        uuid not null unique default auth.uid() references auth.users (id) on delete cascade,
  widget_order   jsonb not null default '[]' check (jsonb_typeof(widget_order) = 'array'),
  hidden_widgets text[] not null default '{}',
  updated_at     timestamptz not null default now()
);

-- 10. weekly_recap_snapshots ------------------------------------------------
create table public.weekly_recap_snapshots (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid not null default auth.uid() references auth.users (id) on delete cascade,
  week_start_date date not null check (extract(isodow from week_start_date) = 1),
  stats           jsonb not null default '{}',
  reflection      jsonb not null default '{}',
  created_at      timestamptz not null default now(),
  unique (user_id, week_start_date)
);

-- Triggers ------------------------------------------------------------------
create function public.set_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end $$;

create trigger profiles_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();
create trigger tasks_updated_at before update on public.tasks
  for each row execute function public.set_updated_at();
create trigger notes_updated_at before update on public.notes
  for each row execute function public.set_updated_at();
create trigger dashboard_preferences_updated_at before update on public.dashboard_preferences
  for each row execute function public.set_updated_at();

-- completed_at always agrees with status, so weekly stats can rely on it.
create function public.sync_task_completion() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.status = 'done' then
    new.completed_at := coalesce(new.completed_at, now());
  else
    new.completed_at := null;
  end if;
  return new;
end $$;

create trigger tasks_completion before insert or update on public.tasks
  for each row execute function public.sync_task_completion();

-- A topic remembers when it was ticked off, for Weekly Wrapped.
create function public.sync_topic_completion() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.is_completed then
    new.completed_at := case when tg_op = 'UPDATE' and old.is_completed then old.completed_at else now() end;
  else
    new.completed_at := null;
  end if;
  return new;
end $$;

create trigger syllabus_topics_completion before insert or update on public.syllabus_topics
  for each row execute function public.sync_topic_completion();

-- Every new account gets a profile.
create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, display_name, timezone)
  values (
    new.id,
    left(coalesce(new.raw_user_meta_data ->> 'display_name', new.raw_user_meta_data ->> 'full_name'), 80),
    coalesce(new.raw_user_meta_data ->> 'timezone', 'UTC')
  )
  on conflict (id) do nothing;
  return new;
end $$;
revoke execute on function public.handle_new_user() from public, anon, authenticated;

create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- Row Level Security --------------------------------------------------------
alter table public.profiles enable row level security;
create policy "Own profile: read"   on public.profiles for select to authenticated using ((select auth.uid()) = id);
create policy "Own profile: insert" on public.profiles for insert to authenticated with check ((select auth.uid()) = id);
create policy "Own profile: update" on public.profiles for update to authenticated
  using ((select auth.uid()) = id) with check ((select auth.uid()) = id);

do $$
declare t text;
begin
  foreach t in array array[
    'subjects', 'syllabus_topics', 'tasks', 'events', 'habits', 'habit_logs',
    'notes', 'dashboard_preferences', 'weekly_recap_snapshots'
  ] loop
    execute format('alter table public.%I enable row level security', t);
    execute format(
      'create policy "Own rows" on public.%I for all to authenticated
         using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id)', t);
  end loop;
end $$;

-- Signed-out visitors get nothing; signed-in users reach the tables through RLS.
revoke all on
  public.profiles, public.subjects, public.syllabus_topics, public.tasks, public.events,
  public.habits, public.habit_logs, public.notes, public.dashboard_preferences,
  public.weekly_recap_snapshots
from anon;
grant select, insert, update on public.profiles to authenticated;
grant select, insert, update, delete on
  public.subjects, public.syllabus_topics, public.tasks, public.events,
  public.habits, public.habit_logs, public.notes, public.dashboard_preferences,
  public.weekly_recap_snapshots
to authenticated;

-- Live updates: row changes go to the person's other open tabs and devices (RLS still applies).
do $$
declare t text;
begin
  if not exists (select 1 from pg_publication where pubname = 'supabase_realtime') then return; end if;
  foreach t in array array[
    'profiles', 'tasks', 'events', 'habits', 'habit_logs', 'notes', 'subjects',
    'syllabus_topics', 'dashboard_preferences', 'weekly_recap_snapshots'
  ] loop
    if not exists (
      select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = t
    ) then
      execute format('alter publication supabase_realtime add table public.%I', t);
    end if;
  end loop;
end $$;

commit;
