-- SkillMap schema. Run once on a fresh Supabase project, then run seed.sql.
begin;

-- ───────────────────────────── Tables ─────────────────────────────

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null check (char_length(trim(full_name)) between 1 and 120),
  avatar_url text,
  role text not null default '',
  bio text not null default '' check (char_length(bio) <= 600),
  availability_status text not null default 'available'
    check (availability_status in ('available', 'open_to_help', 'busy')),
  interests text[] not null default '{}',
  social_links jsonb not null default '{}' check (jsonb_typeof(social_links) = 'object'),
  is_organizer boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.skills (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  category text not null
);

create table public.user_skills (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  skill_id uuid not null references public.skills (id) on delete cascade,
  skill_type text not null check (skill_type in ('offered', 'needed')),
  proficiency text not null default 'beginner'
    check (proficiency in ('beginner', 'intermediate', 'expert')),
  is_verified boolean not null default false,
  -- A skill is either offered or needed by a person, never both.
  unique (user_id, skill_id),
  check (not is_verified or skill_type = 'offered')
);
create index on public.user_skills (skill_id);

create table public.endorsements (
  id uuid primary key default gen_random_uuid(),
  endorser_id uuid not null references public.profiles (id) on delete cascade,
  target_user_id uuid not null references public.profiles (id) on delete cascade,
  skill_id uuid not null references public.skills (id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (endorser_id, target_user_id, skill_id),
  check (endorser_id <> target_user_id)
);
create index on public.endorsements (target_user_id, skill_id);
create index on public.endorsements (skill_id);

create table public.teams (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(trim(name)) between 1 and 120),
  description text not null default '',
  needed_skill_ids uuid[] not null default '{}',
  owner_id uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);
create index on public.teams (owner_id);

create table public.team_spaces (
  id uuid primary key default gen_random_uuid(),
  team_id uuid not null references public.teams (id) on delete cascade,
  title text not null,
  color_theme text not null default 'neutral',
  icon text not null default 'layers',
  links jsonb not null default '[]' check (jsonb_typeof(links) = 'array'),
  unique (id, team_id),
  unique (team_id, title)
);

create table public.team_members (
  id uuid primary key default gen_random_uuid(),
  team_id uuid not null references public.teams (id) on delete cascade,
  space_id uuid,
  user_id uuid not null references public.profiles (id) on delete cascade,
  role text not null default 'member' check (role in ('leader', 'member')),
  status text not null default 'invited' check (status in ('invited', 'accepted')),
  joined_at timestamptz,
  unique (team_id, user_id),
  -- A member can only be placed in a space of the same team.
  foreign key (space_id, team_id) references public.team_spaces (id, team_id)
    on delete set null (space_id)
);
create index on public.team_members (user_id);
create index on public.team_members (space_id, team_id);
create unique index team_members_one_leader on public.team_members (team_id) where role = 'leader';

-- ───────────────────── Authorization helpers ──────────────────────
-- SECURITY DEFINER so policies can consult these tables without recursion.

create schema if not exists private;
grant usage on schema private to authenticated;

create function private.is_organizer() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles where id = auth.uid() and is_organizer);
$$;

create function private.is_team_member(p_team uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.team_members
    where team_id = p_team and user_id = auth.uid() and status = 'accepted'
  );
$$;

create function private.can_manage_team(p_team uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select private.is_organizer() or exists (
    select 1 from public.team_members
    where team_id = p_team and user_id = auth.uid() and role = 'leader'
  );
$$;

-- ───────────────────────── Verified skills ─────────────────────────

create function private.sync_verified_skill() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  v_user uuid := case when tg_op = 'DELETE' then old.target_user_id else new.target_user_id end;
  v_skill uuid := case when tg_op = 'DELETE' then old.skill_id else new.skill_id end;
  v_verified boolean;
begin
  -- Serialize concurrent endorsements so none is missed by the count.
  perform 1 from public.user_skills where user_id = v_user and skill_id = v_skill for update;

  select count(*) >= 5 into v_verified
  from public.endorsements where target_user_id = v_user and skill_id = v_skill;

  update public.user_skills set is_verified = v_verified
  where user_id = v_user and skill_id = v_skill and skill_type = 'offered'
    and is_verified <> v_verified;
  return null;
end;
$$;

create trigger endorsements_sync_verified
after insert or delete on public.endorsements
for each row execute function private.sync_verified_skill();

-- Endorsements belong to the claimed skill: dropping it discards them, so
-- re-adding the skill later starts from zero.
create function private.clear_skill_endorsements() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  delete from public.endorsements where target_user_id = old.user_id and skill_id = old.skill_id;
  return null;
end;
$$;

create trigger user_skills_clear_endorsements
after delete on public.user_skills
for each row execute function private.clear_skill_endorsements();

-- ───────────────────────── Team lifecycle ──────────────────────────

create function private.add_team_leader() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.owner_id is not null then
    insert into public.team_members (team_id, user_id, role, status)
    values (new.id, new.owner_id, 'leader', 'accepted');
  end if;
  return null;
end;
$$;

create trigger teams_add_leader
after insert on public.teams
for each row execute function private.add_team_leader();

create function private.stamp_joined_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.status = 'accepted' and new.joined_at is null then
    new.joined_at := clock_timestamp();
  end if;
  return new;
end;
$$;

create trigger team_members_stamp_joined
before insert or update on public.team_members
for each row execute function private.stamp_joined_at();

-- SECURITY INVOKER on purpose: current_user tells API callers apart from the
-- trusted trigger functions above, which are allowed to bypass these rules.
create function private.guard_member_update() returns trigger
language plpgsql set search_path = '' as $$
begin
  if current_user <> 'authenticated' then
    return new;
  end if;
  if new.status is distinct from old.status
     and not (old.user_id = auth.uid() and old.status = 'invited' and new.status = 'accepted') then
    raise exception 'Only the invited user can accept an invitation' using errcode = '42501';
  end if;
  if new.space_id is distinct from old.space_id
     and not (private.can_manage_team(old.team_id) and old.status = 'accepted') then
    raise exception 'Only a team manager can assign accepted members to spaces' using errcode = '42501';
  end if;
  return new;
end;
$$;

create trigger team_members_guard_update
before update on public.team_members
for each row execute function private.guard_member_update();

-- Runs whenever a leader leaves, including via account deletion cascades.
create function private.promote_next_leader() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  v_member uuid;
  v_user uuid;
begin
  -- The whole team is being deleted: nothing to hand over.
  perform 1 from public.teams where id = old.team_id for update;
  if not found then
    return null;
  end if;

  select m.id, m.user_id into v_member, v_user
  from public.team_members m
  join public.profiles p on p.id = m.user_id
  where m.team_id = old.team_id and m.status = 'accepted'
  order by m.joined_at, m.id
  limit 1
  for update of m;

  if v_member is not null then
    update public.team_members set role = 'leader' where id = v_member;
  end if;
  update public.teams set owner_id = v_user where id = old.team_id;
  return null;
end;
$$;

create trigger team_members_promote_leader
after delete on public.team_members
for each row when (old.role = 'leader')
execute function private.promote_next_leader();

revoke execute on all functions in schema private from public;
grant execute on function
  private.is_organizer(), private.is_team_member(uuid), private.can_manage_team(uuid)
to authenticated;

-- ───────────────────────────── Grants ─────────────────────────────
-- Column grants keep is_organizer, is_verified and team role out of client reach.

revoke all on public.profiles, public.skills, public.user_skills, public.endorsements,
  public.teams, public.team_spaces, public.team_members from anon, authenticated;
grant all on public.profiles, public.skills, public.user_skills, public.endorsements,
  public.teams, public.team_spaces, public.team_members to service_role;

grant select on public.profiles, public.skills, public.user_skills, public.endorsements,
  public.teams, public.team_spaces, public.team_members to authenticated;

grant insert (id, full_name, avatar_url, role, bio, availability_status, interests, social_links),
  update (full_name, avatar_url, role, bio, availability_status, interests, social_links),
  delete on public.profiles to authenticated;
grant insert (user_id, skill_id, skill_type, proficiency), update (proficiency), delete
  on public.user_skills to authenticated;
grant insert (endorser_id, target_user_id, skill_id), delete on public.endorsements to authenticated;
grant insert (name, description, needed_skill_ids, owner_id),
  update (name, description, needed_skill_ids), delete on public.teams to authenticated;
grant insert (team_id, title, color_theme, icon, links),
  update (title, color_theme, icon, links), delete on public.team_spaces to authenticated;
grant insert (team_id, user_id), update (status, space_id), delete
  on public.team_members to authenticated;

-- ─────────────────────── Row Level Security ───────────────────────

alter table public.profiles enable row level security;
alter table public.skills enable row level security;
alter table public.user_skills enable row level security;
alter table public.endorsements enable row level security;
alter table public.teams enable row level security;
alter table public.team_spaces enable row level security;
alter table public.team_members enable row level security;

create policy "read profiles" on public.profiles for select to authenticated using (true);
create policy "create own profile" on public.profiles for insert to authenticated
  with check (id = (select auth.uid()));
create policy "update own profile" on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));
create policy "delete own profile" on public.profiles for delete to authenticated
  using (id = (select auth.uid()));

create policy "read skills" on public.skills for select to authenticated using (true);

create policy "read user skills" on public.user_skills for select to authenticated using (true);
create policy "add own skills" on public.user_skills for insert to authenticated
  with check (user_id = (select auth.uid()));
create policy "update own skills" on public.user_skills for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "delete own skills" on public.user_skills for delete to authenticated
  using (user_id = (select auth.uid()));

create policy "read endorsements" on public.endorsements for select to authenticated using (true);
create policy "endorse an offered skill" on public.endorsements for insert to authenticated
  with check (
    endorser_id = (select auth.uid())
    and exists (
      select 1 from public.user_skills us
      where us.user_id = target_user_id and us.skill_id = endorsements.skill_id
        and us.skill_type = 'offered'
    )
  );
create policy "retract own endorsement" on public.endorsements for delete to authenticated
  using (endorser_id = (select auth.uid()));

create policy "read teams" on public.teams for select to authenticated using (true);
create policy "create own team" on public.teams for insert to authenticated
  with check (owner_id = (select auth.uid()));
create policy "manage team" on public.teams for update to authenticated
  using (private.can_manage_team(id)) with check (private.can_manage_team(id));
create policy "delete team" on public.teams for delete to authenticated
  using (private.can_manage_team(id));

-- Spaces hold workspace links, so they stay private to the team.
create policy "read team spaces" on public.team_spaces for select to authenticated
  using (private.is_team_member(team_id) or private.is_organizer());
create policy "add team spaces" on public.team_spaces for insert to authenticated
  with check (private.can_manage_team(team_id));
create policy "update team spaces" on public.team_spaces for update to authenticated
  using (private.can_manage_team(team_id)) with check (private.can_manage_team(team_id));
create policy "delete team spaces" on public.team_spaces for delete to authenticated
  using (private.can_manage_team(team_id));

create policy "read team members" on public.team_members for select to authenticated using (true);
create policy "invite members" on public.team_members for insert to authenticated
  with check (private.can_manage_team(team_id));
create policy "update membership" on public.team_members for update to authenticated
  using (user_id = (select auth.uid()) or private.can_manage_team(team_id))
  with check (user_id = (select auth.uid()) or private.can_manage_team(team_id));
create policy "leave or remove member" on public.team_members for delete to authenticated
  using (user_id = (select auth.uid()) or private.can_manage_team(team_id));

-- ───────────────────────────── Storage ─────────────────────────────
-- Public bucket: anyone can view an avatar by URL. The select policy only
-- governs the API (needed for upsert) so strangers cannot list the bucket.
-- Files live under <user id>/...

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('avatars', 'avatars', true, 2097152, array['image/png', 'image/jpeg', 'image/webp'])
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

create policy "avatars: read own" on storage.objects for select to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "avatars: upload own" on storage.objects for insert to authenticated
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "avatars: replace own" on storage.objects for update to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "avatars: delete own" on storage.objects for delete to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);

commit;
