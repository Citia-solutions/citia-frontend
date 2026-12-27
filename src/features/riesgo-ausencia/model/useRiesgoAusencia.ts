import { computed, ref } from 'vue'
import { HttpError } from '@/shared/api/httpClient'
import type { OpcionesRecarga } from '@/shared/lib/recarga'
import { getAppointmentsInRange, type AgendaAppointment } from '@/entities/appointment'
import { getRiesgoCitas, rangoDesdeHoy, type RiesgoCita } from '@/entities/riesgo'

/** Rangos de la pestaña: hoy y mañana (por defecto) o la semana (dentro del tope de 8 días). */
export type RangoVista = 'hoy_manana' | 'semana'

export const DIAS_RANGO: Record<RangoVista, number> = { hoy_manana: 2, semana: 7 }

export const ETIQUETA_RANGO: Record<RangoVista, string> = {
  hoy_manana: 'Hoy y mañana',
  semana: 'Próximos 7 días',
}

/**
 * Una cita evaluada con lo que se muestra de ella. `cita` es null si la
 * evaluación no encontró su fila en la agenda (una carrera entre los dos
 * pedidos): se muestra igual, con la hora del riesgo y sin abrir el voucher.
 */
export interface FilaRiesgo {
  riesgo: RiesgoCita
  cita: AgendaAppointment | null
}

function mensajeDeCarga(e: unknown): string {
  if (!(e instanceof HttpError)) return 'No pudimos conectar con el servidor. Revisa tu conexión.'
  if (e.status === 401) return 'Tu sesión expiró. Vuelve a iniciar sesión.'
  return 'No pudimos calcular el riesgo de las citas.'
}

/**
 * Caso de uso "ver el riesgo de ausencia" (US-07.02): `GET /riesgo/citas` del
 * rango elegido, cruzado por `citaId` con `GET /citas?desde&hasta` del mismo
 * rango para el nombre, el tipo y la fila que abre el voucher (la ruta de
 * riesgo no trae datos del paciente, R5). Los dos pedidos van en paralelo y
 * fallan juntos. Orden: el del backend (alto, medio, bajo y luego la hora).
 *
 * Gana el último pedido (cambiar de rango rápido, o recargar tras un cambio en
 * el voucher). Si una recarga falla con datos ya cargados, se conservan.
 */
export function useRiesgoAusencia() {
  const rango = ref<RangoVista>('hoy_manana')
  /** null hasta la primera respuesta; false con el cálculo apagado en el backend. */
  const activo = ref<boolean | null>(null)
  const filas = ref<FilaRiesgo[]>([])
  const evaluadoEn = ref<string | null>(null)
  /** Primer y segundo día del rango cargado (para decir "Hoy" / "Mañana"). */
  const hoy = ref('')
  const loading = ref(false)
  const loaded = ref(false)
  const error = ref<string | null>(null)

  let ultimaPeticion = 0
  let ultimoPedidoMs = 0

  /** Alto y medio: lo que se destaca. */
  const destacadas = computed(() => filas.value.filter((f) => f.riesgo.nivel !== 'bajo'))
  /** Bajo: solo se cuentan y se despliegan a pedido. */
  const enOrden = computed(() => filas.value.filter((f) => f.riesgo.nivel === 'bajo'))

  async function cargar(opciones: OpcionesRecarga = {}): Promise<void> {
    const silenciosa = opciones.silenciosa === true && loaded.value && !loading.value
    const peticion = ++ultimaPeticion
    ultimoPedidoMs = Date.now()
    const r = rangoDesdeHoy(DIAS_RANGO[rango.value])
    loading.value = !silenciosa
    try {
      const [riesgo, agenda] = await Promise.all([
        getRiesgoCitas(r.desde, r.hasta),
        getAppointmentsInRange(r.primerDia, r.ultimoDia),
      ])
      if (peticion !== ultimaPeticion) return
      const porId = new Map(agenda.map((a) => [a.id, a]))
      activo.value = riesgo.activo
      filas.value = riesgo.activo
        ? riesgo.citas.map((c) => ({ riesgo: c, cita: porId.get(c.citaId) ?? null }))
        : []
      evaluadoEn.value = riesgo.evaluadoEn
      hoy.value = r.primerDia
      loaded.value = true
      error.value = null
    } catch (e) {
      if (peticion !== ultimaPeticion) return
      if (silenciosa) return
      error.value = mensajeDeCarga(e)
    } finally {
      if (peticion === ultimaPeticion) loading.value = false
    }
  }

  function elegirRango(nuevo: RangoVista): void {
    if (nuevo === rango.value) return
    rango.value = nuevo
    void cargar()
  }

  /** Recarga solo si pasó `minIntervalMs` desde el último pedido (volver el foco, refresco periódico). */
  async function cargarSiViejo(minIntervalMs: number): Promise<void> {
    if (loading.value) return
    if (Date.now() - ultimoPedidoMs < minIntervalMs) return
    await cargar()
  }

  return {
    rango,
    activo,
    filas,
    destacadas,
    enOrden,
    evaluadoEn,
    hoy,
    loading,
    loaded,
    error,
    cargar,
    cargarSiViejo,
    elegirRango,
  }
}
