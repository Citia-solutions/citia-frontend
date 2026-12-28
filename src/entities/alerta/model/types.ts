/** Lo que genera una alerta hoy (US-05, ADR-19 §1). Los valores son los del contrato. */
export type TipoAlerta =
  | 'cita_confirmada'
  | 'cita_cancelada'
  | 'otra_hora_solicitada'
  | 'solicitud_recibida'
  | 'cita_riesgo_alto'

/**
 * Una alerta del profesional: el registro de algo que ocurrió, no un estado. El
 * backend manda el tipo y los datos; el texto lo pone el front (`textoDeAlerta`).
 */
export interface Alerta {
  id: string
  /**
   * Un `TipoAlerta`, u otro valor si el backend agrega un tipo antes que el
   * front: se muestra con un texto genérico.
   */
  tipo: string
  /** Instante ISO en que ocurrió; ordena el historial (la más reciente primero). */
  ocurridaEn: string
  /** Instante ISO en que se leyó, o null. */
  leidaEn: string | null
  citaId: string | null
  solicitudId: string | null
  /** La hora que tenía la cita cuando ocurrió (ISO), o null. */
  inicioCita: string | null
  pacienteNombre: string | null
}

export type EstadoAlertas = 'todas' | 'no_leidas'

export interface PaginaAlertas {
  alertas: Alerta[]
  /** Se manda tal cual para pedir las siguientes; null si no hay más. */
  siguienteCursor: string | null
}

export interface ResumenAlertas {
  noLeidas: number
  /** Cuándo ocurrió la más reciente, leída o no; null sin alertas. */
  ultimaEn: string | null
  /**
   * Cuándo ocurrió la más reciente sin leer de los tipos que suenan (cancelación,
   * otra hora y solicitud nueva). Un backend anterior a la entrega 2 no la manda.
   */
  ultimoAvisoEn?: string | null
}

/** Qué marcar como leído: unas alertas (hasta 100), o todas hasta un instante (inclusive). */
export type MarcarLeidas = { ids: string[] } | { hasta: string }
