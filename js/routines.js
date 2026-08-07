// ============================================================================
// Iron Ledger — Rutinas (plantillas de entrenamiento) + compartir
// ============================================================================
import { supabase } from "./supabaseClient.js";

export async function listRoutines() {
  const { data, error } = await supabase.from("routines").select("*, routine_exercises(count)").order("updated_at", { ascending: false });
  if (error) throw error;
  return data;
}

export async function getRoutineWithExercises(routineId) {
  const { data: routine, error } = await supabase.from("routines").select("*").eq("id", routineId).single();
  if (error) throw error;

  const { data: exercises, error: exError } = await supabase
    .from("routine_exercises")
    .select("*, exercises(id, name, is_unilateral, primary_muscles)")
    .eq("routine_id", routineId)
    .order("order_index", { ascending: true });
  if (exError) throw exError;

  return { ...routine, exercises };
}

export async function createRoutine({ name, description = null }) {
  const { data: userData } = await supabase.auth.getUser();
  const { data, error } = await supabase
    .from("routines")
    .insert({ user_id: userData.user.id, name, description })
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function updateRoutine(id, fields) {
  const { data, error } = await supabase
    .from("routines")
    .update({ ...fields, updated_at: new Date().toISOString() })
    .eq("id", id)
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function deleteRoutine(id) {
  const { error } = await supabase.from("routines").delete().eq("id", id);
  if (error) throw error;
}

/** Duplica una rutina completa (con todos sus ejercicios) para el mismo usuario. */
export async function duplicateRoutine(routineId) {
  const original = await getRoutineWithExercises(routineId);
  const copy = await createRoutine({ name: `${original.name} (copia)`, description: original.description });
  if (original.exercises.length) {
    const rows = original.exercises.map((ex) => ({
      routine_id: copy.id,
      exercise_id: ex.exercise_id,
      order_index: ex.order_index,
      target_sets: ex.target_sets,
      target_reps: ex.target_reps,
      target_weight_lb: ex.target_weight_lb,
      notes: ex.notes,
    }));
    const { error } = await supabase.from("routine_exercises").insert(rows);
    if (error) throw error;
  }
  return copy;
}

export async function addRoutineExercise({ routineId, exerciseId, orderIndex, targetSets, targetReps, targetWeightLb, notes }) {
  const { data, error } = await supabase
    .from("routine_exercises")
    .insert({
      routine_id: routineId,
      exercise_id: exerciseId,
      order_index: orderIndex,
      target_sets: targetSets,
      target_reps: targetReps,
      target_weight_lb: targetWeightLb || null,
      notes: notes || null,
    })
    .select("*, exercises(id, name, is_unilateral, primary_muscles)")
    .single();
  if (error) throw error;
  return data;
}

export async function updateRoutineExercise(id, fields) {
  const { data, error } = await supabase.from("routine_exercises").update(fields).eq("id", id).select().single();
  if (error) throw error;
  return data;
}

export async function deleteRoutineExercise(id) {
  const { error } = await supabase.from("routine_exercises").delete().eq("id", id);
  if (error) throw error;
}

/** Persiste el nuevo orden (drag/reorder con flechas) de los ejercicios de una rutina. */
export async function reorderRoutineExercises(orderedIds) {
  await Promise.all(orderedIds.map((id, index) => supabase.from("routine_exercises").update({ order_index: index }).eq("id", id)));
}

// ---------------------------------------------------------------------------
// Compartir: texto plano (clipboard) + link (shared_routines)
// ---------------------------------------------------------------------------

/** Genera el resumen en texto plano de una rutina, listo para portapapeles. */
export function routineToText(routine) {
  const lines = [`💪 ${routine.name}`];
  if (routine.description) lines.push(routine.description);
  lines.push("");
  routine.exercises.forEach((ex, i) => {
    const name = ex.exercises?.name || "Ejercicio";
    const weight = ex.target_weight_lb ? ` @ ${ex.target_weight_lb} lb${ex.exercises?.is_unilateral ? "/lado" : ""}` : "";
    lines.push(`${i + 1}. ${name} — ${ex.target_sets}x${ex.target_reps}${weight}`);
  });
  lines.push("", "Generado con Iron Ledger 🏋️");
  return lines.join("\n");
}

export async function copyRoutineToClipboard(routine) {
  const text = routineToText(routine);
  await navigator.clipboard.writeText(text);
}

/** Crea un snapshot compartible de la rutina y devuelve el share_id. */
export async function shareRoutineAsLink(routine) {
  const { data: userData } = await supabase.auth.getUser();
  const exercisesSnapshot = routine.exercises.map((ex) => ({
    name: ex.exercises?.name,
    is_unilateral: ex.exercises?.is_unilateral || false,
    primary_muscles: ex.exercises?.primary_muscles || [],
    order_index: ex.order_index,
    target_sets: ex.target_sets,
    target_reps: ex.target_reps,
    target_weight_lb: ex.target_weight_lb,
  }));

  const { data, error } = await supabase
    .from("shared_routines")
    .insert({
      owner_id: userData.user.id,
      name: routine.name,
      description: routine.description,
      exercises: exercisesSnapshot,
    })
    .select()
    .single();
  if (error) throw error;
  return data;
}

export function buildShareUrl(shareId) {
  return `${window.location.origin}${window.location.pathname.replace(/[^/]+$/, "")}shared-routine.html?share_id=${shareId}`;
}

export async function getSharedRoutine(shareId) {
  const { data, error } = await supabase.from("shared_routines").select("*").eq("share_id", shareId).single();
  if (error) throw error;
  return data;
}

/** Copia una rutina compartida (snapshot) a las rutinas propias del usuario que importa. */
export async function importSharedRoutine(shared) {
  const routine = await createRoutine({ name: shared.name, description: shared.description });

  // Intenta emparejar cada ejercicio del snapshot con uno existente en el
  // catálogo por nombre exacto; si no existe, no se puede referenciar
  // (routine_exercises.exercise_id es NOT NULL) así que se omite y se avisa.
  const { data: allExercises } = await supabase.from("exercises").select("id, name");
  const byName = new Map((allExercises || []).map((e) => [e.name, e.id]));

  const skipped = [];
  const rows = [];
  for (const ex of shared.exercises) {
    const exerciseId = byName.get(ex.name);
    if (!exerciseId) {
      skipped.push(ex.name);
      continue;
    }
    rows.push({
      routine_id: routine.id,
      exercise_id: exerciseId,
      order_index: ex.order_index,
      target_sets: ex.target_sets,
      target_reps: ex.target_reps,
      target_weight_lb: ex.target_weight_lb,
    });
  }
  if (rows.length) {
    const { error } = await supabase.from("routine_exercises").insert(rows);
    if (error) throw error;
  }
  return { routine, skipped };
}
