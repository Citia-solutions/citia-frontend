<script setup lang="ts">
// Página "Agenda": vista semanal y lista por rango de las citas del
// profesional. Mismo patrón que el dashboard: la página COMPONE (agenda, modal
// "Nueva cita", voucher) y, ante cada evento de los features, le pide al store
// de la agenda que recargue. Refrescar = volver a pedir el rango.
//
// US-05: `/agenda?cita=<id>` (desde una alerta) lleva a la semana de esa cita y
// abre su voucher; al cerrarlo, el parámetro sale de la URL.
import { nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import BaseButton from '@/shared/ui/BaseButton.vue'
import { AgendaProfesional, useCitaEnlazada } from '@/features/agenda'
import { ModalNuevaCita, type CitaCreada } from '@/features/crear-cita'
import { VoucherCita } from '@/features/gestionar-cita'
import { useAlHaberAlertas } from '@/entities/alerta'
import { AvisoFueraDeHorario } from '@/entities/horario'
import {
  AvisoSolapamiento,
  solapamientosDe,
  useAgendaAppointments,
  type AgendaAppointment,
  type Appointment,
} from '@/entities/appointment'

/** Mínimo entre refetches automáticos al volver el foco a la pestaña. */
const REFETCH_MIN_MS = 30_000

const agenda = useAgendaAppointments()

const nuevaCitaAbierta = ref(false)
const solapamientosCreada = ref<AgendaAppointment[]>([])
const creadaFueraDeHorario = ref(false)

// Copia de la cita: recargar la agenda (o que la cita salga del rango al
// reagendarla) no afecta al voucher abierto.
const voucherAbierto = ref(false)
const citaSeleccionada = ref<Appointment | null>(null)

function abrirVoucher(appointment: AgendaAppointment): void {
  // Eligió otra cita: la del enlace, si todavía venía en camino, ya no se abre.
  quitarEnlace()
  citaSeleccionada.value = { ...appointment }
  voucherAbierto.value = true
}

function cerrarVoucher(): void {
  voucherAbierto.value = false
  voucherDeEnlace.value = false
  quitarEnlace()
}

// ---------------------------------------------------------------------------
// Enlace directo a una cita (US-05)
// ---------------------------------------------------------------------------

const { cita: citaEnlazada, error: errorEnlace, cargar: reintentarEnlace, quitar: quitarEnlace } =
  useCitaEnlazada()

const agendaProfesional = ref<InstanceType<typeof AgendaProfesional> | null>(null)
/** El voucher abierto es el del enlace: se cierra si el parámetro cambia (p. ej. "Atrás"). */
const voucherDeEnlace = ref(false)

/** Abre la cita del enlace, salvo que se esté llenando "Nueva cita": ahí espera a que se cierre. */
function abrirEnlazada(): void {
  const cita = citaEnlazada.value
  if (!cita || nuevaCitaAbierta.value || voucherDeEnlace.value) return
  agendaProfesional.value?.mostrarDia(cita.date)
  citaSeleccionada.value = { ...cita }
  voucherDeEnlace.value = true
  voucherAbierto.value = true
}

watch(citaEnlazada, async (cita) => {
  // El voucher carga sus datos al abrirse: para mostrar otra cita hay que cerrarlo antes.
  if (cita ? voucherAbierto.value : voucherDeEnlace.value) {
    voucherAbierto.value = false
    voucherDeEnlace.value = false
    await nextTick()
  }
  abrirEnlazada()
})
watch(nuevaCitaAbierta, (abierta) => {
  if (!abierta) abrirEnlazada()
})

function alCrearCita(cita: CitaCreada): void {
  solapamientosCreada.value = solapamientosDe(cita.avisos)
  creadaFueraDeHorario.value = cita.avisos?.fueraDeHorario ?? false
  void agenda.reload()
}

// US-05: un paciente confirmó, canceló o pidió otra hora. Con el modal o el
// voucher abiertos se espera a que se cierren.
useAlHaberAlertas(
  () => void agenda.reload({ silenciosa: true }),
  () => nuevaCitaAbierta.value || voucherAbierto.value,
)

function alCambiarVisibilidad(): void {
  if (document.visibilityState === 'visible') void agenda.reloadIfStale(REFETCH_MIN_MS)
}

onMounted(() => document.addEventListener('visibilitychange', alCambiarVisibilidad))
onBeforeUnmount(() => document.removeEventListener('visibilitychange', alCambiarVisibilidad))
</script>

<template>
  <main class="page">
    <header class="page__head">
      <div>
        <h1 class="page__title">Agenda</h1>
        <p class="page__subtitle">Tus citas por semana o por rango de fechas.</p>
      </div>
      <div class="page__cta">
        <BaseButton :block="false" @click="nuevaCitaAbierta = true">+ Nueva cita</BaseButton>
      </div>
    </header>

    <AvisoSolapamiento
      :solapamientos="solapamientosCreada"
      dismissible
      @dismiss="solapamientosCreada = []"
    />
    <AvisoFueraDeHorario
      :visible="creadaFueraDeHorario"
      dismissible
      @dismiss="creadaFueraDeHorario = false"
    />

    <div v-if="errorEnlace" class="page__aviso" role="status">
      <span>{{ errorEnlace.texto }}</span>
      <span class="page__aviso-acciones">
        <button v-if="errorEnlace.reintentable" type="button" class="page__aviso-boton" @click="reintentarEnlace()">
          Reintentar
        </button>
        <button type="button" class="page__aviso-boton" @click="quitarEnlace()">Descartar</button>
      </span>
    </div>

    <AgendaProfesional ref="agendaProfesional" @select="abrirVoucher" />
  </main>

  <ModalNuevaCita
    :is-open="nuevaCitaAbierta"
    @close="nuevaCitaAbierta = false"
    @created="alCrearCita"
  />

  <VoucherCita
    :is-open="voucherAbierto"
    :appointment="citaSeleccionada"
    :lista-del-dia="false"
    @close="cerrarVoucher"
    @changed="agenda.reload()"
  />
</template>

<style scoped>
.page {
  flex: 1;
  min-width: 0;
  padding: 1.75rem 2rem;
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
}
.page__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  flex-wrap: wrap;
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
.page__aviso {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem 1rem;
  flex-wrap: wrap;
  padding: 0.6rem 0.8rem;
  font-size: 0.85rem;
  color: var(--color-text);
  background: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
}
.page__aviso-acciones {
  display: flex;
  gap: 0.75rem;
}
.page__aviso-boton {
  padding: 0;
  border: none;
  background: transparent;
  color: var(--color-primary);
  font: inherit;
  font-weight: 700;
  cursor: pointer;
}
@media (max-width: 560px) {
  .page {
    padding: 1.25rem 1rem;
  }
}
</style>
