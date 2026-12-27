// Textos de una alerta. Dentro de la app sí va el nombre del paciente (fuera de
// ella, nunca: ADR-19 §4). El riesgo alto habla de la cita, no de la persona, y
// va sin nombre (ADR-19 §7).
import { fechaEnClinicaISO, formatearFecha, horaEnClinica, partesDeFecha } from '@/shared/lib/fecha'
import type { Alerta, TipoAlerta } from './types'

/**
 * 'martes 29 a las 15:00', en la zona de la clínica; con el mes si no es el
 * actual: 'martes 5 de enero a las 15:00'. null sin fecha o con una ilegible.
 */
function momentoCita(iso: string | null, ahora: Date): string | null {
  if (!iso) return null
  const inicio = new Date(iso)
  if (Number.isNaN(inicio.getTime())) return null

  const [anio, mes, dia] = partesDeFecha(fechaEnClinicaISO(inicio))
  const [anioActual, mesActual] = partesDeFecha(fechaEnClinicaISO(ahora))
  const esEsteMes = anio === anioActual && mes === mesActual
  const nombreMes = esEsteMes ? '' : ` de ${formatearFecha(inicio, { month: 'long' })}`
  return `${formatearFecha(inicio, { weekday: 'long' })} ${dia}${nombreMes} a las ${horaEnClinica(inicio)}`
}

/** 'Camila Soto canceló su cita del martes 29 a las 15:00'. */
export function textoDeAlerta(alerta: Alerta, ahora: Date = new Date()): string {
  const nombre = alerta.pacienteNombre?.trim()
  const quien = nombre || 'Un paciente'
  const momento = momentoCita(alerta.inicioCita, ahora)
  const suCita = momento ? `su cita del ${momento}` : 'su cita'

  switch (alerta.tipo as TipoAlerta) {
    case 'cita_confirmada':
      return `${quien} confirmó ${suCita}`
    case 'cita_cancelada':
      return `${quien} canceló ${suCita}`
    case 'otra_hora_solicitada':
      return `${quien} pidió otra hora para ${suCita}`
    case 'solicitud_recibida':
      return `Nueva solicitud de ${nombre || 'un paciente'}`
    case 'cita_riesgo_alto':
      return momento ? `La cita del ${momento} está en riesgo alto` : 'Una cita está en riesgo alto'
    default:
      return 'Hay una novedad en tu agenda'
  }
}
