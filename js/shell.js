// ============================================================================
// Iron Ledger — Shell de la app: header, navegación inferior y modo oscuro
// ============================================================================
import { signOut } from "./auth.js";

const NAV_ITEMS = [
  { page: "dashboard", href: "dashboard.html", icon: "bi-house-door-fill", label: "Inicio" },
  { page: "workout", href: "workout.html", icon: "bi-lightning-charge-fill", label: "Entrenar" },
  { page: "progress", href: "progress.html", icon: "bi-graph-up-arrow", label: "Progreso" },
  { page: "measurements", href: "measurements.html", icon: "bi-rulers", label: "Medidas" },
  { page: "profile", href: "profile.html", icon: "bi-person-fill", label: "Perfil" },
];

/** Aplica el theme guardado. Llamar lo antes posible (idealmente inline en <head>). */
export function applyStoredTheme() {
  const stored = localStorage.getItem("il-theme");
  const theme = stored || (window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
  document.documentElement.setAttribute("data-bs-theme", theme);
  return theme;
}

export function toggleTheme() {
  const current = document.documentElement.getAttribute("data-bs-theme");
  const next = current === "dark" ? "light" : "dark";
  document.documentElement.setAttribute("data-bs-theme", next);
  localStorage.setItem("il-theme", next);
  document.dispatchEvent(new CustomEvent("il-theme-changed", { detail: { theme: next } }));
  return next;
}

export function currentTheme() {
  return document.documentElement.getAttribute("data-bs-theme") || "light";
}

/** Inyecta el header superior (título + acciones). */
export function renderHeader({ title, showThemeToggle = true, actionsHtml = "" }) {
  const mount = document.getElementById("il-header");
  if (!mount) return;
  mount.className = "il-header";
  mount.innerHTML = `
    <h1>${title}</h1>
    <div class="d-flex align-items-center gap-2">
      ${actionsHtml}
      ${showThemeToggle ? `<button type="button" id="il-theme-toggle" class="btn-icon" aria-label="Cambiar tema">
        <i class="bi ${currentTheme() === "dark" ? "bi-sun-fill" : "bi-moon-stars-fill"}"></i>
      </button>` : ""}
    </div>
  `;
  const themeBtn = document.getElementById("il-theme-toggle");
  if (themeBtn) {
    themeBtn.addEventListener("click", () => {
      const t = toggleTheme();
      themeBtn.querySelector("i").className = `bi ${t === "dark" ? "bi-sun-fill" : "bi-moon-stars-fill"}`;
    });
  }
}

/** Inyecta la barra de navegación inferior, marcando la página activa. */
export function renderBottomNav(activePage) {
  const mount = document.getElementById("il-bottom-nav");
  if (!mount) return;
  mount.className = "il-bottom-nav";
  mount.innerHTML = NAV_ITEMS.map(
    (item) => `
    <a href="${item.href}" class="il-nav-item ${item.page === activePage ? "active" : ""}">
      <i class="bi ${item.icon}"></i>
      <span>${item.label}</span>
    </a>`
  ).join("");
}

/** Atajo: monta header + nav inferior en una sola llamada. */
export function renderShell({ page, title, showThemeToggle = true, actionsHtml = "" }) {
  renderHeader({ title, showThemeToggle, actionsHtml });
  renderBottomNav(page);
}

export function wireLogout(selector = "#il-logout-btn") {
  const btn = document.querySelector(selector);
  if (btn) btn.addEventListener("click", () => signOut());
}
