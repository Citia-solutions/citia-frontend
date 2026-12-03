// API pública del slice `riesgo` (US-07.02, Fase 6): el riesgo de ausencia de
// cada CITA futura (nunca de la persona). Lo usan el Resumen (card y marcas en
// "Citas de hoy"), el voucher (marca) y la pestaña "Riesgo de ausencia". Nombra
// en español, como el backend.
export type {
  NivelRiesgo,
  MotivoRiesgo,
  SugerenciaRiesgo,
  RiesgoCita,
  RiesgoCitas,
} from './model/types'
export {
  TEXTO_MOTIVO,
  TEXTO_SUGERENCIA,
  ETIQUETA_NIVEL,
  llevaMarca,
  descripcionRiesgo,
  contarPorNivel,
  textoConteo,
  type ConteoRiesgo,
} from './model/presentacion'
export { rangoDesdeHoy, type RangoRiesgo } from './model/rango'
export { useRiesgoProximasCitas } from './model/useRiesgoProximasCitas'
export { getRiesgoCitas, MAX_DIAS_RANGO_RIESGO } from './api/riesgoApi'
export { default as MarcaRiesgo } from './ui/MarcaRiesgo.vue'
