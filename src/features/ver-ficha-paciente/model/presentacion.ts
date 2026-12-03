// Presentación de la ficha del paciente (US-08). Textos sin porcentajes, sin
// "tarde" y sin etiquetas: nunca "paciente con riesgo" ni "confiable" (P8).
import { fechaCalendario, formatearFecha } from '@/shared/lib/fecha'
import type { AgendaAppointment } from '@/entities/appointment'
import type { CitaDePacienteDto } from './types'

/**
 * Día desde el que existe `pedidoPor` en la bitácora (release de US-07.01, P9):
 * antes de esa fecha el primer contador no ve nada. Espejo a mano del plan del
 * backend.
 */
export const INICIO_REGISTRO_PEDIDO_POR = '2026-10-20'

/** '20 de octubre de 2026'. */
function fechaConAnio(fecha: Date): string {
  return formatearFecha(fecha, { day: 'numeric', month: 'long', year: 'numeric' })
}

/** "Se registra desde el 20 de octubre de 2026" (aclaración del primer contador). */
export const ACLARACION_CAMBIOS_PEDIDOS = `Se registra desde el ${fechaConAnio(
  fechaCalendario(INICIO_REGISTRO_PEDIDO_POR),
)}`

/** "Desde el 2 de diciembre de 2025" a partir de `contadores.desde` (instante ISO). */
export function textoDesde(desdeISO: string): string {
  return `Desde el ${fechaConAnio(new Date(desdeISO))}`
}

/** "mar, 14 oct 2026" para una fila del historial (día calendario de la clínica). */
export function fechaDeFila(fechaISO: string): string {
  return formatearFecha(fechaCalendario(fechaISO), {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

/** "1 cita" / "45 citas". */
export function textoTotalCitas(total: number): string {
  return `${total} ${total === 1 ? 'cita' : 'citas'}`
}

/**
 * Fila del historial → la forma que abre el voucher. El historial no trae el
 * nombre (es el de la ficha): se pasa aparte.
 */
export function aCitaDelHistorial(dto: CitaDePacienteDto, nombrePaciente: string): AgendaAppointment {
  return {
    id: dto.id,
    time: dto.hora,
    startsAt: dto.inicio,
    date: dto.fecha,
    patientName: nombrePaciente,
    type: dto.tipoConsulta,
    durationMin: dto.duracionMin,
    status: dto.estado,
  }
}
