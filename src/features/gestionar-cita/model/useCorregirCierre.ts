import { computed, ref } from 'vue'
import type { AppointmentStatus } from '@/entities/appointment'
import { corregirCierre } from '../api/gestionarCitaApi'
import { mensajeDeError, MOTIVO_MAX, statusDe } from './mensajeDeError'
import type { CorregirCierreRequest, Desenlace, ResultadoAccion } from './types'

/**
 * Desenlace que ya registra la cita: `asistio` → Asistió; `no_asistio` y
 * `ghosting` ("Sin respuesta") → No asistió. null si la cita no está cerrada
 * por asistencia (no debería llegar a la corrección).
 */
export function desenlaceRegistrado(estado: AppointmentStatus): Desenlace | null {
  if (estado === 'asistio') return 'asistio'
  if (estado === 'no_asistio' || estado === 'ghosting') return 'no_asistio'
  return null
}

/**
 * Caso de uso "corregir un cierre" (US-08, DT-48): el profesional marcó mal
 * Asistió / No asistió (o el sistema la cerró como "Sin respuesta" y el
 * paciente sí vino) y lo corrige dentro de los 7 días desde el primer cierre.
 *
 * El desenlace que ya tiene la cita no se puede elegir (el backend responde 409:
 * no hay corrección vacía), así que el otro viene marcado. El motivo es
 * opcional y queda en el historial de la cita. Si venció el plazo entretanto,
 * el 409 trae un mensaje fijo que se muestra tal cual (`mensajeDeError`).
 */
export function useCorregirCierre(appointmentId: string, estadoActual: AppointmentStatus) {
  const actual = desenlaceRegistrado(estadoActual)
  const desenlace = ref<Desenlace | null>(
    actual === 'asistio' ? 'no_asistio' : actual === 'no_asistio' ? 'asistio' : null,
  )
  const motivo = ref('')
  const isSubmitting = ref(false)
  const submitError = ref<string | null>(null)

  const errorValidacion = computed<string | null>(() => {
    if (motivo.value.length > MOTIVO_MAX) return `El motivo no puede superar ${MOTIVO_MAX} caracteres.`
    if (desenlace.value === null) return 'Elige si el paciente asistió o no.'
    if (desenlace.value === actual) return 'Elige un desenlace distinto del que ya tiene la cita.'
    return null
  })

  async function submit(): Promise<ResultadoAccion | null> {
    const elegido = desenlace.value
    if (errorValidacion.value || elegido === null) return null

    submitError.value = null
    isSubmitting.value = true
    try {
      const texto = motivo.value.trim()
      const payload: CorregirCierreRequest = {
        desenlace: elegido,
        ...(texto ? { motivo: texto } : {}),
      }
      const cita = await corregirCierre(appointmentId, payload)
      return { ok: true, cita }
    } catch (e) {
      const status = statusDe(e)
      // Un 400 solo puede ser el motivo (≤ 300) o un desenlace que el front no
      // manda: si ocurre, el front y el DTO se desalinearon.
      const mensaje =
        status === 400
          ? `Revisa el motivo: no puede superar ${MOTIVO_MAX} caracteres.`
          : mensajeDeError(e)
      submitError.value = mensaje
      return { ok: false, status, mensaje }
    } finally {
      isSubmitting.value = false
    }
  }

  return { actual, desenlace, motivo, errorValidacion, isSubmitting, submitError, submit }
}
