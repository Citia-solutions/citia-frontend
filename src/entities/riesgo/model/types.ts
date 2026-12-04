// Tipos de la entidad `riesgo` (US-07.02, Fase 6): el riesgo de ausencia de una
// CITA, nunca de la persona. Se califica la hora con señales de esa cita
// (ADR-14, enmienda del 2026-12-02): vocabulario "citas en riesgo", jamás
// "paciente con riesgo". Los valores son los códigos del contrato, tal cual.

/** Nivel de riesgo de una cita futura `pendiente` o `confirmada`. */
export type NivelRiesgo = 'bajo' | 'medio' | 'alto'

/** Por qué una cita tiene el nivel que tiene (códigos; el texto lo pone el front). */
export type MotivoRiesgo =
  | 'reserva_lejana'
  | 'reagendada_por_paciente'
  | 'recordatorio_no_entregado'
  | 'enlace_sin_abrir'
  | 'sin_confirmar'
  | 'confirmada'

/** Qué podría hacer el profesional. Solo un texto: nada se hace solo (P5). */
export type SugerenciaRiesgo = 'llamar_o_sobrecupo' | 'contactar_por_otro_medio' | 'pedir_confirmacion'

/** Una cita evaluada (`RiesgoCitaDto`). Sin datos del paciente: se cruza por `citaId`. */
export interface RiesgoCita {
  citaId: string
  /** Instante ISO de inicio. */
  inicio: string
  nivel: NivelRiesgo
  /** En el orden de las reglas del backend. */
  motivos: MotivoRiesgo[]
  sugerencia: SugerenciaRiesgo | null
}

/** Respuesta de `GET /riesgo/citas?desde&hasta` (`RiesgoCitasDto`). */
export interface RiesgoCitas {
  /**
   * false con `RIESGO_CITA_ACTIVO=false` en el backend: `citas` viene vacía y la
   * interfaz no muestra nada de riesgo.
   */
  activo: boolean
  /** El "ahora" del cálculo (ISO). */
  evaluadoEn: string
  /** Orden del backend: alto, medio, bajo y, dentro de cada nivel, por inicio. */
  citas: RiesgoCita[]
}
