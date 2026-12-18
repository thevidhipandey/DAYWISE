-- Phase 4: remember when a syllabus topic was ticked off, so Weekly Wrapped can count it in the right week.
-- Run once in the Supabase SQL Editor. schema.sql already includes this for new projects.
begin;

alter table public.syllabus_topics add column if not exists completed_at timestamptz;
update public.syllabus_topics set completed_at = created_at where is_completed and completed_at is null;

create or replace function public.sync_topic_completion() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.is_completed then
    new.completed_at := case when tg_op = 'UPDATE' and old.is_completed then old.completed_at else now() end;
  else
    new.completed_at := null;
  end if;
  return new;
end $$;

drop trigger if exists syllabus_topics_completion on public.syllabus_topics;
create trigger syllabus_topics_completion before insert or update on public.syllabus_topics
  for each row execute function public.sync_topic_completion();

commit;
