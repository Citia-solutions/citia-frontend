import { http } from '@/shared/api/httpClient'
import type { HorarioDia } from '../model/types'

/**
 * GET /horario/dias?desde&hasta — horario del profesional logueado, resuelto
 * por día (inclusivo, máximo 124 días).
 */
export async function getHorarioDias(desde: string, hasta: string): Promise<HorarioDia[]> {
  const { dias } = await http.get<{ dias: HorarioDia[] }>(
    `/horario/dias?desde=${desde}&hasta=${hasta}`,
  )
  return dias
}
