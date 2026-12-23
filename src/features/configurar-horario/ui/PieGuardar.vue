<script setup lang="ts">
// Mensajes y botones al pie de cada tarjeta del horario.
import BaseButton from '@/shared/ui/BaseButton.vue'

defineProps<{
  hayCambios: boolean
  hayErrores: boolean
  guardando: boolean
  exito: string | null
  error: string | null
  textoGuardar: string
}>()
const emit = defineEmits<{ descartar: [] }>()
</script>

<template>
  <div class="pie">
    <p v-if="exito" class="pie__alerta pie__alerta--exito" role="status">{{ exito }}</p>
    <p v-if="error" class="pie__alerta pie__alerta--error" role="alert">{{ error }}</p>
    <div class="pie__acciones">
      <span v-if="hayCambios" class="pie__pendiente">Tienes cambios sin guardar.</span>
      <BaseButton
        type="button"
        variant="outline"
        :block="false"
        :disabled="!hayCambios || guardando"
        @click="emit('descartar')"
      >
        Descartar
      </BaseButton>
      <BaseButton
        type="submit"
        :block="false"
        :loading="guardando"
        :disabled="!hayCambios || hayErrores"
      >
        {{ textoGuardar }}
      </BaseButton>
    </div>
  </div>
</template>

<style scoped>
.pie {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
  margin-top: 1rem;
}
.pie__alerta {
  margin: 0;
  padding: 0.6rem 0.8rem;
  font-size: 0.86rem;
  border-radius: var(--radius-md);
}
.pie__alerta--exito {
  color: var(--color-success);
  background: var(--color-success-soft);
}
.pie__alerta--error {
  color: var(--color-danger);
  background: var(--color-danger-soft);
}
.pie__acciones {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 0.7rem;
  flex-wrap: wrap;
}
.pie__pendiente {
  margin-right: auto;
  font-size: 0.82rem;
  color: var(--color-text-muted);
}
@media (max-width: 640px) {
  .pie__pendiente {
    flex-basis: 100%;
  }
  .pie__acciones :deep(.btn) {
    flex: 1;
  }
}
</style>
