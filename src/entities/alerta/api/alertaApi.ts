import { http } from '@/shared/api/httpClient'
import type { EstadoAlertas, MarcarLeidas, PaginaAlertas, ResumenAlertas } from '../model/types'

// Las rutas van SIN `/api`: ya viene en `VITE_API_URL`. Las tres son siempre del
// usuario del token.

/**
 * GET /alertas?estado=&cursor= — historial, de la más reciente a la más antigua
 * (el front no reordena), 30 por página por defecto.
 */
export function getAlertas(estado: EstadoAlertas, cursor: string | null = null): Promise<PaginaAlertas> {
  const query = new URLSearchParams({ estado })
  if (cursor) query.set('cursor', cursor)
  return http.get<PaginaAlertas>(`/alertas?${query.toString()}`)
}

/** GET /alertas/resumen — lo que se consulta cada 30 s. */
export function getResumenAlertas(signal?: AbortSignal): Promise<ResumenAlertas> {
  return http.get<ResumenAlertas>('/alertas/resumen', { signal })
}

/** POST /alertas/leidas — responde cuántas quedan sin leer. Un id ajeno se ignora. */
export function postAlertasLeidas(que: MarcarLeidas): Promise<{ noLeidas: number }> {
  return http.post<{ noLeidas: number }>('/alertas/leidas', que)
}
