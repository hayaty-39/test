-- Development data only. Run after schema.sql; safe to re-run.
-- Seeded accounts have no password, so nobody can sign in as them.
begin;

insert into public.skills (name, category) values
  ('React', 'Dev'), ('Next.js', 'Dev'), ('TypeScript', 'Dev'), ('Python', 'Dev'),
  ('PostgreSQL', 'Dev'), ('Flutter', 'Dev'), ('Machine Learning', 'Data'),
  ('Data Analysis', 'Data'), ('UI Design', 'Design'), ('UX Research', 'Design'),
  ('Motion Design', 'Design'), ('Product Management', 'Management'),
  ('Agile Planning', 'Management'), ('Content Writing', 'Marketing'),
  ('Digital Marketing', 'Marketing'), ('Cybersecurity', 'Security'), ('DevOps', 'Ops')
on conflict (name) do nothing;

create temp table seed_people (
  n int, full_name text, role text, bio text, status text, interests text[], organizer boolean,
  offered text[], needed text[]
) on commit drop;
alter table seed_people enable row level security;

-- Skills are written as name:proficiency.
insert into seed_people values
  (1, 'أمينة بن صالح', 'Frontend Developer', 'أبني واجهات سريعة وسهلة الوصول.', 'available',
    '{AI,Accessibility,Product Design}', true,
    '{React:expert,Next.js:expert,TypeScript:intermediate}', '{UI Design:intermediate,PostgreSQL:beginner}'),
  (2, 'يوسف مرابط', 'Backend Developer', 'قواعد بيانات وواجهات برمجية موثوقة.', 'available',
    '{AI,Open Source}', false,
    '{PostgreSQL:expert,Python:expert,DevOps:intermediate}', '{React:beginner,UI Design:beginner}'),
  (3, 'Lina Haddad', 'Product Designer', 'Design systems and calm interfaces.', 'open_to_help',
    '{Product Design,Accessibility}', false,
    '{UI Design:expert,UX Research:intermediate}', '{React:beginner,Motion Design:beginner}'),
  (4, 'كريم زروقي', 'Data Scientist', 'أحوّل البيانات إلى قرارات واضحة.', 'available',
    '{AI,Health Tech}', false,
    '{Machine Learning:expert,Python:expert,Data Analysis:expert}', '{Next.js:beginner,Product Management:beginner}'),
  (5, 'Sara Mansouri', 'Product Manager', 'From fuzzy idea to shipped product.', 'busy',
    '{Entrepreneurship,Product Design}', false,
    '{Product Management:expert,Agile Planning:expert}', '{Data Analysis:intermediate,Content Writing:beginner}'),
  (6, 'عمر الشريف', 'Mobile Developer', 'تطبيقات هاتف تعمل دون اتصال.', 'available',
    '{Education,Open Source}', false,
    '{Flutter:expert,TypeScript:beginner}', '{UI Design:intermediate,DevOps:beginner}'),
  (7, 'Nour Belkacem', 'Content Strategist', 'Clear words in Arabic and English.', 'open_to_help',
    '{Education,Entrepreneurship}', false,
    '{Content Writing:expert,Digital Marketing:intermediate}', '{Motion Design:beginner}'),
  (8, 'رامي قاسمي', 'DevOps Engineer', 'نشر آلي ومراقبة بلا مفاجآت.', 'busy',
    '{Open Source,Security}', false,
    '{DevOps:expert,Cybersecurity:intermediate}', '{Python:intermediate}'),
  (9, 'Yasmine Ferhat', 'Motion Designer', 'Small movements with a purpose.', 'available',
    '{Product Design,Gaming}', false,
    '{Motion Design:expert,UI Design:intermediate}', '{Digital Marketing:beginner,React:beginner}'),
  (10, 'بلال حمدي', 'Cybersecurity Analyst', 'أختبر الأنظمة قبل أن يختبرها غيري.', 'open_to_help',
    '{Security,AI}', false,
    '{Cybersecurity:expert,Python:intermediate}', '{Machine Learning:beginner,Agile Planning:beginner}');

-- The empty-string token columns are required: Supabase Auth cannot read NULLs there.
insert into auth.users (
  instance_id, id, aud, role, email, email_confirmed_at, raw_app_meta_data, raw_user_meta_data,
  created_at, updated_at, confirmation_token, recovery_token, email_change, email_change_token_new
)
select '00000000-0000-0000-0000-000000000000',
  ('00000000-0000-4000-8000-' || lpad(n::text, 12, '0'))::uuid, 'authenticated', 'authenticated',
  'seed' || n || '@example.com', now(), '{"provider":"email","providers":["email"]}',
  jsonb_build_object('full_name', full_name), now(), now(), '', '', '', ''
from seed_people
on conflict (id) do nothing;

insert into public.profiles (
  id, full_name, role, bio, availability_status, interests, social_links, is_organizer
)
select ('00000000-0000-4000-8000-' || lpad(n::text, 12, '0'))::uuid, full_name, role, bio, status,
  interests, jsonb_build_object('portfolio', 'https://example.com/seed-' || n), organizer
from seed_people
on conflict (id) do nothing;

insert into public.user_skills (user_id, skill_id, skill_type, proficiency)
select ('00000000-0000-4000-8000-' || lpad(p.n::text, 12, '0'))::uuid, s.id, x.kind,
  split_part(x.item, ':', 2)
from seed_people p
cross join lateral (
  select 'offered' as kind, unnest(p.offered) as item
  union all
  select 'needed', unnest(p.needed)
) x
join public.skills s on s.name = split_part(x.item, ':', 1)
on conflict (user_id, skill_id) do nothing;

-- Four endorsements on one skill: the fifth, added by hand, flips is_verified.
insert into public.endorsements (endorser_id, target_user_id, skill_id)
select ('00000000-0000-4000-8000-' || lpad(n::text, 12, '0'))::uuid,
  '00000000-0000-4000-8000-000000000001', s.id
from generate_series(2, 5) n cross join public.skills s
where s.name = 'React'
on conflict do nothing;

insert into public.teams (id, name, description, needed_skill_ids, owner_id)
select t.id, t.name, t.description,
  array(select s.id from public.skills s where s.name = any (t.needed)), t.owner
from (values
  ('00000000-0000-4000-9000-000000000001'::uuid, 'مسار', 'منصة توصي بمسارات تعلّم مخصّصة لكل طالب.',
    '{React,PostgreSQL,UI Design,Product Management}'::text[], '00000000-0000-4000-8000-000000000001'::uuid),
  ('00000000-0000-4000-9000-000000000002'::uuid, 'Nabd', 'Early health signals from everyday data.',
    '{Machine Learning,Flutter,Cybersecurity,UI Design}'::text[], '00000000-0000-4000-8000-000000000004'::uuid)
) as t (id, name, description, needed, owner)
on conflict (id) do nothing;

insert into public.team_spaces (team_id, title, color_theme, icon, links)
select t.id, s.title, s.color, s.icon, s.links::jsonb
from (values
  ('00000000-0000-4000-9000-000000000001'::uuid),
  ('00000000-0000-4000-9000-000000000002'::uuid)
) as t (id)
join public.teams existing on existing.id = t.id
cross join (values
  ('Design', 'violet', 'palette', '[{"label":"Figma","url":"https://www.figma.com"}]'),
  ('Dev', 'blue', 'code', '[{"label":"GitHub","url":"https://github.com"}]'),
  ('Plan', 'yellow', 'clipboard-list', '[]')
) as s (title, color, icon, links)
on conflict (team_id, title) do nothing;

insert into public.team_members (team_id, user_id, space_id, status, joined_at)
select m.team_id, m.user_id, sp.id, m.status,
  case when m.status = 'accepted' then now() + m.seq * interval '1 second' end
from (values
  ('00000000-0000-4000-9000-000000000001'::uuid, '00000000-0000-4000-8000-000000000002'::uuid, 'Dev', 'accepted', 1),
  ('00000000-0000-4000-9000-000000000001'::uuid, '00000000-0000-4000-8000-000000000003'::uuid, 'Design', 'accepted', 2),
  ('00000000-0000-4000-9000-000000000001'::uuid, '00000000-0000-4000-8000-000000000005'::uuid, null, 'invited', 3),
  ('00000000-0000-4000-9000-000000000002'::uuid, '00000000-0000-4000-8000-000000000006'::uuid, 'Dev', 'accepted', 1),
  ('00000000-0000-4000-9000-000000000002'::uuid, '00000000-0000-4000-8000-000000000010'::uuid, null, 'invited', 2)
) as m (team_id, user_id, space, status, seq)
join public.teams t on t.id = m.team_id
left join public.team_spaces sp on sp.team_id = m.team_id and sp.title = m.space
on conflict (team_id, user_id) do nothing;

commit;
