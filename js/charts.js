// ============================================================================
// Iron Ledger — Gráficas de progreso (Chart.js, eje X de tiempo REAL)
// ============================================================================
// IMPORTANTE: el eje X siempre es `type: 'time'` con el adaptador date-fns,
// nunca 'category'. Esto asegura que la distancia horizontal entre puntos
// sea proporcional a los días reales entre sesiones/mediciones, tal como
// pide el requisito crítico del proyecto.
// ============================================================================
import { epley1RM, fmtDate } from "./utils.js";

const chartInstances = {};

function cssVar(name) {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
}

/**
 * Agrupa las series (sets) de un ejercicio por sesión y calcula la "marca"
 * de esa sesión según el tipo elegido: 'max_weight' | 'volume' | 'epley_1rm'.
 * Devuelve un arreglo ordenado por fecha: [{ x: Date, y: number, sessionId }]
 */
export function computeSessionMarks(setsData, markType) {
  const bySession = new Map();
  for (const set of setsData) {
    const sessionId = set.workout_sessions.id;
    if (!bySession.has(sessionId)) {
      bySession.set(sessionId, { date: set.workout_sessions.date, sets: [] });
    }
    bySession.get(sessionId).sets.push(set);
  }

  const points = [];
  for (const [sessionId, { date, sets }] of bySession.entries()) {
    let value;
    if (markType === "max_weight") {
      value = Math.max(...sets.map((s) => s.weight_lb));
    } else if (markType === "volume") {
      value = sets.reduce((sum, s) => sum + s.weight_lb * s.reps, 0);
    } else {
      // epley_1rm: usamos el mejor set (mayor 1RM estimado)
      value = Math.max(...sets.map((s) => epley1RM(s.weight_lb, s.reps)));
    }
    points.push({ x: new Date(date), y: Math.round(value * 10) / 10, sessionId });
  }

  return points.sort((a, b) => a.x - b.x);
}

const MARK_LABELS = {
  max_weight: "Peso máximo (lb)",
  volume: "Volumen total (lb)",
  epley_1rm: "1RM estimado (lb)",
};

/** Dibuja/actualiza la gráfica de progreso de un ejercicio. */
export function renderExerciseChart(canvasId, setsData, markType) {
  const points = computeSessionMarks(setsData, markType);
  return renderTimeSeriesChart(canvasId, points, MARK_LABELS[markType]);
}

/** Dibuja/actualiza la gráfica de evolución de una medida corporal. */
export function renderMeasurementChart(canvasId, measurementRows, label) {
  const points = measurementRows
    .map((m) => ({ x: new Date(m.date), y: Number(m.value) }))
    .sort((a, b) => a.x - b.x);
  return renderTimeSeriesChart(canvasId, points, label);
}

function renderTimeSeriesChart(canvasId, points, label) {
  const canvas = document.getElementById(canvasId);
  if (!canvas) return null;

  if (chartInstances[canvasId]) {
    chartInstances[canvasId].destroy();
  }

  const accent = cssVar("--il-accent") || "#e63946";
  const ink = cssVar("--il-ink") || "#14171a";
  const muted = cssVar("--il-muted") || "#6b7280";
  const border = cssVar("--il-border") || "#dde1e6";
  const surface = cssVar("--il-surface") || "#ffffff";

  const chart = new Chart(canvas.getContext("2d"), {
    type: "line",
    data: {
      datasets: [
        {
          label,
          data: points,
          borderColor: accent,
          backgroundColor: accent,
          pointBackgroundColor: surface,
          pointBorderColor: accent,
          pointBorderWidth: 2,
          pointRadius: points.length > 40 ? 2 : 4,
          pointHoverRadius: 6,
          tension: 0.25,
          borderWidth: 2.5,
          fill: false,
          spanGaps: true,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      interaction: { intersect: false, mode: "nearest" },
      plugins: {
        legend: { display: false },
        tooltip: {
          backgroundColor: surface,
          titleColor: ink,
          bodyColor: ink,
          borderColor: border,
          borderWidth: 1,
          padding: 10,
          callbacks: {
            title: (items) => fmtDate(items[0].parsed.x),
          },
        },
      },
      scales: {
        x: {
          type: "time",
          time: { unit: "day", tooltipFormat: "dd MMM yyyy" },
          grid: { color: border },
          ticks: { color: muted, maxRotation: 0, autoSkip: true, autoSkipPadding: 16 },
        },
        y: {
          grid: { color: border },
          ticks: { color: muted },
          beginAtZero: false,
        },
      },
    },
  });

  chartInstances[canvasId] = chart;
  return chart;
}

/** Vuelve a pintar todas las gráficas activas (llamar tras cambiar de tema). */
export function refreshChartColors() {
  for (const chart of Object.values(chartInstances)) {
    const accent = cssVar("--il-accent");
    const ink = cssVar("--il-ink");
    const muted = cssVar("--il-muted");
    const border = cssVar("--il-border");
    const surface = cssVar("--il-surface");
    chart.data.datasets[0].borderColor = accent;
    chart.data.datasets[0].backgroundColor = accent;
    chart.data.datasets[0].pointBorderColor = accent;
    chart.data.datasets[0].pointBackgroundColor = surface;
    chart.options.scales.x.grid.color = border;
    chart.options.scales.x.ticks.color = muted;
    chart.options.scales.y.grid.color = border;
    chart.options.scales.y.ticks.color = muted;
    chart.options.plugins.tooltip.backgroundColor = surface;
    chart.options.plugins.tooltip.titleColor = ink;
    chart.options.plugins.tooltip.bodyColor = ink;
    chart.options.plugins.tooltip.borderColor = border;
    chart.update();
  }
}
