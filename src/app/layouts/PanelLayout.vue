<script setup lang="ts">
// Layout del panel del profesional: sidebar fijo + la vista activa (Resumen,
// Agenda, Solicitudes). Lo monta el router como ruta padre de las vistas
// autenticadas, así el sidebar no se re-crea al navegar entre ellas.
//
// Vive en `app` porque compone varias páginas; cada página sigue componiendo
// sus propios features (modales, voucher) y decide cuándo recargar.
import { onBeforeUnmount, onMounted, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAlHaberAlertas, useDispositivoPush, useResumenAlertas } from '@/entities/alerta'
import { useSessionStore } from '@/entities/session'
import { useSolicitudesRecibidas } from '@/entities/solicitud'
import { prepararSonido } from '@/shared/lib/sonido'
import PanelSidebar from './PanelSidebar.vue'

/** Mínimo entre refetches automáticos del contador al volver el foco. */
const REFETCH_MIN_MS = 30_000

const session = useSessionStore()
const recibidas = useSolicitudesRecibidas()
const alertas = useResumenAlertas()
const push = useDispositivoPush()
const route = useRoute()
const router = useRouter()

// Solicitudes nuevas llegan por el enlace público sin que nadie en esta pestaña
// haga nada: se recuenta al entrar, al volver a la pestaña y cuando la consulta
// de alertas trae algo nuevo (US-05).
function alCambiarVisibilidad(): void {
  if (document.visibilityState === 'visible') void recibidas.refreshIfStale(REFETCH_MIN_MS)
}

useAlHaberAlertas(() => void recibidas.refresh())

// La consulta periódica de alertas vive mientras el panel está montado y hay
// sesión: al cerrarla se detiene enseguida, sin esperar a que cargue el login.
watch(
  () => session.isAuthenticated,
  (hay) => {
    if (hay) return
    alertas.detener()
    push.detener()
  },
)

// Se llegó tocando una notificación (`?alerta=<id>`, lo agrega `sw.js`): se marca
// leída, como al tocarla en el historial, y el parámetro sale de la URL.
watch(
  () => route.query.alerta,
  (valor) => {
    if (valor === undefined) return
    const id = Array.isArray(valor) ? valor[0] : valor
    // Si falla, solo queda sin leer.
    if (id) void alertas.marcarLeidas({ ids: [id] }).catch(() => undefined)
    const query = { ...route.query }
    delete query.alerta
    void router.replace({ query, hash: route.hash })
  },
  { immediate: true },
)

/** El tono propio necesita un primer toque en la página. */
let soltarSonido: (() => void) | undefined

onMounted(() => {
  void recibidas.refresh()
  alertas.iniciar()
  if (session.currentUser) void push.iniciar(session.currentUser.id)
  soltarSonido = prepararSonido()
  document.addEventListener('visibilitychange', alCambiarVisibilidad)
})

onBeforeUnmount(() => {
  alertas.detener()
  push.detener()
  soltarSonido?.()
  document.removeEventListener('visibilitychange', alCambiarVisibilidad)
})
</script>

<template>
  <div class="panel">
    <PanelSidebar />
    <RouterView />
  </div>
</template>

<style scoped>
.panel {
  display: flex;
  align-items: flex-start;
  min-height: 100vh;
  background: var(--color-bg);
}
</style>
