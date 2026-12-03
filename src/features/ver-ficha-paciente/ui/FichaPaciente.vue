<script setup lang="ts">
// Ficha reducida del paciente (US-08, Fase 6): contacto, dos contadores de los
// últimos 12 meses y el historial de sus citas, de la más nueva a la más
// antigua, de a 20. Sin notas y sin lista de pacientes (P7): se llega desde el
// voucher ("Ver paciente").
//
// Los contadores son conteos, sin porcentajes, sin "tarde" y sin etiqueta: la
// ficha no califica a la persona (P8). El primero lleva la aclaración de que se
// registra desde el 20 de octubre de 2026 (P9).
//
// Cada fila del historial emite `select` para abrir el voucher de esa cita: este
// widget no sabe que el voucher existe (la página compone). Tras un cambio desde
// el voucher, la página llama a `recargar()` (expuesto).
import { watch } from 'vue'
import BaseAvatar from '@/shared/ui/BaseAvatar.vue'
import BaseCard from '@/shared/ui/BaseCard.vue'
import { AppointmentStatusBadge, type AgendaAppointment } from '@/entities/appointment'
import { useFichaPaciente } from '../model/useFichaPaciente'
import {
  ACLARACION_CAMBIOS_PEDIDOS,
  aCitaDelHistorial,
  fechaDeFila,
  textoDesde,
  textoTotalCitas,
} from '../model/presentacion'
import type { CitaDePacienteDto } from '../model/types'

const props = defineProps<{ pacienteId: string }>()

const emit = defineEmits<{
  /** El profesional abrió una cita del historial. */
  select: [appointment: AgendaAppointment]
}>()

const {
  ficha,
  cargandoFicha,
  errorFicha,
  noEncontrado,
  citas,
  pagina,
  total,
  totalPaginas,
  cargandoCitas,
  citasCargadas,
  errorCitas,
  abrir,
  cargarFicha,
  irAPagina,
  recargar,
} = useFichaPaciente()

watch(
  () => props.pacienteId,
  (id) => abrir(id),
  { immediate: true },
)

defineExpose({ recargar })

/** `tel:` sin espacios ni guiones (igual que el voucher). */
function hrefTelefono(telefono: string): string {
  return `tel:${telefono.replace(/[^\d+]/g, '')}`
}

function abrirCita(dto: CitaDePacienteDto): void {
  emit('select', aCitaDelHistorial(dto, ficha.value?.nombre ?? ''))
}

function etiquetaFila(dto: CitaDePacienteDto): string {
  return `Ver cita del ${fechaDeFila(dto.fecha)} a las ${dto.hora}`
}
</script>

<template>
  <!-- 404 / id inválido: no hay paciente que mostrar. -->
  <BaseCard v-if="noEncontrado">
    <div class="ficha__state" role="alert">
      <p class="ficha__state-title">Paciente no encontrado</p>
      <p class="ficha__state-text">
        Puede que el enlace esté incompleto o que el paciente no sea de tu organización.
      </p>
      <RouterLink :to="{ name: 'home' }" class="ficha__state-action">Ir al Resumen</RouterLink>
    </div>
  </BaseCard>

  <div v-else class="ficha">
    <!-- Contacto -->
    <BaseCard>
      <div v-if="ficha" class="ficha__persona">
        <BaseAvatar :name="ficha.nombre" :size="56" />
        <div class="ficha__persona-text">
          <h2 class="ficha__nombre">{{ ficha.nombre }}</h2>
          <p v-if="ficha.rut" class="ficha__muted">RUT {{ ficha.rut }}</p>
        </div>
      </div>
      <div v-else-if="cargandoFicha" class="ficha__skeleton" aria-busy="true" aria-label="Cargando paciente">
        <span class="ficha__skel ficha__skel--avatar" />
        <span class="ficha__skel-lines">
          <span class="ficha__skel ficha__skel--wide" />
          <span class="ficha__skel" />
        </span>
      </div>
      <div v-else-if="errorFicha" class="ficha__state" role="alert">
        <p class="ficha__state-text">{{ errorFicha }}</p>
        <button type="button" class="ficha__state-button" @click="cargarFicha">Reintentar</button>
      </div>

      <section v-if="ficha" class="ficha__contacto" aria-labelledby="ficha-contacto">
        <h3 id="ficha-contacto" class="ficha__section-title">Contacto</h3>
        <div class="ficha__contacto-body">
          <a class="ficha__link" :href="hrefTelefono(ficha.telefono)">
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
              <path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2z" />
            </svg>
            {{ ficha.telefono }}
          </a>
          <a v-if="ficha.correo" class="ficha__link" :href="`mailto:${ficha.correo}`">
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
              <rect x="2" y="4" width="20" height="16" rx="2" />
              <path d="m22 7-10 6L2 7" />
            </svg>
            {{ ficha.correo }}
          </a>
          <span v-else class="ficha__missing">Sin correo: no recibe recordatorios</span>
        </div>
        <p class="ficha__hint">Para corregir el teléfono o el correo, abre una de sus citas y usa «Editar» en Contacto.</p>
      </section>
    </BaseCard>

    <!-- Contadores de los últimos 12 meses -->
    <BaseCard v-if="ficha">
      <template #header>
        <h2 class="ficha__card-title">En los últimos 12 meses</h2>
        <p class="ficha__card-subtitle">{{ textoDesde(ficha.contadores.desde) }}</p>
      </template>
      <dl class="ficha__contadores">
        <div class="ficha__contador">
          <dt class="ficha__contador-label">Cambios de hora pedidos por el paciente</dt>
          <dd class="ficha__contador-valor">{{ ficha.contadores.cambiosPedidosPorPaciente }}</dd>
          <dd class="ficha__contador-nota">{{ ACLARACION_CAMBIOS_PEDIDOS }}</dd>
        </div>
        <div class="ficha__contador">
          <dt class="ficha__contador-label">No confirmó ni llegó</dt>
          <dd class="ficha__contador-valor">{{ ficha.contadores.noConfirmoNiLlego }}</dd>
        </div>
      </dl>
    </BaseCard>

    <!-- Historial de citas -->
    <BaseCard>
      <template #header>
        <div class="ficha__historial-head">
          <h2 class="ficha__card-title">
            Historial de citas
            <span v-if="cargandoCitas && citasCargadas" class="ficha__refreshing" role="status">
              <span class="ficha__spinner" aria-hidden="true" />
              Cargando…
            </span>
          </h2>
          <p v-if="citasCargadas && total > 0" class="ficha__card-subtitle">
            {{ textoTotalCitas(total) }}, de la más nueva a la más antigua
          </p>
        </div>
      </template>

      <ul v-if="cargandoCitas && !citasCargadas" class="ficha__lista" aria-busy="true" aria-label="Cargando historial">
        <li v-for="n in 4" :key="n" class="ficha__fila-skel">
          <span class="ficha__skel ficha__skel--wide" />
        </li>
      </ul>

      <div v-else-if="errorCitas && !citasCargadas" class="ficha__state" role="alert">
        <p class="ficha__state-text">{{ errorCitas }}</p>
        <button type="button" class="ficha__state-button" @click="irAPagina(pagina)">Reintentar</button>
      </div>

      <template v-else-if="citasCargadas">
        <div v-if="errorCitas" class="ficha__warning" role="alert">
          <span>{{ errorCitas }}</span>
          <button type="button" class="ficha__warning-action" :disabled="cargandoCitas" @click="irAPagina(pagina)">
            Reintentar
          </button>
        </div>

        <p v-if="total === 0" class="ficha__state-text ficha__vacio">Este paciente todavía no tiene citas.</p>

        <ul v-else class="ficha__lista" :aria-busy="cargandoCitas">
          <li v-for="cita in citas" :key="cita.id">
            <button
              type="button"
              class="ficha__fila"
              :class="{ 'ficha__fila--cancelada': cita.estado === 'cancelada' }"
              :aria-label="etiquetaFila(cita)"
              @click="abrirCita(cita)"
            >
              <span class="ficha__fila-fecha">{{ fechaDeFila(cita.fecha) }}</span>
              <span class="ficha__fila-hora">{{ cita.hora }}</span>
              <span class="ficha__fila-tipo">{{ cita.tipoConsulta }} · {{ cita.duracionMin }} min</span>
              <span class="ficha__fila-estado">
                <AppointmentStatusBadge :status="cita.estado" />
                <span class="ficha__fila-accion" aria-hidden="true">Ver cita</span>
              </span>
            </button>
          </li>
        </ul>

        <nav v-if="totalPaginas > 1" class="ficha__paginas" aria-label="Páginas del historial">
          <button
            type="button"
            class="ficha__pagina-btn"
            :disabled="pagina <= 1 || cargandoCitas"
            @click="irAPagina(pagina - 1)"
          >
            ← Más recientes
          </button>
          <span class="ficha__pagina-texto">Página {{ pagina }} de {{ totalPaginas }}</span>
          <button
            type="button"
            class="ficha__pagina-btn"
            :disabled="pagina >= totalPaginas || cargandoCitas"
            @click="irAPagina(pagina + 1)"
          >
            Más antiguas →
          </button>
        </nav>
      </template>
    </BaseCard>
  </div>
</template>

<style scoped>
.ficha {
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
}
.ficha__persona {
  display: flex;
  align-items: center;
  gap: 1rem;
}
.ficha__persona-text {
  min-width: 0;
}
.ficha__nombre {
  margin: 0;
  font-size: 1.25rem;
  font-weight: 700;
  color: var(--color-text);
  overflow-wrap: anywhere;
}
.ficha__muted {
  margin: 0.15rem 0 0;
  font-size: 0.88rem;
  color: var(--color-text-muted);
}
.ficha__contacto {
  margin-top: 1.25rem;
  padding-top: 1rem;
  border-top: 1px solid var(--color-border);
}
.ficha__section-title {
  margin: 0 0 0.5rem;
  font-size: 0.8rem;
  font-weight: 700;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  color: var(--color-text-muted);
}
.ficha__contacto-body {
  display: flex;
  flex-wrap: wrap;
  gap: 0.4rem 1.25rem;
  font-size: 0.9rem;
}
.ficha__link {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  color: var(--color-primary);
  text-decoration: none;
  font-weight: 600;
  overflow-wrap: anywhere;
}
.ficha__link:hover {
  text-decoration: underline;
}
.ficha__missing {
  font-size: 0.85rem;
  font-weight: 600;
  color: var(--color-warning);
}
.ficha__hint {
  margin: 0.6rem 0 0;
  font-size: 0.8rem;
  color: var(--color-text-muted);
}
.ficha__card-title {
  display: flex;
  align-items: center;
  gap: 0.6rem;
  margin: 0;
  font-size: 1.05rem;
  font-weight: 700;
  color: var(--color-text);
}
.ficha__card-subtitle {
  margin: 0.2rem 0 0;
  font-size: 0.82rem;
  color: var(--color-text-muted);
}

/* Contadores: dos cifras, sin porcentajes ni etiquetas. */
.ficha__contadores {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 1rem;
  margin: 0;
}
.ficha__contador {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
  padding: 0.9rem 1rem;
  border-radius: var(--radius-md);
  background: var(--color-surface-muted);
}
.ficha__contador-label {
  font-size: 0.85rem;
  font-weight: 600;
  color: var(--color-text);
}
.ficha__contador-valor {
  margin: 0;
  font-size: 1.75rem;
  font-weight: 700;
  color: var(--color-text);
}
.ficha__contador-nota {
  margin: 0;
  font-size: 0.78rem;
  color: var(--color-text-muted);
}

/* Historial */
.ficha__historial-head {
  display: flex;
  flex-direction: column;
}
.ficha__refreshing {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  font-size: 0.75rem;
  font-weight: 500;
  color: var(--color-text-muted);
}
.ficha__spinner {
  width: 12px;
  height: 12px;
  border: 2px solid currentColor;
  border-top-color: transparent;
  border-radius: 50%;
  animation: ficha-spin 0.6s linear infinite;
}
.ficha__lista {
  list-style: none;
  margin: 0;
  padding: 0;
}
.ficha__lista > li {
  border-bottom: 1px solid var(--color-border);
}
.ficha__lista > li:last-child {
  border-bottom: none;
}
.ficha__fila {
  display: grid;
  grid-template-columns: 9.5rem 3.5rem minmax(0, 1fr) auto;
  align-items: center;
  gap: 0.85rem;
  width: 100%;
  padding: 0.75rem 0.5rem;
  margin: 0;
  border: none;
  border-radius: var(--radius-sm);
  background: transparent;
  font: inherit;
  text-align: left;
  color: var(--color-text);
  cursor: pointer;
  transition: background 0.15s;
}
.ficha__fila:hover {
  background: var(--color-surface-muted);
}
.ficha__fila:focus-visible {
  outline: 2px solid var(--color-primary);
  outline-offset: -2px;
}
.ficha__fila--cancelada {
  opacity: 0.6;
}
.ficha__fila-fecha {
  font-size: 0.88rem;
  font-weight: 600;
}
.ficha__fila-hora {
  font-size: 0.88rem;
  font-weight: 700;
}
.ficha__fila-tipo {
  font-size: 0.85rem;
  color: var(--color-text-muted);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.ficha__fila-estado {
  display: flex;
  align-items: center;
  gap: 0.75rem;
}
.ficha__fila-accion {
  color: var(--color-primary);
  font-size: 0.82rem;
  font-weight: 600;
  white-space: nowrap;
}
.ficha__fila:hover .ficha__fila-accion {
  text-decoration: underline;
}
.ficha__paginas {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
  margin-top: 0.75rem;
  padding-top: 0.75rem;
  border-top: 1px solid var(--color-border);
}
.ficha__pagina-texto {
  font-size: 0.82rem;
  color: var(--color-text-muted);
}
.ficha__pagina-btn {
  border: 1px solid var(--color-border);
  background: var(--color-surface);
  color: var(--color-text);
  font: inherit;
  font-size: 0.82rem;
  font-weight: 600;
  padding: 0.45rem 0.8rem;
  border-radius: var(--radius-sm);
  cursor: pointer;
}
.ficha__pagina-btn:not(:disabled):hover {
  background: var(--color-surface-muted);
}
.ficha__pagina-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

/* Estados: vacío, error, no encontrado */
.ficha__state {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.6rem;
  padding: 1.5rem 1rem;
  text-align: center;
}
.ficha__state-title {
  margin: 0;
  font-size: 1.05rem;
  font-weight: 700;
  color: var(--color-text);
}
.ficha__state-text {
  margin: 0;
  font-size: 0.92rem;
  color: var(--color-text-muted);
}
.ficha__vacio {
  padding: 1.5rem 1rem;
  text-align: center;
}
.ficha__state-button,
.ficha__state-action {
  border: 1px solid var(--color-border);
  background: var(--color-surface);
  color: var(--color-text);
  font: inherit;
  font-size: 0.85rem;
  font-weight: 600;
  padding: 0.5rem 0.9rem;
  border-radius: var(--radius-sm);
  text-decoration: none;
  cursor: pointer;
}
.ficha__state-button:hover,
.ficha__state-action:hover {
  background: var(--color-surface-muted);
}
.ficha__warning {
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
.ficha__warning-action {
  flex-shrink: 0;
  border: none;
  background: transparent;
  color: var(--color-danger);
  font-size: 0.82rem;
  font-weight: 700;
  cursor: pointer;
  padding: 0;
}
.ficha__warning-action:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

/* Esqueletos */
.ficha__skeleton {
  display: flex;
  align-items: center;
  gap: 1rem;
}
.ficha__skel-lines {
  display: flex;
  flex-direction: column;
  gap: 0.4rem;
  flex: 1;
}
.ficha__skel {
  display: block;
  width: 35%;
  height: 0.9rem;
  border-radius: var(--radius-sm);
  background: var(--color-surface-muted);
  animation: ficha-pulse 1.2s ease-in-out infinite;
}
.ficha__skel--wide {
  width: 60%;
}
.ficha__skel--avatar {
  width: 56px;
  height: 56px;
  border-radius: var(--radius-full);
}
.ficha__fila-skel {
  padding: 1rem 0.5rem;
}
@keyframes ficha-pulse {
  0%,
  100% {
    opacity: 1;
  }
  50% {
    opacity: 0.45;
  }
}
@keyframes ficha-spin {
  to {
    transform: rotate(360deg);
  }
}

@media (max-width: 720px) {
  .ficha__contadores {
    grid-template-columns: 1fr;
  }
  .ficha__fila {
    grid-template-columns: minmax(0, 1fr) auto;
    gap: 0.25rem 0.75rem;
  }
  .ficha__fila-tipo {
    grid-column: 1;
  }
  .ficha__fila-estado {
    grid-column: 2;
    grid-row: 1 / span 3;
    flex-direction: column;
    align-items: flex-end;
    gap: 0.35rem;
  }
}
</style>
