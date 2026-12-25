import { http } from '@/shared/api/httpClient'
import type { DiaHabitual, OrigenHorario, Tramo } from '@/entities/horario'

export interface HorarioHabitualDto {
  /** false = nunca guardó: `dias` trae la jornada predeterminada. */
  configurado: boolean
  dias: DiaHabitual[]
}

export interface DiaSemanaDto {
  fecha: string
  tramos: Tramo[]
  origen: OrigenHorario
}

export interface SemanaDto {
  lunes: string
  dias: DiaSemanaDto[]
}

/** Lo que agregan los dos PUT y la copia: citas futuras que quedaron fuera (no se mueven). */
export interface ConCitasFuera {
  citasFuera: number
}

export function getHorarioHabitual(): Promise<HorarioHabitualDto> {
  return http.get<HorarioHabitualDto>('/horario')
}

/** Reemplaza la semana habitual completa (los 7 días). */
export function guardarHorarioHabitual(
  dias: DiaHabitual[],
): Promise<HorarioHabitualDto & ConCitasFuera> {
  return http.put('/horario', { dias })
}

export function getSemana(lunes: string): Promise<SemanaDto> {
  return http.get<SemanaDto>(`/horario/semanas/${lunes}`)
}

/** `dias`: solo los que tienen horario propio esa semana; los demás vuelven al habitual. */
export function guardarSemana(
  lunes: string,
  dias: { fecha: string; tramos: Tramo[] }[],
): Promise<SemanaDto & ConCitasFuera> {
  return http.put(`/horario/semanas/${lunes}`, { dias })
}

/** Repite la semana GUARDADA de `lunes` en las siguientes, hasta `hasta` inclusive. */
export function copiarSemana(
  lunes: string,
  hasta: string,
): Promise<{ desde: string; hasta: string } & ConCitasFuera> {
  return http.post(`/horario/semanas/${lunes}/copiar`, { hasta })
}
