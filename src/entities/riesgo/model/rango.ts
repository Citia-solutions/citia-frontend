import { aInicioISO, fechaEnClinicaISO, sumarDias } from '@/shared/lib/fecha'

/** Un rango de días calendario de la clínica, en las dos formas que piden las rutas. */
export interface RangoRiesgo {
  /** Primer día 'YYYY-MM-DD' (hoy). Para `GET /citas?desde&hasta`. */
  primerDia: string
  /** Último día 'YYYY-MM-DD', inclusivo. */
  ultimoDia: string
  /** Medianoche del primer día en la zona de la clínica (ISO). Para `GET /riesgo/citas`. */
  desde: string
  /** Medianoche del día siguiente al último (ISO, exclusivo). */
  hasta: string
}

/**
 * `dias` días calendario desde hoy (hoy incluido), en la zona de la clínica:
 * 2 = hoy y mañana; 7 = la semana. Se recalcula en cada carga (cruzar la
 * medianoche con la pestaña abierta). Lo ya empezado no viene: el backend solo
 * evalúa citas futuras.
 */
export function rangoDesdeHoy(dias: number, ahora: Date = new Date()): RangoRiesgo {
  const primerDia = fechaEnClinicaISO(ahora)
  const ultimoDia = sumarDias(primerDia, dias - 1)
  return {
    primerDia,
    ultimoDia,
    desde: aInicioISO(primerDia, '00:00'),
    hasta: aInicioISO(sumarDias(ultimoDia, 1), '00:00'),
  }
}
