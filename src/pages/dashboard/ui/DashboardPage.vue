<script setup lang="ts">
// Página raíz del dashboard "Resumen". El sidebar lo pone `PanelLayout` (app);
// aquí va el contenido principal scrolleable.
//
// La página COMPONE: escucha los eventos que ya emiten los features (cita
// creada, cita cambiada desde el voucher) y les pide a los stores de citas que
// recarguen: los de hoy (lista, tarjetas 1 y 2, topbar), próximos 7 días
// (tarjeta 3) y últimas 6 semanas (gráfico). Los features siguen sin saber que
// el dashboard existe. Mismo mecanismo que "Citas de hoy" (US-02.09).
//
// US-08 (Fase 6): "Citas pasadas sin cerrar" encabeza la columna principal,
// sobre "Citas de hoy": es un aviso (solo aparece si hay alguna) y cada fila
// abre el mismo voucher, donde se marca Asistió / No asistió.
//
// US-07.02 (Fase 6): dos pestañas locales bajo el topbar, "Resumen" (lo de
// siempre) y "Riesgo de ausencia" (`features/riesgo-ausencia`), con el mismo
// patrón que Mi perfil: estado de la página, sin rutas hijas; la de riesgo se
// monta la primera vez que se abre y después solo se oculta. El card "Citas en
// riesgo" (columna lateral) abre esa pestaña. El riesgo de hoy y mañana
// (`useRiesgoProximasCitas`, card y marcas de "Citas de hoy") se recarga con las
// citas: al entrar, al volver el foco y tras un cambio desde el voucher.
//
// Todo lo que muestra es real (lote 2 de la limpieza previa al release): no
// queda ninguna cifra de prueba.
//
// Si la cita recién creada se cruza con otras (ADR-11), el modal ya se cerró:
// el aviso se muestra aquí, sobre el contenido, hasta que se descarte.
import { nextTick, onBeforeUnmount, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import DashboardTopbar from './DashboardTopbar.vue'
import {
  CitasPorSemana,
  CitasSinCerrar,
  RecordatoriosResumen,
  ResumenTarjetas,
  RiesgoResumen,
  TodayAppointments,
  useCitasSinCerrar,
  useHistorialCitas,
  useProximasCitas,
} from '@/features/dashboard'
import { ModalNuevaCita, type CitaCreada } from '@/features/crear-cita'
import { VoucherCita } from '@/features/gestionar-cita'
import { RiesgoAusencia } from '@/features/riesgo-ausencia'
import { InvitacionNotificaciones } from '@/features/configurar-notificaciones'
import { AvisoFueraDeHorario } from '@/entities/horario'
import {
  AvisoSolapamiento,
  solapamientosDe,
  useTodayAppointments,
  type AgendaAppointment,
  type Appointment,
} from '@/entities/appointment'
import { useSolicitudesRecibidas } from '@/entities/solicitud'
import { useRiesgoProximasCitas } from '@/entities/riesgo'
import { useAlHaberAlertas } from '@/entities/alerta'
import type { OpcionesRecarga } from '@/shared/lib/recarga'

/** Mínimo entre refetches automáticos al volver el foco a la pestaña. */
const REFETCH_MIN_MS = 30_000

const todayAppointments = useTodayAppointments()
const proximasCitas = useProximasCitas()
const historialCitas = useHistorialCitas()
const citasSinCerrar = useCitasSinCerrar()
const riesgoProximas = useRiesgoProximasCitas()
const solicitudesRecibidas = useSolicitudesRecibidas()
const router = useRouter()

/** Las citas cambiaron (o pudieron cambiar): se vuelven a pedir los tres rangos y las sin cerrar. */
function recargarCitas(opciones?: OpcionesRecarga): void {
  void todayAppointments.reload(opciones)
  void proximasCitas.reload(opciones)
  void historialCitas.reload(opciones)
  void citasSinCerrar.reload(opciones)
  // Confirmar, cancelar o reagendar cambia el riesgo de la cita.
  void riesgoProximas.reload(opciones)
  void riesgoAusencia.value?.recargar(opciones)
}

// ---------------------------------------------------------------------------
// Pestañas (US-07.02)
// ---------------------------------------------------------------------------

type Pestana = 'resumen' | 'riesgo'

const PESTANAS: readonly { id: Pestana; etiqueta: string }[] = [
  { id: 'resumen', etiqueta: 'Resumen' },
  { id: 'riesgo', etiqueta: 'Riesgo de ausencia' },
]

const pestanaActiva = ref<Pestana>('resumen')
/** La de riesgo se monta al abrirla por primera vez y después solo se oculta. */
const riesgoVisitada = ref(false)
const riesgoAusencia = ref<InstanceType<typeof RiesgoAusencia> | null>(null)

function abrirPestana(pestana: Pestana): void {
  pestanaActiva.value = pestana
  if (pestana === 'riesgo') riesgoVisitada.value = true
}

/** "Ver detalle" del card: abre la pestaña y le pasa el foco. */
async function verRiesgo(): Promise<void> {
  abrirPestana('riesgo')
  await nextTick()
  document.getElementById('dashboard-tab-riesgo')?.focus()
}

/** Flechas, Inicio y Fin entre pestañas (patrón ARIA de tabs, como Mi perfil). */
function onTabKeydown(e: KeyboardEvent, indice: number): void {
  let destino: number
  if (e.key === 'ArrowRight') destino = (indice + 1) % PESTANAS.length
  else if (e.key === 'ArrowLeft') destino = (indice - 1 + PESTANAS.length) % PESTANAS.length
  else if (e.key === 'Home') destino = 0
  else if (e.key === 'End') destino = PESTANAS.length - 1
  else return
  e.preventDefault()
  const siguiente = PESTANAS[destino]
  if (!siguiente) return
  abrirPestana(siguiente.id)
  document.getElementById(`dashboard-tab-${siguiente.id}`)?.focus()
}

// Modal "Nueva cita" (lo abren el topbar y el estado vacío de la lista).
const nuevaCitaAbierta = ref(false)

// Voucher: se guarda una copia de la fila, así recargar la lista (o que la
// cita desaparezca de ella al moverla a otro día) no afecta al voucher abierto.
const voucherAbierto = ref(false)
const citaSeleccionada = ref<Appointment | null>(null)

// Aviso de solapamiento de la última cita creada (vacío = no se muestra).
const solapamientosCreada = ref<AgendaAppointment[]>([])
const creadaFueraDeHorario = ref(false)

function alCrearCita(cita: CitaCreada): void {
  solapamientosCreada.value = solapamientosDe(cita.avisos)
  creadaFueraDeHorario.value = cita.avisos?.fueraDeHorario ?? false
  recargarCitas()
}

function abrirVoucher(appointment: Appointment): void {
  citaSeleccionada.value = { ...appointment }
  voucherAbierto.value = true
}

// US-05: un paciente confirmó, canceló o pidió otra hora. Con el modal o el
// voucher abiertos se espera a que se cierren.
useAlHaberAlertas(
  () => recargarCitas({ silenciosa: true }),
  () => nuevaCitaAbierta.value || voucherAbierto.value,
)

// Cambios que no pasan por esta pestaña (otra pestaña, otra persona, el
// paciente cuando exista US-02.07, o cruzar la medianoche): se recarga al
// volver a la pestaña, con un mínimo entre pedidos.
function alCambiarVisibilidad(): void {
  if (document.visibilityState === 'visible') {
    void todayAppointments.reloadIfStale(REFETCH_MIN_MS)
    void proximasCitas.reloadIfStale(REFETCH_MIN_MS)
    void historialCitas.reloadIfStale(REFETCH_MIN_MS)
    void citasSinCerrar.reloadIfStale(REFETCH_MIN_MS)
    void riesgoProximas.reloadIfStale(REFETCH_MIN_MS)
    // El conteo de solicitudes lo refresca `PanelLayout` al volver el foco.
  }
}

onMounted(() => {
  recargarCitas()
  // `PanelLayout` cuenta las solicitudes al entrar al panel; al volver al
  // dashboard desde otra sección, se recuenta si el dato tiene más de 30 s.
  void solicitudesRecibidas.refreshIfStale(REFETCH_MIN_MS)
  document.addEventListener('visibilitychange', alCambiarVisibilidad)
})

onBeforeUnmount(() => {
  document.removeEventListener('visibilitychange', alCambiarVisibilidad)
})
</script>

<template>
  <main class="dashboard__main">
    <DashboardTopbar @nueva-cita="nuevaCitaAbierta = true" />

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

    <InvitacionNotificaciones />

    <div class="dashboard__tabs" role="tablist" aria-label="Secciones del Resumen">
      <button
        v-for="(tab, i) in PESTANAS"
        :id="`dashboard-tab-${tab.id}`"
        :key="tab.id"
        type="button"
        role="tab"
        class="dashboard__tab"
        :class="{ 'dashboard__tab--active': pestanaActiva === tab.id }"
        :aria-selected="pestanaActiva === tab.id"
        :aria-controls="`dashboard-panel-${tab.id}`"
        :tabindex="pestanaActiva === tab.id ? 0 : -1"
        @click="abrirPestana(tab.id)"
        @keydown="onTabKeydown($event, i)"
      >
        {{ tab.etiqueta }}
      </button>
    </div>

    <section
      v-show="pestanaActiva === 'resumen'"
      id="dashboard-panel-resumen"
      class="dashboard__panel"
      role="tabpanel"
      aria-labelledby="dashboard-tab-resumen"
    >
      <ResumenTarjetas @select="abrirVoucher" />

      <div class="dashboard__grid">
        <div class="dashboard__col-main">
          <CitasSinCerrar @select="abrirVoucher" />
          <TodayAppointments
            @select="abrirVoucher"
            @schedule="nuevaCitaAbierta = true"
            @calendar="router.push({ name: 'agenda' })"
          />
        </div>
        <div class="dashboard__col-side">
          <RiesgoResumen @ver="verRiesgo" />
          <CitasPorSemana />
          <RecordatoriosResumen />
        </div>
      </div>
    </section>

    <section
      v-show="pestanaActiva === 'riesgo'"
      id="dashboard-panel-riesgo"
      class="dashboard__panel"
      role="tabpanel"
      aria-labelledby="dashboard-tab-riesgo"
    >
      <RiesgoAusencia v-if="riesgoVisitada" ref="riesgoAusencia" @select="abrirVoucher" />
    </section>
  </main>

  <ModalNuevaCita
    :is-open="nuevaCitaAbierta"
    @close="nuevaCitaAbierta = false"
    @created="alCrearCita"
  />

  <VoucherCita
    :is-open="voucherAbierto"
    :appointment="citaSeleccionada"
    @close="voucherAbierto = false"
    @changed="recargarCitas()"
  />
</template>

<style scoped>
.dashboard__main {
  flex: 1;
  min-width: 0;
  padding: 1.75rem 2rem;
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
}
.dashboard__tabs {
  display: inline-flex;
  align-self: flex-start;
  gap: 0.25rem;
  padding: 0.25rem;
  background: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
}
.dashboard__tab {
  border: none;
  background: transparent;
  color: var(--color-text-muted);
  font: inherit;
  font-size: 0.88rem;
  font-weight: 600;
  padding: 0.5rem 0.95rem;
  border-radius: var(--radius-sm);
  cursor: pointer;
  transition: background 0.15s, color 0.15s;
}
.dashboard__tab:hover {
  color: var(--color-text);
}
.dashboard__tab--active {
  background: var(--color-primary-soft);
  color: var(--color-primary-strong);
}
.dashboard__tab:focus-visible {
  outline: 2px solid var(--color-primary);
  outline-offset: 1px;
}
.dashboard__panel {
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
}
.dashboard__grid {
  display: grid;
  grid-template-columns: 2fr 1fr;
  gap: 1.5rem;
  align-items: start;
}
.dashboard__col-main,
.dashboard__col-side {
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
}
@media (max-width: 1024px) {
  .dashboard__grid {
    grid-template-columns: 1fr;
  }
}
@media (max-width: 560px) {
  .dashboard__main {
    padding: 1.25rem 1rem;
  }
  .dashboard__tabs {
    align-self: stretch;
  }
  .dashboard__tab {
    flex: 1;
    padding: 0.5rem 0.4rem;
  }
}
</style>
