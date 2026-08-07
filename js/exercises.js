// ============================================================================
// Iron Ledger — Catálogo de ejercicios (globales + custom del usuario)
// ============================================================================
import { supabase } from "./supabaseClient.js";
import { MUSCLE_GROUPS } from "./utils.js";

/**
 * Trae todo el catálogo visible para el usuario (globales + propios).
 * `muscleGroup` filtra por músculo PRINCIPAL (primary_muscles contiene ese
 * valor) — es el mismo criterio que determina en qué grupo se repite el
 * ejercicio dentro de la lista segmentada por músculo.
 */
export async function listExercises({ muscleGroup = null, search = null } = {}) {
  let query = supabase.from("exercises").select("*").order("name", { ascending: true });
  if (muscleGroup) query = query.contains("primary_muscles", [muscleGroup]);
  if (search) query = query.ilike("name", `%${search}%`);
  const { data, error } = await query;
  if (error) throw error;
  return data;
}

export async function getExercise(id) {
  const { data, error } = await supabase.from("exercises").select("*").eq("id", id).single();
  if (error) throw error;
  return data;
}

/** Las 12 keys válidas de músculo son fijas — no requiere ir a la base de datos. */
export function listMuscleGroups() {
  return MUSCLE_GROUPS;
}

/**
 * Agrupa una lista de ejercicios por músculo principal. Un ejercicio con
 * más de un músculo principal (ej. peso muerto -> femoral + glúteo)
 * aparece repetido en cada grupo al que pertenece como principal.
 */
export function groupExercisesByPrimaryMuscle(exercises) {
  const byGroup = {};
  for (const ex of exercises) {
    const muscles = ex.primary_muscles?.length ? ex.primary_muscles : ["sin_clasificar"];
    for (const m of muscles) {
      (byGroup[m] ||= []).push(ex);
    }
  }
  return byGroup;
}

export async function createCustomExercise({ name, primaryMuscles, secondaryMuscles = [], equipment, isUnilateral }) {
  const { data: userData } = await supabase.auth.getUser();
  const userId = userData.user.id;
  const { data, error } = await supabase
    .from("exercises")
    .insert({
      user_id: userId,
      name,
      primary_muscles: primaryMuscles,
      secondary_muscles: secondaryMuscles,
      equipment,
      is_unilateral: isUnilateral,
      is_custom: true,
    })
    .select()
    .single();
  if (error) throw error;
  return data;
}

/** Crea un ejercicio directo al catálogo GLOBAL (solo admins, ver RLS). */
export async function createGlobalExercise({ name, primaryMuscles, secondaryMuscles = [], equipment, isUnilateral }) {
  const { data, error } = await supabase
    .from("exercises")
    .insert({
      user_id: null,
      name,
      primary_muscles: primaryMuscles,
      secondary_muscles: secondaryMuscles,
      equipment,
      is_unilateral: isUnilateral,
      is_custom: false,
    })
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function updateExercise(id, fields) {
  const { data, error } = await supabase.from("exercises").update(fields).eq("id", id).select().single();
  if (error) throw error;
  return data;
}

/** Promueve un ejercicio custom de un usuario al catálogo global (solo admins). */
export async function promoteToGlobal(id) {
  return updateExercise(id, { user_id: null, is_custom: false });
}

export async function deleteExercise(id) {
  const { error } = await supabase.from("exercises").delete().eq("id", id);
  if (error) throw error;
}
