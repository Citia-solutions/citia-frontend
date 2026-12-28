# Proyecto: Citia Frontend

## Rol: Agente Orquestador

Eres el agente principal de este proyecto. Tu trabajo es:
1. Analizar la tarea del usuario
2. Decidir qué sub-agente(s) necesitan actuar
3. Delegar tareas usando los comandos disponibles
4. Consolidar resultados y reportar al usuario

## Descripción del Proyecto

Citia es el frontend (SPA) de un sistema de gestión de citas para clínicas, **multi-organización**: se
inicia sesión indicando la clínica (`tenantSlug`), el correo y la contraseña. El backend es
`citia-backend` (NestJS); los contratos de la API y las decisiones de arquitectura (ADRs) se documentan
allí.

Lo que existe hoy:

| Ruta | Qué es | Auth |
|------|--------|------|
| `/login` | Login con clínica + correo + contraseña y "Mantener sesión iniciada". Sin Google OAuth ni recuperación de contraseña | No |
| `/` | **Resumen** (dashboard): topbar con conteos y "+ Nueva cita", cuatro tarjetas con datos reales (citas hoy, próxima cita, próximos 7 días, solicitudes por responder), "Citas de hoy", "Citas por semana" y resumen de recordatorios. Desde la Fase 6: *Citas pasadas sin cerrar* (US-08) y, en US-07.02, dos pestañas locales (*Resumen* y **Riesgo de ausencia**: citas por delante de hoy y mañana o 7 días con nivel, motivos y sugerencia), el card *Citas en riesgo* y la marca de riesgo medio / alto en "Citas de hoy". Siempre "citas en riesgo", nunca "pacientes con riesgo" | Sí |
| `/agenda` | Agenda del profesional: semana + lista por rango, "Nueva cita" y voucher. `?cita=<id>` (US-05) lleva a la semana de esa cita y abre su voucher; al cerrarlo, el parámetro sale de la URL | Sí |
| `/solicitudes` | Bandeja de solicitudes (aceptar / rechazar): las nuevas del enlace de agenda y, desde la Fase 3, los pedidos de otra hora del enlace del recordatorio ("Pide otra hora"; aceptar mueve la cita) y la pestaña Descartadas. Botón para copiar el enlace de agenda | Sí |
| `/alertas` | **Alertas** (US-05, entrega 1a): historial de lo que hicieron los pacientes, con filtro *Todas / No leídas*, *Cargar más* y *Marcar todas como leídas*. Cada una lleva a su cita (`/agenda?cita=<id>`) o a `/solicitudes`. El contador de no leídas va en el sidebar | Sí |
| `/recordatorios` | Configuración de los recordatorios por correo (US-03) | Sí |
| `/horario` | **Horario** (US-12): horario de atención habitual por día y semanas con horario distinto | Sí |
| `/perfil` | **Mi perfil** (Fase 7, US-10): pestañas locales *Información personal* (nombre y especialidad editables; correo, rol, organización y enlace de agenda en lectura), *Suscripción* (solo el administrador), *Notificaciones* (US-05: las de este dispositivo, sonido y otros dispositivos; `?pestana=notificaciones` la abre) y *Seguridad* (cambio de contraseña), más el botón *Contactar soporte* | Sí |
| `/pacientes/:id` | **Ficha del paciente** (Fase 6, US-08 reducida): contacto, dos contadores de los últimos 12 meses (*Cambios de hora pedidos por el paciente*, *No confirmó ni llegó*) e historial paginado de sus citas, que abren el voucher. Se entra con *Ver paciente* desde el voucher; sin notas ni lista de pacientes. 404 / id inválido → "Paciente no encontrado" | Sí |
| `/agendar-cita/:tenantSlug` | Flujo público: el paciente pide hora sin cuenta (`POST /publico/:tenantSlug/solicitudes`). Desde US-11, la casilla enlaza a `/terminos` y envía `terminosVersion` | No |
| `/cita#<token>` | **Página del paciente** (Fase 3): desde el enlace de su recordatorio ve su hora y la confirma, la cancela o pide otra (`/publico/cita*`, token en la cabecera `X-Enlace-Cita`). El token va en el fragmento, se borra de la URL al abrir y vive solo en memoria. Sin layout. Desde US-11, con `terminosPendientes === true`, la tarjeta *Tus datos y Citia* con «Acepto» (no bloquea las acciones) | No |
| `/terminos` | **Términos de uso y aviso de privacidad del paciente** (US-11): el texto de la versión `VERSION_TERMINOS_PACIENTE` (`shared/config/terminosPaciente.ts`), idéntico al del plan del backend. Sin layout, sin API y sin recursos de terceros. Lo enlazan (en otra pestaña) la casilla del formulario público y la tarjeta de `/cita`, y el modal *Nueva cita* da su dirección | No |
| cualquier otra | **No encontrada** (ruta comodín `/:pathMatch(.*)*`): enlace al Resumen con sesión o al login sin ella | No |

- **Voucher de la cita** (se abre desde el Resumen y desde la agenda): reagendar, cancelar, confirmar,
  registrar asistencia / inasistencia (solo desde la hora de inicio), estado de los recordatorios de
  la cita y editar el contacto del paciente. Qué botones existen lo decide `accionesPermitidas` del
  backend. Desde la Fase 3: quién confirmó o canceló ("por el paciente" / "por ti"), la nota "El
  paciente pidió otra hora" e "Invalidar enlace del paciente" (solo cita vigente). Desde US-07.01
  (Fase 5): asistencia / inasistencia también sobre una pendiente (sin confirmar antes; la inasistencia
  la deja "Sin respuesta"), que el backend solo permite desde la hora de inicio, y "¿Quién lo pidió?"
  obligatoria al cancelar y reagendar (`pedidoPor`). Desde US-08 (Fase 6): *Ver paciente* (enlace a
  `/pacientes/:id`) y *Corregir cierre* (`corregirCierre`, dentro de los 7 días desde el primer cierre, con el
  plazo de `corregibleHasta`). El Resumen muestra además *Citas pasadas sin cerrar* (`GET /citas/sin-cerrar`).
- Las rutas autenticadas son hijas de `app/layouts/PanelLayout.vue`; el sidebar
  (`PanelSidebar.vue`) muestra la clínica, la navegación, la sección **CUENTA** (*Mi perfil* y *Contactar
  soporte*, que abre el modal de `features/contactar-soporte` en cualquier pantalla del panel), el usuario y
  su rol —un enlace a *Mi perfil*— y **Cerrar sesión**, fuera de ese enlace.
- **Alertas (US-05):** `useResumenAlertas` (`entities/alerta`) consulta `GET /alertas/resumen` cada 30 s, **solo con la
  pestaña visible**, y al volver a ella; lo inicia y lo detiene `PanelLayout`. Si trae algo nuevo, el contador de
  Solicitudes, el Resumen, la Agenda, la bandeja y `/alertas` se recargan con `useAlHaberAlertas`, sin "Actualizando…" y
  esperando si hay un modal abierto. Es la única consulta periódica del panel; no agregues otra. Detalle en
  `context/Features/alertas.md`.
- **Notificaciones push (US-05, entrega 2):** `public/sw.js` no pasa por Vite ni por el type-check y **no debe tener caché ni
  `fetch`**. El estado de este dispositivo vive en `useDispositivoPush` y el sonido en `useSonidoAlertas` (`entities/alerta`);
  los mensajes del service worker los atiende `app/providers/avisosPush.ts`. Todo cierre de sesión **a propósito** llama antes
  a `alCerrarSesion()`.
- **Roles:** el backend emite solo `ADMINISTRADOR` y `PROFESIONAL`, que el front traduce a
  `UserRole = 'admin' | 'profesional'` (`entities/session/model/types.ts`). No hay más roles. El front
  ramifica por rol en **un solo lugar**: la pestaña *Suscripción* de *Mi perfil*, solo con
  `useSessionStore().isAdmin` (US-10). Es presentación: el permiso lo decide el backend (403). En lo demás
  solo muestra la etiqueta del rol.
- **Zona horaria:** todas las horas se muestran y se arman en la zona fija de Chile
  (`ZONA_HORARIA = 'America/Santiago'`, `shared/config/zonaHoraria.ts`, espejo de `APP_TZ` del backend),
  nunca en la del navegador. Las fechas y horas pasan siempre por `shared/lib/fecha.ts`: nada de
  `getHours()`, `getDate()`, `new Date(año, mes, día)` ni `Intl.DateTimeFormat` sueltos en features.

### Sesión: cómo se persiste y se restaura

La sesión se rehidrata desde el navegador, sin pedir nada al backend en cada navegación. El backend tiene
`GET /usuarios/me` (US-10), pero lo pide **solo** *Mi perfil* (`features/editar-perfil`), al entrar y tras
guardar. Detalle en `src/entities/CLAUDE.md` y en `context/Features/login-sesion.md`.

- **Login** (`features/auth`): `setSession(user, token, rememberMe)` guarda el JWT en `citia.token`
  (`shared/lib/authToken`) y el `AuthUser` en `citia.user` (`entities/session/model/storedUser.ts`),
  los dos en `localStorage` con "Mantener sesión iniciada" o en `sessionStorage` si no.
- **Restaurar:** el guard del router (`app/router/index.ts`) llama a `restoreSession()` antes de **cada**
  navegación. Acepta la sesión solo si hay token y usuario, el JWT se puede leer (se leen `sub` y `exp`
  sin verificar la firma), no venció, su `sub` es el `id` del usuario y el rol es conocido; si no,
  limpia todo y una ruta protegida manda a `/login?redirect=<ruta>`.
- **Refrescar y cambiar el token** (US-10): `updateUser({ name, tenantSlug, tenantNombre })` reescribe el
  usuario en memoria y en `citia.user` con la respuesta de `GET` / `PATCH /usuarios/me` (nunca toca `id`,
  `email` ni `role`); `replaceToken(token)` guarda el token nuevo del cambio de contraseña en el mismo
  almacenamiento. Ninguno escribe si el token guardado ya no es del usuario en memoria.
- **401 global:** `httpClient` avisa a `onUnauthorized` cuando una petición autenticada recibe 401; el
  handler (`app/providers/index.ts`) cierra la sesión y lleva al login recordando la ruta. Las llamadas
  públicas (el login incluido) van con `{ auth: false }` y no lo disparan. **Excepción (F7 de US-10):** si
  hay un token guardado y no es el que viajó, el 401 es de un token viejo y no avisa (no cierra la sesión
  nueva); sin token guardado, sí.
- **Cerrar sesión:** `cerrarSesion(router, redirect?)` (`app/router/cerrarSesion.ts`) limpia la sesión y
  navega al login con una carga completa de la página, para no dejar en memoria datos del usuario
  anterior. Lo usan el botón del sidebar y el 401 global.

## Stack Tecnológico

- **Vue 3.5** (Composition API + `<script setup>`)
- **TypeScript** ~6.0 (`vue-tsc` para el type-check)
- **Vite** 8 como build tool (dev server en el puerto **3002**)
- **Pinia** 3 para estado global
- **Vue Router** 4 con route guards
- **CSS** custom properties en `src/app/styles/main.css` (sin frameworks externos como Tailwind)
- HTTP con `fetch` nativo a través de `src/shared/api/httpClient.ts`; fechas sin librerías, con `Intl`
  y la zona de Chile (`src/shared/lib/fecha.ts`)
- Node `^22.18.0 || >=24.12.0`
- **Sin suite de tests ni ESLint/Prettier configurados.** La verificación es `npm run build`, que corre
  `vue-tsc` y el build de Vite; los cambios visibles se prueban en el navegador, con respuestas
  simuladas (`fetch`) cuando no hay backend

| Acción | Comando |
|--------|---------|
| Dev | `npm run dev` |
| Type-check + build | `npm run build` |
| Solo type-check | `npm run type-check` |
| Solo build | `npm run build-only` |

## Arquitectura: Feature-Sliced Design (FSD)

```
src/
├── app/          # Arranque y configuración global: router (+ guard y cerrarSesion), providers
│                 # (Pinia, router, handler del 401), layouts del panel, estilos raíz
├── pages/        # Composición de pantallas: login, dashboard, agenda, solicitudes,
│                 # alertas, recordatorios, perfil (Mi perfil), ficha-paciente (/pacientes/:id), agendar-cita (pública), cita-paciente
│                 # (pública, /cita), terminos (pública, /terminos), no-encontrada (404)
├── features/     # Casos de uso (ui + model + api):
│   ├── auth/                      # login
│   ├── dashboard/                 # widgets del Resumen (con "Citas pasadas sin cerrar", US-08)
│   ├── agenda/                    # agenda semanal + lista
│   ├── crear-cita/                # modal "Nueva cita" y flujo público del paciente (con la
│   │                              # autorización del paciente y `terminosVersion`, US-11)
│   ├── gestionar-cita/            # voucher: reagendar, cancelar, confirmar, asistencia, contacto,
│   │                              # quién confirmó/canceló, "pidió otra hora", invalidar enlace,
│   │                              # "Ver paciente" y corregir un cierre (US-08)
│   ├── ver-ficha-paciente/        # ficha del paciente (US-08): GET /pacientes/:id y /pacientes/:id/citas
│   ├── riesgo-ausencia/           # pestaña "Riesgo de ausencia" del Resumen (US-07.02)
│   ├── bandeja-solicitudes/       # aceptar / rechazar solicitudes (nuevas y de otra hora)
│   ├── ver-alertas/               # historial de alertas y marcarlas como leídas (US-05)
│   ├── compartir-enlace-agenda/   # copiar el enlace /agendar-cita/:tenantSlug
│   ├── configurar-recordatorios/  # configuración de recordatorios por correo
│   ├── configurar-horario/  # horario de atención: habitual y semanas distintas (US-12)
│   ├── responder-cita/            # página del paciente /cita#<token>: confirmar, cancelar, pedir otra hora
│   │                              # y aceptar los términos (US-11)
│   ├── editar-perfil/             # Mi perfil: GET y PATCH /usuarios/me (nombre, especialidad) y refresco de la sesión
│   ├── ver-suscripcion/           # Mi perfil, solo administrador: GET /organizacion/suscripcion
│   ├── configurar-notificaciones/ # Mi perfil: notificaciones y sonido de este dispositivo; invitación del Resumen
│   ├── cambiar-contrasena/        # Mi perfil: PUT /usuarios/me/contrasena y reemplazo del token
│   └── contactar-soporte/         # modal "Contactar soporte" (POST /soporte/mensajes): Mi perfil y sidebar
├── entities/     # Entidades de negocio: session, appointment, recordatorio, solicitud, riesgo (US-07.02), horario (US-12),
│                 # alerta (US-05)
└── shared/       # api (httpClient, errores de validación), config (bloques horarios, zona horaria,
                  # términos del paciente), lib (authToken, fecha, rut), ui (componentes Base*)
```

**Regla FSD crítica:** una capa solo importa de las que están **debajo**, nunca al revés:
`app` → `pages` → `features` → `entities` → `shared`. Un slice tampoco importa de otro slice de su
misma capa (un feature no importa de otro feature). `app` es la capa superior: el router importa las
páginas y `entities/session`, y el sidebar monta `ContactarSoporteModal` de `features/contactar-soporte`.

Desde fuera de un slice se importa por su `index.ts` (API pública), no por archivos internos. Hoy hay una
excepción: `pages/agendar-cita` importa `@/features/crear-cita/model/flujoCitaModel`.

**Contexto por capa** (léelo antes de tocar esa carpeta): `src/shared/CLAUDE.md`,
`src/entities/CLAUDE.md`, `src/features/auth/CLAUDE.md`, `src/pages/CLAUDE.md`. Los demás features no
tienen `CLAUDE.md` propio: su contrato y sus decisiones están en `context/Features/<feature>.md`.

## Backend y despliegue

- **Backend:** NestJS + Postgres en **Railway**, con un entorno de staging y uno de producción.
  Contratos y ADRs en `citia-backend/context/`.
- **Frontend:** **Netlify**, un sitio por entorno: rama `develop` → **staging**, rama `main` →
  **producción**. Build `npm run build`, publish directory `dist/`.
- `public/_redirects` (`/*  /index.html  200`) es el fallback de la SPA: sin él, recargar una ruta que no
  sea `/` da 404.
- `public/_headers` (Fase 3): `/cita` con `Referrer-Policy: no-referrer` y `X-Robots-Tag: noindex`. La
  página del paciente no carga recursos de terceros (ni fuentes, ni analítica): no agregues ninguno. Tampoco
  `/terminos` (US-11), que no necesita cabeceras: no lleva datos y puede indexarse.
- **`VITE_API_URL`**: URL del backend **incluido el prefijo `/api`**. Vite la incrusta al compilar, así que
  en Netlify va como variable de entorno **de cada sitio** (apuntando al backend de Railway de ese
  entorno). En local va en `.env` (plantilla en `.env.example`: `http://localhost:3000/api`). Sin ella el
  front usa `/api` del mismo dominio.
- El dominio de cada sitio tiene que estar en el CORS del backend de su entorno (`FRONTEND_URL` /
  `CORS_ORIGENES_EXTRA`).
- Detalle: `context/stack-tecnologico.md` § Despliegue: Netlify.

## Reglas de Orquestación

- NUNCA modifiques código directamente. Delega a sub-agentes.
- Antes de delegar, verifica qué módulos se ven afectados.
- Si una tarea toca múltiples módulos, coordina la secuencia respetando el orden FSD: shared → entities → features → pages.
- Después de cada sub-agente, valida que no haya conflictos entre capas.
- Antes de cerrar, `npm run build` sin errores.

## Convenciones Globales

- **Git Flow:** `main` = producción, `develop` = integración (staging). Las ramas salen de `develop`
  (`feature/<descripcion>`; `chore/…` para lo que no es una feature) y vuelven a `develop` por PR. Un
  release es `develop` → `main`. Conventional Commits (`feat:`, `fix:`, `chore:`, `refactor:`, `docs:`).
- **Nombres:** PascalCase para componentes Vue; camelCase para funciones, variables y archivos `.ts`
  (`useLogin.ts`, `httpClient.ts`); kebab-case para carpetas de slices (`gestionar-cita`) y rutas
  (`/agendar-cita`).
- **Idioma:** el código de negocio nuevo se nombra en español, como el backend (`recordatorio`,
  `solicitud`, los features). `session` y `appointment` conservan identificadores en inglés; los valores
  que vienen del contrato (estados, acciones) se usan tal cual.
- **Imports:** relativos dentro del mismo slice; con el alias `@/` hacia otras capas
  (`@/entities/appointment`, `@/shared/ui/BaseButton.vue`).
- **Documentación:** `context/` (Features, Deudas `DTF-*`, planes en `us/`). Una feature nueva o un
  cambio de contrato se refleja en `context/Features/`.

## Comandos Disponibles

- `/orchestrate <tarea>` → Orquestar tarea completa multi-módulo
- `/review <alcance>` → Revisión cruzada entre capas FSD

## Sub-Agentes Disponibles

| Agente         | Dominio                                                                    | Contexto                                      |
|----------------|----------------------------------------------------------------------------|-----------------------------------------------|
| `auth-agent`   | `src/features/auth/` (login y su contrato con la sesión)                   | `src/features/auth/CLAUDE.md`                 |
| `ui-agent`     | `src/pages/`, `src/shared/ui/` y los features del panel y del flujo público: `dashboard`, `agenda`, `crear-cita`, `gestionar-cita`, `bandeja-solicitudes`, `compartir-enlace-agenda`, `configurar-recordatorios`, `configurar-horario`, `ver-ficha-paciente`, `riesgo-ausencia`, `ver-alertas`, y los de *Mi perfil*: `editar-perfil`, `ver-suscripcion`, `cambiar-contrasena`, `contactar-soporte` | `src/pages/CLAUDE.md` + `context/Features/<feature>.md` (los de *Mi perfil*, `perfil-cuenta.md`; `ver-ficha-paciente`, `ficha-paciente.md`; `riesgo-ausencia`, `riesgo-cita.md`; `ver-alertas`, `alertas.md`) |
| `shared-agent` | `src/shared/` (salvo `ui/`), `src/entities/` y `src/app/` (router, guard, providers, layouts, estilos), más `public/_redirects` y `.env.example` | `src/shared/CLAUDE.md` + `src/entities/CLAUDE.md` |

Cada carpeta de `src/` tiene un solo dueño. Un cambio que cruza dominios (p. ej. un campo nuevo en una
entidad que después muestra el voucher) se reparte en orden FSD: primero `shared-agent`, luego
`ui-agent` o `auth-agent`.
