# Alertas al profesional — US-05, entrega 1a (campana)

**Estado:** ✅ Implementado (2026-12-27), con PR a `develop` (#29), sin release · probado en el navegador contra el backend de
la rama, en local · sin probar en un celular real ni solo con teclado · **se despliega después del backend** ([citia-backend#33](https://github.com/Citia-solutions/citia-backend/pull/33))
**Rama:** `feature/us05-campana` (`2c1e8b6`, `17b43f6`)
**Contrato (backend):** [`US/05-alertas-profesional.md`](../../../citia-backend/context/US/05-alertas-profesional.md) §
Entrega 1a y [`ADR-19`](../../../citia-backend/context/Decisions/ADR-19.md)
**Código:** entidad `src/entities/alerta/` · feature `src/features/ver-alertas/` · página `src/pages/alertas/` · ruta
`/alertas` (`alertas`) · enlace directo en `src/features/agenda/model/useCitaEnlazada.ts`

---

## Qué hace

1. **Contador en el menú.** Ítem *Alertas* con campana y las no leídas ("99+" desde 100). *Recordatorios*, que usaba la
   campana, pasa a un sobre.
2. **Consulta cada 30 s** de `GET /alertas/resumen`, solo con la pestaña visible, y al volver a ella.
3. **Refresco de lo que está a la vista** cuando hay algo nuevo: contador de Solicitudes, Resumen, Agenda, la bandeja y el
   propio historial.
4. **Página `/alertas`:** historial con filtro *Todas / No leídas*, *Cargar más* y *Marcar todas como leídas*. Tocar una la
   marca leída y lleva a su cita o, si tiene solicitud, a `/solicitudes`.
5. **Enlace directo `/agenda?cita=<id>`:** posiciona la semana y abre el voucher. Funciona tras iniciar sesión
   (`?redirect=`) y con la agenda ya abierta.

## Decisiones

- **Hay algo nuevo** si cambió `ultimaEn` o subió `noLeidas` respecto de la consulta anterior. La primera solo fija la base.
- **Una consulta a la vez:** la siguiente se programa al terminar la anterior, y una que no responde en 15 s se corta. Si se
  marcan leídas mientras una viaja, su número se descarta por viejo.
- **Un fallo no se ve:** se conserva el último contador. Al cerrar la sesión se detiene y se olvida.
- **Refresco silencioso** (`reload({ silenciosa: true })`): sin "Actualizando…" y sin aviso si falla.
- **Con un modal abierto se espera** y se refresca al cerrarlo, aunque los modales trabajan sobre una copia.
- *Marcar todas* manda `hasta` = `ocurridaEn` de la primera de la lista: una que llegó recién y no se ve sigue sin leer.
- **Marcar una** no espera la respuesta. Si falla, vuelve a quedar sin leer, sin aviso.
- **Tipo desconocido:** *"Hay una novedad en tu agenda"*; sin cita ni solicitud es un botón que solo la marca.
- **Enlace directo:** 404 o 400 → aviso, se quita el parámetro y queda la agenda normal. Otro fallo → *Reintentar*. Con *Nueva
  cita* abierta, el voucher espera a que se cierre.

## Qué no hace

- La lista abierta en otra pestaña no se entera de lo que se leyó en esta; el contador sí, en la consulta siguiente.
- No hay notificaciones fuera de la app: son las entregas 2 y 3.
