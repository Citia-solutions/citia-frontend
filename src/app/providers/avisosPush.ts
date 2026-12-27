import type { Router } from 'vue-router'
import { useResumenAlertas, useSonidoAlertas } from '@/entities/alerta'
import { useSessionStore } from '@/entities/session'

/**
 * Atiende lo que manda el service worker (`public/sw.js`, US-05):
 *
 * - `citia:aviso`: llegó una notificación. Se consulta el resumen en el momento,
 *   sin esperar los 30 s, y si esta es la pestaña elegida, suena el tono propio y
 *   se responde si la notificación del sistema va en silencio.
 * - `citia:abrir`: tocaron la notificación. Se navega aquí mismo si hay sesión y
 *   se está en el panel; si no, se responde que no y el service worker abre otra
 *   ventana. Una página de pacientes nunca se reemplaza.
 */
export function atenderAvisosPush(router: Router): void {
  if (!('serviceWorker' in navigator)) return

  navigator.serviceWorker.addEventListener('message', (event: MessageEvent<unknown>) => {
    const mensaje = event.data as Record<string, unknown> | null
    const responder = (datos: Record<string, boolean>): void => event.ports[0]?.postMessage(datos)

    if (mensaje?.tipo === 'citia:aviso') {
      const ocurridaEn = typeof mensaje.ocurridaEn === 'string' ? mensaje.ocurridaEn : null
      void alLlegarAviso(ocurridaEn, mensaje.sonar === true).then((silencio) =>
        responder({ silencio }),
      )
    }

    if (mensaje?.tipo === 'citia:abrir') {
      const puede =
        typeof mensaje.url === 'string' &&
        useSessionStore().isAuthenticated &&
        router.currentRoute.value.meta.requiresAuth === true
      responder({ abierto: puede })
      if (puede) void router.push(mensaje.url as string)
    }
  })
}

async function alLlegarAviso(ocurridaEn: string | null, sonar: boolean): Promise<boolean> {
  if (!useSessionStore().isAuthenticated) return false
  const sonido = useSonidoAlertas()
  if (!sonar) {
    // Ya avisa el sistema: que la consulta no vuelva a sonar al volver aquí.
    sonido.marcarVisto(ocurridaEn)
    return false
  }
  useResumenAlertas().consultarAhora()
  return sonido.alLlegarPush(ocurridaEn)
}
