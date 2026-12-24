<script setup lang="ts">
// Modal de "Nueva cita". La visibilidad la decide el padre (prop isOpen);
// este componente avisa cuando quiere cerrarse (emit close) y cuando el
// servidor confirmó la cita (emit created, con la cita ya guardada).
//
// Mientras se guarda no se puede cerrar: ni la X, ni "Cancelar", ni un clic
// fuera, ni `Esc` (mismo criterio que el voucher y los modales de la bandeja).
// Si se cerrara, la cita podría quedar creada sin que el profesional lo vea.
//
// US-11: antes de la casilla, el texto que el profesional le lee o le envía al
// paciente, con la dirección de `/terminos` de este mismo sitio (en staging, la
// de staging). La casilla dice que el paciente autorizó; crear la cita registra
// esa aceptación a nombre del profesional (canal `profesional`).
import { nextTick, onBeforeUnmount, ref, watch } from 'vue'
import BaseButton from '@/shared/ui/BaseButton.vue'
import BaseCheckbox from '@/shared/ui/BaseCheckbox.vue'
import { BLOQUES_HORARIOS } from '@/shared/config/bloquesHorarios'
import { RUTA_TERMINOS } from '@/shared/config/terminosPaciente'
import { CORREO_MAX } from '../model/crearCitaSchema'
import { useCrearCita } from '../model/useCrearCita'
import type { CitaCreada } from '../model/types'

const props = withDefaults(defineProps<{ isOpen: boolean }>(), { isOpen: false })

const emit = defineEmits<{
  close: []
  created: [cita: CitaCreada]
}>()

// Duraciones habituales de una consulta. Si más adelante se configuran por
// organización, este arreglo es el único punto a cambiar.
const DURACIONES = [15, 30, 45, 60, 90]

/** Dirección completa de `/terminos` en este sitio, para leérsela o enviársela al paciente. */
const urlTerminos = `${window.location.origin}${RUTA_TERMINOS}`

const {
  form,
  errors,
  submitError,
  isSubmitting,
  hoyISO,
  opcionesHora,
  avisoHorario,
  reset,
  submit,
} = useCrearCita((cita) => {
  emit('created', cita)
  emit('close')
})

const dialog = ref<HTMLElement | null>(null)
const pacienteInput = ref<HTMLInputElement | null>(null)
let focoPrevio: HTMLElement | null = null

/** Pide cerrar el modal, salvo mientras se guarda. */
function cerrar(): void {
  if (isSubmitting.value) return
  emit('close')
}

const FOCUSABLES =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'

/** `Esc` cierra (salvo guardando) y `Tab` no sale del diálogo (mismo patrón que el voucher). */
function onKeydown(e: KeyboardEvent): void {
  if (e.key === 'Escape') {
    e.preventDefault()
    cerrar()
    return
  }
  if (e.key !== 'Tab' || !dialog.value) return

  const focusables = Array.from(dialog.value.querySelectorAll<HTMLElement>(FOCUSABLES))
  const primero = focusables[0]
  const ultimo = focusables[focusables.length - 1]
  if (!primero || !ultimo) {
    e.preventDefault()
    return
  }
  const activo = document.activeElement
  const dentro = activo instanceof Node && dialog.value.contains(activo)
  if (!dentro) {
    e.preventDefault()
    primero.focus()
  } else if (e.shiftKey && activo === primero) {
    e.preventDefault()
    ultimo.focus()
  } else if (!e.shiftKey && activo === ultimo) {
    e.preventDefault()
    primero.focus()
  }
}

watch(
  () => props.isOpen,
  async (open) => {
    if (open) {
      focoPrevio = document.activeElement instanceof HTMLElement ? document.activeElement : null
      reset()
      document.addEventListener('keydown', onKeydown)
      await nextTick()
      pacienteInput.value?.focus()
    } else {
      document.removeEventListener('keydown', onKeydown)
      // Devuelve el foco al botón desde el que se abrió.
      focoPrevio?.focus()
      focoPrevio = null
    }
  },
  { immediate: true },
)

onBeforeUnmount(() => document.removeEventListener('keydown', onKeydown))

function handleSubmit(): void {
  submit()
}
</script>

<template>
  <div v-if="isOpen" class="modal" @mousedown.self="cerrar">
    <div
      ref="dialog"
      class="modal__dialog"
      role="dialog"
      aria-modal="true"
      aria-labelledby="nueva-cita-titulo"
      :aria-busy="isSubmitting"
    >
      <header class="modal-header">
        <div class="modal-header__text">
          <h2 id="nueva-cita-titulo" class="modal-header__title">Nueva cita</h2>
          <p class="modal-header__subtitle">Completa los datos para agendar la consulta.</p>
        </div>
        <button
          type="button"
          class="modal-header__close"
          aria-label="Cerrar"
          :disabled="isSubmitting"
          @click="cerrar"
        >
          <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2">
            <path d="m6 6 12 12M18 6 6 18" />
          </svg>
        </button>
      </header>

      <form class="modal__form" novalidate @submit.prevent="handleSubmit">
        <div class="modal__row">
          <div class="modal__field">
            <label class="modal__label" for="paciente">Nombre del paciente</label>
            <input
              id="paciente"
              ref="pacienteInput"
              v-model="form.pacienteNombre"
              class="modal__input"
              type="text"
              placeholder="Ej: María González"
            />
            <span v-if="errors.pacienteNombre" class="modal__error">{{ errors.pacienteNombre }}</span>
          </div>

          <div class="modal__field">
            <label class="modal__label" for="rut">RUT</label>
            <input
              id="rut"
              v-model="form.rut"
              class="modal__input"
              type="text"
              inputmode="text"
              placeholder="12.345.678-5"
            />
            <span v-if="errors.rut" class="modal__error">{{ errors.rut }}</span>
            <span v-else class="modal__hint">
              Si el paciente ya existe, se reutiliza su ficha (y su correo, si ya tenía uno).
            </span>
          </div>
        </div>

        <div class="modal__row">
          <div class="modal__field">
            <label class="modal__label" for="correo">Correo electrónico</label>
            <input
              id="correo"
              v-model="form.correo"
              class="modal__input"
              :class="{ 'modal__input--error': errors.correo }"
              type="email"
              inputmode="email"
              autocomplete="off"
              :maxlength="CORREO_MAX"
              placeholder="paciente@correo.cl"
              aria-required="true"
              :aria-invalid="errors.correo ? 'true' : 'false'"
              aria-describedby="correo-ayuda"
            />
            <span v-if="errors.correo" id="correo-ayuda" class="modal__error">{{ errors.correo }}</span>
            <span v-else id="correo-ayuda" class="modal__hint">
              Ahí le llegan los recordatorios de la cita.
            </span>
          </div>

          <div class="modal__field">
            <label class="modal__label" for="telefono">Teléfono</label>
            <input
              id="telefono"
              v-model="form.telefono"
              class="modal__input"
              type="tel"
              placeholder="+56 9 1234 5678"
            />
            <span v-if="errors.telefono" class="modal__error">{{ errors.telefono }}</span>
          </div>
        </div>

        <div class="modal__row">
          <div class="modal__field">
            <label class="modal__label" for="fecha">Fecha de atención</label>
            <input id="fecha" v-model="form.fecha" class="modal__input" type="date" :min="hoyISO" />
            <span v-if="errors.fecha" class="modal__error">{{ errors.fecha }}</span>
          </div>

          <div class="modal__field">
            <label class="modal__label" for="hora">Hora / Bloque</label>
            <select id="hora" v-model="form.hora" class="modal__input">
              <option value="" disabled>Selecciona una hora</option>
              <option v-for="o in opcionesHora" :key="o.hora" :value="o.hora">
                {{ o.hora }}{{ o.fuera ? ' · fuera de horario' : '' }}
              </option>
            </select>
            <span v-if="errors.hora" class="modal__error">{{ errors.hora }}</span>
            <span v-else-if="avisoHorario" class="modal__aviso" role="status">{{ avisoHorario }}</span>
          </div>
        </div>

        <div class="modal__field">
          <label class="modal__label" for="duracion">Duración</label>
          <select id="duracion" v-model.number="form.duracionMin" class="modal__input">
            <option v-for="min in DURACIONES" :key="min" :value="min">{{ min }} minutos</option>
          </select>
          <span v-if="errors.duracionMin" class="modal__error">{{ errors.duracionMin }}</span>
        </div>

        <div class="modal__field">
          <label class="modal__label" for="motivo">Motivo de consulta</label>
          <textarea
            id="motivo"
            v-model="form.motivo"
            class="modal__input modal__input--textarea"
            placeholder="Describe brevemente el motivo…"
            rows="3"
          />
          <span v-if="errors.motivo" class="modal__error">{{ errors.motivo }}</span>
        </div>

        <div class="modal__autorizacion">
          <p class="modal__autorizacion-intro">
            Antes de marcar la casilla, léele o envíale esto al paciente:
          </p>
          <blockquote class="modal__autorizacion-texto">
            «Para agendar tus horas y enviarte recordatorios por correo uso Citia, un sistema de
            agenda. Ahí quedan tu nombre, RUT, teléfono, correo y los datos de tus horas, incluido
            el motivo de la consulta. No se usan para otra cosa ni se comparten con otras clínicas.
            Los términos completos están en
            <a
              class="modal__autorizacion-enlace"
              :href="urlTerminos"
              target="_blank"
              rel="noopener noreferrer"
              >{{ urlTerminos }}</a
            >. ¿Me autorizas?»
          </blockquote>
          <BaseCheckbox
            v-model="form.consentimiento"
            label="El paciente me autorizó después de leerle o enviarle este texto."
          />
          <span v-if="errors.consentimiento" class="modal__error">
            {{ errors.consentimiento }}
          </span>
          <p class="modal__autorizacion-ayuda">
            Si no te autoriza, no lo registres en Citia. El paciente también podrá aceptar los
            términos él mismo desde el enlace de su recordatorio.
          </p>
        </div>

        <p v-if="submitError" class="modal__submit-error" role="alert">{{ submitError }}</p>

        <div class="modal__actions">
          <BaseButton
            type="button"
            variant="outline"
            :block="false"
            :disabled="isSubmitting"
            @click="cerrar"
          >
            Cancelar
          </BaseButton>
          <BaseButton type="submit" :loading="isSubmitting">Guardar cita</BaseButton>
        </div>
      </form>
    </div>
  </div>
</template>

<style scoped>
.modal {
  position: fixed;
  inset: 0;
  z-index: 50;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 1rem;
  background: rgba(15, 23, 42, 0.55);
  animation: modal-fade 0.2s ease;
}
.modal__dialog {
  position: relative;
  width: 100%;
  max-width: 520px;
  max-height: 90vh;
  overflow: hidden;
  overflow-y: auto;
  background: var(--color-surface);
  border-radius: 16px;
  box-shadow: 0 20px 50px rgba(15, 23, 42, 0.25);
  animation: modal-pop 0.2s ease;
}
.modal-header {
  position: relative;
  z-index: 2;
  display: flex;
  align-items: flex-start;
  gap: 1rem;
  padding: 24px 32px;
  background: var(--color-primary-strong);
  color: #fff;
  box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -2px rgba(0, 0, 0, 0.05);
}
.modal-header__text {
  flex: 1;
}
.modal-header__title {
  margin: 0;
  font-size: 1.25rem;
  font-weight: 700;
  color: #fff;
}
.modal-header__subtitle {
  margin: 0.25rem 0 0;
  font-size: 0.85rem;
  color: rgba(255, 255, 255, 0.85);
}
.modal-header__close {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 34px;
  height: 34px;
  flex-shrink: 0;
  border: none;
  border-radius: var(--radius-sm);
  background: transparent;
  color: rgba(255, 255, 255, 0.85);
  cursor: pointer;
  transition: background 0.15s, color 0.15s;
}
.modal-header__close:hover {
  background: rgba(255, 255, 255, 0.15);
  color: #fff;
}
.modal-header__close:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}
.modal__form {
  display: flex;
  flex-direction: column;
  gap: 1rem;
  padding: 1.5rem;
}
.modal__row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 1rem;
}
.modal__field {
  display: flex;
  flex-direction: column;
  gap: 0.4rem;
}
.modal__label {
  font-size: 0.85rem;
  font-weight: 600;
  color: var(--color-text);
}
.modal__input {
  padding: 0.7rem 0.85rem;
  font-size: 0.95rem;
  color: var(--color-text);
  background: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  transition: border-color 0.15s, box-shadow 0.15s;
}
.modal__input:focus {
  outline: none;
  border-color: var(--color-primary);
  box-shadow: 0 0 0 3px var(--color-primary-soft);
}
.modal__input--error {
  border-color: var(--color-danger);
}
.modal__input--textarea {
  resize: vertical;
  min-height: 72px;
  font-family: inherit;
}
.modal__aviso {
  font-size: 0.8rem;
  line-height: 1.4;
  color: var(--color-warning);
}
.modal__error {
  font-size: 0.8rem;
  color: var(--color-danger);
}
.modal__hint {
  font-size: 0.75rem;
  color: var(--color-text-muted, #64748b);
}
.modal__autorizacion {
  display: flex;
  flex-direction: column;
  gap: 0.6rem;
  padding: 0.9rem 1rem;
  background: var(--color-surface-muted);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
}
.modal__autorizacion-intro {
  margin: 0;
  font-size: 0.85rem;
  font-weight: 600;
  color: var(--color-text);
}
.modal__autorizacion-texto {
  margin: 0;
  padding: 0.1rem 0 0.1rem 0.75rem;
  font-size: 0.88rem;
  line-height: 1.5;
  color: var(--color-text);
  border-left: 3px solid var(--color-primary);
  overflow-wrap: anywhere;
}
.modal__autorizacion-enlace {
  color: var(--color-primary);
  font-weight: 600;
}
.modal__autorizacion-ayuda {
  margin: 0;
  font-size: 0.78rem;
  font-style: italic;
  line-height: 1.45;
  color: var(--color-text-muted);
}
.modal__submit-error {
  font-size: 0.85rem;
  color: var(--color-danger);
  background: var(--color-danger-soft);
  border-radius: var(--radius-md);
  padding: 0.6rem 0.8rem;
  margin: 0;
}
.modal__actions {
  display: flex;
  justify-content: flex-end;
  gap: 0.7rem;
  padding-top: 0.5rem;
}
@media (max-width: 480px) {
  .modal__row {
    grid-template-columns: 1fr;
  }
}
@keyframes modal-fade {
  from {
    opacity: 0;
  }
  to {
    opacity: 1;
  }
}
@keyframes modal-pop {
  from {
    transform: translateY(10px) scale(0.98);
    opacity: 0;
  }
  to {
    transform: translateY(0) scale(1);
    opacity: 1;
  }
}
</style>
