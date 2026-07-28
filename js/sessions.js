// ============================================================================
// Iron Ledger — Sesiones de entrenamiento y series (sets)
// ============================================================================
import { supabase } from "./supabaseClient.js";

export async function createSession({ date, notes = null } = {}) {
  const { data: userData } = await supabase.auth.getUser();
  const { data, error } = await supabase
    .from("workout_sessions")
    .insert({ user_id: userData.user.id, date: date || new Date().toISOString(), notes })
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function updateSession(id, fields) {
  const { data, error } = await supabase.from("workout_sessions").update(fields).eq("id", id).select().single();
  if (error) throw error;
  return data;
}

export async function deleteSession(id) {
  const { error } = await supabase.from("workout_sessions").delete().eq("id", id);
  if (error) throw error;
}

/** Últimas N sesiones del usuario, con el conteo de series incluido. */
export async function listRecentSessions(limit = 10) {
  const { data, error } = await supabase
    .from("workout_sessions")
    .select("*, workout_sets(count)")
    .order("date", { ascending: false })
    .limit(limit);
  if (error) throw error;
  return data;
}

/** La sesión más reciente, con sus series y el nombre de cada ejercicio (para el dashboard). */
export async function getLastSessionSummary() {
  const { data: sessions, error } = await supabase
    .from("workout_sessions")
    .select("*")
    .order("date", { ascending: false })
    .limit(1);
  if (error) throw error;
  if (!sessions.length) return null;

  const session = sessions[0];
  const { data: sets, error: setsError } = await supabase
    .from("workout_sets")
    .select("*, exercises(name, is_unilateral)")
    .eq("session_id", session.id)
    .order("set_number", { ascending: true });
  if (setsError) throw setsError;

  return { ...session, sets };
}

export async function getSessionWithSets(sessionId) {
  const { data: session, error } = await supabase
    .from("workout_sessions")
    .select("*")
    .eq("id", sessionId)
    .single();
  if (error) throw error;

  const { data: sets, error: setsError } = await supabase
    .from("workout_sets")
    .select("*, exercises(id, name, is_unilateral, primary_muscles, secondary_muscles)")
    .eq("session_id", sessionId)
    .order("set_number", { ascending: true });
  if (setsError) throw setsError;

  return { ...session, sets };
}

export async function addSet({ sessionId, exerciseId, setNumber, weightLb, reps, rpe, rir, notes }) {
  const { data, error } = await supabase
    .from("workout_sets")
    .insert({
      session_id: sessionId,
      exercise_id: exerciseId,
      set_number: setNumber,
      weight_lb: weightLb,
      reps,
      rpe: rpe || null,
      rir: rir === "" || rir === undefined ? null : rir,
      notes: notes || null,
    })
    .select("*, exercises(name, is_unilateral)")
    .single();
  if (error) throw error;
  return data;
}

export async function updateSet(id, fields) {
  const { data, error } = await supabase.from("workout_sets").update(fields).eq("id", id).select().single();
  if (error) throw error;
  return data;
}

export async function deleteSet(id) {
  const { error } = await supabase.from("workout_sets").delete().eq("id", id);
  if (error) throw error;
}

/**
 * Todas las series históricas de un ejercicio para el usuario actual,
 * agrupadas por sesión (incluye la fecha real de cada sesión).
 * Es la base para la gráfica de progreso con eje de tiempo real.
 */
export async function getExerciseHistory(exerciseId) {
  const { data, error } = await supabase
    .from("workout_sets")
    .select("*, workout_sessions!inner(id, date, user_id)")
    .eq("exercise_id", exerciseId)
    .order("set_number", { ascending: true });
  if (error) throw error;
  return data;
}
