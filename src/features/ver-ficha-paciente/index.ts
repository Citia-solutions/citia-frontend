// API pública del feature `ver-ficha-paciente` (US-08, Fase 6): la ficha
// reducida del paciente — contacto, dos contadores de los últimos 12 meses y el
// historial paginado de sus citas. Sin notas y sin lista de pacientes: se entra
// desde el voucher ("Ver paciente"). La página `/pacientes/:id` la compone con
// el voucher (`gestionar-cita`) para abrir las citas del historial.
export { default as FichaPaciente } from './ui/FichaPaciente.vue'
export { getFichaPaciente, getCitasDePaciente } from './api/fichaPacienteApi'
export type {
  FichaPaciente as FichaPacienteDto,
  ContadoresPaciente,
  CitaDePacienteDto,
  CitasDePacienteDto,
} from './model/types'
