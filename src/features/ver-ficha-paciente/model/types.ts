// Tipos del feature `ver-ficha-paciente` (US-08, Fase 6): la ficha reducida del
// paciente. Sin notas y sin lista de pacientes: se entra desde el voucher de una
// cita ("Ver paciente"). Nombres en español, como el contrato del backend.
import type { AppointmentStatus } from '@/entities/appointment'

/**
 * Los dos contadores de los últimos 12 meses (365 días). Son conteos, sin
 * porcentajes, sin "tarde" y sin etiqueta: la ficha no califica al paciente.
 */
export interface ContadoresPaciente {
  /** Instante ISO desde el que se cuenta (ahora − 365 días, lo calcula el backend). */
  desde: string
  /** Reagendamientos que pidió el paciente (`pedidoPor = paciente`), desde el 2026-10-20. */
  cambiosPedidosPorPaciente: number
  /** Citas que hoy están en `ghosting` ("Sin respuesta"): no confirmó ni llegó. */
  noConfirmoNiLlego: number
}

/** Respuesta de `GET /pacientes/:id` (`FichaPacienteDto`). */
export interface FichaPaciente {
  id: string
  nombre: string
  /** Formateado por el backend ('12.345.678-5'), o null. */
  rut: string | null
  telefono: string
  correo: string | null
  contadores: ContadoresPaciente
}

/** Elemento de `GET /pacientes/:id/citas` (`CitaDePacienteDto`). */
export interface CitaDePacienteDto {
  id: string
  /** Instante ISO (UTC). */
  inicio: string
  /** 'YYYY-MM-DD' en la zona de la clínica (ADR-07). */
  fecha: string
  /** 'HH:mm' en la zona de la clínica. */
  hora: string
  duracionMin: number
  tipoConsulta: string
  estado: AppointmentStatus
}

/** Respuesta de `GET /pacientes/:id/citas?pagina=N` (`CitasDePacienteDto`). */
export interface CitasDePacienteDto {
  citas: CitaDePacienteDto[]
  pagina: number
  /** 20 en el backend. */
  porPagina: number
  total: number
}
