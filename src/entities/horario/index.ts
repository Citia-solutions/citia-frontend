// API pública del slice `horario`: el horario de atención del profesional.
// Desde fuera SIEMPRE se importa desde aquí.
export type { DiaHabitual, HorarioDia, OrigenHorario, Tramo } from './model/types'
export { getHorarioDias } from './api/horarioApi'
export { describirTramos, nombreDia, resumirSemana } from './model/presentacion'
export { useHorarioDelDia, type OpcionHora } from './model/useHorarioDelDia'
export { default as AvisoFueraDeHorario } from './ui/AvisoFueraDeHorario.vue'
