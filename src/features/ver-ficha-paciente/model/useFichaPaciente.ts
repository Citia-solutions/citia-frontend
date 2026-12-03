import { computed, ref } from 'vue'
import { HttpError } from '@/shared/api/httpClient'
import { getCitasDePaciente, getFichaPaciente } from '../api/fichaPacienteApi'
import type { CitaDePacienteDto, FichaPaciente } from './types'

const SIN_CONEXION = 'No pudimos conectar con el servidor. Revisa tu conexión.'
const SESION_EXPIRADA = 'Tu sesión expiró. Vuelve a iniciar sesión.'

/** Página del historial que pide el backend (`porPagina`); se usa hasta que llega la primera. */
const POR_PAGINA = 20

/**
 * 404 (no existe o es de otra organización, sin distinguir) o 400 (el id de la
 * URL no es un UUID): para quien mira, los dos son "Paciente no encontrado".
 */
function esNoEncontrado(e: unknown): boolean {
  return e instanceof HttpError && (e.status === 404 || e.status === 400)
}

function mensajeDeCarga(e: unknown, queFallo: string): string {
  if (!(e instanceof HttpError)) return SIN_CONEXION
  if (e.status === 401) return SESION_EXPIRADA
  return `No pudimos cargar ${queFallo}.`
}

/**
 * Caso de uso "ver la ficha del paciente" (US-08): la ficha (contacto y
 * contadores, `GET /pacientes/:id`) y el historial paginado de sus citas
 * (`GET /pacientes/:id/citas?pagina`). Se piden en paralelo y fallan por
 * separado: si el historial no llega, el contacto sigue a la vista.
 *
 * Gana el último pedido de cada uno (cambiar de página rápido, o recargar tras
 * un cambio desde el voucher). `recargar()` vuelve a pedir la ficha y la página
 * que se está mirando: lo llama la página cuando el voucher avisa `changed`.
 */
export function useFichaPaciente() {
  let pacienteId = ''

  const ficha = ref<FichaPaciente | null>(null)
  const cargandoFicha = ref(false)
  const errorFicha = ref<string | null>(null)
  /** 404 / 400 en la ficha o en el historial: no hay paciente que mostrar. */
  const noEncontrado = ref(false)

  const citas = ref<CitaDePacienteDto[]>([])
  const pagina = ref(1)
  const porPagina = ref(POR_PAGINA)
  const total = ref(0)
  const cargandoCitas = ref(false)
  const citasCargadas = ref(false)
  const errorCitas = ref<string | null>(null)

  const totalPaginas = computed(() => Math.max(1, Math.ceil(total.value / porPagina.value)))

  let pedidoFicha = 0
  let pedidoCitas = 0

  async function cargarFicha(): Promise<void> {
    const pedido = ++pedidoFicha
    const id = pacienteId
    cargandoFicha.value = true
    errorFicha.value = null
    try {
      const nueva = await getFichaPaciente(id)
      if (pedido !== pedidoFicha) return
      ficha.value = nueva
    } catch (e) {
      if (pedido !== pedidoFicha) return
      if (esNoEncontrado(e)) noEncontrado.value = true
      else errorFicha.value = mensajeDeCarga(e, 'los datos del paciente')
    } finally {
      if (pedido === pedidoFicha) cargandoFicha.value = false
    }
  }

  async function cargarCitas(numero: number): Promise<void> {
    const pedido = ++pedidoCitas
    const id = pacienteId
    cargandoCitas.value = true
    errorCitas.value = null
    try {
      const respuesta = await getCitasDePaciente(id, numero)
      if (pedido !== pedidoCitas) return
      citas.value = respuesta.citas
      pagina.value = respuesta.pagina
      porPagina.value = respuesta.porPagina > 0 ? respuesta.porPagina : POR_PAGINA
      total.value = respuesta.total
      citasCargadas.value = true
      // La página quedó fuera de rango (p. ej. se borró la última cita de la
      // última página): se pide la última que existe.
      if (respuesta.citas.length === 0 && respuesta.total > 0 && numero > 1) {
        const ultima = Math.ceil(respuesta.total / porPagina.value)
        if (ultima < numero) void cargarCitas(ultima)
      }
    } catch (e) {
      if (pedido !== pedidoCitas) return
      if (esNoEncontrado(e)) noEncontrado.value = true
      else errorCitas.value = mensajeDeCarga(e, 'el historial de citas')
    } finally {
      if (pedido === pedidoCitas) cargandoCitas.value = false
    }
  }

  /** Abre la ficha de otro paciente (o la primera vez): limpia y pide todo. */
  function abrir(id: string): void {
    pacienteId = id
    ficha.value = null
    noEncontrado.value = false
    errorFicha.value = null
    citas.value = []
    pagina.value = 1
    total.value = 0
    citasCargadas.value = false
    errorCitas.value = null
    void cargarFicha()
    void cargarCitas(1)
  }

  function irAPagina(numero: number): void {
    if (numero < 1 || numero > totalPaginas.value || cargandoCitas.value) return
    void cargarCitas(numero)
  }

  /** La cita cambió desde el voucher: contadores e historial pueden haber cambiado. */
  function recargar(): void {
    if (!pacienteId || noEncontrado.value) return
    void cargarFicha()
    void cargarCitas(pagina.value)
  }

  return {
    ficha,
    cargandoFicha,
    errorFicha,
    noEncontrado,
    citas,
    pagina,
    porPagina,
    total,
    totalPaginas,
    cargandoCitas,
    citasCargadas,
    errorCitas,
    abrir,
    cargarFicha,
    irAPagina,
    recargar,
  }
}
