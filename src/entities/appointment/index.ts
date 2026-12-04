// API pública del slice `appointment`. Desde fuera SIEMPRE se importa desde aquí,
// nunca apuntando a archivos internos (model/, api/, ui/).
export type {
  Appointment,
  AgendaAppointment,
  AppointmentStatus,
  AppointmentAction,
  AppointmentActor,
  AppointmentDetail,
  AppointmentPatient,
} from './model/types'
export {
  STATUS_LABEL,
  STATUS_BADGE_VARIANT,
  isActiveStatus,
  isTerminalStatus,
  hasStarted,
  isPastAppointment,
  type StatusBadgeVariant,
} from './model/status'
export { useTodayAppointments } from './model/useTodayAppointments'
export { useAgendaAppointments } from './model/useAgendaAppointments'
export {
  getTodayAppointments,
  getAppointmentsInRange,
  getAppointment,
  getUnclosedAppointments,
  solapamientosDe,
  MAX_DIAS_RANGO,
  MAX_UNCLOSED_APPOINTMENTS,
  type CitaDashboardDto,
  type CitaAgendaDto,
  type AvisosCitaDto,
} from './api/appointmentApi'
export { default as AppointmentStatusBadge } from './ui/AppointmentStatusBadge.vue'
export { default as AvisoSolapamiento } from './ui/AvisoSolapamiento.vue'
