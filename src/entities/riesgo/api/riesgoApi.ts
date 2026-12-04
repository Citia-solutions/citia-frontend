import { http } from '@/shared/api/httpClient'
import type { RiesgoCitas } from '../model/types'

// Las rutas van SIN `/api`: ya viene en `VITE_API_URL`.

/**
 * Tope del rango de `GET /riesgo/citas`: 8 días (espejo a mano del backend,
 * mismo patrón que DTF-06). La vista más larga del front es de 7.
 */
export const MAX_DIAS_RANGO_RIESGO = 8

/**
 * GET /riesgo/citas?desde&hasta — US-07.02: nivel, motivos y sugerencia de las
 * citas FUTURAS `pendiente` / `confirmada` del profesional logueado con
 * `desde ≤ inicio < hasta`. Instantes ISO con zona (`aInicioISO` da `…Z`).
 * Calculado al momento (sin caché del lado del backend). Sin datos del paciente:
 * nombre y tipo salen de las citas que ya carga la app. 400 si el rango es
 * inválido (`hasta ≤ desde` o más de 8 días); 401 sin sesión.
 *
 * Con el interruptor del backend apagado responde `{ activo: false, citas: [] }`.
 */
export function getRiesgoCitas(desde: string, hasta: string): Promise<RiesgoCitas> {
  const query = new URLSearchParams({ desde, hasta })
  return http.get<RiesgoCitas>(`/riesgo/citas?${query.toString()}`)
}
