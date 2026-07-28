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

const MUSCLE_ALIASES = {
  abs: ["abs", "abdomen", "abdomenes", "abdominales"],
  back: ["back", "espalda"],
  biceps: ["biceps", "bicep", "bíceps"],
  calves: ["calves", "pantorrillas", "gemelos"],
  chest: ["chest", "pecho", "pechos"],
  forearms: ["forearms", "antebrazos"],
  glutes: ["glutes", "gluteos", "glúteos"],
  hamstrings: ["hamstrings", "isquios", "isquiotibiales"],
  quads: ["quads", "cuadriceps"],
  shoulders: ["shoulders", "hombros"],
  triceps: ["triceps", "tríceps"],
  upper_traps: ["upper_traps", "trapecio superior", "trapecio_superior", "trapecio", "traps"],
};

export function normalizeMuscleKey(key) {
  if (key === null || key === undefined || key === "") return "";
  const normalized = String(key)
    .trim()
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\s+/g, "_");

  for (const [canonical, aliases] of Object.entries(MUSCLE_ALIASES)) {
    if (aliases.includes(normalized)) return canonical;
  }

  return normalized;
}

export function normalizeName(name) {
  return String(name || "")
    .trim()
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\s+/g, " ");
}

export function choosePreferredExercise(a, b) {
  // return true if 'a' is preferred over 'b'
  if (!a) return false;
  if (!b) return true;
  // prefer catalog (is_custom === false)
  if ((a.is_custom ? 1 : 0) !== (b.is_custom ? 1 : 0)) return (a.is_custom ? 0 : 1) > (b.is_custom ? 0 : 1);
  // prefer having primary muscles
  const aPrim = (a.primary_muscles || []).length;
  const bPrim = (b.primary_muscles || []).length;
  if (aPrim !== bPrim) return aPrim > bPrim;
  // prefer non-empty equipment
  const aEquip = String(a.equipment || "").trim() ? 1 : 0;
  const bEquip = String(b.equipment || "").trim() ? 1 : 0;
  if (aEquip !== bEquip) return aEquip > bEquip;
  // fallback: prefer the one with smaller id (stable)
  return String(a.id || "") < String(b.id || "");
}

export function dedupeByName(exercises = []) {
  const map = new Map();
  for (const ex of exercises) {
    const key = normalizeName(ex.name);
    if (!map.has(key)) map.set(key, ex);
    else {
      const existing = map.get(key);
      if (choosePreferredExercise(ex, existing)) map.set(key, ex);
    }
  }
  return Array.from(map.values()).sort((a, b) => String(a.name).localeCompare(String(b.name)));
}

export function getExerciseMuscleKeys(exercise = {}) {
  const fromPrimary = (exercise.primary_muscles || []).map(normalizeMuscleKey).filter(Boolean);
  const fromSecondary = (exercise.secondary_muscles || []).map(normalizeMuscleKey).filter(Boolean);
  const fallback = normalizeMuscleKey(exercise.muscle_group);
  return [...new Set([...fromPrimary, ...fromSecondary, fallback].filter(Boolean))];
}

export function getMuscleDisplayName(key) {
  return MUSCLE_GROUPS[normalizeMuscleKey(key)] || key || "Otros";
}

export function formatMuscleList(primaryMuscles = [], secondaryMuscles = []) {
  const parts = [];
  const primary = (primaryMuscles || []).map(normalizeMuscleKey).filter(Boolean).map((m) => MUSCLE_GROUPS[m] || m);
  if (primary.length) parts.push(primary.join(", "));
  const secondary = (secondaryMuscles || []).map(normalizeMuscleKey).filter(Boolean).map((m) => MUSCLE_GROUPS[m] || m);
  if (secondary.length) parts.push(`sec: ${secondary.join(", ")}`);
  return parts.join(" · ");
}

/** Trae todo el catálogo visible para el usuario (globales + propios), ordenado por nombre. */
export async function listExercises({ muscleGroup = null, search = null } = {}) {
  const { data, error } = await supabase.from("exercises").select("*").order("name", { ascending: true });
  if (error) throw error;
  // Filter out archived exercises if the column exists
  const visibleData = (data || []).filter((e) => !e.is_archived);
  const normalizedGroup = normalizeMuscleKey(muscleGroup);
  const searchTerm = (search || "").trim().toLowerCase();

  // Use centralized dedup helper (name-based, deterministic canonical selection)
  const uniqueAll = dedupeByName(visibleData || []);

  return uniqueAll.filter((exercise) => {
    const matchesGroup = !normalizedGroup || getExerciseMuscleKeys(exercise).includes(normalizedGroup);
    const matchesSearch =
      !searchTerm ||
      [exercise.name, exercise.equipment, ...getExerciseMuscleKeys(exercise).map(getMuscleDisplayName)]
        .join(" ")
        .toLowerCase()
        .includes(searchTerm);
    return matchesGroup && matchesSearch;
  });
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
      is_archived: false,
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
