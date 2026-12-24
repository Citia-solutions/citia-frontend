import { computed, reactive, ref } from 'vue'
import { HttpError } from '@/shared/api/httpClient'
import { mensajesDeValidacion } from '@/shared/api/erroresValidacion'
import { esVersionTerminosNoVigente } from '@/shared/config/terminosPaciente'
import { fechaEnClinicaISO } from '@/shared/lib/fecha'
import { useHorarioDelDia } from '@/entities/horario'
import { crearCita } from '../api/crearCitaApi'
import { erroresDelServidor, validateNuevaCita } from './crearCitaSchema'
import { toCrearCitaRequest } from './toCrearCitaRequest'
import type { CitaCreada, NuevaCitaErrors, NuevaCitaForm } from './types'

const FORM_VACIO: NuevaCitaForm = {
  rut: '',
  pacienteNombre: '',
  correo: '',
  telefono: '',
  fecha: '',
  hora: '',
  duracionMin: 30,
  motivo: '',
  consentimiento: false,
}

/** Traduce el fallo del servidor a algo que el profesional pueda accionar. */
function mensajeDeError(e: unknown): string {
  if (!(e instanceof HttpError)) {
    return 'No se pudo conectar con el servidor. Revisa tu conexión.'
  }

  switch (e.status) {
    case 400:
      // Datos rechazados: RUT con dígito verificador malo, campos faltantes,
      // o un paciente que no pertenece a esta organización.
      return 'Revisa los datos ingresados: el servidor los rechazó.'
    case 401:
      return 'Tu sesión expiró. Vuelve a iniciar sesión.'
    case 409:
      // El backend responde 409 ante una transición de estado ilegal.
      return 'La cita ya no está en un estado que permita esta acción.'
    default:
      return 'No se pudo guardar la cita. Inténtalo de nuevo.'
  }
}

/**
 * Lógica del caso de uso "crear cita": estado del formulario, validación,
 * llamada a POST /citas y manejo de errores.
 *
 * onSuccess solo se llama cuando el servidor respondió OK, por lo que el modal
 * puede cerrarse con seguridad recién ahí. Recibe la cita tal como quedó
 * guardada —con su id y el paciente resuelto—, no lo que se tecleó.
 *
 * @param onSuccess callback tras guardar la cita en el servidor.
 */
export function useCrearCita(onSuccess: (cita: CitaCreada) => void) {
  const form = reactive<NuevaCitaForm>({ ...FORM_VACIO })

  const errors = ref<NuevaCitaErrors>({})
  const submitError = ref<string | null>(null)
  const isSubmitting = ref(false)

  /** Hoy en la zona de la clínica: `min` del selector de fecha. Se renueva al abrir. */
  const hoyISO = ref(fechaEnClinicaISO(new Date()))

  const horario = useHorarioDelDia(() => form.fecha)
  /** Horas del selector; las de fuera del horario de atención van marcadas. */
  const opcionesHora = computed(() => horario.opciones(form.duracionMin, [form.hora]))
  const avisoHorario = computed(() => horario.avisoFuera(form.hora, form.duracionMin))

  /** Limpia el formulario (se llama al abrir el modal). */
  function reset(): void {
    Object.assign(form, FORM_VACIO)
    errors.value = {}
    submitError.value = null
    hoyISO.value = fechaEnClinicaISO(new Date())
  }

  async function submit(): Promise<void> {
    submitError.value = null
    errors.value = validateNuevaCita(form)
    if (Object.keys(errors.value).length > 0) return

    isSubmitting.value = true
    try {
      const cita = await crearCita(toCrearCitaRequest(form))
      onSuccess(cita)
    } catch (e) {
      // US-11: la versión de los términos que nombra este modal ya no recibe
      // aceptaciones (se publicó otra con el panel abierto). Recargar la trae.
      if (esVersionTerminosNoVigente(e)) {
        submitError.value = 'Los términos se actualizaron. Recarga la página.'
        return
      }
      // Un 400 que nombra campos (p. ej. `paciente.correo must be an email`)
      // se muestra en el campo culpable, no solo como error general.
      const porCampo = erroresDelServidor(mensajesDeValidacion(e))
      if (Object.keys(porCampo).length > 0) {
        errors.value = porCampo
        submitError.value = 'Revisa los campos marcados: el servidor los rechazó.'
      } else {
        submitError.value = mensajeDeError(e)
      }
    } finally {
      isSubmitting.value = false
    }
  }

  return {
    form,
    errors,
    submitError,
    isSubmitting,
    hoyISO,
    opcionesHora,
    avisoHorario,
    reset,
    submit,
  }
}
