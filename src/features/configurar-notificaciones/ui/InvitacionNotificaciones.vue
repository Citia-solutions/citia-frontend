<script setup lang="ts">
// Invitación del Resumen a activar las notificaciones (US-05, entrega 2). Solo
// explica y lleva a Mi perfil → Notificaciones: el permiso se pide allá. Al
// cerrarla no vuelve a aparecer en este navegador para esa persona.
import { computed, ref } from 'vue'
import { useSessionStore } from '@/entities/session'
import { useDispositivoPush } from '@/entities/alerta'

const CLAVE = 'citia.push.invitacionCerrada'

const push = useDispositivoPush()
const session = useSessionStore()

const cerradaPara = ref(localStorage.getItem(CLAVE))

const visible = computed(
  () =>
    (push.estado === 'inactivo' || push.estado === 'instalar') &&
    session.currentUser !== null &&
    cerradaPara.value !== session.currentUser.id,
)

function cerrar(): void {
  const id = session.currentUser?.id
  if (!id) return
  localStorage.setItem(CLAVE, id)
  cerradaPara.value = id
}
</script>

<template>
  <section v-if="visible" class="invitacion" aria-label="Activar notificaciones">
    <p class="invitacion__text">
      <strong>Entérate aunque tengas Citia cerrada.</strong> Recibe una notificación cuando un
      paciente cancele, pida otra hora o te envíe una solicitud.
    </p>
    <div class="invitacion__acciones">
      <RouterLink
        class="invitacion__activar"
        :to="{ name: 'perfil', query: { pestana: 'notificaciones' } }"
      >
        Activar notificaciones
      </RouterLink>
      <button type="button" class="invitacion__cerrar" @click="cerrar">Ahora no</button>
    </div>
  </section>
</template>

<style scoped>
.invitacion {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  flex-wrap: wrap;
  padding: 0.8rem 1rem;
  background: var(--color-info-soft);
  border-radius: var(--radius-md);
}
.invitacion__text {
  flex: 1 1 320px;
  margin: 0;
  font-size: 0.88rem;
  line-height: 1.45;
  color: var(--color-text);
}
.invitacion__acciones {
  display: flex;
  align-items: center;
  gap: 0.9rem;
}
.invitacion__activar {
  padding: 0.5rem 0.9rem;
  font-size: 0.86rem;
  font-weight: 600;
  color: #fff;
  text-decoration: none;
  background: var(--color-primary);
  border-radius: var(--radius-md);
}
.invitacion__activar:hover {
  background: var(--color-primary-strong);
}
.invitacion__cerrar {
  border: none;
  background: none;
  padding: 0.3rem;
  font: inherit;
  font-size: 0.84rem;
  font-weight: 600;
  color: var(--color-text-muted);
  cursor: pointer;
}
.invitacion__cerrar:hover {
  color: var(--color-text);
  text-decoration: underline;
}
.invitacion__activar:focus-visible,
.invitacion__cerrar:focus-visible {
  outline: 2px solid var(--color-primary);
  outline-offset: 2px;
}
</style>
