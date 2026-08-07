# Iron Ledger 🏋️ — Bitácora de gimnasio (mobile-first)

Web app mobile-first para trackear entrenamientos, ejercicios y medidas
corporales, con gráficas de evolución en **tiempo real** (el eje X respeta
los días reales entre sesiones, no los espacia de forma uniforme).

- **Frontend**: HTML5 + CSS3 + Bootstrap 5.3 + JavaScript vanilla (ES6 módulos). Sin frameworks.
- **Backend**: Supabase (Postgres + Auth + Row Level Security). Sin servidor intermedio: el frontend habla directo con Supabase.
- **Gráficas**: Chart.js + `chartjs-adapter-date-fns`, eje X `type: 'time'`.
- **PWA**: instalable, con soporte offline básico vía Service Worker.

---

## 1. Estructura del proyecto

```
gym-tracker/
├── index.html              Login / registro / recuperar contraseña
├── reset-password.html     Página a la que llega el correo de recuperación
├── dashboard.html          Inicio + volumen semanal por músculo
├── workout.html            Registrar entrenamiento + cronómetro de descanso
├── progress.html           Gráficas de progreso por ejercicio
├── measurements.html       Medidas corporales + gráfica de evolución
├── exercises.html          Gestión del catálogo de ejercicios
├── routines.html           Listado de rutinas (crear/duplicar/compartir/borrar)
├── routine-detail.html     Editor de una rutina (ejercicios + objetivos)
├── shared-routine.html     Ver/importar una rutina recibida por link
├── session-detail.html     Ver/editar/compartir un entrenamiento pasado
├── admin.html               Panel de administración (solo is_admin = true)
├── profile.html             Perfil / nivel por músculo / configuración
├── manifest.json           Manifest PWA
├── service-worker.js       Cacheo de assets para uso offline
├── css/
│   └── styles.css          Sistema de diseño (tokens, dark mode, componentes)
├── js/
│   ├── config.js            ⚠️ Aquí van tu URL y anon key de Supabase
│   ├── supabaseClient.js    Cliente Supabase (singleton)
│   ├── auth.js               Login / registro / logout / recuperación / guard de rutas
│   ├── shell.js               Header + nav inferior + toggle de dark mode
│   ├── exercises.js           CRUD del catálogo (primary/secondary muscles)
│   ├── sessions.js            CRUD de sesiones de entrenamiento y series
│   ├── measurements.js        CRUD de medidas corporales (kg/cm/%)
│   ├── charts.js               Cálculo de marcas + render de gráficas Chart.js
│   ├── volume.js                Volumen semanal rolling-7-días por músculo
│   ├── volumeTargets.js         Nivel configurado por usuario, por músculo
│   ├── progressRing.js          Círculo de progreso SVG (volumen semanal)
│   ├── routines.js              CRUD de rutinas + compartir (texto/link)
│   ├── utils.js                 Helpers (formato, toasts, Epley, chips de músculo...)
│   └── pwa.js                    Registro del service worker
├── icons/                    Íconos de la PWA (generados para este proyecto)
└── sql/
    ├── 01_schema.sql           Tablas + Row Level Security (v1)
    ├── 02_seed_exercises.sql   Catálogo inicial de ~55 ejercicios (v1)
    └── 03_migration_v2.sql     Músculos, volumen, rutinas, compartir, admin (v2)
```

---

## 2. Configurar Supabase

### 2.1 Crear el proyecto

1. Ve a [supabase.com](https://supabase.com) y crea un proyecto nuevo (o usa uno existente).
2. Anota tu **Project URL** y tu **anon public key**: están en
   `Project Settings → API`.

### 2.2 Crear las tablas y políticas de seguridad

1. Abre `SQL Editor` en el panel de Supabase.
2. Pega y ejecuta **todo** el contenido de [`sql/01_schema.sql`](sql/01_schema.sql).
   Esto crea las 5 tablas (`profiles`, `exercises`, `workout_sessions`,
   `workout_sets`, `body_measurements`), sus índices, y las políticas de
   Row Level Security que garantizan que cada usuario solo vea y modifique
   sus propios datos (`auth.uid() = user_id`).
3. Pega y ejecuta el contenido de [`sql/02_seed_exercises.sql`](sql/02_seed_exercises.sql)
   para poblar el catálogo inicial de ejercicios globales.
4. Pega y ejecuta el contenido de [`sql/03_migration_v2.sql`](sql/03_migration_v2.sql).
   Esta migración: reemplaza `exercises.muscle_group` por
   `primary_muscles`/`secondary_muscles` (arrays, con backfill de todo el
   catálogo existente), añade `user_muscle_volume_targets`, `routines` +
   `routine_exercises`, `shared_routines`, y `profiles.is_admin` con sus
   políticas RLS. Es segura de correr sobre una base con datos reales.
5. Para volverte administrador (necesario para ver la sección Admin), corre
   en el SQL Editor: `update public.profiles set is_admin = true where email = 'tu@correo.com';`
   — esto **no** se puede hacer desde la app por seguridad (ver comentarios
   en `03_migration_v2.sql`).

### 2.3 Configurar Auth

En `Authentication → URL Configuration`:

- **Site URL**: la URL donde vas a servir la app (ej. `http://localhost:8000` en desarrollo, o tu dominio en producción).
- **Redirect URLs**: agrega `http://localhost:8000/reset-password.html` (y el equivalente en producción) para que el enlace de "recuperar contraseña" funcione.

En `Authentication → Providers → Email`, puedes activar o desactivar la
confirmación por correo según prefieras. Si la dejas activada, un usuario
nuevo debe confirmar su correo antes de poder iniciar sesión (la app ya
maneja ese caso mostrando un mensaje).

### 2.4 Configurar la app

Edita **`js/config.js`**:

```js
export const SUPABASE_URL = "https://tu-proyecto.supabase.co";
export const SUPABASE_ANON_KEY = "tu-anon-key-publica";
```

> La `anon key` es segura de exponer en el frontend: el acceso real a los
> datos está controlado por las políticas de RLS del paso 2.2, no por
> mantener esta clave en secreto.

---

## 3. Correr la app localmente

Como el proyecto usa módulos ES6 (`type="module"`), necesitas servirlo por
HTTP (no funciona abriendo el `.html` directamente con `file://`). Cualquier
servidor estático sirve, por ejemplo:

```bash
cd gym-tracker
python3 -m http.server 8000
# o: npx serve .
```

Abre `http://localhost:8000/index.html`, crea una cuenta y listo.

---

## 4. Desplegar

Al ser 100% estático, se puede desplegar en cualquier hosting de archivos
estáticos: Netlify, Vercel, GitHub Pages, Cloudflare Pages, o el propio
Storage de Supabase. Solo recuerda:

1. Actualizar `Site URL` y `Redirect URLs` en Supabase Auth con tu dominio real.
2. Servir todo por HTTPS (los Service Workers lo requieren, salvo en `localhost`).

---

## 5. Reglas de unidades (resumen)

- Todo el peso de ejercicios (series, rutinas) se registra en **libras (lb)**.
- En ejercicios marcados `is_unilateral = true`, el campo `weight_lb` es el
  peso de **una sola mancuerna/lado** — la UI lo etiqueta explícitamente
  ("Peso/lado") y lo marca con un badge <i>por mancuerna</i>.
- El peso corporal se registra en **kg**; las circunferencias en **cm**
  (actualizado desde lb/in — ver migración de `body_measurements.unit`).

---

## 6. Novedades de esta iteración (v2)

- **Músculos principales/secundarios**: `exercises.muscle_group` (texto
  libre) fue reemplazado por `primary_muscles`/`secondary_muscles` (arrays
  sobre 12 grupos fijos). Un ejercicio con más de un músculo principal
  (ej. peso muerto) aparece repetido en cada grupo al filtrar/listar por
  músculo. El volumen semanal suma 1 punto por serie por cada músculo
  principal y 0.5 por cada secundario.
- **Volumen semanal por músculo**: ventana rolling de 7 días (no semana
  calendario), calculada en `js/volume.js` y visualizada con 12 círculos
  SVG (`js/progressRing.js`, sin librerías) en el Dashboard. El 100% de
  cada círculo es el máximo del rango de series/semana según el nivel
  (principiante/intermedio/avanzado) configurado por el usuario **para ese
  músculo específico**, en Perfil.
- **Rutinas**: plantillas con ejercicios + series/reps/peso objetivo
  prescritos (`routines` + `routine_exercises`). Se pueden duplicar,
  reordenar (con flechas ↑↓, no drag-and-drop — ver decisiones), y usar
  para pre-llenar una sesión nueva desde "Entrenar → Empezar desde rutina".
- **Compartir**: tanto rutinas como entrenamientos pasados se pueden copiar
  como texto plano (`navigator.clipboard.writeText`) para enviar por
  WhatsApp. Las rutinas además se pueden compartir como link
  (`shared-routine.html?share_id=...`) que otro usuario de la app puede
  abrir e importar a sus propias rutinas.
- **Mejoras al registro de series**: el cronómetro de descanso ahora
  arranca solo al guardar una serie; su duración por defecto es
  configurable en un control fijo arriba de la pantalla de "Entrenar" (se
  guarda en `localStorage` y se usa para todas las series siguientes); y el
  campo de peso se pre-llena con el peso de la última serie del mismo
  ejercicio en la sesión.
- **Panel de administración** (`admin.html`, solo visible si
  `profiles.is_admin = true`): ver ejercicios custom de usuarios con su
  conteo de uso, promoverlos al catálogo global con un click, y
  crear/editar/borrar ejercicios globales directamente.

### Decisiones ante ambigüedades de esta iteración

- **Reordenar ejercicios de una rutina**: se implementó con botones ↑/↓ en
  vez de drag-and-drop, para no añadir una librería solo para eso — sigue
  siendo JS vanilla y funciona igual de bien en móvil.
- **Compartir por link usa un *snapshot***, no una referencia viva a la
  rutina original: así el link no se rompe si el dueño la edita o borra
  después. Como contraparte, importar una rutina compartida empareja cada
  ejercicio por **nombre exacto** contra el catálogo del usuario que
  importa; si no lo encuentra (ej. era un ejercicio custom del dueño
  original), ese ejercicio se omite y se avisa con un toast.
- **Ruta de link de rutina compartida**: el brief sugiere
  `/routines/shared/{share_id}`, pero al ser una app 100% estática
  multi-página (sin servidor/router), se implementó como
  `shared-routine.html?share_id={share_id}` — misma idea, sin necesitar
  rewrites del hosting.
- **`profiles.is_admin` no se puede cambiar desde la API**: la policy de
  `update` de `profiles` fuerza que `is_admin` no cambie vía PostgREST; solo
  se puede promover un admin corriendo `UPDATE` directo en el SQL Editor de
  Supabase (que corre como dueño de la tabla y se salta RLS). Es la forma
  más simple de evitar que un usuario se auto-promueva a admin.
- **Añadir un ejercicio nuevo a un entrenamiento ya guardado**
  (`session-detail.html`) crea una primera serie "placeholder" (para que el
  ejercicio aparezca, ya que `workout_sets.exercise_id` es obligatorio) que
  el usuario edita de inmediato con los valores reales.
- **Los grupos musculares de "Hip adductor"/"Hip abductor"** no tienen key
  propia entre los 12 grupos definidos; se mapearon a `glutes` (con `quads`
  como secundario en el aductor) por ser la aproximación más cercana —
  documentado también como comentario en `03_migration_v2.sql`.
- **Rutinas y Admin no están en la barra de navegación inferior** (se
  mantienen los mismos 5 ítems: Inicio, Entrenar, Progreso, Medidas,
  Perfil) para no saturarla en pantallas pequeñas; se acceden como tarjetas
  desde Perfil, igual que "Gestionar catálogo de ejercicios" ya lo hacía en
  la v1.

---

## 8. Decisiones de la iteración 1 (recordatorio)

Documentadas aquí en vez de detener el desarrollo, como se pidió:

- **Arquitectura multi-página** (no SPA de una sola página con router)
  para mantener el código simple y robusto sin añadir un framework, tal
  como pide el stack. Cada página protegida llama a `requireAuth()` al
  cargar.
- **`is_unilateral = true` para ejercicios con mancuerna** aunque se
  realicen a dos manos simultáneamente (ej. press de pecho con mancuerna):
  el dato natural a registrar sigue siendo "el peso de una mancuerna", tal
  como lo ilustran los propios ejemplos del brief. Excepción: ejercicios
  con **una sola** mancuerna sostenida con ambas manos (ej. sentadilla
  goblet), donde el peso total sí es el de un solo objeto → `false`.
- **Creación de la sesión de forma perezosa**: `workout_sessions` se crea
  en la base de datos hasta que se guarda la primera serie, para no dejar
  sesiones vacías si el usuario abre la pantalla y no llega a entrenar.
- **`measurement_type`** se validó con un `CHECK` de Postgres sobre la
  lista exacta de valores del brief, en vez de un `ENUM` nativo, para que
  sea más fácil de extender sin migraciones de tipo.
- **Edición de series**: en v1 solo se podía eliminar y volver a agregar
  una serie. **Esto cambió en v2**: `session-detail.html` ahora permite
  editar in-place peso/reps/RPE/RIR/notas de cualquier serie de un
  entrenamiento ya guardado.
- **Catálogo inicial**: los ~55 ejercicios de `02_seed_exercises.sql` están
  curados y traducidos a partir de las categorías (`body_part`, `equipment`)
  del dataset [hasaneyldrm/exercises-dataset](https://github.com/hasaneyldrm/exercises-dataset)
  usado como referencia, no son una copia literal de sus registros.
- **Íconos de la PWA**: se generaron programáticamente (un ícono simple de
  barra con discos) ya que no se proporcionó arte; reemplázalos en
  `icons/` si quieres una identidad visual distinta.
- **Idioma de la interfaz**: español, siguiendo el idioma del brief.

---

## 9. Notas de diseño

Sistema visual "Placa y tiza": graphite + rojo placa (`#e63946` / `#ff5a64`
en dark mode) + tipografía condensada (Oswald) para números y títulos,
Inter para texto de cuerpo. El componente "plate badge" (círculo estilo
disco de pesas) se usa para destacar PRs y valores clave en dashboard y
progreso. El modo oscuro se controla con `data-bs-theme` de Bootstrap 5.3 y
persiste en `localStorage`; las gráficas de Chart.js leen los colores desde
las variables CSS del tema activo y se repintan al cambiarlo.
