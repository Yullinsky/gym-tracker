-- ==========================================================================
-- 04_archive_and_redirect.sql
-- Automatiza el archivado de duplicados y redirección de referencias.
-- EJECUTA EN EL SQL EDITOR DE SUPABASE COMO ADMIN.
-- ===========================================================================

-- 0) Asegurar columnas/extension necesarias
create extension if not exists unaccent;
alter table public.exercises add column if not exists is_archived boolean not null default false;

with normalized as (
  select id,
         name,
         is_custom,
         primary_muscles,
         regexp_replace(lower(unaccent(name)), '\\s+', ' ', 'g') as norm
  from public.exercises
),
ranked as (
  select *,
    row_number() over (
      partition by norm
      order by
        (case when is_custom then 1 else 0 end),                 -- prefer catalog: is_custom=false
        coalesce(array_length(primary_muscles,1),0) desc,       -- prefer with primary_muscles
        id
    ) as rn
  from normalized
),
canon as (
  select norm, id as canonical_id
  from ranked
  where rn = 1
),
map as (
  select r.id as duplicate_id, c.canonical_id
  from ranked r
  join canon c using (norm)
  where r.id <> c.canonical_id
)
select * from map limit 200;

-- Enable Row Level Security to prevent anon/unauthorized access
alter table public.exercise_merge_map enable row level security;
-- Block all direct client access via a restrictive policy; the service_role (server key)
-- can still run these operations from the SQL editor. Adjust if you need specific
-- authenticated access later.
drop policy if exists "exercise_merge_map_restrict" on public.exercise_merge_map;
create policy "exercise_merge_map_restrict"
  on public.exercise_merge_map for all
  using (false);

-- 3) Cuando revises el mapeo, redirige referencias dentro de una transacción.
-- Descomenta y ejecuta los bloques siguientes SOLO cuando estés seguro.

-- begin;
-- update public.workout_sets ws
-- set exercise_id = m.canonical_id
-- from map m
-- where ws.exercise_id = m.duplicate_id;
--
-- update public.routine_exercises re
-- set exercise_id = m.canonical_id
-- from map m
-- where re.exercise_id = m.duplicate_id;
--
-- -- 4) Marcar duplicados como archivados
-- update public.exercises e
-- set is_archived = true
-- from map m
-- where e.id = m.duplicate_id;
--
-- commit;

-- ===========================================================================
-- NOTAS:
-- - Revisa la salida del SELECT (paso 2) y valida que canonical_id es el registro que
--   quieres conservar para cada grupo de nombres.
-- - Si tu aplicación tiene otras tablas que referencian public.exercises por FK,
--   agrégalas a los UPDATEs antes de borrar o archivar.
-- - Preferimos archivar primero para poder revertir fácilmente si algo sale mal.
-- ===========================================================================
