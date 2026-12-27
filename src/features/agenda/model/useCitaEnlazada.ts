import { computed, onScopeDispose, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { HttpError } from '@/shared/api/httpClient'
import { fechaEnClinicaISO } from '@/shared/lib/fecha'
import { getAppointment, type AgendaAppointment } from '@/entities/appointment'

/**
 * Enlace directo a una cita: `/agenda?cita=<id>` (US-05). Pide la cita con
 * `GET /citas/:id` cada vez que cambia el parámetro, también con la agenda ya
 * abierta. Qué hacer con ella (posicionar la semana, abrir el voucher) lo decide
 * la página.
 *
 * Una cita que no existe (404) o un id mal formado (400) quitan el parámetro y
 * dejan `error`. Con otro fallo el parámetro se queda, para poder reintentar y
 * para que el cierre de sesión por 401 vuelva aquí.
 */
export function useCitaEnlazada() {
  const route = useRoute()
  const router = useRouter()

  const cita = ref<AgendaAppointment | null>(null)
  const error = ref<{ texto: string; reintentable: boolean } | null>(null)

  const id = computed<string | null>(() => {
    const valor = route.query.cita
    return (Array.isArray(valor) ? valor[0] : valor) ?? null
  })

  let ultimaPeticion = 0

  async function cargar(): Promise<void> {
    const pedida = id.value
    if (pedida === null) return
    const peticion = ++ultimaPeticion
    error.value = null
    try {
      // Vacío (`?cita=`) no se pide: `GET /citas/` sería otra ruta.
      if (pedida === '') throw new HttpError(400, null)
      const detalle = await getAppointment(pedida)
      if (peticion !== ultimaPeticion) return
      cita.value = { ...detalle, date: fechaEnClinicaISO(new Date(detalle.startsAt)) }
    } catch (e) {
      if (peticion !== ultimaPeticion) return
      const status = e instanceof HttpError ? e.status : null
      if (status === 401) return
      if (status === 404 || status === 400) {
        quitar()
        error.value = { texto: 'No encontramos la cita de ese enlace.', reintentable: false }
      } else {
        error.value = { texto: 'No pudimos abrir la cita de ese enlace.', reintentable: true }
      }
    }
  }

  /** Olvida la cita y quita `cita` de la URL (sin dejar otra entrada en el historial). */
  function quitar(): void {
    ultimaPeticion += 1
    cita.value = null
    error.value = null
    if (id.value === null) return
    const query = { ...route.query }
    delete query.cita
    void router.replace({ query, hash: route.hash })
  }

  watch(
    id,
    () => {
      ultimaPeticion += 1
      cita.value = null
      void cargar()
    },
    { immediate: true },
  )

  // Al salir de la agenda, una respuesta que llegue tarde no toca la URL nueva.
  onScopeDispose(() => {
    ultimaPeticion += 1
  })

  return { cita, error, cargar, quitar }
}
