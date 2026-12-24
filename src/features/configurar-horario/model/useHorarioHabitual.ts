import { computed, ref } from 'vue'
import { nombreDia, type DiaHabitual, type Tramo } from '@/entities/horario'
import {
  getHorarioHabitual,
  guardarHorarioHabitual,
  type HorarioHabitualDto,
} from '../api/configurarHorarioApi'
import { mensajeDeCarga, mensajeDeGuardado, mensajeGuardado } from './mensajes'
import { copiarTramos, errorTramos, mismosTramos } from './reglas'

/** Caso de uso "horario habitual": la semana que rige mientras no se diga otra cosa. */
export function useHorarioHabitual() {
  const guardado = ref<HorarioHabitualDto | null>(null)
  const dias = ref<DiaHabitual[]>([])

  const cargando = ref(false)
  const errorCarga = ref<string | null>(null)
  const guardando = ref(false)
  const errorGuardado = ref<string | null>(null)
  const exito = ref<string | null>(null)

  const hayCambios = computed(() =>
    dias.value.some((d, i) => !mismosTramos(d.tramos, guardado.value?.dias[i]?.tramos ?? [])),
  )
  const hayErrores = computed(() => dias.value.some((d) => errorTramos(d.tramos) !== null))

  function aplicar(dto: HorarioHabitualDto): void {
    const ordenadosPorDia = [...dto.dias].sort((a, b) => a.dia - b.dia)
    guardado.value = { configurado: dto.configurado, dias: ordenadosPorDia }
    dias.value = ordenadosPorDia.map((d) => ({ dia: d.dia, tramos: copiarTramos(d.tramos) }))
  }

  async function cargar(): Promise<void> {
    cargando.value = true
    errorCarga.value = null
    try {
      aplicar(await getHorarioHabitual())
    } catch (e) {
      errorCarga.value = mensajeDeCarga(e)
    } finally {
      cargando.value = false
    }
  }

  function cambiar(dia: number, tramos: Tramo[]): void {
    exito.value = null
    dias.value = dias.value.map((d) => (d.dia === dia ? { dia, tramos } : d))
  }

  /** Atajo del caso más común: el mismo horario de lunes a viernes. */
  function copiarLunesAViernes(): void {
    const lunes = dias.value.find((d) => d.dia === 1)
    if (!lunes) return
    exito.value = null
    dias.value = dias.value.map((d) =>
      d.dia >= 2 && d.dia <= 5 ? { dia: d.dia, tramos: copiarTramos(lunes.tramos) } : d,
    )
  }

  function descartar(): void {
    if (guardado.value) aplicar(guardado.value)
    errorGuardado.value = null
    exito.value = null
  }

  /** true si quedó guardado. */
  async function guardar(): Promise<boolean> {
    if (!hayCambios.value || hayErrores.value) return false
    exito.value = null
    errorGuardado.value = null
    guardando.value = true
    try {
      const dto = await guardarHorarioHabitual(dias.value)
      aplicar(dto)
      exito.value = mensajeGuardado('Horario habitual guardado.', dto.citasFuera)
      return true
    } catch (e) {
      errorGuardado.value = mensajeDeGuardado(e)
      return false
    } finally {
      guardando.value = false
    }
  }

  return {
    guardado,
    dias,
    cargando,
    errorCarga,
    guardando,
    errorGuardado,
    exito,
    hayCambios,
    hayErrores,
    nombreDia,
    cargar,
    cambiar,
    copiarLunesAViernes,
    descartar,
    guardar,
  }
}
