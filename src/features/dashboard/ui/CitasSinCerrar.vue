<script setup lang="ts">
// "Citas pasadas sin cerrar" del Resumen (US-08, Fase 6): citas que ya
// empezaron y siguen pendientes o confirmadas, de la más reciente a la más
// antigua. Sirve para marcar Asistió / No asistió antes de que el registro
// quede incompleto. Cada fila emite `select` y la página abre el voucher, donde
// están las acciones de siempre; este widget no sabe que el voucher existe.
//
// Es un aviso: solo aparece si hay alguna (o si falló la carga). Lee del store
// `useCitasSinCerrar`; quién y cuándo se recarga lo decide la página. Muestra
// las primeras y "Ver todas" despliega el resto.
import { computed, ref } from 'vue'
import BaseCard from '@/shared/ui/BaseCard.vue'
import BaseAvatar from '@/shared/ui/BaseAvatar.vue'
import { fechaCalendario, formatearFecha } from '@/shared/lib/fecha'
import {
  AppointmentStatusBadge,
  MAX_UNCLOSED_APPOINTMENTS,
  type AgendaAppointment,
} from '@/entities/appointment'
import { useCitasSinCerrar } from '../model/useCitasSinCerrar'

const emit = defineEmits<{
  /** El profesional abrió una cita de la lista. */
  select: [appointment: AgendaAppointment]
}>()

const store = useCitasSinCerrar()

/** Filas a la vista antes de "Ver todas". */
const VISIBLES = 5

const expandida = ref(false)

const total = computed(() => store.appointments.length)
const filas = computed(() =>
  expandida.value ? store.appointments : store.appointments.slice(0, VISIBLES),
)

/** Se muestra si hay alguna, o si la carga falló sin datos que mostrar. */
const visible = computed(() => total.value > 0 || (store.error !== null && !store.loaded))

const subtitulo = computed(() => {
  const n = total.value
  const base =
    n === 1
      ? '1 cita ya empezó y no tiene registrado si el paciente vino.'
      : `${n} citas ya empezaron y no tienen registrado si el paciente vino.`
  return n >= MAX_UNCLOSED_APPOINTMENTS
    ? `${base} Mostramos las ${MAX_UNCLOSED_APPOINTMENTS} más recientes.`
    : base
})

/** "mar, 14 oct" (día calendario de la clínica). */
function fechaCorta(fechaISO: string): string {
  return formatearFecha(fechaCalendario(fechaISO), { weekday: 'short', day: 'numeric', month: 'short' })
}

function rowLabel(appt: AgendaAppointment): string {
  return `Ver cita de ${appt.patientName} del ${fechaCorta(appt.date)} a las ${appt.time}`
}
</script>

<template>
  <BaseCard v-if="visible" class="sin-cerrar">
    <template #header>
      <div class="sin-cerrar__head">
        <h2 class="sin-cerrar__title">
          Citas pasadas sin cerrar
          <span v-if="total > 0" class="sin-cerrar__count">{{ total }}</span>
        </h2>
        <p v-if="total > 0" class="sin-cerrar__subtitle">
          {{ subtitulo }} Ábrelas para marcar Asistió o No asistió.
        </p>
      </div>
    </template>

    <!-- Error sin datos que mostrar. -->
    <div v-if="total === 0" class="sin-cerrar__state" role="alert">
      <p class="sin-cerrar__state-text">{{ store.error }}</p>
      <button type="button" class="sin-cerrar__state-action" :disabled="store.loading" @click="store.reload()">
        Reintentar
      </button>
    </div>

    <template v-else>
      <!-- Error con datos previos: se conservan y el error va como aviso. -->
      <div v-if="store.error" class="sin-cerrar__warning" role="alert">
        <span>{{ store.error }} Mostramos la última versión cargada.</span>
        <button type="button" class="sin-cerrar__warning-action" :disabled="store.loading" @click="store.reload()">
          Reintentar
        </button>
      </div>

      <ul id="citas-sin-cerrar-lista" class="sin-cerrar__list">
        <li v-for="appt in filas" :key="appt.id">
          <button type="button" class="sin-cerrar__row" :aria-label="rowLabel(appt)" @click="emit('select', appt)">
            <span class="sin-cerrar__when">
              <span class="sin-cerrar__date">{{ fechaCorta(appt.date) }}</span>
              <span class="sin-cerrar__time">{{ appt.time }}</span>
            </span>
            <BaseAvatar :name="appt.patientName" :size="36" />
            <span class="sin-cerrar__info">
              <span class="sin-cerrar__name">{{ appt.patientName }}</span>
              <span class="sin-cerrar__meta">{{ appt.type }} · {{ appt.durationMin }} min</span>
            </span>
            <span class="sin-cerrar__actions">
              <AppointmentStatusBadge :status="appt.status" />
              <span class="sin-cerrar__row-action" aria-hidden="true">Ver cita</span>
            </span>
          </button>
        </li>
      </ul>

      <button
        v-if="total > VISIBLES"
        type="button"
        class="sin-cerrar__toggle"
        :aria-expanded="expandida"
        aria-controls="citas-sin-cerrar-lista"
        @click="expandida = !expandida"
      >
        {{ expandida ? 'Ver menos' : `Ver todas (${total})` }}
      </button>
    </template>
  </BaseCard>
</template>

<style scoped>
.sin-cerrar {
  border-left: 3px solid var(--color-warning);
}
.sin-cerrar__title {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  margin: 0;
  font-size: 1.05rem;
  font-weight: 700;
  color: var(--color-text);
}
.sin-cerrar__count {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 1.5rem;
  padding: 0.1rem 0.45rem;
  border-radius: var(--radius-full);
  background: var(--color-warning-soft);
  color: var(--color-warning);
  font-size: 0.78rem;
  font-weight: 700;
}
.sin-cerrar__subtitle {
  margin: 0.2rem 0 0;
  font-size: 0.82rem;
  color: var(--color-text-muted);
}
.sin-cerrar__list {
  list-style: none;
  margin: 0;
  padding: 0;
}
.sin-cerrar__list > li {
  border-bottom: 1px solid var(--color-border);
}
.sin-cerrar__list > li:last-child {
  border-bottom: none;
}
.sin-cerrar__row {
  display: flex;
  align-items: center;
  gap: 0.85rem;
  width: 100%;
  padding: 0.7rem 0.5rem;
  margin: 0;
  border: none;
  border-radius: var(--radius-sm);
  background: transparent;
  font: inherit;
  text-align: left;
  cursor: pointer;
  transition: background 0.15s;
}
.sin-cerrar__row:hover {
  background: var(--color-surface-muted);
}
.sin-cerrar__row:focus-visible {
  outline: 2px solid var(--color-primary);
  outline-offset: -2px;
}
.sin-cerrar__when {
  display: flex;
  flex-direction: column;
  width: 5.5rem;
  flex-shrink: 0;
}
.sin-cerrar__date {
  font-size: 0.8rem;
  color: var(--color-text-muted);
}
.sin-cerrar__time {
  font-size: 0.9rem;
  font-weight: 700;
  color: var(--color-text);
}
.sin-cerrar__info {
  display: flex;
  flex-direction: column;
  gap: 0.1rem;
  min-width: 0;
  flex: 1;
}
.sin-cerrar__name {
  font-weight: 600;
  font-size: 0.92rem;
  color: var(--color-text);
}
.sin-cerrar__meta {
  font-size: 0.8rem;
  color: var(--color-text-muted);
}
.sin-cerrar__actions {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  flex-shrink: 0;
}
.sin-cerrar__row-action {
  color: var(--color-primary);
  font-size: 0.82rem;
  font-weight: 600;
  white-space: nowrap;
}
.sin-cerrar__row:hover .sin-cerrar__row-action {
  text-decoration: underline;
}
.sin-cerrar__toggle {
  display: block;
  margin: 0.6rem auto 0;
  padding: 0.2rem 0.4rem;
  border: none;
  border-radius: var(--radius-sm);
  background: transparent;
  color: var(--color-text-muted);
  font: inherit;
  font-size: 0.8rem;
  font-weight: 600;
  cursor: pointer;
}
.sin-cerrar__toggle:hover {
  color: var(--color-text);
  text-decoration: underline;
}
.sin-cerrar__toggle:focus-visible {
  outline: 2px solid var(--color-primary);
  outline-offset: 1px;
}
.sin-cerrar__state {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.75rem;
  padding: 1rem;
  text-align: center;
}
.sin-cerrar__state-text {
  margin: 0;
  font-size: 0.92rem;
  color: var(--color-text-muted);
}
.sin-cerrar__state-action {
  border: 1px solid var(--color-border);
  background: var(--color-surface);
  color: var(--color-text);
  font-size: 0.85rem;
  font-weight: 600;
  padding: 0.5rem 0.9rem;
  border-radius: var(--radius-sm);
  cursor: pointer;
}
.sin-cerrar__state-action:hover {
  background: var(--color-surface-muted);
}
.sin-cerrar__warning {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
  margin-bottom: 0.75rem;
  padding: 0.6rem 0.8rem;
  font-size: 0.85rem;
  color: var(--color-danger);
  background: var(--color-danger-soft);
  border-radius: var(--radius-md);
}
.sin-cerrar__warning-action {
  flex-shrink: 0;
  border: none;
  background: transparent;
  color: var(--color-danger);
  font-size: 0.82rem;
  font-weight: 700;
  cursor: pointer;
  padding: 0;
}
.sin-cerrar__warning-action:disabled,
.sin-cerrar__state-action:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}
@media (max-width: 560px) {
  .sin-cerrar__row {
    gap: 0.6rem;
    padding: 0.7rem 0.25rem;
  }
  .sin-cerrar__actions {
    flex-direction: column;
    align-items: flex-end;
    gap: 0.35rem;
  }
}
</style>
