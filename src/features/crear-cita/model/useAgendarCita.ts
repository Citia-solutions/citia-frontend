import { reactive, ref } from 'vue'
import { BLOQUES_HORARIOS } from '@/shared/config/bloquesHorarios'
import { HttpError } from '@/shared/api/httpClient'
import { esVersionTerminosNoVigente } from '@/shared/config/terminosPaciente'
import { aFechaISO, diasDelMes, fechaEnClinicaISO } from '@/shared/lib/fecha'
import { enviarSolicitud, getHorasPublicas } from '../api/agendarCitaApi'
import { MESES_HACIA_ADELANTE, mesDe, sumarMeses } from './calendarioMes'
import { FORM_VACIO, PASOS, validarPaso, type FlujoCitaForm } from './flujoCitaModel'
import type { FlujoCitaErrors, FlujoCitaPaso } from './flujoCitaModel'
import { toSolicitudRequest } from './toSolicitudRequest'

/** Traduce el fallo del servidor a algo que el paciente pueda accionar. */
function mensajeDeError(e: unknown): string {
  if (!(e instanceof HttpError)) {
    return 'No pudimos conectar con el servidor. Revisa tu conexión e inténtalo de nuevo.'
  }
  // US-11: la versión de los términos que mostró esta pestaña ya no recibe
  // aceptaciones (se publicó otra mientras estaba abierta). Recargar trae la nueva.
  if (esVersionTerminosNoVigente(e)) {
    return 'Los términos se actualizaron. Recarga la página para ver la versión vigente.'
  }
  // El profesional cambió su horario con esta página abierta.
  if (e.status === 409) {
    return 'Esa hora ya no está disponible. Elige otra, por favor.'
  }
  // 400 = datos rechazados (p. ej. el RUT no pasa el dígito verificador).
  if (e.status === 400) {
    return 'Revisa los datos ingresados: el servidor los rechazó.'
  }
  return 'No pudimos enviar tu solicitud. Inténtalo de nuevo en un momento.'
}

/**
 * Lógica del flujo público "Solicita una nueva cita".
 *
 * Al confirmar envía la solicitud a la organización del enlace. El paciente
 * **pide** una hora: elige el día y la hora que le acomodan, y eso viaja como
 * preferencia. La hora real la fija el profesional al aceptar, así que un envío
 * correcto significa "solicitud recibida", no "cita agendada".
 *
 * @param tenantSlug organización del enlace público (viene de la URL).
 */
export function useAgendarCita(tenantSlug: () => string) {
  const form = reactive<FlujoCitaForm>({ ...FORM_VACIO })
  const errors = ref<FlujoCitaErrors>({})
  const pasoActual = ref<FlujoCitaPaso>(PASOS[0]!.id)
  const pasoIndex = ref(0)
  const isSubmitting = ref(false)
  const finalizado = ref(false)
  const submitError = ref<string | null>(null)

  /** Horas que se ofrecen por día; null mientras no se conocen. */
  const horasPorDia = ref<ReadonlyMap<string, readonly string[]> | null>(null)
  const cargandoHorario = ref(false)

  /**
   * Lee el horario de los meses que muestra el calendario. Si falla, el paciente
   * no se queda sin pedir hora: se ofrecen los bloques de siempre
   * (`horasDe`) y el backend valida al enviar.
   */
  async function cargarHorario(): Promise<void> {
    const hoy = fechaEnClinicaISO(new Date())
    const ultimo = sumarMeses(mesDe(hoy), MESES_HACIA_ADELANTE)
    const hasta = aFechaISO(ultimo.anio, ultimo.mes, diasDelMes(ultimo.anio, ultimo.mes))
    if (!hasta) return
    cargandoHorario.value = true
    try {
      const dias = await getHorasPublicas(tenantSlug(), hoy, hasta)
      horasPorDia.value = new Map(dias.map((d) => [d.fecha, d.horas]))
    } catch {
      horasPorDia.value = null
    } finally {
      cargandoHorario.value = false
    }
  }

  /** Horas que se ofrecen el día `fecha` (vacío = no se atiende). */
  function horasDe(fecha: string): readonly string[] {
    return horasPorDia.value?.get(fecha) ?? BLOQUES_HORARIOS
  }

  function reset(): void {
    Object.assign(form, FORM_VACIO)
    errors.value = {}
    pasoIndex.value = 0
    pasoActual.value = PASOS[0]!.id
    isSubmitting.value = false
    finalizado.value = false
    submitError.value = null
  }

  /** Valida la sección actual; si está OK, avanza a la siguiente. */
  function continuar(): boolean {
    const e = validarPaso(form, pasoActual.value)
    errors.value = e
    if (Object.keys(e).length > 0) return false

    if (pasoIndex.value < PASOS.length - 1) {
      pasoIndex.value += 1
      pasoActual.value = PASOS[pasoIndex.value]!.id
      errors.value = {}
      submitError.value = null
    }
    return true
  }

  function retroceder(): void {
    if (pasoIndex.value > 0) {
      pasoIndex.value -= 1
      pasoActual.value = PASOS[pasoIndex.value]!.id
      errors.value = {}
    }
  }

  /**
   * Salta a la sección indicada (usado por los íconos del stepper).
   *
   * Hacia atrás (o a la misma) navega libre. Hacia adelante solo si la sección
   * actual está válida: si no, se queda y muestra sus errores, como al pulsar
   * Continuar.
   */
  function irA(paso: FlujoCitaPaso): void {
    const destino = PASOS.findIndex((p) => p.id === paso)
    if (destino < 0 || destino === pasoIndex.value) return

    if (destino > pasoIndex.value) {
      const e = validarPaso(form, pasoActual.value)
      errors.value = e
      if (Object.keys(e).length > 0) return
    }

    pasoIndex.value = destino
    pasoActual.value = paso
    errors.value = {}
  }

  /** Envía la solicitud y, si el servidor la acepta, pasa a la pantalla final. */
  async function confirmar(): Promise<void> {
    submitError.value = null
    const e = validarPaso(form, pasoActual.value)
    errors.value = e
    if (Object.keys(e).length > 0) return

    isSubmitting.value = true
    try {
      await enviarSolicitud(tenantSlug(), toSolicitudRequest(form))
      finalizado.value = true
    } catch (err) {
      submitError.value = mensajeDeError(err)
      if (err instanceof HttpError && err.status === 409) {
        // Vuelve al paso Horario con las horas de ahora.
        form.hora = ''
        pasoIndex.value = PASOS.findIndex((p) => p.id === 'horario')
        pasoActual.value = 'horario'
        await cargarHorario()
      }
    } finally {
      isSubmitting.value = false
    }
  }

  return {
    form,
    errors,
    pasoActual,
    pasoIndex,
    isSubmitting,
    finalizado,
    submitError,
    cargandoHorario,
    cargarHorario,
    horasDe,
    reset,
    continuar,
    retroceder,
    irA,
    confirmar,
  }
}
