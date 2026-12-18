-- Phase 5: send row changes to open tabs and devices, so they update without a refresh.
-- Run once in the Supabase SQL Editor. schema.sql already includes this for new projects.
-- Row Level Security still applies: each person only hears about their own rows.
do $$
declare t text;
begin
  if not exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    create publication supabase_realtime;
  end if;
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
