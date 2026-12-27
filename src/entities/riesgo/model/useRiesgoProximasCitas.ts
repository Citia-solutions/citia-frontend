import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { HttpError } from '@/shared/api/httpClient'
import type { OpcionesRecarga } from '@/shared/lib/recarga'
import { getRiesgoCitas } from '../api/riesgoApi'
import { rangoDesdeHoy } from './rango'
import type { NivelRiesgo, RiesgoCita } from './types'

/**
 * Store del riesgo de las citas de HOY y MAÑANA (US-07.02). Lo leen el card del
 * Resumen y las marcas de "Citas de hoy"; la pestaña "Riesgo de ausencia" pide
 * su propio rango (hasta 7 días).
 *
 * Mismas reglas que los stores de citas: la página compone y llama a `reload()`
 * al entrar, al volver el foco (`reloadIfStale`) y cuando una cita cambia desde
 * el voucher (confirmar o cancelar mueve el riesgo). Sin polling. Gana el último
 * pedido; si una recarga falla con datos ya cargados, se conservan.
 *
 * `activo` es null hasta la primera respuesta y false con el interruptor del
 * backend apagado: en los dos casos no se muestra nada de riesgo.
 */
export const useRiesgoProximasCitas = defineStore('riesgoProximasCitas', () => {
  const activo = ref<boolean | null>(null)
  const citas = ref<RiesgoCita[]>([])
  const evaluadoEn = ref<string | null>(null)
  /** Primer día del rango de la última carga exitosa ('YYYY-MM-DD', hoy). */
  const hoy = ref('')
  const loading = ref(false)
  const loaded = ref(false)
  const error = ref<string | null>(null)

  let ultimaPeticion = 0
  let ultimoPedidoMs = 0

  /** citaId → evaluación (solo con el cálculo activo). */
  const porCita = computed(() => {
    const mapa = new Map<string, RiesgoCita>()
    if (activo.value) for (const c of citas.value) mapa.set(c.citaId, c)
    return mapa
  })

  /** Nivel de una cita de hoy o mañana, o null si no está (pasada, cerrada, o cálculo apagado). */
  function nivelDe(citaId: string): NivelRiesgo | null {
    return porCita.value.get(citaId)?.nivel ?? null
  }

  async function reload(opciones: OpcionesRecarga = {}): Promise<void> {
    const silenciosa = opciones.silenciosa === true && loaded.value && !loading.value
    const peticion = ++ultimaPeticion
    ultimoPedidoMs = Date.now()
    const rango = rangoDesdeHoy(2)
    loading.value = !silenciosa
    try {
      const respuesta = await getRiesgoCitas(rango.desde, rango.hasta)
      if (peticion !== ultimaPeticion) return
      activo.value = respuesta.activo
      citas.value = respuesta.activo ? respuesta.citas : []
      evaluadoEn.value = respuesta.evaluadoEn
      hoy.value = rango.primerDia
      loaded.value = true
      error.value = null
    } catch (e) {
      if (peticion !== ultimaPeticion) return
      if (silenciosa) return
      error.value =
        e instanceof HttpError && e.status === 401
          ? 'Tu sesión expiró. Vuelve a iniciar sesión.'
          : 'No pudimos calcular el riesgo de las citas.'
    } finally {
      if (peticion === ultimaPeticion) loading.value = false
    }
  }

  /** Recarga solo si pasó `minIntervalMs` desde el último pedido (volver el foco). */
  async function reloadIfStale(minIntervalMs: number): Promise<void> {
    if (loading.value) return
    if (Date.now() - ultimoPedidoMs < minIntervalMs) return
    await reload()
  }

  return { activo, citas, evaluadoEn, hoy, loading, loaded, error, porCita, nivelDe, reload, reloadIfStale }
})
