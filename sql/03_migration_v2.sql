-- ============================================================================
-- Iron Ledger — Migración v2
-- ============================================================================
-- Corre esto en el SQL Editor de Supabase DESPUÉS de 01_schema.sql +
-- 02_seed_exercises.sql (y después de tu propio ALTER de body_measurements
-- a kg/cm/%, que ya aplicaste). Este script es seguro de ejecutar sobre una
-- base con datos reales: no borra filas existentes, solo altera estructura
-- y hace backfill por nombre de ejercicio.
--
-- NOTA DE UNIDADES: tú migraste `body_measurements.unit` a ('kg','cm','%').
-- Este script NO toca `workout_sets.weight_lb` ni agrega una columna de
-- kg equivalente: el peso de ejercicios se mantiene en libras (lb), tal
-- como en el esquema original. `routine_exercises.target_weight_lb` sigue
-- la misma convención por consistencia. Si más adelante quieres mover
-- también el peso de ejercicios a kg, es una migración aparte (cambiar
-- columna + toda la UI que muestra "lb"); lo dejo fuera de este script
-- para no mezclar dos cambios distintos en una sola migración.
-- ============================================================================


-- ============================================================================
-- PARTE 1 — exercises: primary_muscles / secondary_muscles reemplazan
-- muscle_group
-- ============================================================================

alter table public.exercises
  add column if not exists primary_muscles text[] not null default '{}',
  add column if not exists secondary_muscles text[] not null default '{}';

-- Backfill: cada ejercicio existente (sembrado en 02_seed_exercises.sql) se
-- actualiza por nombre exacto. Se documenta brevemente el criterio cuando
-- no es obvio.

-- ---- Pecho ----
update public.exercises set primary_muscles='{chest}', secondary_muscles='{shoulders,triceps}' where name='Press de banca con barra';
update public.exercises set primary_muscles='{chest}', secondary_muscles='{shoulders,triceps}' where name='Press de banca inclinado con barra';
update public.exercises set primary_muscles='{chest}', secondary_muscles='{shoulders,triceps}' where name='Press de banca con mancuerna';
update public.exercises set primary_muscles='{chest}', secondary_muscles='{shoulders,triceps}' where name='Press inclinado con mancuerna';
update public.exercises set primary_muscles='{chest}', secondary_muscles='{shoulders}'          where name='Aperturas con mancuerna'; -- movimiento de aducción, no empuje: sin tríceps
update public.exercises set primary_muscles='{chest}', secondary_muscles='{triceps,shoulders}'  where name='Fondos en paralelas (pecho)';
update public.exercises set primary_muscles='{chest}', secondary_muscles='{shoulders,triceps}'  where name='Press de pecho en máquina';
update public.exercises set primary_muscles='{chest}', secondary_muscles='{shoulders}'          where name='Cruce de poleas (cable crossover)';
update public.exercises set primary_muscles='{chest}', secondary_muscles='{shoulders,triceps}'  where name='Flexiones de pecho (push-up)';

-- ---- Espalda ----
-- Peso muerto y RDL: motor principal es cadera (femoral/glúteo); la espalda
-- trabaja isométricamente para mantener la columna neutra -> secundario.
update public.exercises set primary_muscles='{hamstrings,glutes}', secondary_muscles='{back}' where name='Peso muerto con barra';
update public.exercises set primary_muscles='{hamstrings,glutes}', secondary_muscles='{back}' where name='Peso muerto rumano con barra';
update public.exercises set primary_muscles='{back}', secondary_muscles='{biceps,forearms}'   where name='Dominadas (pull-up)';
update public.exercises set primary_muscles='{back}', secondary_muscles='{biceps,forearms}'   where name='Remo con barra';
update public.exercises set primary_muscles='{back}', secondary_muscles='{biceps,forearms}'   where name='Remo con mancuerna a una mano';
update public.exercises set primary_muscles='{back}', secondary_muscles='{biceps,forearms}'   where name='Jalón al pecho en polea';
update public.exercises set primary_muscles='{back}', secondary_muscles='{biceps,forearms}'   where name='Remo sentado en polea';
update public.exercises set primary_muscles='{back}', secondary_muscles='{biceps}'            where name='Remo en máquina';
update public.exercises set primary_muscles='{back}', secondary_muscles='{glutes,hamstrings}' where name='Hiperextensiones'; -- erectores espinales -> "back"; cadera como secundario

-- ---- Hombros ----
update public.exercises set primary_muscles='{shoulders}', secondary_muscles='{triceps,upper_traps}' where name='Press militar con barra';
update public.exercises set primary_muscles='{shoulders}', secondary_muscles='{triceps,upper_traps}' where name='Press militar con mancuerna';
update public.exercises set primary_muscles='{shoulders}', secondary_muscles='{triceps}'              where name='Press Arnold con mancuerna';
update public.exercises set primary_muscles='{shoulders}', secondary_muscles='{upper_traps}'          where name='Elevaciones laterales con mancuerna';
update public.exercises set primary_muscles='{shoulders}', secondary_muscles='{}'                     where name='Elevaciones frontales con mancuerna';
update public.exercises set primary_muscles='{shoulders}', secondary_muscles='{upper_traps,back}'     where name='Pájaros (elevación posterior)';
update public.exercises set primary_muscles='{shoulders}', secondary_muscles='{triceps}'              where name='Press de hombros en máquina';
update public.exercises set primary_muscles='{shoulders}', secondary_muscles='{upper_traps,back}'     where name='Face pull en polea';
update public.exercises set primary_muscles='{upper_traps}', secondary_muscles='{}'                   where name='Encogimientos con barra (shrugs)';

-- ---- Bíceps ----
update public.exercises set primary_muscles='{biceps}', secondary_muscles='{forearms}' where name='Curl de bíceps con barra';
update public.exercises set primary_muscles='{biceps}', secondary_muscles='{forearms}' where name='Curl de bíceps con barra Z';
update public.exercises set primary_muscles='{biceps}', secondary_muscles='{forearms}' where name='Curl con mancuerna';
update public.exercises set primary_muscles='{biceps}', secondary_muscles='{forearms}' where name='Curl martillo con mancuerna'; -- martillo enfatiza braquiorradial (antebrazo) además del bíceps
update public.exercises set primary_muscles='{biceps}', secondary_muscles='{}'         where name='Curl concentrado con mancuerna';
update public.exercises set primary_muscles='{biceps}', secondary_muscles='{forearms}' where name='Curl de bíceps en polea baja';

-- ---- Tríceps ----
update public.exercises set primary_muscles='{triceps}', secondary_muscles='{}'              where name='Press francés con barra Z';
update public.exercises set primary_muscles='{triceps}', secondary_muscles='{}'              where name='Extensión de tríceps en polea';
update public.exercises set primary_muscles='{triceps}', secondary_muscles='{}'              where name='Extensión de tríceps con mancuerna a un brazo';
update public.exercises set primary_muscles='{triceps}', secondary_muscles='{chest,shoulders}' where name='Fondos de tríceps en banco'; -- fondos con torso vertical: más tríceps, algo de pecho/hombro
update public.exercises set primary_muscles='{triceps}', secondary_muscles='{}'              where name='Patada de tríceps con mancuerna';

-- ---- Piernas ----
update public.exercises set primary_muscles='{quads,glutes}', secondary_muscles='{hamstrings}' where name='Sentadilla con barra (back squat)';
update public.exercises set primary_muscles='{quads}', secondary_muscles='{glutes}'             where name='Sentadilla frontal con barra'; -- torso más vertical: más énfasis en cuádriceps
update public.exercises set primary_muscles='{quads,glutes}', secondary_muscles='{hamstrings}'  where name='Prensa de piernas (leg press)';
update public.exercises set primary_muscles='{quads,glutes}', secondary_muscles='{hamstrings}'  where name='Zancadas con mancuernas';
update public.exercises set primary_muscles='{quads,glutes}', secondary_muscles='{hamstrings}'  where name='Sentadilla búlgara con mancuernas';
update public.exercises set primary_muscles='{hamstrings,glutes}', secondary_muscles='{back}'   where name='Peso muerto rumano con mancuernas';
update public.exercises set primary_muscles='{quads}', secondary_muscles='{}'                   where name='Extensión de cuádriceps en máquina';
update public.exercises set primary_muscles='{hamstrings}', secondary_muscles='{}'              where name='Curl femoral en máquina';
update public.exercises set primary_muscles='{glutes}', secondary_muscles='{hamstrings}'        where name='Hip thrust con barra';
update public.exercises set primary_muscles='{quads,glutes}', secondary_muscles='{hamstrings}'  where name='Sentadilla goblet con mancuerna';

-- ---- Pantorrillas ----
update public.exercises set primary_muscles='{calves}', secondary_muscles='{}' where name='Elevación de gemelos de pie en máquina';
update public.exercises set primary_muscles='{calves}', secondary_muscles='{}' where name='Elevación de gemelos sentado en máquina';

-- ---- Abdomen ----
update public.exercises set primary_muscles='{abs}', secondary_muscles='{}'           where name='Crunch abdominal';
update public.exercises set primary_muscles='{abs}', secondary_muscles='{}'           where name='Elevación de piernas colgado';
update public.exercises set primary_muscles='{abs}', secondary_muscles='{}'           where name='Plancha (plank)';
update public.exercises set primary_muscles='{abs}', secondary_muscles='{shoulders}'  where name='Rueda abdominal (ab wheel)'; -- exige mucha estabilidad de hombro
update public.exercises set primary_muscles='{abs}', secondary_muscles='{}'           where name='Crunch en polea (cable crunch)';

-- ---- Antebrazo ----
update public.exercises set primary_muscles='{forearms}', secondary_muscles='{}'        where name='Curl de muñeca con barra';
update public.exercises set primary_muscles='{forearms}', secondary_muscles='{biceps}'  where name='Curl inverso con barra Z'; -- agarre pronado también recluta bíceps braquial

-- Verificación: si alguna fila del catálogo original quedó sin músculos
-- asignados (nombre no encontrado por el backfill de arriba), este SELECT
-- la mostrará — revísalo después de correr la migración.
-- select id, name from public.exercises where is_custom = false and cardinality(primary_muscles) = 0;

-- Restricciones: solo los 12 grupos musculares válidos, y todo ejercicio
-- debe tener al menos un músculo principal.
alter table public.exercises
  drop constraint if exists exercises_primary_muscles_valid,
  drop constraint if exists exercises_secondary_muscles_valid,
  drop constraint if exists exercises_primary_muscles_nonempty;

alter table public.exercises
  add constraint exercises_primary_muscles_valid check (
    primary_muscles <@ array['abs','back','biceps','calves','chest','forearms','glutes','hamstrings','quads','shoulders','triceps','upper_traps']::text[]
  ),
  add constraint exercises_secondary_muscles_valid check (
    secondary_muscles <@ array['abs','back','biceps','calves','chest','forearms','glutes','hamstrings','quads','shoulders','triceps','upper_traps']::text[]
  ),
  add constraint exercises_primary_muscles_nonempty check (cardinality(primary_muscles) > 0);

-- Índice GIN para filtrar/agrupar por músculo eficientemente.
create index if not exists idx_exercises_primary_muscles on public.exercises using gin (primary_muscles);
create index if not exists idx_exercises_secondary_muscles on public.exercises using gin (secondary_muscles);

-- Ya no se usa: toda la UI ahora agrupa/filtra por primary_muscles. Se hace
-- DESPUÉS del backfill y ANTES de insertar los ejercicios nuevos de abajo,
-- porque `muscle_group` era NOT NULL y esos inserts no le dan valor.
alter table public.exercises drop column if exists muscle_group;

-- Ejercicios nuevos de esta iteración (catálogo global). Se filtra por
-- nombre para que este script sea seguro de correr más de una vez.
insert into public.exercises (name, primary_muscles, secondary_muscles, equipment, is_unilateral, is_custom, user_id)
select v.name, v.primary_muscles, v.secondary_muscles, v.equipment, v.is_unilateral, false, null
from (values
  ('Press inclinado en Smith',              '{chest}'::text[],   '{shoulders,triceps}'::text[], 'Smith',    false),
  ('Press plano en Smith',                  '{chest}'::text[],   '{shoulders,triceps}'::text[], 'Smith',    false),
  ('Elevación de pantorrillas en máquina',  '{calves}'::text[],  '{}'::text[],                  'Máquina',  false),
  ('Jalón al pecho en máquina',             '{back}'::text[],    '{biceps,forearms}'::text[],   'Máquina',  false),
  ('Crunch inclinado en máquina (0 grados)',  '{abs}'::text[],   '{}'::text[],                  'Máquina',  false),
  ('Crunch inclinado en máquina (30 grados)', '{abs}'::text[],   '{}'::text[],                  'Máquina',  false),
  ('Crunch inclinado en máquina (45 grados)', '{abs}'::text[],   '{}'::text[],                  'Máquina',  false),
  -- Los aductores/abductores de cadera no tienen una key propia en la lista
  -- de 12 grupos musculares del proyecto; se mapean a la más cercana (glúteo)
  -- con cuádriceps como secundario en el caso del aductor.
  ('Hip adductor (máquina)',                '{glutes}'::text[],  '{quads}'::text[],             'Máquina',  false),
  ('Hip abductor (máquina)',                '{glutes}'::text[],  '{}'::text[],                  'Máquina',  false),
  ('Elevación de rodillas en captain chair','{abs}'::text[],     '{}'::text[],                  'Peso corporal', false),
  ('Elevación de piernas en captain chair', '{abs}'::text[],     '{}'::text[],                  'Peso corporal', false),
  ('Remo en barra T',                       '{back}'::text[],    '{biceps,forearms}'::text[],   'Máquina',  false)
) as v(name, primary_muscles, secondary_muscles, equipment, is_unilateral)
where not exists (select 1 from public.exercises e where e.name = v.name and e.is_custom = false);


-- ============================================================================
-- PARTE 2 — objetivos de volumen semanal por músculo (independiente por
-- usuario y por músculo)
-- ============================================================================

create table if not exists public.user_muscle_volume_targets (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references auth.users (id) on delete cascade,
  muscle_group text not null check (muscle_group in
    ('abs','back','biceps','calves','chest','forearms','glutes','hamstrings','quads','shoulders','triceps','upper_traps')),
  level        text not null default 'intermediate' check (level in ('beginner','intermediate','advanced')),
  updated_at   timestamptz not null default now(),
  unique (user_id, muscle_group)
);

alter table public.user_muscle_volume_targets enable row level security;

create policy "volume_targets_select_own" on public.user_muscle_volume_targets for select using (auth.uid() = user_id);
create policy "volume_targets_insert_own" on public.user_muscle_volume_targets for insert with check (auth.uid() = user_id);
create policy "volume_targets_update_own" on public.user_muscle_volume_targets for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "volume_targets_delete_own" on public.user_muscle_volume_targets for delete using (auth.uid() = user_id);

-- Nota: los rangos de series/semana por nivel (tabla del prompt) se guardan
-- como constante en js/volume.js en vez de una tabla en Supabase — son
-- datos fijos de referencia, no datos de usuario, así que no justifican una
-- tabla ni un round-trip de red. Documentado también en el README.


-- ============================================================================
-- PARTE 3 — Rutinas (plantillas) + ejercicios de rutina
-- ============================================================================

create table if not exists public.routines (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users (id) on delete cascade,
  name        text not null,
  description text,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create index if not exists idx_routines_user on public.routines (user_id);

alter table public.routines enable row level security;

create policy "routines_select_own" on public.routines for select using (auth.uid() = user_id);
create policy "routines_insert_own" on public.routines for insert with check (auth.uid() = user_id);
create policy "routines_update_own" on public.routines for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "routines_delete_own" on public.routines for delete using (auth.uid() = user_id);

create table if not exists public.routine_exercises (
  id               uuid primary key default gen_random_uuid(),
  routine_id       uuid not null references public.routines (id) on delete cascade,
  exercise_id      uuid not null references public.exercises (id) on delete restrict,
  order_index      integer not null default 0,
  target_sets      integer not null default 3,
  target_reps      text not null default '8-12', -- texto para permitir rangos ("8-12") o valores fijos ("5")
  target_weight_lb numeric(6,2),
  notes            text
);

create index if not exists idx_routine_exercises_routine on public.routine_exercises (routine_id, order_index);

alter table public.routine_exercises enable row level security;

create policy "routine_exercises_select_own" on public.routine_exercises for select using (
  exists (select 1 from public.routines r where r.id = routine_exercises.routine_id and r.user_id = auth.uid())
);
create policy "routine_exercises_insert_own" on public.routine_exercises for insert with check (
  exists (select 1 from public.routines r where r.id = routine_exercises.routine_id and r.user_id = auth.uid())
);
create policy "routine_exercises_update_own" on public.routine_exercises for update using (
  exists (select 1 from public.routines r where r.id = routine_exercises.routine_id and r.user_id = auth.uid())
) with check (
  exists (select 1 from public.routines r where r.id = routine_exercises.routine_id and r.user_id = auth.uid())
);
create policy "routine_exercises_delete_own" on public.routine_exercises for delete using (
  exists (select 1 from public.routines r where r.id = routine_exercises.routine_id and r.user_id = auth.uid())
);


-- ============================================================================
-- PARTE 4 — Compartir rutinas por link (para otros usuarios de la app)
-- ============================================================================
-- Se guarda un SNAPSHOT (jsonb) de la rutina en el momento de compartir, no
-- una referencia viva: así el link no se rompe si el dueño edita o borra su
-- rutina original después. "Importar" copia ese snapshot a routines +
-- routine_exercises del usuario que importa.

create table if not exists public.shared_routines (
  id           uuid primary key default gen_random_uuid(),
  share_id     text not null unique default substr(replace(gen_random_uuid()::text, '-', ''), 1, 10),
  owner_id     uuid not null references auth.users (id) on delete cascade,
  name         text not null,
  description  text,
  exercises    jsonb not null, -- [{name, muscle groups, equipment, is_unilateral, order_index, target_sets, target_reps, target_weight_lb}]
  created_at   timestamptz not null default now()
);

create index if not exists idx_shared_routines_share_id on public.shared_routines (share_id);

alter table public.shared_routines enable row level security;

-- Lectura pública para cualquier usuario autenticado que tenga el share_id
-- (es exactamente el propósito de un link para compartir). Solo el dueño
-- puede crear/borrar sus propios shares.
create policy "shared_routines_select_any_authenticated"
  on public.shared_routines for select
  using (auth.role() = 'authenticated');

create policy "shared_routines_insert_own"
  on public.shared_routines for insert
  with check (auth.uid() = owner_id);

create policy "shared_routines_delete_own"
  on public.shared_routines for delete
  using (auth.uid() = owner_id);


-- ============================================================================
-- PARTE 5 — Panel de administración: profiles.is_admin
-- ============================================================================

alter table public.profiles add column if not exists is_admin boolean not null default false;

-- Reemplaza la policy de update para que un usuario NO pueda auto-promoverse
-- a admin desde la API (is_admin solo puede cambiar vía SQL Editor /
-- service role, que corren como el dueño de la tabla y por lo tanto
-- se saltan RLS).
drop policy if exists "profiles_update_own" on public.profiles;

create policy "profiles_update_own"
  on public.profiles for update
  using (auth.uid() = id)
  with check (
    auth.uid() = id
    and is_admin = (select p.is_admin from public.profiles p where p.id = auth.uid())
  );

-- Para hacer admin a un usuario, corre esto manualmente en el SQL Editor
-- (reemplaza el correo):
-- update public.profiles set is_admin = true where email = 'tu@correo.com';

-- Los admins necesitan poder gestionar TODO el catálogo global de ejercicios
-- (crear/editar ejercicios con user_id = NULL, y "promover" ejercicios
-- custom de cualquier usuario). Se añaden policies adicionales para eso;
-- las policies existentes de "exercises_*_own_custom" se mantienen para
-- usuarios normales.
create policy "exercises_admin_full_access"
  on public.exercises for all
  using (exists (select 1 from public.profiles p where p.id = auth.uid() and p.is_admin = true))
  with check (exists (select 1 from public.profiles p where p.id = auth.uid() and p.is_admin = true));

-- Los admins también necesitan poder VER cuántas veces se usó cada
-- ejercicio custom (join contra workout_sets de cualquier usuario), lo cual
-- requiere leer sets ajenos. Se añade una policy de solo-lectura para admins.
create policy "sets_admin_read_all"
  on public.workout_sets for select
  using (exists (select 1 from public.profiles p where p.id = auth.uid() and p.is_admin = true));

-- ============================================================================
-- Fin de la migración v2.
-- ============================================================================
