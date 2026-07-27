// ============================================================================
// Iron Ledger — Autenticación (Supabase Auth: email + contraseña)
// ============================================================================
import { supabase } from "./supabaseClient.js";

export async function signUp(email, password) {
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: { emailRedirectTo: window.location.origin + "/index.html" },
  });
  if (error) throw error;
  return data;
}

export async function signIn(email, password) {
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) throw error;
  return data;
}

export async function signOut() {
  const { error } = await supabase.auth.signOut();
  if (error) throw error;
  window.location.href = "index.html";
}

export async function sendPasswordReset(email) {
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: window.location.origin + "/reset-password.html",
  });
  if (error) throw error;
}

export async function updatePassword(newPassword) {
  const { error } = await supabase.auth.updateUser({ password: newPassword });
  if (error) throw error;
}

export async function getSession() {
  const { data } = await supabase.auth.getSession();
  return data.session;
}

export async function getProfile() {
  const session = await getSession();
  if (!session) return null;
  const { data } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", session.user.id)
    .single();
  return data;
}

/**
 * Protege una página: si no hay sesión activa, redirige a index.html.
 * Úsalo al inicio de cada página protegida (dashboard, workout, progress...).
 * Devuelve la sesión activa si existe.
 */
export async function requireAuth() {
  const session = await getSession();
  if (!session) {
    window.location.href = "index.html";
    return null;
  }
  return session;
}

/** Si ya hay sesión activa y estamos en la pantalla de login, manda al dashboard. */
export async function redirectIfAuthed() {
  const session = await getSession();
  if (session) window.location.href = "dashboard.html";
}
