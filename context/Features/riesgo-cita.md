# Riesgo de la cita — pestaña "Riesgo de ausencia", card y marcas (US-07.02)

**Estado:** ✅ Implementado (2026-12-02) · ⚠️ probado solo en el navegador con respuestas simuladas (backend en paralelo)
**Rama:** `feature/fase6-ficha-riesgo` (`97f3f97`, sin release) · es la **entrega 2** de la Fase 6
**Plan (backend, el contrato):** [`US/07.02-riesgo-cita.md`](../../../citia-backend/context/US/07.02-riesgo-cita.md) ·
[ADR-14, enmienda E7](../../../citia-backend/context/Decisions/ADR-14.md#e7-dónde-se-ve-y-con-qué-palabras-p4-p5)
**Código:** entidad `src/entities/riesgo/` · feature `src/features/riesgo-ausencia/` · card y marcas en
`features/dashboard` · marca del voucher en `features/gestionar-cita` · pestañas en `pages/dashboard`

---

## Qué hace

Se califica la **cita**, nunca a la persona: **"citas en riesgo"**, jamás "pacientes con riesgo" (ni en la
interfaz ni en los nombres del código). Solo informa: la sugerencia es un texto y nada se hace solo.

1. **Pestañas en el Resumen** (`/`): *Resumen* (lo de siempre) y **Riesgo de ausencia**. Estado local de la
   página, como *Mi perfil* (sin rutas hijas ni query): la de riesgo se monta la primera vez que se abre.
2. **Pestaña "Riesgo de ausencia"** (`RiesgoAusencia`): citas por delante de **hoy y mañana** o de los **próximos
   7 días** (selector), en el orden del backend (alto, medio, bajo y hora). Las de alto y medio muestran día y
   hora, nombre y tipo, la marca, los motivos, la sugerencia y **Ver cita**, que abre el voucher. Las de riesgo
   bajo van plegadas: *"Ver N en orden"*. Estados: carga, error con Reintentar, *"No hay citas por delante en
   este rango."* y *"Ninguna cita en riesgo medio o alto."*.
3. **Card "Citas en riesgo"** (`RiesgoResumen`, primero de la columna lateral del Resumen): *"Hoy: 1 alto · 1
   medio · 0 en orden"* (alto y medio destacados en rojo y amarillo; bajo solo se cuenta) y *"Mañana: …"* más
   discreto. *Ver detalle* abre la pestaña y le pasa el foco.
4. **Marca** (`MarcaRiesgo`, entidad): un punto con *Riesgo medio* (amarillo) o *Riesgo alto* (rojo), **solo**
   en medio y alto, en la fila de **"Citas de hoy"** y en el **voucher** (junto al estado). El motivo va en el
   `title` y en el nombre accesible (*"Cita en riesgo alto: El recordatorio no llegó · …"*).
5. **Cálculo apagado** (`activo: false`): sin card, sin marcas; la pestaña dice solo *"El cálculo del riesgo de
   ausencia está desactivado."*.

## Por qué así

- **Entidad `riesgo`**: el riesgo lo leen tres features que no pueden importarse entre sí (dashboard,
  gestionar-cita y riesgo-ausencia), así que el tipo, la llamada, los textos, el store de hoy y mañana y la marca
  bajan a `entities/`. Solo importa de `shared/`.
- **La pestaña en el Resumen** y no en una ruta propia: el plan la pide junto al card, y el card abre la pestaña.
  El Resumen ya es la pantalla de "qué hago hoy"; un ítem más en el sidebar no hace falta.
- **El card en la columna lateral**: la principal ya abre con *Citas pasadas sin cerrar* (entrega 1) y *Citas de
  hoy*; el card es un resumen corto, como *Citas por semana* y *Recordatorios*.

## Contrato con el backend

| Llamada | Quién | Notas |
|---|---|---|
| `GET /riesgo/citas?desde&hasta` | `entities/riesgo` (`getRiesgoCitas`) | ISO con zona (`aInicioISO`, medianoches de la clínica); `hasta > desde`, máx. 8 días (`MAX_DIAS_RANGO_RIESGO`). `{ activo, evaluadoEn, citas: [{ citaId, inicio, nivel, motivos, sugerencia }] }`, sin datos del paciente |
| `GET /citas?desde&hasta` | la pestaña | mismo rango en días, para cruzar por `citaId` (nombre, tipo, fila del voucher) |

- **Store `useRiesgoProximasCitas`** (hoy y mañana, 2 días): card y marcas de "Citas de hoy". Se recarga con las
  citas (al entrar, al volver el foco si pasaron 30 s, y tras un `changed` del voucher: confirmar o cancelar
  cambia el riesgo). Sin polling.
- **La pestaña** pide su propio rango (2 o 7 días): al montarse, al volver el foco (30 s) y, mientras se mira y la
  pestaña del navegador está visible, cada 5 minutos (el riesgo cambia con la hora: *"faltan 3 horas o menos"*).
- **El voucher** pide el riesgo de su cita con un rango de 1 minuto que contiene solo su inicio y filtra por
  `citaId` (sin ruta nueva, como dice el plan), solo si la cita está vigente y no ha empezado. Un fallo o el
  cálculo apagado dejan el voucher sin marca.

## Textos

Los del plan del backend (§ Frontend), que hablan de la cita. Están en `entities/riesgo/model/presentacion.ts`:

| Código | Texto |
|---|---|
| `reserva_lejana` | Reservada con más de 14 días de anticipación |
| `reagendada_por_paciente` | La hora se cambió 2 o más veces a pedido del paciente |
| `recordatorio_no_entregado` | El recordatorio no llegó |
| `enlace_sin_abrir` | El enlace del recordatorio no se ha abierto |
| `sin_confirmar` | Faltan 3 horas o menos y sigue sin confirmar |
| `confirmada` | Confirmada |
| `llamar_o_sobrecupo` | Considera llamar o hacer sobrecupo |
| `contactar_por_otro_medio` | El correo no llegó: confirma por teléfono |
| `pedir_confirmacion` | Pide confirmación |

Niveles: *Riesgo alto*, *Riesgo medio* y, para bajo, *En orden*. Sin puntos ni porcentajes (el backend no los manda).

## Fuera de esta entrega

- Marca en la agenda (`/agenda`) y en el historial de la ficha: el usuario la pidió en "Citas de hoy" y en el voucher.
- Acciones automáticas (US-07.03) y la calificación del paciente (US-07.04).

## Pendientes

- Prueba contra el backend local y en staging (verificación manual del plan: una cita para dentro de 2 h sin
  confirmar aparece *medio*; confirmarla la pasa a *en orden*). **Se despliega después del backend.**
