import { FIN_DE_JORNADA_MIN, HORAS_JORNADA } from '@/shared/config/bloquesHorarios'
import { minutosDelDia } from '@/shared/lib/fecha'
import type { Tramo } from '@/entities/horario'

// Espejo de `horario/domain/horario-atencion.ts` del backend, que es la
// autoridad. Si una regla cambia allá, cambia aquí.
export const MAX_TRAMOS = 3
const PASO_MIN = 30
const LARGO_MINIMO_MIN = 60
const INICIO_JORNADA_MIN = HORAS_JORNADA.desde * 60

function aHora(min: number): string {
  return `${String(Math.floor(min / 60)).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}`
}

function opcionesEntre(desde: number, hasta: number): string[] {
  const horas: string[] = []
  for (let min = desde; min <= hasta; min += PASO_MIN) horas.push(aHora(min))
  return horas
}

/** 07:00 … 21:00. */
export const OPCIONES_DESDE = opcionesEntre(INICIO_JORNADA_MIN, FIN_DE_JORNADA_MIN - LARGO_MINIMO_MIN)
/** 08:00 … 22:00. */
export const OPCIONES_HASTA = opcionesEntre(INICIO_JORNADA_MIN + LARGO_MINIMO_MIN, FIN_DE_JORNADA_MIN)

/** Lo que se propone al encender un día sin horario. */
export const TRAMO_INICIAL: Readonly<Tramo> = { desde: '09:00', hasta: '18:00' }

function ordenados(tramos: readonly Tramo[]): Tramo[] {
  return [...tramos].sort((a, b) => minutosDelDia(a.desde) - minutosDelDia(b.desde))
}

/** Mensaje de error de los tramos de un día, o null si están bien. */
export function errorTramos(tramos: readonly Tramo[]): string | null {
  for (const t of tramos) {
    if (minutosDelDia(t.hasta) - minutosDelDia(t.desde) < LARGO_MINIMO_MIN) {
      return 'Cada tramo debe terminar al menos una hora después de empezar.'
    }
  }
  const lista = ordenados(tramos)
  const seCruzan = lista.some(
    (t, i) => i > 0 && minutosDelDia(t.desde) < minutosDelDia(lista[i - 1]!.hasta),
  )
  return seCruzan ? 'Los tramos de un mismo día no se pueden cruzar.' : null
}

/** El tramo que se propone al agregar otro: después del último, o null si no cabe. */
export function siguienteTramo(tramos: readonly Tramo[]): Tramo | null {
  if (tramos.length >= MAX_TRAMOS) return null
  const ultimo = ordenados(tramos)[tramos.length - 1]
  if (!ultimo) return { ...TRAMO_INICIAL }
  // Una hora de pausa si cabe; si no, media hora.
  for (const pausa of [60, PASO_MIN]) {
    const desde = minutosDelDia(ultimo.hasta) + pausa
    if (desde + LARGO_MINIMO_MIN <= FIN_DE_JORNADA_MIN) {
      return { desde: aHora(desde), hasta: aHora(Math.min(desde + 180, FIN_DE_JORNADA_MIN)) }
    }
  }
  return null
}

export function copiarTramos(tramos: readonly Tramo[]): Tramo[] {
  return tramos.map((t) => ({ desde: t.desde, hasta: t.hasta }))
}

/** ¿Son el mismo horario? (sin importar el orden en que se escribieron los tramos). */
export function mismosTramos(a: readonly Tramo[], b: readonly Tramo[]): boolean {
  const x = ordenados(a)
  const y = ordenados(b)
  return x.length === y.length && x.every((t, i) => t.desde === y[i]!.desde && t.hasta === y[i]!.hasta)
}
