// Presentación del riesgo de una cita (US-07.02). Textos del plan del backend
// (§ Frontend): hablan de la CITA ("reservada", "la hora se cambió", "sigue sin
// confirmar"), nunca de la persona. Prohibido: "paciente con riesgo",
// "riesgoso", "confiable", porcentajes y puntos (el backend no los manda).
import type { MotivoRiesgo, NivelRiesgo, SugerenciaRiesgo } from './types'

export const TEXTO_MOTIVO: Record<MotivoRiesgo, string> = {
  reserva_lejana: 'Reservada con más de 14 días de anticipación',
  reagendada_por_paciente: 'La hora se cambió 2 o más veces a pedido del paciente',
  recordatorio_no_entregado: 'El recordatorio no llegó',
  enlace_sin_abrir: 'El enlace del recordatorio no se ha abierto',
  sin_confirmar: 'Faltan 3 horas o menos y sigue sin confirmar',
  confirmada: 'Confirmada',
}

export const TEXTO_SUGERENCIA: Record<SugerenciaRiesgo, string> = {
  llamar_o_sobrecupo: 'Considera llamar o hacer sobrecupo',
  contactar_por_otro_medio: 'El correo no llegó: confirma por teléfono',
  pedir_confirmacion: 'Pide confirmación',
}

/**
 * Nivel → etiqueta. `bajo` se dice "En orden": la vista destaca alto y medio y
 * al resto solo lo cuenta ("12 en orden").
 */
export const ETIQUETA_NIVEL: Record<NivelRiesgo, string> = {
  alto: 'Riesgo alto',
  medio: 'Riesgo medio',
  bajo: 'En orden',
}

/** Solo medio y alto llevan marca en la fila de la cita y en el voucher. */
export function llevaMarca(nivel: NivelRiesgo | null | undefined): nivel is 'medio' | 'alto' {
  return nivel === 'medio' || nivel === 'alto'
}

/** "Cita en riesgo alto: El recordatorio no llegó · Faltan 3 horas…" (title / aria). */
export function descripcionRiesgo(nivel: NivelRiesgo, motivos: readonly MotivoRiesgo[]): string {
  const base = nivel === 'bajo' ? 'Cita en orden' : `Cita en riesgo ${nivel}`
  const textos = motivos.map((m) => TEXTO_MOTIVO[m])
  return textos.length > 0 ? `${base}: ${textos.join(' · ')}` : base
}

/** Conteo por nivel de una lista de evaluaciones. */
export interface ConteoRiesgo {
  alto: number
  medio: number
  bajo: number
}

export function contarPorNivel(niveles: readonly NivelRiesgo[]): ConteoRiesgo {
  const conteo: ConteoRiesgo = { alto: 0, medio: 0, bajo: 0 }
  for (const n of niveles) conteo[n] += 1
  return conteo
}

/** "1 alto · 4 medio · 12 en orden" (omite los ceros de alto y medio). */
export function textoConteo(c: ConteoRiesgo): string {
  const partes: string[] = []
  if (c.alto > 0) partes.push(`${c.alto} alto`)
  if (c.medio > 0) partes.push(`${c.medio} medio`)
  partes.push(`${c.bajo} en orden`)
  return partes.join(' · ')
}
