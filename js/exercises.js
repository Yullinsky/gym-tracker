// ============================================================================
// Iron Ledger — Catálogo de ejercicios (globales + custom del usuario)
// ============================================================================
import { supabase } from "./supabaseClient.js";

/** Trae todo el catálogo visible para el usuario (globales + propios), ordenado por nombre. */
export async function listExercises({ muscleGroup = null, search = null } = {}) {
  let query = supabase.from("exercises").select("*").order("name", { ascending: true });
  if (muscleGroup) query = query.eq("muscle_group", muscleGroup);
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

export async function listMuscleGroups() {
  const { data, error } = await supabase.from("exercises").select("muscle_group");
  if (error) throw error;
  return [...new Set(data.map((d) => d.muscle_group))].sort();
}

export async function createCustomExercise({ name, muscleGroup, equipment, isUnilateral }) {
  const { data: userData } = await supabase.auth.getUser();
  const userId = userData.user.id;
  const { data, error } = await supabase
    .from("exercises")
    .insert({
      user_id: userId,
      name,
      muscle_group: muscleGroup,
      equipment,
      is_unilateral: isUnilateral,
      is_custom: true,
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

export async function deleteExercise(id) {
  const { error } = await supabase.from("exercises").delete().eq("id", id);
  if (error) throw error;
}
