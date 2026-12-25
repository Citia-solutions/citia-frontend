import { computed, ref, watch } from 'vue'
import { getHorarioDias } from '@/entities/horario'
import {
  diasDelMes,
  fechaCalendario,
  fechaEnClinicaISO,
  formatearFecha,
  inicioDeSemana,
  partesDeFecha,
  sumarDias,
} from '@/shared/lib/fecha'
import { copiarSemana } from '../api/configurarHorarioApi'
import { mensajeDeGuardado, mensajeGuardado } from './mensajes'
import { SEMANAS_ADELANTE } from './useSemana'

/** Tope del backend: 124 días desde el lunes siguiente (unos cuatro meses). */
const MAX_DIAS_COPIA = 124

function finDeMes(fecha: string): string {
  const [anio, mes, dia] = partesDeFecha(fecha)
  return sumarDias(fecha, diasDelMes(anio, mes) - dia)
}

function diaYMes(fecha: string): string {
  return formatearFecha(fechaCalendario(fecha), { day: 'numeric', month: 'long' })
}

/**
 * Caso de uso "todo el mes así": repite una semana ya guardada en las
 * siguientes, hasta una fecha. Reemplaza lo que hubiera en ese período, así que
 * antes dice cuántos días con horario distinto se van a perder.
 */
export function useCopiarSemana(lunes: () => string) {
  const abierto = ref(false)
  const hasta = ref('')
  const copiando = ref(false)
  const error = ref<string | null>(null)
  const exito = ref<string | null>(null)
  /** Días con horario propio que se reemplazan; null = no se sabe (todavía). */
  const reemplazados = ref<number | null>(null)

  const desde = computed(() => sumarDias(lunes(), 7))
  const maximo = computed(() => {
    const porTope = sumarDias(desde.value, MAX_DIAS_COPIA - 1)
    const semanaActual = inicioDeSemana(fechaEnClinicaISO(new Date()))
    const ultimoEditable = sumarDias(semanaActual, SEMANAS_ADELANTE * 7 + 6)
    return porTope < ultimoEditable ? porTope : ultimoEditable
  })
  /** La última semana editable no tiene ninguna siguiente a la que copiar. */
  const disponible = computed(() => desde.value <= maximo.value)
  const fechaValida = computed(() => hasta.value >= desde.value && hasta.value <= maximo.value)

  function reiniciar(): void {
    abierto.value = false
    error.value = null
    exito.value = null
    const propuesta = finDeMes(desde.value)
    hasta.value = propuesta < maximo.value ? propuesta : maximo.value
  }

  function abrir(): void {
    reiniciar()
    abierto.value = true
  }

  let consulta = 0
  async function contarReemplazados(): Promise<void> {
    const esta = ++consulta
    reemplazados.value = null
    if (!abierto.value || !fechaValida.value) return
    try {
      const dias = await getHorarioDias(desde.value, hasta.value)
      if (esta === consulta) {
        reemplazados.value = dias.filter((d) => d.origen === 'fecha').length
      }
    } catch {
      // Sin el conteo se muestra el aviso general: no impide copiar.
    }
  }

  async function copiar(): Promise<void> {
    if (!fechaValida.value || copiando.value) return
    error.value = null
    copiando.value = true
    try {
      const copia = await copiarSemana(lunes(), hasta.value)
      abierto.value = false
      exito.value = mensajeGuardado(
        `Listo: del ${diaYMes(copia.desde)} al ${diaYMes(copia.hasta)} quedó igual que esta semana.`,
        copia.citasFuera,
      )
    } catch (e) {
      error.value = mensajeDeGuardado(e)
    } finally {
      copiando.value = false
    }
  }

  watch(lunes, reiniciar, { immediate: true })
  watch([abierto, desde, hasta], () => void contarReemplazados())

  return {
    abierto,
    hasta,
    desde,
    maximo,
    disponible,
    fechaValida,
    reemplazados,
    copiando,
    error,
    exito,
    abrir,
    cerrar: reiniciar,
    copiar,
  }
}
