// API pública del feature `agenda` (cierre de Fase 1 de US-02): vista semanal
// y lista por rango de la agenda del profesional.
export { default as AgendaProfesional } from './ui/AgendaProfesional.vue'
export { useCitaEnlazada } from './model/useCitaEnlazada'
export {
  inicioDeSemana,
  diasDeSemana,
  validarRango,
  aplicarFiltro,
  FILTRO_POR_DEFECTO,
  agruparPorFecha,
  distribuirEnCarriles,
  type FiltroEstado,
  type BloqueAgenda,
} from './model/agenda'
