import type { DiaHabitual, Tramo } from './types'

/** Nombres por `dia` (1 = lunes … 7 = domingo). */
const NOMBRES_DIA = ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo'] as const

export function nombreDia(dia: number): string {
  return NOMBRES_DIA[dia - 1] ?? ''
}

/** '11:00 a 17:00', '09:00 a 13:00 y 15:00 a 19:00' o 'sin atención'. */
export function describirTramos(tramos: readonly Tramo[]): string {
  if (tramos.length === 0) return 'sin atención'
  const textos = tramos.map((t) => `${t.desde} a ${t.hasta}`)
  if (textos.length === 1) return textos[0]!
  return `${textos.slice(0, -1).join(', ')} y ${textos[textos.length - 1]}`
}

/**
 * La semana en pocas líneas, juntando días seguidos con el mismo horario:
 * ['lunes a viernes: 11:00 a 17:00']. Omite los días sin atención.
 */
export function resumirSemana(dias: readonly DiaHabitual[]): string[] {
  const grupos: { desde: number; hasta: number; texto: string }[] = []
  for (const { dia, tramos } of [...dias].sort((a, b) => a.dia - b.dia)) {
    if (tramos.length === 0) continue
    const texto = describirTramos(tramos)
    const ultimo = grupos[grupos.length - 1]
    if (ultimo && ultimo.hasta === dia - 1 && ultimo.texto === texto) ultimo.hasta = dia
    else grupos.push({ desde: dia, hasta: dia, texto })
  }
  return grupos.map(({ desde, hasta, texto }) => {
    if (desde === hasta) return `${nombreDia(desde)}: ${texto}`
    const union = hasta === desde + 1 ? 'y' : 'a'
    return `${nombreDia(desde)} ${union} ${nombreDia(hasta)}: ${texto}`
  })
}
