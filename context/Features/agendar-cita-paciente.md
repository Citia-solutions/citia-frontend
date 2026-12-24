# Agendar cita — flujo público del paciente

**Estado:** ✅ Implementado y conectado (2026-09-10)
**Rama:** `feature/agendar-cita-paciente`
**Commits:** `e18c34c` (flujo multi-paso), `1980990` (envío real como preferencia)
**Detalles menores (2026-10-06):** `chore/frontend-detalles-menores` — calendario con navegación entre
meses, sin días ni horas pasados, "hoy" de Chile ([abajo](#el-calendario-del-paso-horario-2026-10-06))
**US-11 (2026-11-14):** `feature/terminos-paciente` — la casilla enlaza a `/terminos` y el cuerpo suma
`terminosVersion` ([abajo](#us-11-la-casilla-de-los-términos-2026-11-14))
**Backend:** [`citia-backend/context/Features/us02-gestion-citas.md`](../../../citia-backend/context/Features/us02-gestion-citas.md)

---

## Qué hace

Página pública de autoservicio: el paciente pide hora sin tener cuenta. El profesional comparte el
enlace por WhatsApp o redes.

```
/agendar-cita/:tenantSlug
```

**La organización va en la URL.** No es un detalle de rutas: el enlace es lo único que identifica a
quién se le está pidiendo hora, y el endpoint del backend la necesita para saber en qué bandeja
entra la solicitud.

Cuatro pasos, con validación por sección para no bloquear el avance con errores de secciones
futuras: **identificación** (RUT, nombre, apellidos) → **contacto** (teléfono, correo) → **horario**
(día y hora) → **motivo** (texto + la casilla de los términos, US-11).

---

## La idea que hay que no romper

> **El paciente PIDE una hora, no la reserva.**

Elige día y hora en un calendario porque es la forma más clara de expresar cuándo le acomoda, pero
**eso no reserva nada**: el profesional lee la preferencia y fija la hora real al aceptar la
solicitud. Es la decisión 2 de [ADR-09](../../../citia-backend/context/Decisions/ADR-09.md) del
backend.

De ahí que el copy importe tanto como el código:

| Antes | Ahora |
|-------|-------|
| "Elige el día" | "¿Qué día te acomoda?" |
| **"Hora disponible"** | **"¿A qué hora?"** |
| — | *"Es tu horario preferido, no una reserva: revisaremos tu solicitud y te contactaremos para confirmar la hora definitiva."* |

"Hora disponible" prometía una disponibilidad que el sistema **no conoce**: las franjas de
`HorarioStep` son fijas (`BLOQUES_HORARIOS`: 07:00–21:00 cada hora desde el 2026-10-05; antes
09:00–18:00) y no consultan nada, porque no existe modelo de disponibilidad. Si algún día el paciente reserva de verdad, ese paso tendrá que consultarlo.

> **2026-12-23 (US-12):** las franjas ya no son fijas: vienen del
> [horario de atención](horario-atencion.md) del profesional, y el backend rechaza (409) una que no se ofrece. El
> sistema sigue sin saber si la hora está ocupada, así que el texto de arriba no cambia.

### El calendario del paso Horario (2026-10-06)

Antes solo mostraba el mes en curso: a fin de mes el paciente no podía pedir hora para la semana
siguiente. Ahora:

- **Navegación entre meses** con flechas *Mes anterior* / *Mes siguiente* (`aria-label`, título del mes
  con `aria-live`). Abre en el mes en curso, **no retrocede** a meses pasados y avanza hasta
  `MESES_HACIA_ADELANTE = 3` meses (el actual y los 3 siguientes), constante en
  `features/crear-cita/model/calendarioMes.ts` junto con la lógica pura del mes (`celdasDelMes`,
  `sumarMeses`). Cambiar de mes no borra el día elegido.
- **"Hoy" es el de Chile** (`fechaEnClinicaISO`), no el del navegador del paciente: los días anteriores se
  deshabilitan como antes y, si el día elegido es hoy, las **horas que ya pasaron** se deshabilitan y se ven
  tachadas (también en el selector de horas de móvil, que además se cierra con `Esc`).
- **Validación** en `validarPaso('horario')`, por si la página queda abierta hasta que pasen: *"Ese día ya
  pasó. Elige otro."* y *"Esa hora ya pasó. Elige otra."* Es la misma regla del modal "Nueva cita" y de
  aceptar una solicitud, con el tono del paciente.

La preferencia sigue siendo texto (`'jueves, 18 de septiembre a las 10:00'`), ahora formateada con
`formatearFechaLarga(fechaCalendario(fecha))` de `shared/lib/fecha.ts`; el texto no cambió, así que
`sugerirInicio` (bandeja) lo sigue leyendo igual.

---

## Contrato con el backend

`POST /publico/:tenantSlug/solicitudes` — **sin token**.

URL completa en local: `http://localhost:3000/api/publico/<slug>/solicitudes`. El formulario se abre
en `http://localhost:3002/agendar-cita/<slug>` (el slug sale de `SELECT slug FROM tenants`).

**"Sin token" es explícito, no casual.** `enviarSolicitud` llama con `{ auth: false }`, y el
`httpClient` entonces no adjunta el Bearer aunque haya sesión guardada. Sin eso, un profesional que
abre su propio enlace en el mismo navegador mandaba su token a una ruta anónima. El backend lo
ignoraba (no hay guard), pero una llamada anónima no debe cargar credenciales.

`toSolicitudRequest.ts` hace dos conversiones de forma:

| Formulario | Backend | Por qué |
|------------|---------|---------|
| `nombre` + `apellidos` | `nombrePaciente` | el diseño los separa, el backend guarda uno |
| `fecha` + `hora` | `preferenciaHoraria` | `'viernes, 18 de septiembre a las 10:00'` |
| `rut` | `rut` | normalizado a forma canónica |
| — | `terminosVersion` | `VERSION_TERMINOS_PACIENTE` ('1.0', US-11): la versión de `/terminos` que enlaza la casilla |

El día se formatea con `fechaCalendario` (mediodía UTC de ese día, que en Chile sigue siendo el mismo
día) y en la zona de la clínica. Pasar `'2026-09-18'` a `new Date()` lo interpretaría como medianoche
UTC y en Chile mostraría el día anterior.

### El 202 no significa "guardado"

El backend responde **siempre `202` con el mismo mensaje**: exista o no la organización, y haya o no
una solicitud abierta con ese RUT. Es deliberado — si variara, se podría averiguar qué
organizaciones existen y qué RUT es paciente de qué profesional.

**Consecuencia para el front:** un `202` significa *"recibido para revisión"*, no *"guardado con
certeza"*. La pantalla final dice exactamente eso.

Lo único que devuelve `400` es un RUT mal escrito o que no pasa el dígito verificador, un campo faltante o un
campo que supera su largo máximo (y, desde el backend de US-11, `consentimiento: false` o una versión de
los términos ausente o que ya no recibe aceptaciones: ver abajo). El front muestra un mensaje genérico para el 400, así que **las
tres causas se validan antes de enviar** (ver abajo); si aun así llega un 400, es que el front y el
DTO se desalinearon.

### Largos máximos

`LIMITES` en `flujoCitaModel.ts` es espejo de los `@MaxLength` de `CrearSolicitudDto`:

| Campo | Límite | Cómo se aplica |
|-------|--------|----------------|
| `nombre` + `apellidos` | 120 combinados | `maxlength=60` en cada input + validación de la suma (error en apellidos) |
| `telefono` | 30 | `maxlength` + validación |
| `motivo` | 300 | `maxlength` + validación + contador visible `n/300` |

El límite del motivo es **intencional** (ADR-09 §10): una caja grande en una página que circula por
redes invita a escribir una historia clínica completa. El contador lo hace visible antes de chocar
con él. `preferenciaHoraria` (200) no se valida: la genera el front y no pasa de ~45 caracteres.

**Si el DTO cambia, `LIMITES` cambia con él** — ver [DTF-06](../Deudas/DTF-06.md).

---

## US-11: la casilla de los términos (2026-11-14)

Plan: [`us/11-terminos-paciente.md`](../us/11-terminos-paciente.md) · contrato:
[`citia-backend/context/US/11-terminos-paciente.md`](../../../citia-backend/context/US/11-terminos-paciente.md).

- **La casilla** del paso Motivo dice *«He leído los [Términos de uso y el aviso de privacidad] y autorizo a mi
  profesional, y a Citia como su proveedor, a usar mis datos, incluido el motivo de mi consulta, para gestionar mis
  horas y enviarme recordatorios por correo.»* El enlace abre `/terminos` **en otra pestaña**
  (`target="_blank"`, `rel="noopener noreferrer"`): en la misma, el paciente perdería lo que lleva escrito. Un clic
  en el enlace no marca la casilla (`BaseCheckbox` con su slot).
- **Sin marcarla** no se envía: *«Para enviar la solicitud tienes que aceptar los términos.»*
- **`terminosVersion`** viaja siempre. El backend anterior a US-11 la descarta (`whitelist` sin
  `forbidNonWhitelisted`), así que el front sale **primero** (ADR-16 §10). El de US-11 exige `consentimiento: true`
  y una versión que reciba aceptaciones; la guarda en la solicitud y, al aceptarla en la bandeja, registra la
  aceptación del paciente (canal `formulario_publico`).
- **El 400 de la versión** (mensaje fijo `MENSAJE_VERSION_TERMINOS_NO_VIGENTE`, se publicó otra versión con la
  pestaña abierta) → *«Los términos se actualizaron. Recarga la página para ver la versión vigente.»* Sigue siendo
  un 400 como los demás (el 202 uniforme no cambia), pero se reconoce por el texto antes del mensaje genérico.

## Validación del RUT

`shared/lib/rut.ts` implementa el módulo 11, igual que el backend. Existe para dar feedback mientras
el paciente escribe, en vez de descubrir el error después de enviar.

**El backend valida siempre**; esto es comodidad, no autoridad. Ver
[DTF-05](../Deudas/DTF-05.md) por la duplicación, que se aceptó a conciencia.

**Forma escrita (2026-11-14).** Antes del módulo 11 se revisa cómo está escrito: `12.345.678-5` y
`12345678-5` pasan; sin guion (`123456785`) el paso muestra *"Escribe tu RUT con guion y dígito
verificador…"*, y `17.890.123-X`, `12 345 678-5` o los puntos mal puestos, *"El RUT ingresado no es
válido."*. Antes, normalizar borraba lo que sobraba y `17.890.123-X` se enviaba como el RUT 1.789.012-3.
**Esta revisión solo la hace el front**, porque el RUT viaja normalizado: ver el matiz de
[DTF-05](../Deudas/DTF-05.md). El input usa `inputmode="text"` (antes `numeric`): el teclado numérico de
iOS no tiene guion ni K.

---

## Pendientes

| Qué | Nota |
|-----|------|
| ⛔ **No compartir el enlace todavía** | Falta el límite de tasa en el backend (`DT-18`). Cuando exista, la ruta responderá `429` y `mensajeDeError` en `useAgendarCita.ts` necesitará un texto para ese caso ("Demasiados intentos, espera unos minutos"). |
| ~~El profesional no tiene dónde copiar su enlace~~ | Resuelto en el cierre de Fase 1: "Copiar enlace de agenda" en `/solicitudes` (`features/compartir-enlace-agenda`, ver [bandeja-solicitudes](bandeja-solicitudes.md)). |
| Se pierde el instante estructurado | `preferenciaHoraria` viaja como texto. La bandeja lo lee con `sugerirInicio` para precargar la hora al aceptar; si el texto cambia de forma, la precarga deja de funcionar (sin romper nada). |
| Campos provisionales | El backend los marcó como tales; si cambian, `toSolicitudRequest.ts` es el único archivo a tocar. |
| Sin tests | El flujo no tiene pruebas: el proyecto todavía no tiene infraestructura de testing. |

---

## Deudas técnicas asociadas

- [DTF-05](../Deudas/DTF-05.md) — el módulo 11 del RUT duplicado en los dos repos (aceptada).
- [DTF-06](../Deudas/DTF-06.md) — los largos máximos del DTO copiados en el front (aceptada).
- `DT-18` (backend) — sin límite de tasa en la ruta pública; bloquea compartir el enlace.
- [DTF-01](../Deudas/DTF-01.md) — no afecta a esta ruta (es pública), pero sí al resto de la app.

Índice completo: [`../Deudas/README.md`](../Deudas/README.md).
