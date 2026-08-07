// ============================================================================
// Iron Ledger — Volumen semanal por grupo muscular
// ============================================================================
// Ventana de cálculo: rolling 7 días (hoy - 6 días hasta ahora), no semana
// calendario. Fórmula: 1 punto por serie donde el músculo está en
// primary_muscles del ejercicio, +0.5 puntos si está en secondary_muscles.
// ============================================================================
import { supabase } from "./supabaseClient.js";
import { MUSCLE_GROUPS, VOLUME_RANGES } from "./utils.js";

/**
 * Trae todas las series de los últimos 7 días del usuario (con los músculos
 * del ejercicio de cada serie) y devuelve el total de puntos por músculo.
 * @returns {Promise<Record<string, number>>}
 */
export async function getWeeklyVolumeByMuscle() {
  const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();

  const { data, error } = await supabase
    .from("workout_sets")
    .select("id, exercises(primary_muscles, secondary_muscles), workout_sessions!inner(date)")
    .gte("workout_sessions.date", sevenDaysAgo);
  if (error) throw error;

  const totals = {};
  MUSCLE_GROUPS.forEach((m) => (totals[m] = 0));

  for (const row of data) {
    const ex = row.exercises;
    if (!ex) continue;
    for (const m of ex.primary_muscles || []) {
      if (m in totals) totals[m] += 1;
    }
    for (const m of ex.secondary_muscles || []) {
      if (m in totals) totals[m] += 0.5;
    }
  }
  return totals;
}

/**
 * Combina el volumen actual de un músculo con su objetivo (según nivel) en
 * un objeto listo para pintar en el círculo de progreso.
 */
export function buildVolumeStatus(muscle, currentSeries, level = "intermediate") {
  const [min, max] = VOLUME_RANGES[muscle][level];
  const pct = max > 0 ? Math.min(1, currentSeries / max) : 0;
  return {
    muscle,
    level,
    min,
    max,
    current: currentSeries,
    pct,
    exceeded: currentSeries > max,
  };
}
