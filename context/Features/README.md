# Índice de Features — Frontend

Cada feature documenta una funcionalidad implementada: qué hace, el contrato con el backend, las
decisiones propias del front y sus pendientes. Misma convención que el backend.

| Feature | Estado | Rama / commits |
|---------|--------|----------------|
| [agendar-cita-paciente](agendar-cita-paciente.md) | ✅ Implementado y conectado | `feature/agendar-cita-paciente` · `e18c34c`, `1980990` |
| [dashboard-citas-del-dia](dashboard-citas-del-dia.md) — US-06 + subtarea US-02.09 · lote 2: cuatro tarjetas reales, citas por semana, recordatorios, canceladas ocultas | ✅ Implementado y conectado, **sin datos de prueba** · ⚠️ sin prueba manual contra el backend | `feature/us02-voucher-dashboard` · lote 2 en `feature/frontend-prerelease`, sin commit |
| [gestionar-cita](gestionar-cita.md) — voucher, subtarea US-02.08 · Fase 2: estado de recordatorios y editar contacto · lote 2: confirmar, asistió, no asistió · US-07.01: asistencia sobre una pendiente, "¿Quién lo pidió?" | ✅ **En producción** · US-07.01 en producción desde el 2026-10-20 (cerrada el 2026-11-14) · US-08 y la marca de US-07.02 desde el 2026-12-04 · *antes: ⚠️ sin prueba manual contra el backend; US-07.01 solo con respuestas simuladas* | `feature/us02-voucher-dashboard` · Fase 2 en `feature/fase2-recordatorios` · lote 2 en `feature/frontend-prerelease` · US-07.01 en `feature/fase5-registro-hechos` (#13, #14) · US-08 y US-07.02 en `feature/fase6-ficha-riesgo` (#24, #25) |
| [agenda-profesional](agenda-profesional.md) — cierre de Fase 1 US-02: agenda semanal + lista, aviso de solapamiento (ADR-11), layout del panel · lote 2: "Sin canceladas" por defecto, canceladas sin carril, recarga al entrar · US-07.01: filtro "Sin respuesta" | ✅ Implementado · ⚠️ solo con respuestas simuladas | `feature/us02-cierre-fase1` · lote 2 en `feature/frontend-prerelease` · US-07.01 en `feature/fase5-registro-hechos`, sin commit |
| [bandeja-solicitudes](bandeja-solicitudes.md) — cierre de Fase 1 US-02: bandeja (listar, aceptar, rechazar) + enlace de agenda | ✅ Implementado · ⚠️ solo con respuestas simuladas (backend en paralelo) | `feature/us02-cierre-fase1` · sin commit |
| [recordatorios](recordatorios.md) — Fase 2, US-03: configuración `/recordatorios` + estado de los recordatorios en el voucher | ✅ Implementado · ⚠️ solo con respuestas simuladas | `feature/fase2-recordatorios` · sin commit |
| [crear-cita](crear-cita.md) — modal "Nueva cita" del profesional; Fase 2: correo obligatorio · lote 2: bloques 07:00–21:00, la cita termina a más tardar a las 22:00 | ✅ Implementado y conectado · ⚠️ el cambio de Fase 2 sin prueba contra el backend | `feature/fase2-recordatorios` · lote 2 en `feature/frontend-prerelease`, sin commit |
| [login-sesion](login-sesion.md) — login, sesión persistente (F5 / otra pestaña), 401 global, cerrar sesión y sidebar con datos reales · US-10: sesión refrescable (`updateUser`), token reemplazable (`replaceToken`), `isAdmin` y el 401 de un token viejo (F7) | ✅ Implementado · ⚠️ lo del lote 1 verificado solo con respuestas simuladas · lo de US-10, en el navegador contra el backend local | `feature/frontend-prerelease` · `a39dbdc` · US-10 en `feature/fase7-perfil-cuenta`, sin commit |
| [perfil-cuenta](perfil-cuenta.md) — Fase 7, US-10: página *Mi perfil* `/perfil` (información personal, suscripción solo para el administrador, cambio de contraseña) y *Contactar soporte* desde la página y el sidebar | ✅ **En producción** (citia-frontend#17) · verificado en el navegador contra el backend local · verificación manual pendiente · *antes: ⚠️ sin verificación en staging* | `feature/fase7-perfil-cuenta` · `e2d65d2`, `6483543` · *antes: sin commit* |
| [ficha-paciente](ficha-paciente.md) — Fase 6, US-08 reducida (entrega 1): ficha `/pacientes/:id` (contacto, dos contadores de 12 meses, historial paginado) desde *"Ver paciente"* del voucher · *"Corregir cierre"* en el voucher (7 días) · *"Citas pasadas sin cerrar"* en el Resumen | ✅ **En producción desde el 2026-12-04** · probado contra el backend en local y en production (sin staging) · *antes: ⚠️ solo con respuestas simuladas* | `feature/fase6-ficha-riesgo` · `b6bf759` · merge #24 `afdf1a7` · release #25 `d1188d4` |
| [riesgo-cita](riesgo-cita.md) — Fase 6, US-07.02 (entrega 2): pestaña *Riesgo de ausencia* en el Resumen (hoy y mañana o 7 días), card *Citas en riesgo* y marca de medio / alto en "Citas de hoy" y en el voucher | ✅ **En producción desde el 2026-12-04** · probado contra el backend en local y en production (sin staging) · *antes: ⚠️ solo con respuestas simuladas* | `feature/fase6-ficha-riesgo` · `97f3f97` · merge #24 `afdf1a7` · release #25 `d1188d4` |
| [horario-atencion](horario-atencion.md) — US-12: página `/horario` (semana habitual y semanas distintas), horas del formulario público según el horario, aviso *fuera de tu horario* al crear, reagendar y aceptar | ✅ En producción desde el 2026-12-23 · copiar una semana a las siguientes, desde el 2026-12-25 | `feature/horario-atencion` · `1936486`, `ea4d910` · copia en `feature/horario-copiar-semana` · `5dc40ec` |
| [alertas](alertas.md) — Fase 4, US-05, entrega 1a: campana en el menú, página `/alertas`, refresco del panel y enlace directo `/agenda?cita=<id>` | ✅ Implementado, probado contra el backend en local · PR #29 a `develop`, sin release | `feature/us05-campana` · `2c1e8b6`, `17b43f6` |
| [responder-cita-paciente](responder-cita-paciente.md) — Fase 3, US-04 + US-02.07 v1: página pública `/cita#<token>` (confirmar, cancelar, pedir otra hora) · voucher: quién confirmó/canceló, "pidió otra hora", invalidar enlace · bandeja: "Pide otra hora", aceptar solo con fecha y hora, `descartada` | ✅ Implementado · ⚠️ solo con respuestas simuladas (backend en paralelo) | `feature/fase3-respuesta-paciente` · sin commit |

## Notas

- **Fase 6 — release a producción (2026-12-04):** las dos entregas salieron con #25 (`d1188d4`), mergeado a las
  18:17:59 UTC, **antes que el backend** (citia-backend#28, 18:21:44 UTC), al revés de lo que pedían estas notas:
  ~5 minutos con 404 y 400 en las rutas nuevas. Detalle en
  [riesgo-cita § Release](riesgo-cita.md#release-2026-12-04). Verificadas en production el 2026-12-04; staging no se
  probó.
- **Fase 6 — US-08 reducida, entrega 1 (2026-12-02, `feature/fase6-ficha-riesgo`, sin commit):** plan en el
  backend ([`US/08-ficha-paciente.md`](../../../citia-backend/context/US/08-ficha-paciente.md)). Ficha del paciente
  (feature `ver-ficha-paciente`, página `ficha-paciente`), *"Ver paciente"* y *"Corregir cierre"* en el voucher
  ([gestionar-cita](gestionar-cita.md#cambios-de-us-08--ficha-y-corrección-de-un-cierre-2026-12-02)) y *"Citas
  pasadas sin cerrar"* en el Resumen ([dashboard-citas-del-dia](dashboard-citas-del-dia.md)). Sin notas ni lista de
  pacientes. **Se despliega después del backend.**
- **Fase 6 — US-07.02, riesgo de la cita, entrega 2 (2026-12-02, misma rama, sin commit):** [riesgo-cita](riesgo-cita.md).
  Entidad nueva `riesgo`, feature `riesgo-ausencia` (pestaña del Resumen), card y marcas en el dashboard
  ([dashboard-citas-del-dia](dashboard-citas-del-dia.md)) y marca en el voucher
  ([gestionar-cita](gestionar-cita.md#cambios-de-us-0702--marca-de-riesgo-2026-12-02)). Vocabulario: "citas en
  riesgo". **Se despliega después del backend.**

- **US-11 — términos del paciente (2026-11-14, `feature/terminos-paciente`):** plan en
  [`us/11-terminos-paciente.md`](../us/11-terminos-paciente.md). Página pública `/terminos` con el texto de la 1.0
  (`pages/terminos`), casilla con los términos y `terminosVersion` en el formulario público
  ([agendar-cita-paciente](agendar-cita-paciente.md#us-11-la-casilla-de-los-términos-2026-11-14)) y en el modal
  *Nueva cita* ([crear-cita](crear-cita.md#us-11-la-autorización-del-paciente-2026-11-14)), tarjeta con «Acepto» en
  `/cita` ([responder-cita-paciente](responder-cita-paciente.md#us-11-la-tarjeta-de-los-términos-2026-11-14)) y la
  versión aceptada en la bandeja ([bandeja-solicitudes](bandeja-solicitudes.md#us-11--versión-de-los-términos-2026-11-14)).
  Funciona con el backend de hoy y **se despliega antes que el backend**. Sin revisión en el navegador todavía.

- **Fase 7 — US-10, Mi perfil y soporte (2026-11-01, `feature/fase7-perfil-cuenta`, sin commit):** plan en
  [`us/10-perfil-cuenta.md`](../us/10-perfil-cuenta.md). Página nueva [perfil-cuenta](perfil-cuenta.md) con cuatro
  features (`editar-perfil`, `ver-suscripcion`, `cambiar-contrasena`, `contactar-soporte`), sección *CUENTA* en
  el sidebar y el bloque del usuario como enlace. La sesión se refresca con `GET /usuarios/me` al entrar a *Mi
  perfil*, el token se reemplaza tras cambiar la contraseña y un 401 de un token viejo no cierra la sesión
  ([login-sesion](login-sesion.md#cambios-de-us-10--mi-perfil-2026-11-01)). Probado en el navegador contra el
  backend local (el backend de US-10 ya está en producción); falta staging.

- **Fase 5 — US-07.01, registro de hechos (2026-10-19, `feature/fase5-registro-hechos`, sin commit):**
  plan en [`us/07.01-registro-hechos.md`](../us/07.01-registro-hechos.md). En el voucher
  ([gestionar-cita](gestionar-cita.md#cambios-de-us-0701--registro-de-hechos-2026-10-19)), Asistió / No
  asistió sobre una pendiente que ya empezó (sin Confirmar; No asistió → *"Sin respuesta"*), recarga del
  detalle a la hora de inicio porque el backend ya exige esa hora (409 `CitaAunNoComienzaError`), y
  *"¿Quién lo pidió?"* obligatoria al cancelar y reagendar (`pedidoPor`); en la agenda, el filtro *"Sin
  respuesta"* ([agenda-profesional](agenda-profesional.md)). Construido contra el plan mientras el
  backend se implementa en paralelo; **se despliega después del backend**.

- **Fase 3 — respuesta del paciente (2026-10-14, `feature/fase3-respuesta-paciente`, sin commit):**
  [responder-cita-paciente](responder-cita-paciente.md). Página nueva `/cita` (feature
  `responder-cita`, pública, token en el fragmento y solo en memoria, `public/_headers` con
  `no-referrer`), y cambios en el voucher ([gestionar-cita](gestionar-cita.md)) y la bandeja
  ([bandeja-solicitudes](bandeja-solicitudes.md)). Construido contra el contrato mientras el backend se
  implementa en paralelo; los campos nuevos (`confirmadaPor`, `canceladaPor`, `tipo`, `citaOrigen`) se
  toleran ausentes.

- **Detalles menores de la auditoría (2026-10-06, `chore/frontend-detalles-menores`, sin commit):**
  página "No encontrada" para URLs desconocidas y `meta.public` fuera del router
  ([login-sesion](login-sesion.md)); "Nueva cita" sin fechas pasadas y sin cerrarse mientras guarda
  ([crear-cita](crear-cita.md)); calendario público con navegación entre meses (hasta 3 hacia adelante) y
  sin horas pasadas ([agendar-cita-paciente](agendar-cita-paciente.md)); horas en la zona fija de Chile en
  todo el front, que cerró [DTF-07](../Deudas/DTF-07.md); `<html lang="es">`.
- **Fase 2 — recordatorios (2026-10-04):** [recordatorios](recordatorios.md) (pantalla nueva y estado
  en el voucher) y el **correo obligatorio** del modal ([crear-cita](crear-cita.md)), que **debe salir
  en el mismo release que el backend** o el modal recibe 400. El despliegue en Netlify
  (`public/_redirects`) está en [stack-tecnologico](../stack-tecnologico.md#despliegue-netlify).
- **Limpieza previa al release, lote 2 (2026-10-05):** dashboard sin datos de prueba (cuatro tarjetas
  reales, "Citas por semana" y tarjeta de Recordatorios — [dashboard-citas-del-dia](dashboard-citas-del-dia.md)),
  canceladas ocultas por defecto en "Citas de hoy" y en la agenda (revierte US-02.09 §4), carriles sin
  canceladas y recarga al entrar ([agenda-profesional](agenda-profesional.md)), **Confirmar / Asistió / No
  asistió** en el voucher ([gestionar-cita](gestionar-cita.md)) y bloques horarios 07:00–21:00 con fin de
  jornada a las 22:00 ([crear-cita](crear-cita.md)). Cerró DTF-03.
- **Limpieza previa al release, lote 1 (2026-10-05):** [login-sesion](login-sesion.md). La sesión
  sobrevive a un F5, un 401 lleva al login, hay "Cerrar sesión", y se quitó del login, del sidebar y
  del topbar todo lo que no funcionaba o mostraba datos inventados. Cerró DTF-01, DTF-02 y DTF-04.
  El contrato del login vive del lado del backend (`us00b-login.md`).
- **Cierre de Fase 1 (2026-09-25):** agenda y bandeja se construyeron contra el **contrato**
  (`citia-backend/context/Features/us02-gestion-citas.md` § Cierre de Fase 1) mientras el backend
  se implementaba en paralelo. Todo campo nuevo (`fecha`, `avisos`, `tenantSlug`, `resueltaEn`) se
  tolera ausente.
- **Todo el dashboard es real** desde el lote 2 ([dashboard-citas-del-dia](dashboard-citas-del-dia.md)):
  métricas, ausentismo y actividad del motor se quitaron; [DTF-03](../Deudas/DTF-03.md) está cerrada.
- El contexto del front es más delgado que el del backend a propósito: las **decisiones de
  arquitectura y de dominio se documentan en el backend** (ADRs), y aquí solo lo que es propio de la
  interfaz — rutas, contrato de integración y copy que carga significado.
