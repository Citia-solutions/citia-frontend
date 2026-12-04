// API pública del feature `riesgo-ausencia` (US-07.02, Fase 6): la pestaña
// "Riesgo de ausencia" del Resumen — citas por delante de hoy y mañana (o 7
// días) con nivel, motivos, sugerencia y "Ver cita". Solo informa. La página la
// compone con el voucher (`gestionar-cita`) y le pide `recargar()` tras un cambio.
export { default as RiesgoAusencia } from './ui/RiesgoAusencia.vue'
export { DIAS_RANGO, ETIQUETA_RANGO, type RangoVista, type FilaRiesgo } from './model/useRiesgoAusencia'
