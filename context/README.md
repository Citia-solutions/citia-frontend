# Contexto del frontend

Documentación viva de `citia-frontend`. Es **deliberadamente más delgada** que la del backend: las
decisiones de arquitectura y de dominio se documentan una sola vez, del lado del backend
(`citia-backend/context/Decisions/`), y aquí solo vive lo que es propio de la interfaz.

---

## Por dónde empezar

| Si quieres saber… | Ve a |
|---|---|
| **qué está construido** y cuál es su contrato con el backend | [`Features/`](Features/README.md) |
| **qué falta o está a medias** en el front | [`Deudas/`](Deudas/README.md) |
| los requisitos funcionales | [`rf.md`](rf.md) |
| el stack y las convenciones | [`stack-tecnologico.md`](stack-tecnologico.md) |
| **por qué el sistema es así** | `citia-backend/context/Decisions/` |

---

## Contenido

- **[`Features/`](Features/README.md)** — una por funcionalidad implementada.
- **[`Deudas/`](Deudas/README.md)** — deudas técnicas del front, con prefijo `DTF-` para no
  confundirlas con las del backend al hablar de ellas.
- **Cierre de Fase 1 de US-02** (2026-09-25): [agenda-profesional](Features/agenda-profesional.md)
  (semana + lista, aviso de solapamiento) y [bandeja-solicitudes](Features/bandeja-solicitudes.md)
  (aceptar/rechazar solicitudes, enlace de agenda). Contrato del lado del backend.
- **Fase 2 — US-03 recordatorios** (2026-10-04): [recordatorios](Features/recordatorios.md)
  (configuración `/recordatorios` + estado en el voucher), correo obligatorio en
  [crear-cita](Features/crear-cita.md) y despliegue en Netlify
  ([stack-tecnologico](stack-tecnologico.md#despliegue-netlify)).
- **Limpieza previa al release, lote 1** (2026-10-05): [login-sesion](Features/login-sesion.md) —
  sesión persistente, 401 global, "Cerrar sesión", sidebar con usuario/rol/clínica reales, y fuera
  del login, sidebar y topbar todo lo que no funcionaba o mostraba datos inventados. Cerró DTF-01,
  DTF-02 y DTF-04.
- **Limpieza previa al release, lote 2** (2026-10-05): dashboard sin datos de prueba
  ([dashboard-citas-del-dia](Features/dashboard-citas-del-dia.md)), canceladas ocultas por defecto y
  carriles sin canceladas ([agenda-profesional](Features/agenda-profesional.md)), Confirmar / Asistió / No
  asistió en el voucher ([gestionar-cita](Features/gestionar-cita.md)) y bloques horarios 07:00–21:00
  ([crear-cita](Features/crear-cita.md)). Cerró DTF-03.
- **Detalles menores de la auditoría** (2026-10-06, `chore/frontend-detalles-menores`): página "No
  encontrada" ([login-sesion](Features/login-sesion.md)), "Nueva cita" sin fechas pasadas ni cierre
  mientras guarda ([crear-cita](Features/crear-cita.md)), calendario público por meses
  ([agendar-cita-paciente](Features/agendar-cita-paciente.md)) y horas en la zona fija de Chile. Cerró
  DTF-07.
- **Fase 3 — US-04 + US-02.07, respuesta del paciente** (2026-10-14,
  `feature/fase3-respuesta-paciente`): [responder-cita-paciente](Features/responder-cita-paciente.md) —
  página pública `/cita#<token>` (confirmar, cancelar, pedir otra hora), y en el panel quién confirmó o
  canceló, la nota "pidió otra hora" e invalidar el enlace (voucher), y las solicitudes de otra hora y
  el estado `descartada` (bandeja).
- **Fase 5 — US-07.01, registro de hechos** (2026-10-19, `feature/fase5-registro-hechos`; en producción desde el
  2026-10-20, cerrada el 2026-11-14; *antes: «sin commit»*):
  Asistió / No asistió sobre una pendiente que ya empezó y *"¿Quién lo pidió?"* al cancelar y reagendar
  ([gestionar-cita](Features/gestionar-cita.md#cambios-de-us-0701--registro-de-hechos-2026-10-19)), y el
  filtro *"Sin respuesta"* ([agenda-profesional](Features/agenda-profesional.md)).
- **Fase 7 — US-10, Mi perfil y soporte** (2026-11-01, `feature/fase7-perfil-cuenta`; en producción; *antes: «sin
  commit»*):
  [perfil-cuenta](Features/perfil-cuenta.md) — página `/perfil` (información personal, suscripción solo para
  el administrador, cambio de contraseña) y *Contactar soporte* desde la página y el sidebar; sesión refrescable,
  token reemplazable y el 401 de un token viejo sin cerrar la sesión
  ([login-sesion](Features/login-sesion.md#cambios-de-us-10--mi-perfil-2026-11-01)). Fichó
  [DTF-08](Deudas/DTF-08.md).
- **Fase 6 — US-08 reducida y US-07.02, riesgo de la cita** (2026-12-02, `feature/fase6-ficha-riesgo`; **en producción
  desde el 2026-12-04**, release #25): [ficha-paciente](Features/ficha-paciente.md) — ficha `/pacientes/:id`, *"Corregir
  cierre"* en el voucher y *"Citas pasadas sin cerrar"* en el Resumen — y [riesgo-cita](Features/riesgo-cita.md) —
  pestaña *Riesgo de ausencia*, card *Citas en riesgo* y marcas de medio y alto. Los planes viven en el backend. El
  release del frontend salió antes que el del backend (~5 minutos de errores en las rutas nuevas).
- **`us/`** — planes de historias de usuario, **antes** de implementarlas. Cuando una se
  implementa, su contrato real pasa a `Features/`.
  - [`06-epic.md`](us/06-epic.md) — dashboard de citas del día (US-06).
  - [`07.01-registro-hechos.md`](us/07.01-registro-hechos.md) — primera subtarea de US-07 (Fase 5):
    asistencia sobre una pendiente y "¿Quién lo pidió?". ✅ En producción desde el 2026-10-20, cerrada el
    2026-11-14 (*antes: 🔶 implementada en la rama, sin commit*) →
    [gestionar-cita](Features/gestionar-cita.md), [agenda-profesional](Features/agenda-profesional.md).
  - [`11-terminos-paciente.md`](us/11-terminos-paciente.md) — US-11 (cumplimiento): página `/terminos`, casillas
    con los términos en el formulario público y en *Nueva cita*, tarjeta con «Acepto» en `/cita` y la versión en la
    bandeja. ✅ En producción desde el 2026-11-16 y verificada en production (*antes: 🔶 implementada en
    `feature/terminos-paciente`, sin revisión en el navegador*) →
    [agendar-cita-paciente](Features/agendar-cita-paciente.md), [crear-cita](Features/crear-cita.md),
    [responder-cita-paciente](Features/responder-cita-paciente.md), [bandeja-solicitudes](Features/bandeja-solicitudes.md).
  - [`10-perfil-cuenta.md`](us/10-perfil-cuenta.md) — US-10 (Fase 7): Mi Perfil (datos, suscripción,
    cambio de contraseña) y *Contactar soporte*. ✅ En producción; verificada en local (build y prueba en el
    navegador contra el backend local); la verificación manual sigue pendiente (*antes: «sin commit en
    `feature/fase7-perfil-cuenta`; falta staging»*) →
    [perfil-cuenta](Features/perfil-cuenta.md), [login-sesion](Features/login-sesion.md).
  - **Subtareas de US-02** (gestión de citas; archivos `02.NN-*`, no son historias propias):
    - [`02.07-paciente-reagenda-cancela.md`](us/02.07-paciente-reagenda-cancela.md) — el paciente
      confirma, cancela o pide otra hora desde el enlace de su recordatorio. ✅ Implementada (v1, Fase 3)
      → [responder-cita-paciente](Features/responder-cita-paciente.md).
    - [`02.08-voucher-cita.md`](us/02.08-voucher-cita.md) — voucher de la cita para el profesional,
      con reagendar y cancelar. ✅ Implementada → [gestionar-cita](Features/gestionar-cita.md).
    - [`02.09-dashboard-refleja-cambios.md`](us/02.09-dashboard-refleja-cambios.md) — conectar la
      lista del día y mantenerla al día. ✅ Implementada → [dashboard-citas-del-dia](Features/dashboard-citas-del-dia.md); cerró la parte de citas de DTF-03.
- **[`rf.md`](rf.md)** · **[`stack-tecnologico.md`](stack-tecnologico.md)**

---

## Estado, de un vistazo

**Sesión (limpieza previa al release, verificado con respuestas simuladas):** la sesión sobrevive a
un F5 (y a otra pestaña con "Mantener sesión iniciada"), un token vencido o un 401 llevan al login con
`?redirect=`, y el sidebar tiene "Cerrar sesión" — ver [login-sesion](Features/login-sesion.md).

**Conectado al backend:** login · modal "nueva cita" del profesional · flujo público del paciente
(`/agendar-cita/:tenantSlug`) · **lista "Citas de hoy"** del dashboard
([US-02.09](Features/dashboard-citas-del-dia.md)) · **voucher con reagendar y cancelar**
([US-02.08](Features/gestionar-cita.md)). Estas dos últimas, sin prueba manual contra el backend real.

**Construido contra el contrato, sin backend todavía** (cierre de Fase 1, verificado con respuestas
simuladas): **agenda** `/agenda` · **bandeja de solicitudes** `/solicitudes` · **aviso de
solapamiento** al crear, reagendar y aceptar · **enlace de agenda** copiable (con advertencia DT-18).

**Fase 2, verificado solo con respuestas simuladas:** pantalla **Recordatorios** `/recordatorios` ·
**estado de los recordatorios** y **editar contacto** en el voucher · **correo obligatorio** en el
modal "nueva cita" (sale en el mismo release que el backend) · `public/_redirects` para Netlify.

**Lote 2 de la limpieza, verificado solo con respuestas simuladas:** dashboard con cuatro tarjetas
reales, "Citas por semana" y tarjeta de Recordatorios · canceladas ocultas por defecto (dashboard y
agenda) · **Confirmar / Asistió / No asistió** en el voucher · agenda que recarga al entrar · bloques
horarios 07:00–21:00 (la cita termina a más tardar a las 22:00).

**Detalles menores, verificado con respuestas simuladas** (y la zona horaria con Node en 7 zonas): URL
desconocida → "No encontrada" · "Nueva cita" sin fechas ni bloques pasados y sin cerrarse mientras guarda
(igual aceptar una solicitud) · calendario público con meses (actual + 3) · **horas en la zona fija de
Chile** (`America/Santiago`, espejo de `APP_TZ`), aunque el navegador esté en otra.

**Con datos de prueba:** nada. Ni el dashboard, ni el sidebar, ni el topbar tienen datos fijos
([DTF-03](Deudas/DTF-03.md), cerrada).

**Fase 3, verificado solo con respuestas simuladas** (backend en paralelo): **página del paciente**
`/cita#<token>` (confirmar, cancelar, pedir otra hora; token en el fragmento y solo en memoria;
`public/_headers` con `no-referrer`) · en el voucher, **quién confirmó / canceló**, **"El paciente pidió
otra hora"** e **invalidar enlace** · en la bandeja, **"Pide otra hora"** (aceptar solo con fecha y
hora) y **Descartadas** — ver [responder-cita-paciente](Features/responder-cita-paciente.md).

**Fase 5 — US-07.01, en producción desde el 2026-10-20 y cerrada el 2026-11-14** (verificada en production el
2026-11-01, según el backend; *antes: «verificado solo con respuestas simuladas»*): en el voucher,
**Asistió / No asistió sobre una pendiente** que ya empezó (sin Confirmar), recarga del detalle a la hora
de inicio con un reintento, el 409 *"La cita todavía no comienza…"* y **"¿Quién lo pidió?"** obligatoria
al cancelar y reagendar · en la agenda, filtro **"Sin respuesta"** — ver
[`us/07.01-registro-hechos.md`](us/07.01-registro-hechos.md).

**Fase 7 — US-10, en producción** (verificado en el navegador contra el backend local; la verificación manual sigue
pendiente; *antes: «el backend ya está en producción; falta staging»*): **Mi perfil** `/perfil` con nombre y especialidad editables, correo, rol y organización en
lectura y el enlace de agenda · pestaña **Suscripción** solo para el administrador (*Plan piloto*) · **cambio de
contraseña** con el token reemplazado y la sesión abierta · **Contactar soporte** desde *Mi perfil* y desde la
sección *CUENTA* del sidebar, que además enlaza el bloque del usuario a *Mi perfil* — ver
[perfil-cuenta](Features/perfil-cuenta.md). Sin probar: el corte con un segundo navegador, el 409 y los 429, la
rama de un `PROFESIONAL` y una contraseña de más de 72 bytes (tampoco figuran en la prueba copiar el enlace,
vaciar la especialidad ni abrir soporte desde *Mi perfil*). En production los mensajes a soporte quedan
`pendiente` hasta que haya casilla (Q19 del backend). *(Q19 se respondió el 2026-11-14 y `SOPORTE_CORREO_DESTINO`
está en production desde el 2026-11-17, según el backend.)*

**Fase 6 — US-08 y US-07.02, en producción desde el 2026-12-04** y verificado ahí con la cuenta de prueba (también
contra el backend local; staging no se probó): **ficha del paciente** `/pacientes/:id` desde *"Ver paciente"*,
**"Corregir cierre"** en el voucher (7 días desde el primer cierre), card **"Citas pasadas sin cerrar"** en el Resumen,
pestaña **"Riesgo de ausencia"**, card **"Citas en riesgo"** y la marca de medio y alto en "Citas de hoy" y en el
voucher — ver [ficha-paciente](Features/ficha-paciente.md) y [riesgo-cita](Features/riesgo-cita.md).

**Arquitectura:** Feature-Sliced Design. La regla que no se rompe es la dirección de las capas:
`pages → features → entities → shared`, nunca al revés.
