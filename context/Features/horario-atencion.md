# Horario de atención — US-12

**Estado:** ✅ En producción desde el 2026-12-23 (citia-frontend#27, `42953f7`) · probado contra el backend real en local,
en escritorio y móvil; staging y production, sin probar · ✅ *Copiar esta semana a las siguientes*:
en producción desde el 2026-12-25 (citia-frontend#28, `0b85db7`), probado en local
**Rama:** `feature/horario-atencion` (`1936486`, `ea4d910`) → `develop` (2026-12-23) · `feature/horario-copiar-semana` (`5dc40ec`) → `develop` (2026-12-25)
**Contrato (backend):** [`us12-horario-atencion.md`](../../../citia-backend/context/Features/us12-horario-atencion.md) y
[`ADR-18`](../../../citia-backend/context/Decisions/ADR-18.md)
**Feature:** `src/features/configurar-horario/` · entidad `src/entities/horario/` · página `src/pages/horario/` · ruta
`/horario` (`horario`), enlace *Horario* en el sidebar

---

## Qué hace

1. **Página *Horario*** (panel), con dos tarjetas que se guardan por separado:
   - **Horario habitual:** los 7 días, cada uno con hasta 3 tramos o sin atención. *Copiar a martes–viernes* desde el
     lunes. Sin configurar, avisa que los pacientes pueden pedir hora todos los días de 07:00 a 22:00.
   - **Semanas con horario distinto:** se navega por semana (desde la actual, 52 hacia adelante) y se cambian solo los
     días que difieren, marcados *"Distinto esta semana"* y con *Volver al habitual*. Los días pasados no se editan.
   - **Copiar esta semana a las siguientes**, para dejar un mes igual de una vez: repite la semana guardada hasta la fecha
     elegida (propone el fin de mes; tope de unos cuatro meses). Antes de copiar dice cuántos días con horario distinto se
     van a reemplazar. Copiar una semana sin días distintos devuelve las siguientes al habitual: así se deshace. Con
     cambios sin guardar, pide guardarlos primero.
   - Al guardar dice cuántas citas ya agendadas quedan fuera; ninguna se mueve. Pide confirmación al salir o cambiar de
     semana con cambios sin guardar.
2. **Formulario público** (paso *Horario*): solo ofrece los días y horas del horario; hoy deja de ofrecerse cuando ya no
   le quedan horas. Si el backend responde 409 porque la
   hora dejó de ofrecerse, vuelve a ese paso y recarga las horas.
3. **Nueva cita, reagendar y aceptar una solicitud:** las horas fuera del horario se marcan en la lista y un aviso lo dice
   antes de guardar. No bloquea (ADR-11, ADR-18).
4. **Página del paciente**, *Pedir otra hora*: muestra el horario habitual como guía. El texto sigue siendo libre.

## Decisiones

- **Si falla la lectura del horario, no se bloquea a nadie:** el formulario público ofrece los bloques de siempre
  (`BLOQUES_HORARIOS`) y el backend valida al enviar; en el panel no se muestra el aviso.
- **Las reglas de los tramos se validan también aquí** (`model/reglas.ts`) para avisar mientras se edita. Quien manda es
  el backend: su mensaje de un 400 se muestra tal cual.
- `shared/config/bloquesHorarios.ts` sigue siendo la jornada máxima (07:00–22:00): la lista completa que ve el
  profesional, los límites del editor y el respaldo del formulario público.

## Qué no hace

- No descuenta las horas ya ocupadas: lo que pide el paciente sigue siendo una petición, no una reserva.
- La agenda no pinta las horas sin atención.
