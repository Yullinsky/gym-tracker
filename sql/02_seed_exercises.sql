-- ============================================================================
-- Iron Ledger — Catálogo inicial de ejercicios (seed)
-- ============================================================================
-- NOTA (v2): la columna `muscle_group` que se usa aquí fue reemplazada por
-- `primary_muscles` / `secondary_muscles` (arrays) en sql/03_migration_v2.sql,
-- que también hace el backfill de estos mismos ~55 ejercicios y agrega los
-- nuevos de la iteración 2. Corre este script igual (para tener los
-- ejercicios base), y luego 03_migration_v2.sql encima.
--
-- Corre esto DESPUÉS de 01_schema.sql.
--
-- Referencia: los nombres, grupos musculares y equipo de este catálogo están
-- inspirados en el dataset público hasaneyldrm/exercises-dataset
-- (https://github.com/hasaneyldrm/exercises-dataset), que agrupa ejercicios
-- por body_part (chest, back, shoulders, upper arms, upper legs, lower legs,
-- waist, etc.) y equipment (barbell, dumbbell, cable, leverage machine,
-- body weight, ez barbell...). Se tradujeron y curaron ~55 movimientos
-- comunes de gimnasio a partir de esas categorías, y is_unilateral se marcó
-- a mano siguiendo la regla del proyecto: TRUE cuando el peso natural a
-- registrar es "por mancuerna / por lado" (incluye ejercicios con mancuerna
-- hechos a dos manos a la vez, como press de pecho con mancuerna, ya que
-- el dato que se anota es el peso de UNA mancuerna, no la suma de las dos).
--
-- Todos se insertan con user_id = NULL e is_custom = false (catálogo global,
-- visible para todos los usuarios por la policy "exercises_select_global_or_own").
-- ============================================================================

insert into public.exercises (name, muscle_group, equipment, is_unilateral, is_custom, user_id) values
  -- Pecho
  ('Press de banca con barra',            'Pecho',     'Barra',         false, false, null),
  ('Press de banca inclinado con barra',  'Pecho',     'Barra',         false, false, null),
  ('Press de banca con mancuerna',        'Pecho',     'Mancuerna',     true,  false, null),
  ('Press inclinado con mancuerna',       'Pecho',     'Mancuerna',     true,  false, null),
  ('Aperturas con mancuerna',             'Pecho',     'Mancuerna',     true,  false, null),
  ('Fondos en paralelas (pecho)',         'Pecho',     'Peso corporal', false, false, null),
  ('Press de pecho en máquina',           'Pecho',     'Máquina',       false, false, null),
  ('Cruce de poleas (cable crossover)',   'Pecho',     'Polea',         false, false, null),
  ('Flexiones de pecho (push-up)',        'Pecho',     'Peso corporal', false, false, null),

  -- Espalda
  ('Peso muerto con barra',               'Espalda',   'Barra',         false, false, null),
  ('Peso muerto rumano con barra',        'Espalda',   'Barra',         false, false, null),
  ('Dominadas (pull-up)',                 'Espalda',   'Peso corporal', false, false, null),
  ('Remo con barra',                      'Espalda',   'Barra',         false, false, null),
  ('Remo con mancuerna a una mano',       'Espalda',   'Mancuerna',     true,  false, null),
  ('Jalón al pecho en polea',             'Espalda',   'Polea',         false, false, null),
  ('Remo sentado en polea',               'Espalda',   'Polea',         false, false, null),
  ('Remo en máquina',                     'Espalda',   'Máquina',       false, false, null),
  ('Hiperextensiones',                    'Espalda',   'Peso corporal', false, false, null),

  -- Hombros
  ('Press militar con barra',             'Hombros',   'Barra',         false, false, null),
  ('Press militar con mancuerna',         'Hombros',   'Mancuerna',     true,  false, null),
  ('Press Arnold con mancuerna',          'Hombros',   'Mancuerna',     true,  false, null),
  ('Elevaciones laterales con mancuerna', 'Hombros',   'Mancuerna',     true,  false, null),
  ('Elevaciones frontales con mancuerna', 'Hombros',   'Mancuerna',     true,  false, null),
  ('Pájaros (elevación posterior)',       'Hombros',   'Mancuerna',     true,  false, null),
  ('Press de hombros en máquina',         'Hombros',   'Máquina',       false, false, null),
  ('Face pull en polea',                  'Hombros',   'Polea',         false, false, null),
  ('Encogimientos con barra (shrugs)',    'Hombros',   'Barra',         false, false, null),

  -- Bíceps
  ('Curl de bíceps con barra',            'Bíceps',    'Barra',         false, false, null),
  ('Curl de bíceps con barra Z',          'Bíceps',    'Barra Z',       false, false, null),
  ('Curl con mancuerna',                  'Bíceps',    'Mancuerna',     true,  false, null),
  ('Curl martillo con mancuerna',         'Bíceps',    'Mancuerna',     true,  false, null),
  ('Curl concentrado con mancuerna',      'Bíceps',    'Mancuerna',     true,  false, null),
  ('Curl de bíceps en polea baja',        'Bíceps',    'Polea',         false, false, null),

  -- Tríceps
  ('Press francés con barra Z',           'Tríceps',   'Barra Z',       false, false, null),
  ('Extensión de tríceps en polea',       'Tríceps',   'Polea',         false, false, null),
  ('Extensión de tríceps con mancuerna a un brazo', 'Tríceps', 'Mancuerna', true, false, null),
  ('Fondos de tríceps en banco',          'Tríceps',   'Peso corporal', false, false, null),
  ('Patada de tríceps con mancuerna',     'Tríceps',   'Mancuerna',     true,  false, null),

  -- Piernas
  ('Sentadilla con barra (back squat)',   'Piernas',   'Barra',         false, false, null),
  ('Sentadilla frontal con barra',        'Piernas',   'Barra',         false, false, null),
  ('Prensa de piernas (leg press)',       'Piernas',   'Máquina',       false, false, null),
  ('Zancadas con mancuernas',             'Piernas',   'Mancuerna',     true,  false, null),
  ('Sentadilla búlgara con mancuernas',   'Piernas',   'Mancuerna',     true,  false, null),
  ('Peso muerto rumano con mancuernas',   'Piernas',   'Mancuerna',     true,  false, null),
  ('Extensión de cuádriceps en máquina',  'Piernas',   'Máquina',       false, false, null),
  ('Curl femoral en máquina',             'Piernas',   'Máquina',       false, false, null),
  ('Hip thrust con barra',                'Piernas',   'Barra',         false, false, null),
  ('Sentadilla goblet con mancuerna',     'Piernas',   'Mancuerna',     false, false, null),

  -- Pantorrillas
  ('Elevación de gemelos de pie en máquina', 'Pantorrillas', 'Máquina', false, false, null),
  ('Elevación de gemelos sentado en máquina', 'Pantorrillas', 'Máquina', false, false, null),

  -- Abdomen
  ('Crunch abdominal',                    'Abdomen',   'Peso corporal', false, false, null),
  ('Elevación de piernas colgado',        'Abdomen',   'Peso corporal', false, false, null),
  ('Plancha (plank)',                     'Abdomen',   'Peso corporal', false, false, null),
  ('Rueda abdominal (ab wheel)',          'Abdomen',   'Peso corporal', false, false, null),
  ('Crunch en polea (cable crunch)',      'Abdomen',   'Polea',         false, false, null),

  -- Antebrazo
  ('Curl de muñeca con barra',            'Antebrazo', 'Barra',         false, false, null),
  ('Curl inverso con barra Z',            'Antebrazo', 'Barra Z',       false, false, null)
;
