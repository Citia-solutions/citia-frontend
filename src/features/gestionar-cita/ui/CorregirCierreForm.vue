<script setup lang="ts">
// Vista "Corregir cierre" del voucher (US-08, DT-48): cambia el desenlace de
// una cita cerrada (Asistió / No asistió) dentro de los 7 días desde su primer
// cierre. Mismo patrón que `CancelarCitaConfirm`: foco inicial en "Volver", el
// voucher no se cierra mientras se envía y el resultado se le pasa al voucher.
//
// El desenlace que ya tiene la cita aparece deshabilitado ("registro actual") y
// el otro viene marcado: no hay corrección vacía (el backend responde 409). La
// corrección queda como una fila nueva del historial de la cita, con el motivo
// si se escribe.
import { computed, onMounted, ref, useId, watch } from 'vue'
import BaseButton from '@/shared/ui/BaseButton.vue'
import { capitalizar, formatearFechaLarga } from '@/shared/lib/fecha'
import { STATUS_LABEL, type Appointment } from '@/entities/appointment'
import { MOTIVO_MAX } from '../model/mensajeDeError'
import { useCorregirCierre } from '../model/useCorregirCierre'
import type { Desenlace, ResultadoAccion } from '../model/types'

const props = defineProps<{
  appointment: Appointment
  /** "Puedes corregir hasta el …", ya armado por el voucher (o null si no vino). */
  plazo: string | null
}>()

const emit = defineEmits<{
  back: []
  submitting: [value: boolean]
  result: [resultado: ResultadoAccion]
}>()

const { actual, desenlace, motivo, errorValidacion, isSubmitting, submitError, submit } =
  useCorregirCierre(props.appointment.id, props.appointment.status)

// `sync`: la vista se desmonta apenas llega el resultado (igual que cancelar).
watch(isSubmitting, (v) => emit('submitting', v), { flush: 'sync' })

const volverWrap = ref<HTMLElement | null>(null)
onMounted(() => volverWrap.value?.querySelector('button')?.focus())

const OPCIONES: readonly { valor: Desenlace; etiqueta: string }[] = [
  { valor: 'asistio', etiqueta: 'Asistió' },
  { valor: 'no_asistio', etiqueta: 'No asistió' },
]

const id = useId()

const cuando = computed(() => {
  const fecha = capitalizar(formatearFechaLarga(new Date(props.appointment.startsAt)))
  return `${fecha} a las ${props.appointment.time}.`
})

/** Hoy la cita figura como … (la etiqueta que el profesional ve en todas partes). */
const registroActual = computed(() => `Hoy figura como «${STATUS_LABEL[props.appointment.status]}».`)

async function handleSubmit(): Promise<void> {
  const resultado = await submit()
  if (resultado) emit('result', resultado)
}
</script>

<template>
  <form class="accion" novalidate @submit.prevent="handleSubmit">
    <h3 class="accion__title">Corregir el cierre de la cita de {{ appointment.patientName }}</h3>
    <p class="accion__ref">{{ cuando }} {{ registroActual }}</p>
    <p v-if="plazo" class="accion__ref">{{ plazo }}</p>

    <fieldset class="desenlace" :aria-describedby="actual === 'asistio' ? `${id}-ayuda` : undefined">
      <legend class="desenlace__legend">¿Qué pasó en realidad?</legend>
      <div class="desenlace__opciones">
        <label
          v-for="opcion in OPCIONES"
          :key="opcion.valor"
          class="chip"
          :class="{
            'chip--on': desenlace === opcion.valor,
            'chip--disabled': isSubmitting || opcion.valor === actual,
          }"
        >
          <input
            v-model="desenlace"
            type="radio"
            class="chip__input"
            :name="id"
            :value="opcion.valor"
            :disabled="isSubmitting || opcion.valor === actual"
          />
          <span class="chip__dot" aria-hidden="true" />
          <span>
            {{ opcion.etiqueta }}
            <span v-if="opcion.valor === actual" class="chip__nota">(registro actual)</span>
          </span>
        </label>
      </div>
      <p v-if="actual === 'asistio'" :id="`${id}-ayuda`" class="desenlace__ayuda">
        Si eliges «No asistió» y el paciente no había confirmado la cita, queda como
        «{{ STATUS_LABEL.ghosting }}».
      </p>
    </fieldset>

    <div class="accion__field">
      <label class="accion__label" for="corregir-motivo">Motivo</label>
      <textarea
        id="corregir-motivo"
        v-model="motivo"
        class="accion__input accion__input--textarea"
        rows="2"
        :maxlength="MOTIVO_MAX"
        placeholder="Opcional — queda en el historial de la cita"
        :disabled="isSubmitting"
      />
      <span class="accion__counter">{{ motivo.length }}/{{ MOTIVO_MAX }}</span>
    </div>

    <p v-if="errorValidacion" class="accion__validation">{{ errorValidacion }}</p>
    <p v-if="submitError" class="accion__error" role="alert">{{ submitError }}</p>

    <div class="accion__actions">
      <span ref="volverWrap">
        <BaseButton type="button" variant="outline" :block="false" :disabled="isSubmitting" @click="emit('back')">
          Volver
        </BaseButton>
      </span>
      <BaseButton
        type="submit"
        :block="false"
        :loading="isSubmitting"
        :disabled="errorValidacion !== null"
      >
        Guardar corrección
      </BaseButton>
    </div>
  </form>
</template>

<style scoped>
.accion {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}
.accion__title {
  margin: 0;
  font-size: 1.05rem;
  font-weight: 700;
  color: var(--color-text);
}
.accion__ref {
  margin: -0.6rem 0 0;
  font-size: 0.85rem;
  color: var(--color-text-muted);
}
.accion__field {
  display: flex;
  flex-direction: column;
  gap: 0.4rem;
}
.accion__label {
  font-size: 0.85rem;
  font-weight: 600;
  color: var(--color-text);
}
.accion__input {
  padding: 0.7rem 0.85rem;
  font-size: 0.95rem;
  color: var(--color-text);
  background: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  transition: border-color 0.15s, box-shadow 0.15s;
}
.accion__input:focus {
  outline: none;
  border-color: var(--color-primary);
  box-shadow: 0 0 0 3px var(--color-primary-soft);
}
.accion__input--textarea {
  resize: vertical;
  min-height: 64px;
  font-family: inherit;
}
.accion__counter {
  align-self: flex-end;
  font-size: 0.75rem;
  color: var(--color-text-muted);
}
.accion__validation {
  margin: 0;
  font-size: 0.82rem;
  color: var(--color-warning);
}
.accion__error {
  margin: 0;
  font-size: 0.85rem;
  color: var(--color-danger);
  background: var(--color-danger-soft);
  border-radius: var(--radius-md);
  padding: 0.6rem 0.8rem;
}
.accion__actions {
  display: flex;
  justify-content: flex-end;
  gap: 0.7rem;
}

/* Desenlace: radios nativos con el aspecto de los chips de `QuienLoPidio`. */
.desenlace {
  display: flex;
  flex-direction: column;
  gap: 0.4rem;
  margin: 0;
  padding: 0;
  border: none;
  min-width: 0;
}
.desenlace__legend {
  padding: 0;
  margin-bottom: 0.4rem;
  font-size: 0.85rem;
  font-weight: 600;
  color: var(--color-text);
}
.desenlace__opciones {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
}
.desenlace__ayuda {
  margin: 0;
  font-size: 0.8rem;
  color: var(--color-text-muted);
}
.chip {
  position: relative;
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.5rem 0.85rem;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-full);
  background: var(--color-surface);
  color: var(--color-text);
  font-size: 0.88rem;
  font-weight: 600;
  cursor: pointer;
  user-select: none;
  transition: background 0.15s, border-color 0.15s, color 0.15s;
}
.chip:hover {
  border-color: var(--color-primary);
}
.chip--on {
  background: var(--color-primary-soft);
  border-color: var(--color-primary);
  color: var(--color-primary-strong);
}
.chip--disabled {
  opacity: 0.6;
  cursor: not-allowed;
}
.chip--disabled:hover {
  border-color: var(--color-border);
}
.chip--on.chip--disabled:hover {
  border-color: var(--color-primary);
}
.chip__nota {
  font-weight: 500;
  color: var(--color-text-muted);
}
.chip__input {
  position: absolute;
  opacity: 0;
  width: 0;
  height: 0;
}
.chip__dot {
  position: relative;
  width: 16px;
  height: 16px;
  flex-shrink: 0;
  border: 1px solid var(--color-border);
  border-radius: 50%;
  background: var(--color-surface);
}
.chip--on .chip__dot {
  border-color: var(--color-primary);
}
.chip--on .chip__dot::after {
  content: '';
  position: absolute;
  inset: 3px;
  border-radius: 50%;
  background: var(--color-primary);
}
.chip__input:focus-visible + .chip__dot {
  box-shadow: 0 0 0 3px var(--color-primary-soft);
}
</style>
