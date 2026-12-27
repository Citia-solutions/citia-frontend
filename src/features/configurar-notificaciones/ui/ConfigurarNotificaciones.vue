<script setup lang="ts">
// Pestaña "Notificaciones" de Mi Perfil (US-05, entrega 2): activar o desactivar
// las de ESTE dispositivo, el sonido propio con Citia a la vista y la lista de
// los demás dispositivos.
//
// El permiso del navegador se pide solo al tocar "Activar": un rechazo es difícil
// de revertir, así que antes se explica para qué es.
import { computed, onMounted, ref, watch } from 'vue'
import BaseBadge from '@/shared/ui/BaseBadge.vue'
import BaseButton from '@/shared/ui/BaseButton.vue'
import BaseCard from '@/shared/ui/BaseCard.vue'
import BaseSwitch from '@/shared/ui/BaseSwitch.vue'
import { formatearMomentoCorto } from '@/shared/lib/fecha'
import { useSessionStore } from '@/entities/session'
import {
  deleteDispositivo,
  getDispositivos,
  useDispositivoPush,
  useSonidoAlertas,
  type DispositivoPush,
} from '@/entities/alerta'

const push = useDispositivoPush()
const sonido = useSonidoAlertas()
const session = useSessionStore()

const trabajando = ref(false)
const errorAccion = ref<string | null>(null)

const sonidoActivo = computed({
  get: () => sonido.activo,
  set: (valor: boolean) => sonido.cambiar(valor),
})

async function accion(hacer: () => Promise<void>, mensaje: string): Promise<void> {
  trabajando.value = true
  errorAccion.value = null
  try {
    await hacer()
  } catch {
    errorAccion.value = mensaje
  } finally {
    trabajando.value = false
  }
}

const activar = () =>
  accion(push.activar, 'No pudimos activar las notificaciones en este dispositivo. Inténtalo de nuevo.')
const desactivar = () =>
  accion(push.desactivar, 'No pudimos desactivarlas. Revisa tu conexión e inténtalo de nuevo.')

function reintentar(): void {
  if (session.currentUser) void push.iniciar(session.currentUser.id)
}

// Los demás dispositivos -----------------------------------------------------

const dispositivos = ref<DispositivoPush[]>([])
const errorLista = ref(false)
const quitando = ref<string | null>(null)

const otros = computed(() => dispositivos.value.filter((d) => d.id !== push.dispositivoId))

async function cargarLista(): Promise<void> {
  errorLista.value = false
  try {
    dispositivos.value = await getDispositivos()
  } catch {
    errorLista.value = true
  }
}

async function quitar(dispositivo: DispositivoPush): Promise<void> {
  quitando.value = dispositivo.id
  await accion(async () => {
    await deleteDispositivo(dispositivo.id)
    dispositivos.value = dispositivos.value.filter((d) => d.id !== dispositivo.id)
  }, 'No pudimos quitar ese dispositivo. Inténtalo de nuevo.')
  quitando.value = null
}

function cuando(iso: string): string {
  const fecha = new Date(iso)
  return Number.isNaN(fecha.getTime()) ? '' : formatearMomentoCorto(fecha)
}

onMounted(() => void cargarLista())
// Al activar uno se puede haber ido el más antiguo.
watch(
  () => push.dispositivoId,
  () => void cargarLista(),
)
</script>

<template>
  <BaseCard>
    <template #header>
      <div class="notif__head">
        <h2 class="notif__title">Notificaciones en este dispositivo</h2>
        <BaseBadge v-if="push.estado === 'activo'" variant="success">Activas</BaseBadge>
      </div>
      <p class="notif__subtitle">
        Te avisamos cuando un paciente cancela, pide otra hora o te envía una solicitud, aunque
        tengas Citia cerrada. El aviso no muestra el nombre del paciente.
      </p>
    </template>

    <div class="notif__body" aria-live="polite">
      <p v-if="push.estado === 'cargando'" class="notif__text">Revisando este dispositivo…</p>

      <template v-else-if="push.estado === 'activo'">
        <p class="notif__text">
          Este dispositivo recibe las notificaciones. Si cierras sesión, dejan de llegar aquí.
        </p>
        <BaseButton variant="outline" :block="false" :loading="trabajando" @click="desactivar">
          Desactivar en este dispositivo
        </BaseButton>
      </template>

      <template v-else-if="push.estado === 'inactivo'">
        <p class="notif__text">Tu navegador te va a preguntar si permites las notificaciones.</p>
        <BaseButton :block="false" :loading="trabajando" @click="activar">
          Activar en este dispositivo
        </BaseButton>
      </template>

      <template v-else-if="push.estado === 'bloqueado'">
        <p class="notif__text">
          <strong>Las notificaciones de Citia están bloqueadas en este navegador.</strong> Para
          permitirlas, toca el ícono que está junto a la dirección de la página, busca
          «Notificaciones», elige «Permitir» y recarga. En un teléfono también pueden estar apagadas
          en los ajustes del sistema.
        </p>
      </template>

      <template v-else-if="push.estado === 'instalar'">
        <p class="notif__text">
          <strong>En iPhone y iPad hay que agregar Citia a la pantalla de inicio</strong> (iOS 16.4 o
          superior):
        </p>
        <ol class="notif__pasos">
          <li>Abre esta página en Safari y toca el botón Compartir.</li>
          <li>Elige «Agregar a inicio».</li>
          <li>Abre Citia desde el ícono nuevo, inicia sesión y vuelve a Mi perfil → Notificaciones.</li>
        </ol>
      </template>

      <p v-else-if="push.estado === 'sin_soporte'" class="notif__text">
        Este navegador no permite notificaciones. Prueba con una versión reciente de Chrome, Edge,
        Firefox o Safari, y fuera del modo incógnito.
      </p>

      <p v-else-if="push.estado === 'no_disponible'" class="notif__text">
        Las notificaciones todavía no están disponibles. Mientras tanto, tus alertas quedan en
        <RouterLink :to="{ name: 'alertas' }">Alertas</RouterLink>.
      </p>

      <template v-else>
        <p class="notif__text">No pudimos revisar las notificaciones de este dispositivo.</p>
        <BaseButton variant="outline" :block="false" @click="reintentar">Reintentar</BaseButton>
      </template>

      <p v-if="errorAccion" class="notif__error" role="alert">{{ errorAccion }}</p>
    </div>
  </BaseCard>

  <BaseCard>
    <template #header>
      <h2 class="notif__title">Sonido</h2>
    </template>
    <BaseSwitch
      v-model="sonidoActivo"
      label="Sonido con Citia abierta"
      description="Un tono corto cuando llega un aviso y tienes Citia a la vista. Vale solo para este dispositivo. Con Citia cerrada suena el tono de notificaciones del dispositivo."
    />
  </BaseCard>

  <BaseCard v-if="otros.length > 0 || errorLista">
    <template #header>
      <h2 class="notif__title">Otros dispositivos</h2>
      <p class="notif__subtitle">También reciben tus notificaciones. Quita los que ya no uses.</p>
    </template>

    <div v-if="errorLista" class="notif__body">
      <p class="notif__text">No pudimos cargar tus otros dispositivos.</p>
      <BaseButton variant="outline" :block="false" @click="cargarLista">Reintentar</BaseButton>
    </div>
    <ul v-else class="notif__lista">
      <li v-for="d in otros" :key="d.id" class="notif__fila">
        <span class="notif__dispositivo">
          <span class="notif__nombre">{{ d.nombre }}</span>
          <span class="notif__fecha">Visto por última vez: {{ cuando(d.verificadoEn) }}</span>
        </span>
        <BaseButton
          variant="outline"
          :block="false"
          :loading="quitando === d.id"
          :disabled="trabajando"
          :aria-label="`Quitar ${d.nombre}`"
          @click="quitar(d)"
        >
          Quitar
        </BaseButton>
      </li>
    </ul>
  </BaseCard>
</template>

<style scoped>
.notif__head {
  display: flex;
  align-items: center;
  gap: 0.6rem;
  flex-wrap: wrap;
}
.notif__title {
  margin: 0;
  font-size: 1rem;
  font-weight: 700;
  color: var(--color-text);
}
.notif__subtitle {
  margin: 0.25rem 0 0;
  max-width: 64ch;
  font-size: 0.85rem;
  color: var(--color-text-muted);
}
.notif__body {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 0.9rem;
}
.notif__text {
  margin: 0;
  max-width: 64ch;
  font-size: 0.9rem;
  line-height: 1.5;
  color: var(--color-text);
}
.notif__pasos {
  margin: 0;
  padding-left: 1.2rem;
  max-width: 64ch;
  font-size: 0.9rem;
  line-height: 1.6;
  color: var(--color-text);
}
.notif__error {
  margin: 0;
  padding: 0.6rem 0.8rem;
  font-size: 0.86rem;
  color: var(--color-danger);
  background: var(--color-danger-soft);
  border-radius: var(--radius-md);
}
.notif__lista {
  margin: 0;
  padding: 0;
  list-style: none;
}
.notif__fila {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  padding: 0.75rem 0;
}
.notif__fila + .notif__fila {
  border-top: 1px solid var(--color-border);
}
.notif__dispositivo {
  display: flex;
  flex-direction: column;
  gap: 0.15rem;
  min-width: 0;
}
.notif__nombre {
  font-size: 0.92rem;
  font-weight: 600;
  color: var(--color-text);
}
.notif__fecha {
  font-size: 0.8rem;
  color: var(--color-text-muted);
}
@media (max-width: 560px) {
  .notif__body :deep(.btn) {
    width: 100%;
  }
}
</style>
