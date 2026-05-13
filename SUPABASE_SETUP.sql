-- Выполни этот код в Supabase: SQL Editor -> New query -> Run.
-- Этот файл создаёт таблицы для статического сайта на GitHub Pages.
-- ВАЖНО: это учебный вариант. Пароли хранятся в открытом виде, поэтому для настоящего сайта нужен Supabase Auth или backend.

-- 1) Общая таблица состояния сайта: новости, обращения, записи, документы и т.д.
create table if not exists public.portal_state (
  id integer primary key,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.portal_state enable row level security;

drop policy if exists portal_state_select on public.portal_state;
drop policy if exists portal_state_insert on public.portal_state;
drop policy if exists portal_state_update on public.portal_state;

create policy portal_state_select
on public.portal_state
for select
to anon, authenticated
using (true);

create policy portal_state_insert
on public.portal_state
for insert
to anon, authenticated
with check (true);

create policy portal_state_update
on public.portal_state
for update
to anon, authenticated
using (true)
with check (true);

insert into public.portal_state (id, data, updated_at)
values (1, '{}'::jsonb, now())
on conflict (id) do nothing;

-- 2) Отдельная таблица пользователей.
-- Именно её теперь читает админка, чтобы видеть регистрации с других устройств.
create table if not exists public.portal_users (
  id text primary key,
  role text not null check (role in ('admin', 'administration', 'citizen')),
  name text not null,
  email text not null unique,
  phone text default '',
  password text not null,
  department text default '',
  position text default '',
  blocked boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.portal_users enable row level security;

drop policy if exists portal_users_select on public.portal_users;
drop policy if exists portal_users_insert on public.portal_users;
drop policy if exists portal_users_update on public.portal_users;
drop policy if exists portal_users_delete on public.portal_users;

create policy portal_users_select
on public.portal_users
for select
to anon, authenticated
using (true);

create policy portal_users_insert
on public.portal_users
for insert
to anon, authenticated
with check (true);

create policy portal_users_update
on public.portal_users
for update
to anon, authenticated
using (true)
with check (true);

create policy portal_users_delete
on public.portal_users
for delete
to anon, authenticated
using (true);

-- Права на чтение/запись через REST API.
grant usage on schema public to anon, authenticated;
grant select, insert, update on public.portal_state to anon, authenticated;
grant select, insert, update, delete on public.portal_users to anon, authenticated;

-- Демо-пользователи.
insert into public.portal_users
(id, role, name, email, phone, password, department, position, blocked, created_at, updated_at)
values
('u_admin', 'admin', 'Главный администратор', 'admin@inza73.ru', '+7 (84241) 2-55-05', 'admin', 'Управление сайтом', 'Администратор портала', false, now(), now()),
('u_staff', 'administration', 'Сотрудник администрации', 'staff@inza73.ru', '+7 (84241) 2-55-05', 'staff', 'Общий отдел', 'Специалист администрации', false, now(), now()),
('u_citizen', 'citizen', 'Иван Петров', 'user@example.ru', '+7 900 000-00-00', 'demo', '', '', false, now(), now())
on conflict (email) do update set
  role = excluded.role,
  name = excluded.name,
  phone = excluded.phone,
  password = excluded.password,
  department = excluded.department,
  position = excluded.position,
  blocked = false,
  updated_at = now();

-- Если в старой версии кто-то всё-таки попал в portal_state.data.users,
-- переносим этих пользователей в новую таблицу portal_users.
insert into public.portal_users
(id, role, name, email, phone, password, department, position, blocked, created_at, updated_at)
select
  coalesce(nullif(u->>'id',''), 'u_' || md5(coalesce(u->>'email', random()::text))) as id,
  coalesce(nullif(u->>'role',''), 'citizen') as role,
  coalesce(nullif(u->>'name',''), 'Пользователь') as name,
  lower(coalesce(nullif(u->>'email',''), 'user_' || md5(random()::text) || '@example.local')) as email,
  coalesce(u->>'phone','') as phone,
  coalesce(nullif(u->>'password',''), 'demo') as password,
  coalesce(u->>'department','') as department,
  coalesce(u->>'position','') as position,
  coalesce((u->>'blocked')::boolean, false) as blocked,
  coalesce(nullif(u->>'createdAt','')::timestamptz, now()) as created_at,
  now() as updated_at
from public.portal_state ps,
lateral jsonb_array_elements(coalesce(ps.data->'users', '[]'::jsonb)) as u
where ps.id::text = '1'
on conflict (email) do update set
  role = excluded.role,
  name = excluded.name,
  phone = excluded.phone,
  password = excluded.password,
  department = excluded.department,
  position = excluded.position,
  blocked = excluded.blocked,
  updated_at = now();
