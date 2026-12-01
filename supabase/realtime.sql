-- Phase 3: live discovery. Run once after schema.sql.
-- Streams profile and skill changes to signed-in clients so the participant
-- counter and Team Pulse refresh without a reload. Realtime applies the same
-- RLS select policies, so only authenticated users receive events.
-- Safe to re-run.
do $$
declare
  t text;
begin
  if not exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    create publication supabase_realtime;
  end if;
  foreach t in array array['profiles', 'user_skills'] loop
    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = t
    ) then
      execute format('alter publication supabase_realtime add table public.%I', t);
    end if;
  end loop;
end;
$$;
