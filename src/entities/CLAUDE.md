# Módulo: Entities

## Propósito

Entidades de negocio con su estado global: `session` (usuario autenticado), `appointment`,
`recordatorio`, `solicitud`, `riesgo` y `alerta` (ver "Otros slices").

## Estructura de `session`

```
src/entities/
└── session/
    ├── model/
    │   ├── store.ts          # Pinia store: useSessionStore()
    │   ├── storedUser.ts     # saveUser / loadUser / removeUser — el AuthUser junto al token
    │   ├── role.ts           # ROLE_LABELS, roleLabel(role), isUserRole(value)
    │   └── types.ts          # AuthUser, UserRole, Session
    └── index.ts             # Barrel: useSessionStore, roleLabel, AuthUser, Session, UserRole
```

No hay `api/`: la sesión se rehidrata desde el almacenamiento del navegador, sin pedir nada al backend
en cada navegación. Desde US-10 (Fase 7) el backend tiene `GET /usuarios/me`, pero lo pide **solo la
página Mi Perfil** (al entrar y tras un `PATCH` 200), que con la respuesta refresca la sesión con
`updateUser`; la llamada vive en su feature, no aquí.

## Store: useSessionStore()

```typescript
// Estado
currentUser: Ref<AuthUser | null>
isAuthenticated: ComputedRef<boolean>  // currentUser != null (ni null ni undefined, DTF-01)
isAdmin: ComputedRef<boolean>          // currentUser?.role === 'admin' (US-10)

// Acciones
setSession(user: AuthUser, token: string, persistent: boolean): void  // lanza si falta user o token
clearSession(): void
restoreSession(): boolean  // rehidrata desde el almacenamiento; si no sirve, limpia y da false
updateUser(cambios: Pick<AuthUser, 'name' | 'tenantSlug' | 'tenantNombre'>): void  // US-10
replaceToken(token: string): void  // US-10; lanza si el `sub` no es el usuario de la sesión
```

- `updateUser` refresca `name`, `tenantSlug` y `tenantNombre` en memoria **y** en `citia.user`, en el
  almacenamiento del token (`isTokenPersistent()`): las dos cosas, porque `restoreSession` corre en cada
  navegación. Nunca toca `id`, `email` ni `role`. Sin sesión no hace nada; `tenantSlug` / `tenantNombre`
  ausentes no cambian. Arma el usuario con la misma forma que `loadUser`.
- `replaceToken` cambia el JWT por uno nuevo del mismo usuario (el del cambio de contraseña), en el
  almacenamiento en que está; no reescribe `citia.user`.
- Las dos **no escriben** si el token guardado ya no es del usuario en memoria (otra pestaña cerró la
  sesión o entró con otra cuenta): la próxima navegación recoge lo que haya guardado.
- **Roles en la UI:** desde US-10 el front ramifica por rol en un solo lugar: la pestaña *Suscripción*
  de Mi Perfil, solo con `isAdmin`. Es presentación: el permiso lo decide el backend (403).

## Persistencia de la sesión

| Clave | Contenido | Dónde |
|-------|-----------|-------|
| `citia.token` | JWT (`shared/lib/authToken`) | `localStorage` con "Mantener sesión iniciada", si no `sessionStorage` |
| `citia.user` | `AuthUser` en JSON (`model/storedUser.ts`) | El mismo almacenamiento que el token |

- `setSession` escribe los dos (limpiando antes ambos almacenamientos) y actualiza `currentUser`.
  `updateUser` reescribe solo `citia.user` y `replaceToken` solo `citia.token`, cada uno en el
  almacenamiento en que ya está la sesión.
- `restoreSession` lo llama el **guard del router en cada navegación** (`app/router/index.ts`): en la
  primera (F5, pestaña nueva) restaura la sesión; en las siguientes recoge un token vencido o un cambio
  hecho en otra pestaña. Limpia todo si falta el token o el usuario, si el JWT no se puede leer o ya
  venció (`exp`, leído sin verificar la firma), si el usuario no tiene la forma esperada (JSON roto,
  rol desconocido) o si el `sub` del token no es el `id` del usuario.
- `clearSession` borra el store y las dos claves de ambos almacenamientos.

## Tipos Compartidos

```typescript
type UserRole = 'admin' | 'profesional'   // los dos que emite el backend (DTF-04, cerrada)

interface AuthUser {
  id: string
  email: string
  name: string
  role: UserRole
  tenantSlug?: string   // del login (cierre de Fase 1); arma el enlace /agendar-cita/:tenantSlug
  tenantNombre?: string // del login (2026-10-05); nombre de la clínica en el sidebar
}
// `name`, `tenantSlug` y `tenantNombre` también los refresca `updateUser` (US-10, `GET /usuarios/me`).
```

## Otros slices

- `appointment/` — citas: tipos, estados, `toAppointment`, stores `useTodayAppointments` (`/citas/hoy`)
  y `useAgendaAppointments` (`/citas?desde&hasta`), `AvisoSolapamiento` (ADR-11).
  - `status.ts`: etiqueta y color de cada estado (los usan lista, agenda y voucher), `isTerminalStatus`,
    `isActiveStatus` (vigente = `pendiente`/`confirmada`), `hasStarted` (`inicio <= ahora`) e
    `isPastAppointment`. **Solo presentación**: qué acciones se ofrecen lo decide `accionesPermitidas`.
  - `useTodayAppointments`: sus conteos (`scheduledCount` = no canceladas, `pendingCount`, …) los leen el
    topbar y la tarjeta "Citas hoy"; no dupliques esos cálculos.
  - `useAgendaAppointments.setRange(desde, hasta, { forzar })`: sin `forzar` no repite un rango ya
    cargado; la agenda pasa `forzar: true` al montarse (2026-10-05).
  - Fase 3: `AppointmentDetail.confirmedBy` / `cancelledBy` (`AppointmentActor = 'paciente' |
    'profesional' | 'sistema'`), de `confirmadaPor` / `canceladaPor` de `GET /citas/:id`; `null` si no
    vienen (campos opcionales del DTO).
  - US-08 (Fase 6): `'corregirCierre'` en `AppointmentAction`; `AppointmentDetail.correctableUntil`
    (`corregibleHasta` de `GET /citas/:id`, `null` si no viene); `getUnclosedAppointments()`
    (`GET /citas/sin-cerrar`, tope `MAX_UNCLOSED_APPOINTMENTS = 100`), que lee el Resumen.
- `recordatorio/` — recordatorios por correo (US-03): tipos (`EstadoRecordatorio`, `MotivoRecordatorio`),
  `getRecordatoriosDeCita` (`/citas/:id/recordatorios`), `getConfiguracionRecordatorios` +
  `ConfiguracionRecordatoriosDto` (`GET /recordatorios/configuracion`, aquí desde el 2026-10-05 porque lo
  leen la pantalla de configuración y el dashboard), presentación (etiqueta y color del estado, motivo en
  español, `describirAntelacion`, `describirAntelaciones` → "24 h y 2 h antes", `lineaDeTiempo`) y
  `RecordatorioEstadoBadge`. Nombra en español.
- `solicitud/` — solicitudes del enlace público: `toSolicitud`, `getSolicitudes(estado)`, store
  `useSolicitudesRecibidas` (píldora del sidebar y tarjeta "Solicitudes por responder" del dashboard:
  `total`, `loading`, `error`; un `refresh()` con otro en curso espera ese en vez de pedir de nuevo).
  Nombra en español, como el backend.
  - Fase 3: `TipoSolicitud` (`nueva` | `reagendamiento`, ausente → `nueva`), `citaOrigenId`,
    `CitaOrigen` (`{ inicio, duracionMin, estado }`), estado `descartada`; `rut` y `correo` pueden ser
    null y `motivo` queda `''` si no hay. `getSolicitudes(estado, { citaOrigenId })` y
    `getSolicitudOtraHoraAbierta(citaId)` (la usa el voucher; filtra también en el front por tipo y cita).
    `EstadoCitaOrigen` repite los estados de `appointment` porque un slice de entidades no importa de otro.
- `riesgo/` — US-07.02 (Fase 6): el riesgo de ausencia de cada **cita** futura, nunca de la persona
  ("citas en riesgo"; ni en la interfaz ni en los nombres). `getRiesgoCitas(desde, hasta)` (`GET /riesgo/citas`,
  ISO con zona, máx. `MAX_DIAS_RANGO_RIESGO = 8`; `{ activo, evaluadoEn, citas }` sin datos del paciente: se cruza
  por `citaId`), `rangoDesdeHoy(dias)` (medianoches de la clínica y los días para `GET /citas`), textos de motivos y
  sugerencias (`TEXTO_MOTIVO`, `TEXTO_SUGERENCIA`, `ETIQUETA_NIVEL`: bajo = "En orden"), `llevaMarca` (solo medio y
  alto), `contarPorNivel` / `textoConteo`, el store `useRiesgoProximasCitas` (hoy y mañana: card y marcas del
  Resumen; `activo` null hasta la primera respuesta) y `MarcaRiesgo`. Con `activo: false` no se muestra nada.
  Nombra en español. No importa de `appointment` (los tipos de cita los cruza quien la usa).
- `alerta/` — US-05 (entrega 1a): alertas al profesional por lo que hacen los pacientes. `getAlertas(estado, cursor)`,
  `textoDeAlerta` (el texto lo pone el front; un tipo desconocido da uno genérico; el riesgo alto habla de la **cita**, sin
  nombre), y dos piezas que usan las pantallas:
  - `useResumenAlertas`: `noLeidas` (null hasta la primera respuesta), `etiqueta` de la píldora ("99+"), `novedades` (sube
    cuando una consulta trae algo nuevo), `marcarLeidas`. `iniciar()` / `detener()` los llama **solo** `PanelLayout`: un
    temporizador, sin consultas solapadas, ninguna con la pestaña oculta. Un fallo no se muestra ni toca el contador.
  - `useAlHaberAlertas(refrescar, ocupado?)`: refresca lo que está a la vista cuando hay novedades; con `ocupado()` en
    true espera y refresca una sola vez al liberarse.

Los stores de citas y de riesgo aceptan `reload({ silenciosa: true })` (`OpcionesRecarga`, `shared/lib/recarga.ts`): con
datos a la vista, sin "Actualizando…" y sin aviso si falla.

## Reglas

- `UserRole` es un union type — un rol nuevo se agrega en `types.ts`, en `ROLE_LABELS` (`role.ts`) y
  en la traducción de `features/auth/api/authApi.ts`. Un `citia.user` guardado con un rol que ya no
  existe se descarta al restaurar
- El store es la fuente de verdad en memoria; el almacenamiento es lo que sobrevive a un F5, y
  `restoreSession` mantiene uno al día con el otro
- Solo importar de `src/shared/`; nunca de `features/` ni `pages/`
