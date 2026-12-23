import { computed, ref, watch } from 'vue'
import { BLOQUES_HORARIOS } from '@/shared/config/bloquesHorarios'
import { minutosDelDia } from '@/shared/lib/fecha'
import { getHorarioDias } from '../api/horarioApi'
import { describirTramos } from './presentacion'
import type { HorarioDia } from './types'

export interface OpcionHora {
  hora: string
  fuera: boolean
}

const FECHA_RE = /^\d{4}-\d{2}-\d{2}$/

/**
 * El horario de atención del día elegido, para los formularios en que el
 * PROFESIONAL fija una hora (nueva cita, reagendar, aceptar una solicitud).
 *
 * Avisa y permite (mismo criterio que el choque de citas, ADR-11): las horas
 * fuera del horario se marcan, no se quitan. Si el horario no se pudo leer no
 * se marca nada: el backend lo vuelve a calcular y avisa al guardar.
 */
export function useHorarioDelDia(fecha: () => string) {
  const dia = ref<HorarioDia | null>(null)

  watch(
    fecha,
    async (elegida) => {
      dia.value = null
      if (!FECHA_RE.test(elegida)) return
      try {
        const [leido] = await getHorarioDias(elegida, elegida)
        // Se cambió de día mientras respondía: esa lectura ya no vale.
        if (fecha() === elegida) dia.value = leido ?? null
      } catch {
        // Sin horario no hay marcas; ver arriba.
      }
    },
    { immediate: true },
  )

  /** ¿La cita que empieza a `hora` y dura `duracionMin` se sale del horario del día? */
  function quedaFuera(hora: string, duracionMin: number): boolean {
    const horario = dia.value
    if (!horario || !hora || horario.origen === 'predeterminado') return false
    const desde = minutosDelDia(hora)
    const hasta = desde + (duracionMin > 0 ? duracionMin : 0)
    return !horario.tramos.some(
      (t) => minutosDelDia(t.desde) <= desde && hasta <= minutosDelDia(t.hasta),
    )
  }

  /**
   * Horas del selector: los bloques de siempre, las del horario del día (que
   * pueden partir a la media) y las `extra` (la hora que ya tenía la cita).
   */
  function opciones(duracionMin: number, extra: readonly string[] = []): OpcionHora[] {
    const horas = new Set([...BLOQUES_HORARIOS, ...(dia.value?.horas ?? []), ...extra])
    return [...horas]
      .filter((hora) => hora !== '')
      .sort()
      .map((hora) => ({ hora, fuera: quedaFuera(hora, duracionMin) }))
  }

  /** Texto del horario del día, o null si no está configurado. */
  const descripcion = computed<string | null>(() =>
    dia.value && dia.value.origen !== 'predeterminado' ? describirTramos(dia.value.tramos) : null,
  )

  /** Aviso para la hora elegida, o null si está dentro del horario. */
  function avisoFuera(hora: string, duracionMin: number): string | null {
    if (!dia.value || !quedaFuera(hora, duracionMin)) return null
    return dia.value.tramos.length === 0
      ? 'Ese día no atiendes según tu horario. Puedes agendar igual.'
      : `Queda fuera de tu horario de ese día (${descripcion.value}). Puedes agendar igual.`
  }

  return { opciones, avisoFuera }
}
