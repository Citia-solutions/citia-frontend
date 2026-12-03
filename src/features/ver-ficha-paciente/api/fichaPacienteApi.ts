import { http } from '@/shared/api/httpClient'
import type { CitasDePacienteDto, FichaPaciente } from '../model/types'

// Las rutas van SIN `/api`: ya viene en `VITE_API_URL`. Viven en el módulo
// `cita` del backend (`FichaPacienteController`), no en `paciente`.

/**
 * GET /pacientes/:id — US-08: contacto y los dos contadores de los últimos 12
 * meses. 404 si no existe o es de otra organización (sin distinguir); 400 si
 * el id no es un UUID.
 */
export function getFichaPaciente(pacienteId: string): Promise<FichaPaciente> {
  return http.get<FichaPaciente>(`/pacientes/${encodeURIComponent(pacienteId)}`)
}

/**
 * GET /pacientes/:id/citas?pagina=N — US-08: todas las citas del paciente en la
 * organización (pasadas y futuras, de cualquier estado), de la más nueva a la
 * más antigua, de a 20. Una página fuera de rango trae la lista vacía con el
 * `total`. 404 / 400 como la ficha.
 */
export function getCitasDePaciente(pacienteId: string, pagina: number): Promise<CitasDePacienteDto> {
  const query = new URLSearchParams({ pagina: String(pagina) })
  return http.get<CitasDePacienteDto>(
    `/pacientes/${encodeURIComponent(pacienteId)}/citas?${query.toString()}`,
  )
}
