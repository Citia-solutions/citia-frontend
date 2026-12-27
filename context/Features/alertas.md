# Alertas al profesional — US-05, entregas 1a (campana) y 2 (notificaciones)

**Estado:** ✅ **En producción desde el 2026-12-27** (#29, #30) · probado en el navegador contra el backend de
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
- No hay correo de respaldo: es la entrega 3.

---

## Entrega 2: notificaciones push y sonido propio

**Estado:** 🚧 construida, con el PR a `develop` abierto (#31), sin publicar · rama `feature/us05-web-push` (`6ebb80a`, `860c19d`) · **se despliega después del backend**

| Pieza | Archivo |
|---|---|
| Service worker: muestra el aviso, acusa recibo y atiende el toque | `public/sw.js` |
| Instalable (obligatorio en iPhone) | `public/manifest.webmanifest`, `public/icon-*.png`, `public/badge-96.png`, `index.html` |
| Estado y activación de este dispositivo | `src/entities/alerta/model/useDispositivoPush.ts` |
| Sonido propio | `src/entities/alerta/model/useSonidoAlertas.ts`, `src/shared/lib/sonido.ts` |
| Mensajes del service worker | `src/app/providers/avisosPush.ts` |
| *Mi perfil → Notificaciones* e invitación del Resumen | `src/features/configurar-notificaciones/` |

- **El permiso se pide solo al tocar *Activar*.** La invitación del Resumen explica y lleva a la pestaña
  (`/perfil?pestana=notificaciones`); al cerrarla no vuelve en ese navegador para esa persona.
- **El service worker no guarda nada en caché ni intercepta peticiones:** un despliegue nunca queda tapado por una versión
  vieja. La base de la API va en su URL (`/sw.js?api=…`), porque Vite no lo procesa.
- **Suena una vez.** Con Citia a la vista suena el tono propio y la notificación va en silencio; si no, suena el
  dispositivo. Con varias pestañas suena una. El interruptor es por dispositivo y, apagado, silencia también esa
  notificación. El navegador exige haber tocado la página antes; si no se puede, suena el dispositivo.
- **Sin notificaciones activas también suena** con la consulta de 30 s, si `ultimoAvisoEn` cambió. Lo que ya estaba al entrar
  no suena.
- **Tocar el aviso** abre la cita o la bandeja y marca la alerta leída (`?alerta=<id>`, que sale de la URL). Se reutiliza una
  pestaña del panel; nunca se reemplaza una página de pacientes.
- **Cerrar sesión a propósito da de baja este dispositivo**, con un tope de 2 s. Que venza el token no lo da de baja: los
  avisos siguen y al tocarlos se pide iniciar sesión.
- **Cambiar la contraseña** deja fuera a los demás dispositivos; este se vuelve a registrar solo.
- Si en el mismo navegador entra otra persona, la suscripción anterior se corta.
- **La verificación reintenta a los 5 y 30 s:** el servicio push del navegador falla a ratos. Si el navegador queda sin
  suscripción, el estado pasa a inactivo. Si cambió la clave del servidor, se resuscribe y borra el registro anterior.
