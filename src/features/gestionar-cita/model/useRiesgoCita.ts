import { ref } from 'vue'
import { isActiveStatus, type AppointmentDetail } from '@/entities/appointment'
import { getRiesgoCitas, type RiesgoCita } from '@/entities/riesgo'

/** Ancho del rango con que se pide el riesgo de UNA cita: contiene solo su inicio. */
const VENTANA_MS = 60_000

/**
 * Riesgo de la cita abierta en el voucher (US-07.02), para su marca (solo medio
 * y alto). Sin ruta nueva: `GET /riesgo/citas` con un rango que contiene solo
 * el inicio de esta cita y se filtra por `citaId` (plan del backend).
 *
 * Solo se pide para una cita vigente que aún no empieza: las demás no tienen
 * riesgo. Cualquier fallo, o el cálculo apagado, deja `riesgo` en null y el
 * voucher sigue igual (la marca es un extra, no bloquea nada).
 */
export function useRiesgoCita() {
  const riesgo = ref<RiesgoCita | null>(null)
  let ultimaPeticion = 0

  function reset(): void {
    ultimaPeticion += 1
    riesgo.value = null
  }

  async function cargar(cita: AppointmentDetail): Promise<void> {
    const peticion = ++ultimaPeticion
    const inicio = new Date(cita.startsAt)
    if (!isActiveStatus(cita.status) || inicio.getTime() <= Date.now()) {
      riesgo.value = null
      return
    }
    try {
      const respuesta = await getRiesgoCitas(
        inicio.toISOString(),
        new Date(inicio.getTime() + VENTANA_MS).toISOString(),
      )
      if (peticion !== ultimaPeticion) return
      riesgo.value = respuesta.activo
        ? respuesta.citas.find((c) => c.citaId === cita.id) ?? null
        : null
    } catch {
      if (peticion === ultimaPeticion) riesgo.value = null
    }
  }

  return { riesgo, reset, cargar }
}
