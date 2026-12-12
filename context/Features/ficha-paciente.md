# Ficha del paciente — US-08 reducida, corrección de un cierre y citas sin cerrar

**Estado:** ✅ **En producción desde el 2026-12-04** (`app.citiahealth.cl`) · probado contra el backend real en local
(2026-12-02) y en production (2026-12-04); **en staging, no** · *antes (2026-12-02): «✅ Implementado · ⚠️ probado solo
en el navegador con respuestas simuladas (backend en paralelo)»*
**Rama:** `feature/fase6-ficha-riesgo` (`b6bf759`) → `develop` con #24 (`afdf1a7`, 2026-12-02) → `main` con #25
(`d1188d4`, 2026-12-04) · fue la **entrega 1** de la Fase 6
**Plan (backend, el contrato):** [`US/08-ficha-paciente.md`](../../../citia-backend/context/US/08-ficha-paciente.md)
**Feature:** `src/features/ver-ficha-paciente/` · página `src/pages/ficha-paciente/` · ruta `/pacientes/:id`
(`fichaPaciente`) · cambios en `gestionar-cita` (voucher), `dashboard` y `entities/appointment`

---

## Qué hace

1. **Voucher → "Ver paciente"** (bajo el nombre, con el detalle cargado): enlace a `/pacientes/:id` con
   `paciente.id` de `GET /citas/:id`. No se muestra cuando el voucher se abre desde la propia ficha
   (`verPaciente = false`).
2. **Ficha** (`/pacientes/:id`, dentro del panel):
   - contacto: nombre, RUT, teléfono (`tel:`) y correo (`mailto:`) o *"Sin correo: no recibe recordatorios"*;
   - **"En los últimos 12 meses"** (con *"Desde el …"* de `contadores.desde`): *Cambios de hora pedidos por el
     paciente* —con la aclaración *"Se registra desde el 20 de octubre de 2026"*— y *No confirmó ni llegó*. Solo
     las cifras: sin %, sin "tarde", sin etiqueta;
   - **historial de citas**, de la más nueva a la más antigua, de a 20 (`← Más recientes` / `Más antiguas →`,
     *"Página N de M"*): fecha, hora, tipo y duración, y el badge de estado de siempre. Cada fila abre el
     voucher de esa cita en la misma página; tras un cambio en el voucher se recargan contadores e historial;
   - estados: esqueleto al cargar, error con *Reintentar* (la ficha y el historial fallan por separado),
     historial vacío (*"Este paciente todavía no tiene citas."*) y **"Paciente no encontrado"** con enlace al
     Resumen ante un 404 o un 400 (id que no es UUID).
3. **Voucher → "Corregir cierre"** (DT-48): en una cita `asistio` / `no_asistio` / `ghosting`, la sección
   aparece **solo** si `accionesPermitidas` trae `corregirCierre`, con *"Puedes corregirlo hasta el …"*
   (`corregibleHasta`, zona de la clínica). La vista ofrece *Asistió* / *No asistió* (el desenlace que ya tiene
   la cita va deshabilitado como *"registro actual"* y el otro marcado), motivo opcional (≤ 300) y *Guardar
   corrección*. Éxito: *"Cierre corregido: la cita quedó como «…»"* con el estado real de la respuesta (No
   asistió sobre una cita que nunca se confirmó queda *"Sin respuesta"*). 409: el mensaje del backend tal cual
   si es el del plazo (*"El cierre ya no se puede corregir: pasaron 7 días"*); si no, el genérico de *"la cita
   cambió"*; en los dos se recarga el detalle. Si `corregibleHasta` vino pero la acción no, se dice *"El plazo
   para corregir este cierre venció el …"*.
4. **"Citas pasadas sin cerrar"** (`GET /citas/sin-cerrar`): card en el **Resumen**, primera de la columna
   principal (sobre *Citas de hoy*). Es un aviso: **solo aparece si hay alguna** (o si falló la carga sin datos).
   Muestra 5 y *"Ver todas (N)"*; con 100 dice *"Mostramos las 100 más recientes"*. Cada fila abre el voucher de
   siempre, donde se marca Asistió / No asistió; el `changed` del voucher recarga la lista y la cita sale.

## Por qué la lista va en el Resumen

El Resumen es la pantalla de entrada y ya abre el voucher desde *Citas de hoy*; las citas sin cerrar son
pendientes del profesional, como las solicitudes por responder. Una ruta propia sumaría un ítem al sidebar
para algo que casi siempre está vacío. Como card que solo aparece cuando hay algo, no ocupa espacio el resto
del tiempo. Es un widget autocontenido (`CitasSinCerrar` + store `useCitasSinCerrar`), para que la entrega 2
(pestaña *Riesgo de ausencia*, su card y las marcas) pueda reubicarlo o envolverlo en pestañas sin tocar su
lógica.

## Contrato con el backend

| Llamada | Dónde | Notas |
|---|---|---|
| `GET /pacientes/:id` | `ver-ficha-paciente/api` | `{ id, nombre, rut, telefono, correo, contadores: { desde, cambiosPedidosPorPaciente, noConfirmoNiLlego } }`; 404 / 400 → "Paciente no encontrado" |
| `GET /pacientes/:id/citas?pagina=N` | `ver-ficha-paciente/api` | `{ citas, pagina, porPagina: 20, total }`; una página fuera de rango se corrige pidiendo la última |
| `GET /citas/sin-cerrar` | `entities/appointment` (`getUnclosedAppointments`) | `CitaDashboardDto[]`, tope `MAX_UNCLOSED_APPOINTMENTS = 100` (espejo a mano) |
| `PATCH /citas/:id/corregir-cierre` | `gestionar-cita/api` (`corregirCierre`) | `{ desenlace, motivo? }`; responde `CitaResponseDto` (sin acciones: se vuelve a pedir el detalle) |
| `GET /citas/:id` | `entities/appointment` | `corregibleHasta` → `AppointmentDetail.correctableUntil` (tolerado ausente); `'corregirCierre'` en `AppointmentAction` |

Las rutas `/pacientes/:id` (GET) viven en el módulo `cita` del backend, no en `paciente`.

## Copy que carga significado

- Nunca "paciente con riesgo", "confiable", "%" ni "tarde": los contadores son conteos (P8).
- *"Se registra desde el 20 de octubre de 2026"* junto al primer contador (P9): antes no existía `pedidoPor`.
- Asistió / No asistió ya no dicen *"Esta acción no se puede deshacer"*: dicen *"Si te equivocas, puedes
  corregirlo durante 7 días."* La nota de cita cerrada pierde *"Ya no admite cambios."* mientras se puede corregir.

## Fuera de esta entrega

- Notas y lista o búsqueda de pacientes (DT-15 del backend).
- Editar el contacto **desde la ficha**: se sigue editando desde el voucher (la ficha lo indica). El formulario
  vive en `gestionar-cita` y un feature no importa de otro; llevarlo a la ficha pide sacarlo a una capa común.
- El historial de cambios de la cita (`GET /citas/:id/historial`, con `correccion`): el front no lo consume.
- Riesgo de la cita (US-07.02, entrega 2): ver [riesgo-cita](riesgo-cita.md). La marca no va en el historial
  de la ficha.

## Release (2026-12-04)

Mismo release que [riesgo-cita](riesgo-cita.md#release-2026-12-04), donde está el detalle. **#25 se mergeó a las
18:17:59 UTC, antes que el backend** (citia-backend#28, 18:21:44 UTC; su contenedor arrancó a las 18:23:15 UTC): durante
~5 minutos `GET /pacientes/:id` recibió 404 (*Ver paciente* → *"Paciente no encontrado"*) y `GET /citas/sin-cerrar`
cayó en la ruta `/citas/:id` del backend viejo y recibió 400. El resto del panel no se vio afectado.

## Verificación

- **Local (2026-12-02),** contra el backend de la rama y `citia_dev`: la corrección de un cierre con motivo y la ficha,
  bien.
- **Production (2026-12-04),** con la cuenta de prueba (no la del piloto): una cita de *Paciente 3* del 19 de
  noviembre, marcada *Asistió* y corregida a *No asistió* con motivo; el voucher mostró *"hasta el viernes, 11 de
  diciembre a las 15:29"* (7 días desde el primer cierre). La ficha de *Paciente 3*: 0 cambios pedidos, 2 *No confirmó
  ni llegó* e historial con 3 citas. Consola del navegador sin errores.
- **Staging:** no se probó.

Detalle en el backend: [us08 § Verificación manual](../../../citia-backend/context/Features/us08-ficha-paciente.md#verificación-manual).

## Pendientes

- ~~Prueba contra el backend local y en staging (verificación manual mínima del plan).~~ Hecha en local y en production
  (2026-12-02 y 2026-12-04); staging quedó sin probar.
