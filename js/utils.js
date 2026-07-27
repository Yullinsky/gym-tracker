// ============================================================================
// Iron Ledger — Utilidades compartidas
// ============================================================================

/** Formatea un número quitando decimales innecesarios (ej. 135.0 -> "135"). */
export function fmtNum(n, decimals = 1) {
  if (n === null || n === undefined || Number.isNaN(n)) return "—";
  const rounded = Math.round(n * 10 ** decimals) / 10 ** decimals;
  return rounded % 1 === 0 ? rounded.toFixed(0) : rounded.toFixed(decimals);
}

/** Formatea una fecha ISO a "24 jul 2026". */
export function fmtDate(dateStr) {
  const d = new Date(dateStr);
  return d.toLocaleDateString("es-MX", { day: "numeric", month: "short", year: "numeric" });
}

/** Formatea fecha corta "24 jul" para tablas. */
export function fmtDateShort(dateStr) {
  const d = new Date(dateStr);
  return d.toLocaleDateString("es-MX", { day: "numeric", month: "short" });
}

/** Fecha/hora actual en formato compatible con <input type="datetime-local">. */
export function nowForInput() {
  const d = new Date();
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 16);
}

/** 1RM estimado con la fórmula de Epley. */
export function epley1RM(weight, reps) {
  if (!weight || !reps) return 0;
  return weight * (1 + reps / 30);
}

/** Muestra un toast de Bootstrap. type: 'success' | 'danger' | 'info'. */
export function showToast(message, type = "info") {
  let container = document.querySelector(".toast-container");
  if (!container) {
    container = document.createElement("div");
    container.className = "toast-container position-fixed bottom-0 end-0 p-3";
    container.style.marginBottom = "calc(var(--il-nav-height) + 12px)";
    document.body.appendChild(container);
  }
  const icon = { success: "bi-check-circle-fill", danger: "bi-exclamation-triangle-fill", info: "bi-info-circle-fill" }[type] || "bi-info-circle-fill";
  const el = document.createElement("div");
  el.className = `toast align-items-center border-0 text-bg-${type === "info" ? "dark" : type}`;
  el.setAttribute("role", "alert");
  el.innerHTML = `
    <div class="d-flex">
      <div class="toast-body"><i class="bi ${icon} me-2"></i>${message}</div>
      <button type="button" class="btn-close btn-close-white me-2 m-auto" data-bs-dismiss="toast"></button>
    </div>`;
  container.appendChild(el);
  const toast = new bootstrap.Toast(el, { delay: 3200 });
  toast.show();
  el.addEventListener("hidden.bs.toast", () => el.remove());
}

/** Envuelve una promesa y muestra un toast de error genérico si falla. */
export async function safeCall(promise, errorMessage = "Ocurrió un error. Intenta de nuevo.") {
  try {
    const { data, error } = await promise;
    if (error) throw error;
    return data;
  } catch (err) {
    console.error(err);
    showToast(err.message || errorMessage, "danger");
    throw err;
  }
}

export function debounce(fn, wait = 300) {
  let t;
  return (...args) => {
    clearTimeout(t);
    t = setTimeout(() => fn(...args), wait);
  };
}

/** Etiquetas legibles para measurement_type. */
export const MEASUREMENT_LABELS = {
  weight: "Peso corporal",
  waist: "Cintura",
  chest: "Pecho",
  hips: "Cadera",
  arm_left: "Brazo izquierdo",
  arm_right: "Brazo derecho",
  thigh_left: "Muslo izquierdo",
  thigh_right: "Muslo derecho",
  calf: "Pantorrilla",
  shoulders: "Hombros",
  neck: "Cuello",
  body_fat_pct: "% Grasa corporal",
};

export const MEASUREMENT_UNITS = {
  weight: "kg",
  waist: "cm",
  chest: "cm",
  hips: "cm",
  arm_left: "cm",
  arm_right: "cm",
  thigh_left: "cm",
  thigh_right: "cm",
  calf: "cm",
  shoulders: "cm",
  neck: "cm",
  body_fat_pct: "%",
};
