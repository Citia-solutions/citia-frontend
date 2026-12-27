<script setup lang="ts">
// Pestaña "Riesgo de ausencia" (US-07.02): las citas por delante de hoy y
// mañana (o de los próximos 7 días), ordenadas por nivel (alto, medio, bajo) y
// hora, cada una con su nivel, sus motivos, la sugerencia y "Ver cita". Las de
// riesgo bajo van plegadas: solo se cuentan ("N en orden").
//
// Vocabulario: "citas en riesgo", nunca "paciente con riesgo" (ADR-14 E7). Solo
// informa: la sugerencia es un texto, nada se hace solo (P5).
//
// "Ver cita" emite `select` con la fila de la agenda y la página abre el voucher;
// tras un cambio en el voucher, la página llama a `recargar()` (expuesto). Se
// refresca al montarse, al volver el foco a la pestaña del navegador (si pasaron
// 30 s) y, mientras se mira, cada 5 minutos: el riesgo depende de la hora
// ("faltan 3 horas o menos") y de los recordatorios que van saliendo.
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import BaseCard from '@/shared/ui/BaseCard.vue'
import { fechaCalendario, fechaEnClinicaISO, formatearFecha, horaEnClinica, sumarDias } from '@/shared/lib/fecha'
import type { AgendaAppointment } from '@/entities/appointment'
import { MarcaRiesgo, TEXTO_MOTIVO, TEXTO_SUGERENCIA } from '@/entities/riesgo'
import {
  DIAS_RANGO,
  ETIQUETA_RANGO,
  useRiesgoAusencia,
  type FilaRiesgo,
  type RangoVista,
} from '../model/useRiesgoAusencia'

const emit = defineEmits<{
  /** El profesional abrió una cita de la lista. */
  select: [appointment: AgendaAppointment]
}>()

const {
  rango,
  activo,
  filas,
  destacadas,
  enOrden,
  evaluadoEn,
  hoy,
  loading,
  loaded,
  error,
  cargar,
  cargarSiViejo,
  elegirRango,
} = useRiesgoAusencia()

defineExpose({ recargar: cargar })

const RANGOS = Object.keys(DIAS_RANGO) as RangoVista[]

/** Las de riesgo bajo, desplegadas a pedido. Se pliegan al cambiar de rango. */
const verEnOrden = ref(false)

function cambiarRango(r: RangoVista): void {
  verEnOrden.value = false
  elegirRango(r)
}

const calculadoA = computed(() =>
  evaluadoEn.value ? `Calculado a las ${horaEnClinica(new Date(evaluadoEn.value))}` : '',
)

function diaDe(f: FilaRiesgo): string {
  return f.cita?.date ?? fechaEnClinicaISO(new Date(f.riesgo.inicio))
}

/** "Hoy", "Mañana" o "vie, 4 dic". */
function etiquetaDia(f: FilaRiesgo): string {
  const dia = diaDe(f)
  if (dia === hoy.value) return 'Hoy'
  if (hoy.value && dia === sumarDias(hoy.value, 1)) return 'Mañana'
  return formatearFecha(fechaCalendario(dia), { weekday: 'short', day: 'numeric', month: 'short' })
}

function horaDe(f: FilaRiesgo): string {
  return f.cita?.time ?? horaEnClinica(new Date(f.riesgo.inicio))
}

function motivosDe(f: FilaRiesgo): string {
  return f.riesgo.motivos.map((m) => TEXTO_MOTIVO[m]).join(' · ')
}

function abrir(f: FilaRiesgo): void {
  if (f.cita) emit('select', f.cita)
}

// ---------------------------------------------------------------------------
// Refresco: al montarse, al volver el foco y cada 5 min mientras se mira
// ---------------------------------------------------------------------------

const REFETCH_FOCO_MS = 30_000
const REFRESCO_PERIODICO_MS = 5 * 60_000
let timer: ReturnType<typeof setInterval> | undefined

function alCambiarVisibilidad(): void {
  if (document.visibilityState === 'visible') void cargarSiViejo(REFETCH_FOCO_MS)
}

onMounted(() => {
  void cargar()
  document.addEventListener('visibilitychange', alCambiarVisibilidad)
  // Revisa cada minuto si ya tocan los 5; con la pestaña del navegador oculta no pide nada.
  timer = setInterval(() => {
    if (document.visibilityState === 'visible') void cargarSiViejo(REFRESCO_PERIODICO_MS)
  }, 60_000)
})

onBeforeUnmount(() => {
  document.removeEventListener('visibilitychange', alCambiarVisibilidad)
  clearInterval(timer)
})
</script>

<template>
  <BaseCard>
    <template #header>
      <div class="ra__head">
        <div>
          <h2 class="ra__title">
            Riesgo de ausencia
            <span v-if="loading && loaded" class="ra__refreshing" role="status">
              <span class="ra__spinner" aria-hidden="true" />
              Actualizando…
            </span>
          </h2>
          <p class="ra__subtitle">
            Citas por delante que podrían perderse, y por qué.
            <template v-if="activo && calculadoA">{{ calculadoA }}.</template>
          </p>
        </div>
        <div v-if="activo !== false" class="ra__rangos" role="radiogroup" aria-label="Rango de días">
          <button
            v-for="r in RANGOS"
            :key="r"
            type="button"
            role="radio"
            class="ra__rango"
            :class="{ 'ra__rango--on': rango === r }"
            :aria-checked="rango === r"
            :disabled="loading && !loaded"
            @click="cambiarRango(r)"
          >
            {{ ETIQUETA_RANGO[r] }}
          </button>
        </div>
      </div>
    </template>

    <!-- Primera carga -->
    <ul v-if="loading && !loaded" class="ra__list" aria-busy="true" aria-label="Calculando el riesgo de las citas">
      <li v-for="n in 3" :key="n" class="ra__skel-row">
        <span class="ra__skel ra__skel--wide" />
        <span class="ra__skel" />
      </li>
    </ul>

    <!-- Error sin datos -->
    <div v-else-if="error && !loaded" class="ra__state" role="alert">
      <p class="ra__state-text">{{ error }}</p>
      <button type="button" class="ra__state-action" @click="cargar()">Reintentar</button>
    </div>

    <!-- Cálculo apagado en el backend: solo un texto discreto -->
    <p v-else-if="activo === false" class="ra__state-text ra__apagado">
      El cálculo del riesgo de ausencia está desactivado.
    </p>

    <template v-else-if="loaded">
      <div v-if="error" class="ra__warning" role="alert">
        <span>{{ error }} Mostramos el último cálculo.</span>
        <button type="button" class="ra__warning-action" :disabled="loading" @click="cargar()">Reintentar</button>
      </div>

      <p v-if="filas.length === 0" class="ra__state-text ra__vacio">No hay citas por delante en este rango.</p>
      <p v-else-if="destacadas.length === 0" class="ra__state-text ra__vacio">
        Ninguna cita en riesgo medio o alto.
      </p>

      <ul v-if="destacadas.length > 0" class="ra__list">
        <li v-for="f in destacadas" :key="f.riesgo.citaId" class="ra__row" :class="`ra__row--${f.riesgo.nivel}`">
          <div class="ra__row-main">
            <span class="ra__when">
              <span class="ra__day">{{ etiquetaDia(f) }}</span>
              <span class="ra__time">{{ horaDe(f) }}</span>
            </span>
            <span class="ra__info">
              <span class="ra__name">{{ f.cita?.patientName ?? 'Cita' }}</span>
              <span v-if="f.cita" class="ra__meta">{{ f.cita.type }} · {{ f.cita.durationMin }} min</span>
            </span>
            <MarcaRiesgo :nivel="f.riesgo.nivel" :motivos="f.riesgo.motivos" />
            <button
              v-if="f.cita"
              type="button"
              class="ra__open"
              :aria-label="`Ver cita de ${f.cita.patientName}, ${etiquetaDia(f)} a las ${horaDe(f)}`"
              @click="abrir(f)"
            >
              Ver cita
            </button>
          </div>
          <p v-if="f.riesgo.motivos.length > 0" class="ra__motivos">{{ motivosDe(f) }}</p>
          <p v-if="f.riesgo.sugerencia" class="ra__sugerencia">
            <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
              <path d="M9 18h6M10 22h4M12 2a7 7 0 0 0-4 12.7V17h8v-2.3A7 7 0 0 0 12 2z" />
            </svg>
            {{ TEXTO_SUGERENCIA[f.riesgo.sugerencia] }}
          </p>
        </li>
      </ul>

      <template v-if="enOrden.length > 0">
        <button
          type="button"
          class="ra__toggle"
          :aria-expanded="verEnOrden"
          aria-controls="riesgo-en-orden"
          @click="verEnOrden = !verEnOrden"
        >
          {{ verEnOrden ? 'Ocultar las citas en orden' : `Ver ${enOrden.length} en orden` }}
        </button>
        <ul v-show="verEnOrden" id="riesgo-en-orden" class="ra__list ra__list--orden">
          <li v-for="f in enOrden" :key="f.riesgo.citaId" class="ra__row">
            <div class="ra__row-main">
              <span class="ra__when">
                <span class="ra__day">{{ etiquetaDia(f) }}</span>
                <span class="ra__time">{{ horaDe(f) }}</span>
              </span>
              <span class="ra__info">
                <span class="ra__name">{{ f.cita?.patientName ?? 'Cita' }}</span>
                <span class="ra__meta">{{ motivosDe(f) || 'Sin señales' }}</span>
              </span>
              <span class="ra__en-orden">En orden</span>
              <button
                v-if="f.cita"
                type="button"
                class="ra__open"
                :aria-label="`Ver cita de ${f.cita.patientName}, ${etiquetaDia(f)} a las ${horaDe(f)}`"
                @click="abrir(f)"
              >
                Ver cita
              </button>
            </div>
          </li>
        </ul>
      </template>
    </template>
  </BaseCard>
</template>

<style scoped>
.ra__head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 1rem;
  flex-wrap: wrap;
}
.ra__title {
  display: flex;
  align-items: center;
  gap: 0.6rem;
  margin: 0;
  font-size: 1.05rem;
  font-weight: 700;
  color: var(--color-text);
}
.ra__subtitle {
  margin: 0.2rem 0 0;
  font-size: 0.82rem;
  color: var(--color-text-muted);
}
.ra__refreshing {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  font-size: 0.75rem;
  font-weight: 500;
  color: var(--color-text-muted);
}
.ra__spinner {
  width: 12px;
  height: 12px;
  border: 2px solid currentColor;
  border-top-color: transparent;
  border-radius: 50%;
  animation: ra-spin 0.6s linear infinite;
}
.ra__rangos {
  display: inline-flex;
  padding: 0.2rem;
  gap: 0.2rem;
  border-radius: var(--radius-full);
  background: var(--color-surface-muted);
}
.ra__rango {
  border: none;
  background: transparent;
  color: var(--color-text-muted);
  font: inherit;
  font-size: 0.82rem;
  font-weight: 600;
  padding: 0.4rem 0.8rem;
  border-radius: var(--radius-full);
  cursor: pointer;
}
.ra__rango--on {
  background: var(--color-surface);
  color: var(--color-text);
  box-shadow: var(--shadow-card);
}
.ra__rango:focus-visible {
  outline: 2px solid var(--color-primary);
  outline-offset: 1px;
}
.ra__rango:disabled {
  cursor: not-allowed;
}
.ra__list {
  list-style: none;
  margin: 0;
  padding: 0;
}
.ra__list > li {
  border-bottom: 1px solid var(--color-border);
}
.ra__list > li:last-child {
  border-bottom: none;
}
.ra__list--orden {
  margin-top: 0.5rem;
}
.ra__row {
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
  padding: 0.8rem 0.5rem 0.8rem 0.75rem;
  border-left: 3px solid transparent;
}
.ra__row--alto {
  border-left-color: var(--color-danger);
}
.ra__row--medio {
  border-left-color: var(--color-warning);
}
.ra__row-main {
  display: flex;
  align-items: center;
  gap: 0.85rem;
}
.ra__when {
  display: flex;
  flex-direction: column;
  width: 4.75rem;
  flex-shrink: 0;
}
.ra__day {
  font-size: 0.78rem;
  color: var(--color-text-muted);
}
.ra__time {
  font-size: 0.92rem;
  font-weight: 700;
  color: var(--color-text);
}
.ra__info {
  display: flex;
  flex-direction: column;
  gap: 0.1rem;
  min-width: 0;
  flex: 1;
}
.ra__name {
  font-weight: 600;
  font-size: 0.92rem;
  color: var(--color-text);
}
.ra__meta {
  font-size: 0.8rem;
  color: var(--color-text-muted);
}
.ra__open {
  flex-shrink: 0;
  border: none;
  background: transparent;
  padding: 0.2rem 0.3rem;
  color: var(--color-primary);
  font: inherit;
  font-size: 0.82rem;
  font-weight: 600;
  white-space: nowrap;
  cursor: pointer;
}
.ra__open:hover {
  text-decoration: underline;
}
.ra__open:focus-visible {
  outline: 2px solid var(--color-primary);
  outline-offset: 1px;
  border-radius: var(--radius-sm);
}
.ra__motivos {
  margin: 0 0 0 5.6rem;
  font-size: 0.84rem;
  color: var(--color-text);
}
.ra__sugerencia {
  display: flex;
  align-items: center;
  gap: 0.35rem;
  margin: 0 0 0 5.6rem;
  font-size: 0.84rem;
  font-weight: 600;
  color: var(--color-primary-strong);
}
.ra__en-orden {
  font-size: 0.75rem;
  font-weight: 600;
  color: var(--color-text-muted);
  white-space: nowrap;
}
.ra__toggle {
  display: block;
  margin: 0.6rem auto 0;
  padding: 0.2rem 0.4rem;
  border: none;
  border-radius: var(--radius-sm);
  background: transparent;
  color: var(--color-text-muted);
  font: inherit;
  font-size: 0.82rem;
  font-weight: 600;
  cursor: pointer;
}
.ra__toggle:hover {
  color: var(--color-text);
  text-decoration: underline;
}
.ra__toggle:focus-visible {
  outline: 2px solid var(--color-primary);
  outline-offset: 1px;
}
.ra__state {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.75rem;
  padding: 1.5rem 1rem;
  text-align: center;
}
.ra__state-text {
  margin: 0;
  font-size: 0.92rem;
  color: var(--color-text-muted);
}
.ra__vacio,
.ra__apagado {
  padding: 1.25rem 0.5rem;
  text-align: center;
}
.ra__state-action {
  border: 1px solid var(--color-border);
  background: var(--color-surface);
  color: var(--color-text);
  font-size: 0.85rem;
  font-weight: 600;
  padding: 0.5rem 0.9rem;
  border-radius: var(--radius-sm);
  cursor: pointer;
}
.ra__state-action:hover {
  background: var(--color-surface-muted);
}
.ra__warning {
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
.ra__warning-action {
  flex-shrink: 0;
  border: none;
  background: transparent;
  color: var(--color-danger);
  font-size: 0.82rem;
  font-weight: 700;
  cursor: pointer;
  padding: 0;
}
.ra__warning-action:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}
.ra__skel-row {
  display: flex;
  flex-direction: column;
  gap: 0.4rem;
  padding: 1rem 0.5rem;
}
.ra__skel {
  display: block;
  width: 35%;
  height: 0.85rem;
  border-radius: var(--radius-sm);
  background: var(--color-surface-muted);
  animation: ra-pulse 1.2s ease-in-out infinite;
}
.ra__skel--wide {
  width: 60%;
}
@keyframes ra-pulse {
  0%,
  100% {
    opacity: 1;
  }
  50% {
    opacity: 0.45;
  }
}
@keyframes ra-spin {
  to {
    transform: rotate(360deg);
  }
}
@media (max-width: 560px) {
  .ra__row-main {
    flex-wrap: wrap;
    gap: 0.4rem 0.6rem;
  }
  .ra__info {
    flex-basis: calc(100% - 5.5rem);
  }
  .ra__motivos,
  .ra__sugerencia {
    margin-left: 0;
  }
}
</style>
