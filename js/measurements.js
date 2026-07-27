// ============================================================================
// Iron Ledger — Medidas corporales
// ============================================================================
import { supabase } from "./supabaseClient.js";
import { MEASUREMENT_UNITS } from "./utils.js";

export async function addMeasurement({ type, value, date, notes }) {
  const { data: userData } = await supabase.auth.getUser();
  const { data, error } = await supabase
    .from("body_measurements")
    .insert({
      user_id: userData.user.id,
      measurement_type: type,
      value,
      unit: MEASUREMENT_UNITS[type],
      date: date || new Date().toISOString(),
      notes: notes || null,
    })
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function deleteMeasurement(id) {
  const { error } = await supabase.from("body_measurements").delete().eq("id", id);
  if (error) throw error;
}

/** Historial completo de un tipo de medida, ordenado por fecha (para la gráfica). */
export async function getMeasurementHistory(type) {
  const { data, error } = await supabase
    .from("body_measurements")
    .select("*")
    .eq("measurement_type", type)
    .order("date", { ascending: true });
  if (error) throw error;
  return data;
}

/** Última medición registrada de cada tipo (para el resumen del dashboard / perfil). */
export async function getLatestMeasurements() {
  const { data, error } = await supabase
    .from("body_measurements")
    .select("*")
    .order("date", { ascending: false });
  if (error) throw error;
  const latestByType = {};
  for (const m of data) {
    if (!latestByType[m.measurement_type]) latestByType[m.measurement_type] = m;
  }
  return latestByType;
}
