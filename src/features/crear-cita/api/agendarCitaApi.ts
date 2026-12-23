import { http } from '@/shared/api/httpClient'
import type { SolicitudRecibida, SolicitudRequest } from '../model/toSolicitudRequest'

/** Un día del calendario público y las horas que se ofrecen (vacío = no atiende). */
export interface HorasDelDia {
  fecha: string
  horas: string[]
}

/**
 * GET /publico/:tenantSlug/horario — horas que se pueden pedir, por día
 * (inclusivo, máximo 124 días). Una organización sin horario configurado, o que
 * no existe, responde la jornada predeterminada: nunca 404.
 */
export async function getHorasPublicas(
  tenantSlug: string,
  desde: string,
  hasta: string,
): Promise<HorasDelDia[]> {
  const { dias } = await http.get<{ dias: HorasDelDia[] }>(
    `/publico/${encodeURIComponent(tenantSlug)}/horario?desde=${desde}&hasta=${hasta}`,
    { auth: false },
  )
  return dias
}

/**
 * POST /publico/:tenantSlug/solicitudes — envía la solicitud de hora.
 *
 * Ruta **pública**: no lleva token, la rellena un paciente sin cuenta. Por eso
 * `auth: false` — si el profesional abre su propio enlace en el mismo navegador,
 * su sesión no debe viajar a una ruta anónima. La organización va en la URL
 * porque el enlace es lo que identifica a quién se le está pidiendo hora.
 *
 * El backend responde **siempre 202 con el mismo mensaje**, exista o no la
 * organización y haya o no una solicitud abierta con ese RUT. Es deliberado: si
 * la respuesta variara se podría averiguar qué organizaciones existen y qué RUT
 * es paciente de qué profesional. Consecuencia para el front: un 202 significa
 * "recibido para revisión", no "guardado con certeza".
 */
export function enviarSolicitud(
  tenantSlug: string,
  payload: SolicitudRequest,
): Promise<SolicitudRecibida> {
  return http.post<SolicitudRecibida>(
    `/publico/${encodeURIComponent(tenantSlug)}/solicitudes`,
    payload,
    { auth: false },
  )
}
