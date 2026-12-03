<script setup lang="ts">
// Página "Ficha del paciente" (`/pacientes/:id`, US-08, Fase 6). Se llega desde
// el voucher de una cita ("Ver paciente"); no hay lista de pacientes (P7).
//
// COMPONE dos features que no se conocen: la ficha (`ver-ficha-paciente`) y el
// voucher (`gestionar-cita`). Una fila del historial abre el voucher de esa
// cita, sin "Ver paciente" (ya se está en la ficha); si el voucher avisa
// `changed`, la página le pide a la ficha que recargue (contadores e historial).
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { FichaPaciente } from '@/features/ver-ficha-paciente'
import { VoucherCita } from '@/features/gestionar-cita'
import type { AgendaAppointment, Appointment } from '@/entities/appointment'

defineProps<{ id: string }>()

const router = useRouter()

const ficha = ref<InstanceType<typeof FichaPaciente> | null>(null)

// Copia de la fila: recargar el historial no afecta al voucher abierto.
const voucherAbierto = ref(false)
const citaSeleccionada = ref<Appointment | null>(null)

function abrirVoucher(appointment: AgendaAppointment): void {
  citaSeleccionada.value = { ...appointment }
  voucherAbierto.value = true
}

/** Vuelve a donde estaba (el dashboard o la agenda); si se entró directo, al Resumen. */
function volver(): void {
  if (window.history.state?.back) router.back()
  else void router.push({ name: 'home' })
}
</script>

<template>
  <main class="page">
    <header class="page__head">
      <button type="button" class="page__back" @click="volver">
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
          <path d="m15 18-6-6 6-6" />
        </svg>
        Volver
      </button>
      <div>
        <h1 class="page__title">Ficha del paciente</h1>
        <p class="page__subtitle">Datos de contacto, lo de los últimos 12 meses y su historial de citas.</p>
      </div>
    </header>

    <FichaPaciente ref="ficha" :paciente-id="id" @select="abrirVoucher" />
  </main>

  <VoucherCita
    :is-open="voucherAbierto"
    :appointment="citaSeleccionada"
    :lista-del-dia="false"
    :ver-paciente="false"
    @close="voucherAbierto = false"
    @changed="ficha?.recargar()"
  />
</template>

<style scoped>
.page {
  flex: 1;
  min-width: 0;
  max-width: 960px;
  padding: 1.75rem 2rem;
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
}
.page__head {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 0.75rem;
}
.page__back {
  display: inline-flex;
  align-items: center;
  gap: 0.25rem;
  padding: 0.3rem 0.5rem 0.3rem 0.2rem;
  border: none;
  border-radius: var(--radius-sm);
  background: transparent;
  color: var(--color-primary);
  font: inherit;
  font-size: 0.88rem;
  font-weight: 600;
  cursor: pointer;
}
.page__back:hover {
  background: var(--color-surface-muted);
}
.page__back:focus-visible {
  outline: 2px solid var(--color-primary);
  outline-offset: 2px;
}
.page__title {
  margin: 0;
  font-size: 1.5rem;
  font-weight: 700;
  color: var(--color-text);
}
.page__subtitle {
  margin: 0.2rem 0 0;
  font-size: 0.85rem;
  color: var(--color-text-muted);
}
@media (max-width: 560px) {
  .page {
    padding: 1.25rem 1rem;
  }
}
</style>
