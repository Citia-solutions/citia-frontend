import { defineStore } from 'pinia'
import { ref } from 'vue'
import { HttpError } from '@/shared/api/httpClient'
import type { OpcionesRecarga } from '@/shared/lib/recarga'
import { getUnclosedAppointments, type AgendaAppointment } from '@/entities/appointment'

/**
 * Store de "Citas pasadas sin cerrar" (US-08, Fase 6): citas que ya empezaron y
 * siguen pendientes o confirmadas (`GET /citas/sin-cerrar`, de la más reciente a
 * la más antigua, hasta 100). Mismas reglas que los demás stores del Resumen:
 * la página compone y llama a `reload()` cuando las citas cambian (p. ej. tras
 * marcar Asistió / No asistió en el voucher, la cita sale de la lista); gana el
 * último pedido; si una recarga falla con datos ya cargados, se conservan.
 */
export const useCitasSinCerrar = defineStore('dashboardCitasSinCerrar', () => {
  const appointments = ref<AgendaAppointment[]>([])
  const loading = ref(false)
  const loaded = ref(false)
  const error = ref<string | null>(null)

  let ultimaPeticion = 0
  let ultimoPedidoMs = 0

  async function reload(opciones: OpcionesRecarga = {}): Promise<void> {
    const silenciosa = opciones.silenciosa === true && loaded.value && !loading.value
    const peticion = ++ultimaPeticion
    ultimoPedidoMs = Date.now()
    loading.value = !silenciosa
    try {
      const lista = await getUnclosedAppointments()
      if (peticion !== ultimaPeticion) return
      appointments.value = lista
      loaded.value = true
      error.value = null
    } catch (e) {
      if (peticion !== ultimaPeticion) return
      if (silenciosa) return
      error.value =
        e instanceof HttpError && e.status === 401
          ? 'Tu sesión expiró. Vuelve a iniciar sesión.'
          : 'No pudimos cargar las citas pasadas sin cerrar.'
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

  return { appointments, loading, loaded, error, reload, reloadIfStale }
})
