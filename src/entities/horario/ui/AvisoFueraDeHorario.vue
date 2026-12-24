<script setup lang="ts">
// La cita que se acaba de guardar quedó fuera del horario de atención
// (`avisos.fueraDeHorario` del backend). Como el aviso de solapamiento: no
// bloquea nada, la operación ya se hizo.
withDefaults(defineProps<{ visible: boolean; dismissible?: boolean }>(), { dismissible: false })
const emit = defineEmits<{ dismiss: [] }>()
</script>

<template>
  <div v-if="visible" class="fuera" role="status">
    <p class="fuera__text">
      <strong>La cita quedó fuera de tu horario de atención.</strong> Ya está guardada; si no fue
      intencional, reagéndala.
    </p>
    <button v-if="dismissible" type="button" class="fuera__close" @click="emit('dismiss')">
      Descartar
    </button>
  </div>
</template>

<style scoped>
.fuera {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
  padding: 0.7rem 0.9rem;
  background: var(--color-warning-soft);
  border-radius: var(--radius-md);
}
.fuera__text {
  margin: 0;
  font-size: 0.86rem;
  line-height: 1.45;
  color: var(--color-text);
}
.fuera__close {
  flex-shrink: 0;
  border: none;
  background: none;
  padding: 0.2rem;
  font: inherit;
  font-size: 0.82rem;
  font-weight: 600;
  color: var(--color-text);
  text-decoration: underline;
  cursor: pointer;
}
</style>
