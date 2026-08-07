-- ============================================================================
-- Iron Ledger — Esquema de base de datos (Supabase / Postgres)
-- ============================================================================
-- Ejecuta este script completo en el SQL Editor de tu proyecto de Supabase
-- (Project > SQL Editor > New query). Es seguro volver a correrlo gracias a
-- los "if not exists" / "or replace", excepto los CREATE TABLE, que fallarán
-- si ya existen (esto es intencional para evitar borrar datos por accidente).
-- ============================================================================

create extension if not exists "pgcrypto";

-- ----------------------------------------------------------------------------
-- 1. profiles
-- ----------------------------------------------------------------------------
create table if not exists public.profiles (
  id           uuid primary key references auth.users (id) on delete cascade,
  email        text not null,
  display_name text,
  created_at   timestamptz not null default now()
);

alter table public.profiles enable row level security;

create policy "profiles_select_own"
  on public.profiles for select
  using (auth.uid() = id);

create policy "profiles_update_own"
  on public.profiles for update
  using (auth.uid() = id)
  with check (auth.uid() = id);

create policy "profiles_insert_own"
  on public.profiles for insert
  with check (auth.uid() = id);

-- Crea automáticamente un perfil cuando alguien se registra en Supabase Auth.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, email, display_name)
  values (new.id, new.email, split_part(new.email, '@', 1))
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- ----------------------------------------------------------------------------
-- 2. exercises
-- ----------------------------------------------------------------------------
-- user_id = NULL  -> ejercicio global del catálogo base (visible para todos)
-- user_id = uuid  -> ejercicio custom creado por ese usuario
create table if not exists public.exercises (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid references auth.users (id) on delete cascade,
  name          text not null,
  muscle_group  text not null,
  equipment     text not null,
  is_unilateral boolean not null default false,
  is_custom     boolean not null default false,
  created_at    timestamptz not null default now(),
  constraint exercises_custom_flag_matches_owner
    check ( (user_id is null and is_custom = false) or (user_id is not null and is_custom = true) )
);

create index if not exists idx_exercises_user_id on public.exercises (user_id);
create index if not exists idx_exercises_muscle_group on public.exercises (muscle_group);

alter table public.exercises enable row level security;

-- Todos pueden leer el catálogo global + su propio catálogo custom.
create policy "exercises_select_global_or_own"
  on public.exercises for select
  using (user_id is null or auth.uid() = user_id);

-- Solo se pueden crear ejercicios custom propios (nunca globales).
create policy "exercises_insert_own_custom"
  on public.exercises for insert
  with check (auth.uid() = user_id and is_custom = true);

-- Solo se pueden editar/borrar los ejercicios custom propios, nunca los globales.
create policy "exercises_update_own_custom"
  on public.exercises for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "exercises_delete_own_custom"
  on public.exercises for delete
  using (auth.uid() = user_id);

-- ----------------------------------------------------------------------------
-- 3. workout_sessions
-- ----------------------------------------------------------------------------
create table if not exists public.workout_sessions (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references auth.users (id) on delete cascade,
  date       timestamptz not null default now(),
  notes      text,
  created_at timestamptz not null default now()
);

create index if not exists idx_workout_sessions_user_date
  on public.workout_sessions (user_id, date desc);

alter table public.workout_sessions enable row level security;

create policy "sessions_select_own"
  on public.workout_sessions for select
  using (auth.uid() = user_id);

create policy "sessions_insert_own"
  on public.workout_sessions for insert
  with check (auth.uid() = user_id);

create policy "sessions_update_own"
  on public.workout_sessions for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "sessions_delete_own"
  on public.workout_sessions for delete
  using (auth.uid() = user_id);

-- ----------------------------------------------------------------------------
-- 4. workout_sets
-- ----------------------------------------------------------------------------
-- No tiene user_id propio: la propiedad se deriva de la sesión a la que
-- pertenece (session_id -> workout_sessions.user_id). Las políticas usan
-- una subconsulta para validar eso.
create table if not exists public.workout_sets (
  id          uuid primary key default gen_random_uuid(),
  session_id  uuid not null references public.workout_sessions (id) on delete cascade,
  exercise_id uuid not null references public.exercises (id) on delete restrict,
  set_number  integer not null,
  weight_lb   numeric(6,2) not null,
  reps        integer not null,
  rpe         numeric(3,1) check (rpe is null or (rpe >= 1 and rpe <= 10)),
  rir         integer check (rir is null or (rir >= 0 and rir <= 10)),
  notes       text,
  created_at  timestamptz not null default now()
);

create index if not exists idx_workout_sets_session on public.workout_sets (session_id);
create index if not exists idx_workout_sets_exercise on public.workout_sets (exercise_id);

alter table public.workout_sets enable row level security;

create policy "sets_select_own"
  on public.workout_sets for select
  using (
    exists (
      select 1 from public.workout_sessions s
      where s.id = workout_sets.session_id and s.user_id = auth.uid()
    )
  );

create policy "sets_insert_own"
  on public.workout_sets for insert
  with check (
    exists (
      select 1 from public.workout_sessions s
      where s.id = workout_sets.session_id and s.user_id = auth.uid()
    )
  );

create policy "sets_update_own"
  on public.workout_sets for update
  using (
    exists (
      select 1 from public.workout_sessions s
      where s.id = workout_sets.session_id and s.user_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.workout_sessions s
      where s.id = workout_sets.session_id and s.user_id = auth.uid()
    )
  );

create policy "sets_delete_own"
  on public.workout_sets for delete
  using (
    exists (
      select 1 from public.workout_sessions s
      where s.id = workout_sets.session_id and s.user_id = auth.uid()
    )
  );

-- ----------------------------------------------------------------------------
-- 5. body_measurements
-- ----------------------------------------------------------------------------
create table if not exists public.body_measurements (
  id               uuid primary key default gen_random_uuid(),
  user_id          uuid not null references auth.users (id) on delete cascade,
  date             timestamptz not null default now(),
  measurement_type text not null check (measurement_type in (
    'weight', 'waist', 'chest', 'hips', 'arm_left', 'arm_right',
    'thigh_left', 'thigh_right', 'calf', 'shoulders', 'neck', 'body_fat_pct'
  )),
  value            numeric(6,2) not null,
  -- kg para peso corporal, cm para circunferencias, % para grasa corporal.
  -- (Si vienes de una instalación anterior en lb/in, corre:
  --   alter table public.body_measurements drop constraint if exists body_measurements_unit_check;
  --   alter table public.body_measurements add constraint body_measurements_unit_check check (unit in ('kg','cm','%'));
  -- y actualiza MEASUREMENT_UNITS en js/utils.js.)
  unit             text not null check (unit in ('kg', 'cm', '%')),
  notes            text,
  created_at       timestamptz not null default now()
);

create index if not exists idx_body_measurements_user_type_date
  on public.body_measurements (user_id, measurement_type, date desc);

alter table public.body_measurements enable row level security;

create policy "measurements_select_own"
  on public.body_measurements for select
  using (auth.uid() = user_id);

create policy "measurements_insert_own"
  on public.body_measurements for insert
  with check (auth.uid() = user_id);

create policy "measurements_update_own"
  on public.body_measurements for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "measurements_delete_own"
  on public.body_measurements for delete
  using (auth.uid() = user_id);

-- ============================================================================
-- Fin del esquema. Continúa con 02_seed_exercises.sql para poblar el
-- catálogo inicial de ejercicios.
-- ============================================================================
