// ============================================================================
// Iron Ledger — Volumen semanal por músculo
// ============================================================================
import { supabase } from "./supabaseClient.js";

const MUSCLE_TARGETS = {
  abs: { beginner: { min: 3, max: 10 }, intermediate: { min: 6, max: 10 }, advanced: { min: 6, max: 15 } },
  back: { beginner: { min: 10, max: 10 }, intermediate: { min: 10, max: 20 }, advanced: { min: 10, max: 30 } },
  biceps: { beginner: { min: 3, max: 6 }, intermediate: { min: 6, max: 10 }, advanced: { min: 8, max: 20 } },
  calves: { beginner: { min: 3, max: 10 }, intermediate: { min: 6, max: 10 }, advanced: { min: 6, max: 15 } },
  chest: { beginner: { min: 8, max: 10 }, intermediate: { min: 8, max: 15 }, advanced: { min: 10, max: 20 } },
  forearms: { beginner: { min: 0, max: 6 }, intermediate: { min: 3, max: 8 }, advanced: { min: 3, max: 10 } },
  glutes: { beginner: { min: 10, max: 10 }, intermediate: { min: 10, max: 20 }, advanced: { min: 10, max: 30 } },
  hamstrings: { beginner: { min: 6, max: 10 }, intermediate: { min: 8, max: 12 }, advanced: { min: 8, max: 15 } },
  quads: { beginner: { min: 8, max: 10 }, intermediate: { min: 10, max: 15 }, advanced: { min: 10, max: 20 } },
  shoulders: { beginner: { min: 10, max: 10 }, intermediate: { min: 10, max: 20 }, advanced: { min: 10, max: 25 } },
  triceps: { beginner: { min: 3, max: 6 }, intermediate: { min: 6, max: 10 }, advanced: { min: 8, max: 20 } },
  upper_traps: { beginner: { min: 0, max: 6 }, intermediate: { min: 3, max: 10 }, advanced: { min: 3, max: 10 } },
};

export const MUSCLE_LABELS = {
  abs: "Abs",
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

export function getMuscleTargetRange(muscle, level) {
  const target = MUSCLE_TARGETS[muscle]?.[level];
  if (!target) return { min: 0, max: 10 };
  return target;
}

export function getMuscleTargetMax(muscle, level) {
  return getMuscleTargetRange(muscle, level).max;
}

export async function loadVolumeTargets() {
  const { data: userData } = await supabase.auth.getUser();
  const { data, error } = await supabase.from("user_muscle_volume_targets").select("*").eq("user_id", userData.user.id);
  if (error) throw error;
  return data || [];
}

export async function saveVolumeTarget({ muscleGroup, level }) {
  const { data: userData } = await supabase.auth.getUser();
  const { data, error } = await supabase
    .from("user_muscle_volume_targets")
    .upsert({ user_id: userData.user.id, muscle_group: muscleGroup, level }, { onConflict: "user_id,muscle_group" })
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function getWeeklyMuscleVolume() {
  const { data: userData } = await supabase.auth.getUser();
  const sevenDaysAgo = new Date();
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

  const { data: sets, error } = await supabase
    .from("workout_sets")
    .select("reps, exercise_id, workout_sessions!inner(user_id,date)")
    .eq("workout_sessions.user_id", userData.user.id)
    .gte("workout_sessions.date", sevenDaysAgo.toISOString());

  if (error) throw error;

  const { data: exercises, error: exErr } = await supabase.from("exercises").select("id,primary_muscles,secondary_muscles");
  if (exErr) throw exErr;

  const byId = new Map(exercises.map((ex) => [ex.id, ex]));
  const totals = Object.fromEntries(Object.keys(MUSCLE_TARGETS).map((k) => [k, 0]));

  for (const set of sets || []) {
    const ex = byId.get(set.exercise_id);
    if (!ex) continue;
    const primary = ex.primary_muscles || [];
    const secondary = ex.secondary_muscles || [];
    const factor = Number(set.reps) || 0;
    for (const muscle of primary) {
      totals[muscle] += factor;
    }
    for (const muscle of secondary) {
      totals[muscle] += factor * 0.5;
    }
  }

  return totals;
}

export function renderMuscleVolumeRing(container, { muscle, value, level, maxValue }) {
  const max = maxValue ?? (MUSCLE_TARGETS[muscle]?.[level]?.max ?? 10);
  const progress = Math.min(1, value / max);
  const pct = Math.round(progress * 100);
  const over = value > max;
  container.innerHTML = `
    <div class="il-volume-ring ${over ? "over" : ""}">
      <svg viewBox="0 0 120 120">
        <circle cx="60" cy="60" r="48" class="track"></circle>
        <circle cx="60" cy="60" r="48" class="progress" stroke-dasharray="301" stroke-dashoffset="${301 - 301 * progress}"></circle>
      </svg>
      <div class="il-volume-center">
        <div class="il-num">${value.toFixed(1)}</div>
        <div class="il-muted" style="font-size:0.7rem;">${MUSCLE_LABELS[muscle]}</div>
        <div class="il-muted" style="font-size:0.68rem;">${max.toFixed(0)} max</div>
      </div>
    </div>
  `;
  return pct;
}
