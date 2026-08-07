// ============================================================================
// Iron Ledger — Círculo de progreso (SVG + JS vanilla, sin librerías)
// Se usa para los 12 círculos de volumen semanal por músculo en el Dashboard.
// ============================================================================
import { MUSCLE_LABELS } from "./utils.js";

const SIZE = 84;
const STROKE = 8;
const RADIUS = (SIZE - STROKE) / 2;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

/**
 * Crea el nodo DOM de un círculo de volumen para un músculo.
 * @param {{muscle:string, current:number, min:number, max:number, pct:number, exceeded:boolean}} status
 */
export function createVolumeRingCard(status) {
  const { muscle, current, min, max, pct, exceeded } = status;
  const offset = CIRCUMFERENCE * (1 - pct);
  const ringColor = exceeded ? "var(--il-accent-2)" : "var(--il-accent)";

  const card = document.createElement("div");
  card.className = "il-vol-card";
  card.dataset.muscle = muscle;
  card.innerHTML = `
    <div class="il-vol-ring-wrap">
      <svg viewBox="0 0 ${SIZE} ${SIZE}" width="${SIZE}" height="${SIZE}">
        <circle class="il-vol-track" cx="${SIZE / 2}" cy="${SIZE / 2}" r="${RADIUS}" stroke-width="${STROKE}"></circle>
        <circle class="il-vol-progress" cx="${SIZE / 2}" cy="${SIZE / 2}" r="${RADIUS}" stroke-width="${STROKE}"
          style="stroke: ${ringColor}; stroke-dasharray: ${CIRCUMFERENCE}; stroke-dashoffset: ${offset};"></circle>
      </svg>
      <div class="il-vol-center">
        <span class="il-num il-vol-value">${current % 1 === 0 ? current : current.toFixed(1)}</span>
        ${exceeded ? '<i class="bi bi-check-circle-fill il-vol-exceeded-badge" title="Objetivo alcanzado"></i>' : ""}
      </div>
    </div>
    <div class="il-vol-name">${MUSCLE_LABELS[muscle] || muscle}</div>
    <div class="il-vol-range">${current % 1 === 0 ? current : current.toFixed(1)} / ${min}-${max}</div>
  `;
  return card;
}

/** Pinta la grid completa de 12 círculos dentro de `container`. */
export function renderVolumeGrid(container, statuses) {
  container.innerHTML = "";
  const grid = document.createElement("div");
  grid.className = "il-vol-grid";
  statuses.forEach((s) => grid.appendChild(createVolumeRingCard(s)));
  container.appendChild(grid);
}
