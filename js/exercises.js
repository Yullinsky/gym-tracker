// ============================================================================
// Iron Ledger — Catálogo de ejercicios (globales + custom del usuario)
// ============================================================================
import { supabase } from "./supabaseClient.js";

export const MUSCLE_GROUPS = {
  abs: "Abdomen",
  back: "Espalda",
  biceps: "Bíceps",
  calves: "Pantorrillas",
  chest: "Pecho",
  forearms: "Antebrazos",
  glutes: "Glúteos",
  hamstrings: "Isquios",
  quads: "Cuádriceps",
  shoulders: "Hombros",
  triceps: "Tríceps",
  upper_traps: "Trapecio superior",
};

export function normalizeMuscleKey(key) {
  return (key || "").trim().toLowerCase();
}

export function formatMuscleList(primaryMuscles = [], secondaryMuscles = []) {
  const parts = [];
  if (primaryMuscles?.length) parts.push(primaryMuscles.map((m) => MUSCLE_GROUPS[m] || m).join(", "));
  if (secondaryMuscles?.length) parts.push(`sec: ${secondaryMuscles.map((m) => MUSCLE_GROUPS[m] || m).join(", ")}`);
  return parts.join(" · ");
}

/** Trae todo el catálogo visible para el usuario (globales + propios), ordenado por nombre. */
export async function listExercises({ muscleGroup = null, search = null } = {}) {
  let query = supabase.from("exercises").select("*").order("name", { ascending: true });
  if (muscleGroup) {
    const key = normalizeMuscleKey(muscleGroup);
    query = query.or(`primary_muscles.cs.{${key}},secondary_muscles.cs.{${key}}`);
  }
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
  return Object.keys(MUSCLE_GROUPS);
}

export async function createCustomExercise({ name, muscleGroup, equipment, isUnilateral }) {
  const { data: userData } = await supabase.auth.getUser();
  const userId = userData.user.id;
  const key = normalizeMuscleKey(muscleGroup);
  const primary = key ? [key] : [];
  const { data, error } = await supabase
    .from("exercises")
    .insert({
      user_id: userId,
      name,
      muscle_group: key || null,
      primary_muscles: primary,
      secondary_muscles: [],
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
