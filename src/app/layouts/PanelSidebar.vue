<script setup lang="ts">
// Sidebar fijo del panel del profesional (lo pinta `PanelLayout` en todas las
// vistas autenticadas). Marca + nombre de la clínica, navegación y perfil con
// "Cerrar sesión".
//
// Solo muestra lo que funciona. Las píldoras son reales: cuántas solicitudes
// esperan respuesta y cuántas alertas están sin leer (US-05). Usuario, rol y
// clínica salen de la sesión (respuesta del login, restaurada al recargar, y
// refrescada por Mi Perfil: el nombre cambia sin recargar).
//
// US-10: a Mi Perfil se llega por el ítem "Mi perfil" de la sección Cuenta y
// por el bloque avatar + nombre + rol, que es un enlace; "Cerrar sesión" queda
// fuera del enlace (F1). "Contactar soporte" abre el modal de
// `features/contactar-soporte` desde cualquier pantalla del panel (F2).
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import BaseAvatar from '@/shared/ui/BaseAvatar.vue'
import BaseLogo from '@/shared/ui/BaseLogo.vue'
import { roleLabel, useSessionStore } from '@/entities/session'
import { useSolicitudesRecibidas } from '@/entities/solicitud'
import { useDispositivoPush, useResumenAlertas } from '@/entities/alerta'
import { ContactarSoporteModal } from '@/features/contactar-soporte'
import { cerrarSesion } from '@/app/router/cerrarSesion'
import ConfirmarCerrarSesion from './ConfirmarCerrarSesion.vue'

const router = useRouter()
const session = useSessionStore()
const recibidas = useSolicitudesRecibidas()
const alertas = useResumenAlertas()
const push = useDispositivoPush()

const user = computed(() => session.currentUser)
/** Nombre para el perfil; si el backend no mandó nombre, el correo. */
const displayName = computed(() => user.value?.name.trim() || user.value?.email || '')

/** Muestra la confirmación antes de cerrar sesión. */
const confirmarSalir = ref(false)
const cerrando = ref(false)

function salir(): void {
  confirmarSalir.value = true
}

/**
 * Cierre a propósito: deja de avisar en este dispositivo antes de borrar el token
 * (US-05). Un token vencido no pasa por aquí, así que no da de baja nada.
 */
async function confirmarCierre(): Promise<void> {
  if (cerrando.value) return
  cerrando.value = true
  await push.alCerrarSesion()
  cerrarSesion(router)
}

/** Modal "Contactar soporte" (F2). */
const soporteAbierto = ref(false)
</script>

<template>
  <aside class="sidebar">
    <!-- Marca: logotipo y clínica; colapsado, solo el isotipo -->
    <div class="sidebar__brand">
      <BaseLogo class="sidebar__logotipo" :alto="30" />
      <BaseLogo class="sidebar__isotipo" variante="isotipo" :alto="30" />
      <span v-if="user?.tenantNombre" class="sidebar__brand-sub" :title="user.tenantNombre">
        {{ user.tenantNombre }}
      </span>
    </div>

    <!-- Navegación principal -->
    <nav class="sidebar__nav">
      <span class="sidebar__label">PRINCIPAL</span>

      <RouterLink :to="{ name: 'home' }" class="sidebar__item" exact-active-class="sidebar__item--active">
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2">
          <rect x="3" y="3" width="7" height="9" rx="1" />
          <rect x="14" y="3" width="7" height="5" rx="1" />
          <rect x="14" y="12" width="7" height="9" rx="1" />
          <rect x="3" y="16" width="7" height="5" rx="1" />
        </svg>
        <span>Resumen</span>
      </RouterLink>

      <RouterLink :to="{ name: 'agenda' }" class="sidebar__item" active-class="sidebar__item--active">
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2">
          <rect x="3" y="4" width="18" height="18" rx="2" />
          <path d="M16 2v4M8 2v4M3 10h18" />
        </svg>
        <span>Agenda</span>
      </RouterLink>

      <RouterLink :to="{ name: 'horario' }" class="sidebar__item" active-class="sidebar__item--active">
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2">
          <circle cx="12" cy="12" r="9" />
          <path d="M12 7v5l3 2" />
        </svg>
        <span>Horario</span>
      </RouterLink>

      <RouterLink :to="{ name: 'solicitudes' }" class="sidebar__item" active-class="sidebar__item--active">
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M22 12h-6l-2 3h-4l-2-3H2" />
          <path d="M5.5 5.1 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.5-6.9A2 2 0 0 0 16.7 4H7.3a2 2 0 0 0-1.8 1.1z" />
        </svg>
        <span>Solicitudes</span>
        <span
          v-if="recibidas.etiqueta"
          class="sidebar__pill"
          :aria-label="`${recibidas.etiqueta} por responder`"
        >
          {{ recibidas.etiqueta }}
        </span>
      </RouterLink>

      <RouterLink
        :to="{ name: 'alertas' }"
        class="sidebar__item"
        active-class="sidebar__item--active"
        title="Alertas"
        :aria-label="alertas.etiqueta ? `Alertas: ${alertas.etiqueta} sin leer` : 'Alertas'"
      >
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
          <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
        </svg>
        <span>Alertas</span>
        <span v-if="alertas.etiqueta" class="sidebar__pill">{{ alertas.etiqueta }}</span>
      </RouterLink>

      <!-- Sobre: los recordatorios salen por correo (la campana es de Alertas). -->
      <RouterLink :to="{ name: 'recordatorios' }" class="sidebar__item" active-class="sidebar__item--active">
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2">
          <rect x="3" y="5" width="18" height="14" rx="2" />
          <path d="m3 7 9 6 9-6" />
        </svg>
        <span>Recordatorios</span>
      </RouterLink>

      <span class="sidebar__label sidebar__label--section">CUENTA</span>

      <RouterLink
        :to="{ name: 'perfil' }"
        class="sidebar__item"
        active-class="sidebar__item--active"
        title="Mi perfil"
        aria-label="Mi perfil"
      >
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2">
          <circle cx="12" cy="8" r="4" />
          <path d="M4 21a8 8 0 0 1 16 0" />
        </svg>
        <span>Mi perfil</span>
      </RouterLink>

      <button
        type="button"
        class="sidebar__item sidebar__item--button"
        title="Contactar soporte"
        aria-label="Contactar soporte"
        aria-haspopup="dialog"
        @click="soporteAbierto = true"
      >
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2">
          <circle cx="12" cy="12" r="10" />
          <path d="M9.1 9a3 3 0 0 1 5.8 1c0 2-3 3-3 3" />
          <path d="M12 17h.01" />
        </svg>
        <span>Contactar soporte</span>
      </button>
    </nav>

    <!-- Perfil (enlace a Mi perfil) + cerrar sesión, fuera del enlace -->
    <div v-if="user" class="sidebar__profile">
      <RouterLink
        :to="{ name: 'perfil' }"
        class="sidebar__profile-link"
        active-class="sidebar__profile-link--active"
        :title="`Mi perfil: ${displayName}`"
      >
        <span class="sidebar__sr">Mi perfil:</span>
        <BaseAvatar :name="displayName" :size="38" />
        <span class="sidebar__profile-text">
          <span class="sidebar__profile-name">{{ displayName }}</span>
          <span class="sidebar__profile-role">{{ roleLabel(user.role) }}</span>
        </span>
      </RouterLink>
      <button
        type="button"
        class="sidebar__logout"
        aria-label="Cerrar sesión"
        title="Cerrar sesión"
        @click="salir"
      >
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
          <path d="m16 17 5-5-5-5" />
          <path d="M21 12H9" />
        </svg>
      </button>
    </div>
  </aside>

  <ConfirmarCerrarSesion
    :is-open="confirmarSalir"
    @close="confirmarSalir = false"
    @confirm="confirmarCierre"
  />

  <ContactarSoporteModal :is-open="soporteAbierto" @close="soporteAbierto = false" />
</template>

<style scoped>
.sidebar {
  width: 248px;
  flex-shrink: 0;
  height: 100vh;
  position: sticky;
  top: 0;
  background: var(--color-sidebar);
  color: var(--color-sidebar-text);
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
  padding: 1.25rem 1rem;
  overflow-y: auto;
}
.sidebar__brand {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 0.4rem;
  min-width: 0;
}
.sidebar__isotipo {
  display: none;
}
.sidebar__brand-sub {
  max-width: 100%;
  font-size: 0.75rem;
  color: var(--color-sidebar-text-muted);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.sidebar__nav {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
}
.sidebar__label {
  font-size: 0.68rem;
  font-weight: 600;
  letter-spacing: 0.08em;
  color: var(--color-sidebar-text-muted);
  margin-bottom: 0.4rem;
}
.sidebar__item {
  display: flex;
  align-items: center;
  gap: 0.7rem;
  padding: 0.6rem 0.7rem;
  border-radius: var(--radius-sm);
  color: var(--color-sidebar-text-muted);
  text-decoration: none;
  font-size: 0.9rem;
  font-weight: 500;
  transition: background 0.15s, color 0.15s;
}
.sidebar__item:hover {
  background: var(--color-sidebar-surface);
  color: var(--color-sidebar-text);
}
.sidebar__item--active {
  background: var(--color-sidebar-active);
  color: var(--color-sidebar-text);
}
.sidebar__item span:first-of-type {
  flex: 1;
}
/* Contador: solicitudes por responder y alertas sin leer. */
.sidebar__pill {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 20px;
  height: 20px;
  padding: 0 0.35rem;
  border-radius: var(--radius-full);
  background: var(--color-primary);
  color: #fff;
  font-size: 0.72rem;
  font-weight: 700;
}
.sidebar__profile {
  margin-top: auto;
  display: flex;
  align-items: center;
  gap: 0.6rem;
  padding-top: 0.5rem;
}
.sidebar__profile-text {
  display: flex;
  flex-direction: column;
  flex: 1;
  min-width: 0;
}
.sidebar__profile-name {
  font-size: 0.85rem;
  font-weight: 600;
  color: var(--color-sidebar-text);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.sidebar__profile-role {
  font-size: 0.75rem;
  color: var(--color-sidebar-text-muted);
}
.sidebar__logout {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 34px;
  height: 34px;
  flex-shrink: 0;
  padding: 0;
  border: none;
  border-radius: var(--radius-sm);
  background: transparent;
  color: var(--color-sidebar-text-muted);
  cursor: pointer;
  transition: background 0.15s, color 0.15s;
}
.sidebar__logout:hover {
  background: var(--color-sidebar-surface);
  color: var(--color-sidebar-text);
}
.sidebar__logout:focus-visible {
  outline: 2px solid var(--color-primary);
  outline-offset: 2px;
}
/* US-10: sección Cuenta (Mi perfil y Contactar soporte). */
.sidebar__label--section {
  margin-top: 0.9rem;
}
/* "Contactar soporte" abre un modal: es un botón con el aspecto de un ítem. */
.sidebar__item--button {
  width: 100%;
  border: none;
  background: transparent;
  font-family: inherit;
  line-height: inherit;
  text-align: left;
  cursor: pointer;
}
.sidebar__item--button:focus-visible {
  outline: 2px solid var(--color-primary);
  outline-offset: 2px;
}
/* El bloque avatar + nombre + rol es un enlace a Mi perfil (F1). */
.sidebar__profile-link {
  display: flex;
  align-items: center;
  gap: 0.6rem;
  flex: 1;
  min-width: 0;
  padding: 0.35rem;
  margin: -0.35rem;
  border-radius: var(--radius-sm);
  color: inherit;
  text-decoration: none;
  transition: background 0.15s;
}
.sidebar__profile-link:hover,
.sidebar__profile-link--active {
  background: var(--color-sidebar-surface);
}
.sidebar__profile-link:focus-visible {
  outline: 2px solid var(--color-primary);
  outline-offset: 2px;
}
.sidebar__sr {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip: rect(0 0 0 0);
  white-space: nowrap;
}
@media (max-width: 860px) {
  .sidebar {
    width: 72px;
    padding: 1.25rem 0.6rem;
  }
  .sidebar__logotipo,
  .sidebar__brand-sub,
  .sidebar__item span,
  .sidebar__profile-text {
    display: none;
  }
  .sidebar__brand {
    align-items: center;
  }
  .sidebar__isotipo {
    display: block;
  }
  .sidebar__item {
    position: relative;
    justify-content: center;
  }
  /* Colapsado: la píldora queda como contador en la esquina del ícono. */
  .sidebar__item .sidebar__pill {
    display: inline-flex;
    position: absolute;
    top: 2px;
    right: 2px;
    min-width: 16px;
    height: 16px;
    font-size: 0.6rem;
  }
  /* Colapsado: avatar arriba y "Cerrar sesión" debajo, centrados. */
  .sidebar__profile {
    flex-direction: column;
  }
  .sidebar__profile-link {
    flex: none;
    justify-content: center;
    margin: 0;
  }
  .sidebar__item--button {
    text-align: center;
  }
}
</style>
