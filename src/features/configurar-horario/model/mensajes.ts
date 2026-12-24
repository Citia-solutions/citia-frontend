import { HttpError } from '@/shared/api/httpClient'
import { mensajeDelBackend } from '@/shared/api/erroresValidacion'

export function mensajeDeCarga(e: unknown): string {
  if (!(e instanceof HttpError)) return 'No pudimos conectar con el servidor. Revisa tu conexión.'
  if (e.status === 401) return 'Tu sesión expiró. Vuelve a iniciar sesión.'
  return 'No pudimos cargar tu horario.'
}

export function mensajeDeGuardado(e: unknown): string {
  if (!(e instanceof HttpError)) return 'No pudimos conectar con el servidor. Revisa tu conexión.'
  if (e.status === 401) return 'Tu sesión expiró. Vuelve a iniciar sesión.'
  // Las reglas del horario llegan como un texto en español; se muestran tal cual.
  if (e.status === 400) return mensajeDelBackend(e) ?? 'Revisa el horario: el servidor lo rechazó.'
  return 'No se pudo guardar el horario. Inténtalo de nuevo.'
}

/** Mensaje de éxito, con las citas ya agendadas que quedaron fuera. */
export function mensajeGuardado(base: string, citasFuera: number): string {
  if (citasFuera === 0) return base
  const cuantas =
    citasFuera === 1
      ? 'Tienes 1 cita agendada que queda fuera de este horario. No se movió: revísala en tu agenda.'
      : `Tienes ${citasFuera} citas agendadas que quedan fuera de este horario. No se movieron: revísalas en tu agenda.`
  return `${base} ${cuantas}`
}
