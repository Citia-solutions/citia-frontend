/** Un tramo de atención `[desde, hasta)` en 'HH:mm', hora de la clínica. */
export interface Tramo {
  desde: string
  hasta: string
}

/**
 * De dónde sale el horario de un día: guardado para esa fecha, el habitual del
 * día de la semana, o la jornada predeterminada (el profesional no configuró nada).
 */
export type OrigenHorario = 'predeterminado' | 'habitual' | 'fecha'

/** Un día de la semana habitual. `dia`: 1 = lunes … 7 = domingo. */
export interface DiaHabitual {
  dia: number
  /** Vacío = ese día no atiende. */
  tramos: Tramo[]
}

/** Un día concreto ya resuelto (`GET /horario/dias`). */
export interface HorarioDia {
  fecha: string // 'YYYY-MM-DD'
  tramos: Tramo[]
  /** Horas de inicio que se ofrecen: bloques de 1 hora completos dentro de cada tramo. */
  horas: string[]
  origen: OrigenHorario
}
