import type { RouteLocationRaw } from 'vue-router'
import type { Alerta } from '@/entities/alerta'

/**
 * A dónde lleva una alerta: con solicitud (otra hora o solicitud nueva), a la
 * bandeja; si no, a su cita en la agenda. null si no trae ninguna de las dos
 * (un tipo que el front aún no conoce).
 */
export function destinoDeAlerta(alerta: Alerta): RouteLocationRaw | null {
  if (alerta.solicitudId) return { name: 'solicitudes' }
  if (alerta.citaId) return { name: 'agenda', query: { cita: alerta.citaId } }
  return null
}
