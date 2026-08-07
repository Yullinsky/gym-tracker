-- ==========================================================================
-- 03_cleanup_duplicates.sql
-- Detecta y resuelve duplicados en public.exercises de forma segura.
-- Pasos sugeridos: revisar SELECTs, ejecutar UPDATEs para redirigir referencias,
-- luego archivar o borrar duplicados.
-- Ejecuta esto desde el SQL editor de Supabase con una cuenta admin.
-- ===========================================================================

-- 0) (Opcional) habilitar la extensión unaccent si no está disponible
create extension if not exists unaccent;

-- 1) Lista potenciales duplicados (por nombre normalizado)
with normalized as (
  select id,
         name,
         is_custom,
         primary_muscles,
         regexp_replace(lower(unaccent(name)), '\\s+', ' ', 'g') as norm
  from public.exercises
)
select norm, array_agg(id) as ids, count(*) as cnt
from normalized
group by norm
having count(*) > 1
order by cnt desc;

-- 2) Mapeo candidato: elegir canónico por regla (catalogo preferido, luego con primary_muscles)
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
)
select r.norm, r.id as duplicate_id, c.canonical_id
from ranked r
join canon c using (norm)
where r.id <> c.canonical_id
order by r.norm;

-- 3) REVIEW the mapping above. When you're ready, run UPDATEs to redirect foreign keys.
-- Example: update workout_sets to point duplicates to canonical ids.
-- NOTE: run the SELECT mapping first and verify canonical_id/duplicate_id pairs.

-- Wrap updates in a transaction
-- begin;
-- with normalized as ( ... ), ranked as ( ... ), canon as ( ... ), map as (
--   select r.id as duplicate_id, c.canonical_id
--   from ranked r
--   join canon c using (norm)
--   where r.id <> c.canonical_id
-- )
-- update public.workout_sets ws
-- set exercise_id = m.canonical_id
-- from map m
-- where ws.exercise_id = m.duplicate_id;
-- commit;

-- 4) Option: marcar duplicados como archivados en lugar de borrar
-- alter table public.exercises add column if not exists is_archived boolean not null default false;
-- with normalized as ( ... ), ranked as ( ... ), canon as ( ... ), map as (
--   select r.id as duplicate_id, c.canonical_id
--   from ranked r
--   join canon c using (norm)
--   where r.id <> c.canonical_id
-- )
-- update public.exercises e
-- set is_archived = true
-- from map m
-- where e.id = m.duplicate_id;

-- 5) When confident, delete duplicates (DANGER: irreversible)
-- with normalized as ( ... ), ranked as ( ... ), canon as ( ... ), map as (
--   select r.id as duplicate_id, c.canonical_id
--   from ranked r
--   join canon c using (norm)
--   where r.id <> c.canonical_id
-- )
-- delete from public.exercises e
-- using map m
-- where e.id = m.duplicate_id;

-- ===========================================================================
-- End of cleanup script
-- ===========================================================================
