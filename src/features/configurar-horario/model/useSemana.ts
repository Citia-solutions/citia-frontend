import { computed, ref } from 'vue'
import { fechaEnClinicaISO, inicioDeSemana, sumarDias } from '@/shared/lib/fecha'
import type { Tramo } from '@/entities/horario'
import { getSemana, guardarSemana, type SemanaDto } from '../api/configurarHorarioApi'
import { mensajeDeCarga, mensajeDeGuardado, mensajeGuardado } from './mensajes'
import { copiarTramos, errorTramos, mismosTramos } from './reglas'

/** Un día de la semana que se edita. `propio`: esa fecha tiene horario distinto al habitual. */
export interface DiaEditable {
  fecha: string
  tramos: Tramo[]
  propio: boolean
}

/** Cuántas semanas hacia adelante se pueden configurar (el backend admite 370 días). */
export const SEMANAS_ADELANTE = 52

/**
 * Caso de uso "esta semana es distinta": parte del horario habitual y guarda
 * solo los días que cambian. Un día que vuelve al habitual deja de tener
 * horario propio.
 *
 * @param tramosHabituales horario habitual GUARDADO de un día (1 = lunes).
 */
export function useSemana(tramosHabituales: (dia: number) => readonly Tramo[]) {
  const semanaActual = inicioDeSemana(fechaEnClinicaISO(new Date()))
  const lunes = ref(semanaActual)
  const guardada = ref<DiaEditable[]>([])
  const dias = ref<DiaEditable[]>([])

  const cargando = ref(false)
  const errorCarga = ref<string | null>(null)
  const guardando = ref(false)
  const errorGuardado = ref<string | null>(null)
  const exito = ref<string | null>(null)

  const puedeRetroceder = computed(() => lunes.value > semanaActual)
  const puedeAvanzar = computed(() => lunes.value < sumarDias(semanaActual, SEMANAS_ADELANTE * 7))

  const hayCambios = computed(() =>
    dias.value.some((d, i) => {
      const antes = guardada.value[i]
      return !antes || d.propio !== antes.propio || !mismosTramos(d.tramos, antes.tramos)
    }),
  )
  const hayErrores = computed(() => dias.value.some((d) => errorTramos(d.tramos) !== null))

  function copiar(lista: readonly DiaEditable[]): DiaEditable[] {
    return lista.map((d) => ({ ...d, tramos: copiarTramos(d.tramos) }))
  }

  function aplicar(dto: SemanaDto): void {
    guardada.value = dto.dias.map((d) => ({
      fecha: d.fecha,
      tramos: copiarTramos(d.tramos),
      propio: d.origen === 'fecha',
    }))
    dias.value = copiar(guardada.value)
  }

  async function cargar(): Promise<void> {
    const pedida = lunes.value
    cargando.value = true
    errorCarga.value = null
    try {
      const dto = await getSemana(pedida)
      if (lunes.value === pedida) aplicar(dto)
    } catch (e) {
      if (lunes.value === pedida) {
        guardada.value = []
        dias.value = []
        errorCarga.value = mensajeDeCarga(e)
      }
    } finally {
      if (lunes.value === pedida) cargando.value = false
    }
  }

  async function irA(paso: -1 | 1): Promise<void> {
    if (paso === -1 ? !puedeRetroceder.value : !puedeAvanzar.value) return
    lunes.value = sumarDias(lunes.value, paso * 7)
    errorGuardado.value = null
    exito.value = null
    await cargar()
  }

  function cambiar(indice: number, tramos: Tramo[]): void {
    exito.value = null
    dias.value = dias.value.map((d, i) => (i === indice ? { ...d, tramos, propio: true } : d))
  }

  function volverAlHabitual(indice: number): void {
    exito.value = null
    dias.value = dias.value.map((d, i) =>
      i === indice
        ? { ...d, tramos: copiarTramos(tramosHabituales(indice + 1)), propio: false }
        : d,
    )
  }

  function descartar(): void {
    dias.value = copiar(guardada.value)
    errorGuardado.value = null
    exito.value = null
  }

  async function guardar(): Promise<void> {
    if (!hayCambios.value || hayErrores.value) return
    exito.value = null
    errorGuardado.value = null
    guardando.value = true
    try {
      const propios = dias.value
        .filter((d) => d.propio)
        .map(({ fecha, tramos }) => ({ fecha, tramos }))
      const dto = await guardarSemana(lunes.value, propios)
      aplicar(dto)
      exito.value = mensajeGuardado(
        propios.length > 0
          ? 'Horario de esta semana guardado.'
          : 'Esta semana volvió a tu horario habitual.',
        dto.citasFuera,
      )
    } catch (e) {
      errorGuardado.value = mensajeDeGuardado(e)
    } finally {
      guardando.value = false
    }
  }

  return {
    lunes,
    dias,
    cargando,
    errorCarga,
    guardando,
    errorGuardado,
    exito,
    puedeRetroceder,
    puedeAvanzar,
    hayCambios,
    hayErrores,
    cargar,
    irA,
    cambiar,
    volverAlHabitual,
    descartar,
    guardar,
  }
}
