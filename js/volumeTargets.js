// ============================================================================
// Iron Ledger — Nivel configurado por el usuario, por cada grupo muscular
// ============================================================================
import { supabase } from "./supabaseClient.js";
import { MUSCLE_GROUPS } from "./utils.js";

/**
 * Devuelve un mapa { muscle: level } con el nivel configurado por el
 * usuario para cada uno de los 12 músculos. Los que no tiene configurados
 * caen en 'intermediate' por defecto.
 */
export async function getUserVolumeLevels() {
  const { data, error } = await supabase.from("user_muscle_volume_targets").select("muscle_group, level");
  if (error) throw error;

  const levels = {};
  MUSCLE_GROUPS.forEach((m) => (levels[m] = "intermediate"));
  for (const row of data) levels[row.muscle_group] = row.level;
  return levels;
}

/** Guarda (upsert) el nivel de un músculo específico. */
export async function setMuscleLevel(muscleGroup, level) {
  const { data: userData } = await supabase.auth.getUser();
  const { error } = await supabase
    .from("user_muscle_volume_targets")
    .upsert(
      { user_id: userData.user.id, muscle_group: muscleGroup, level, updated_at: new Date().toISOString() },
      { onConflict: "user_id,muscle_group" }
    );
  if (error) throw error;
}
