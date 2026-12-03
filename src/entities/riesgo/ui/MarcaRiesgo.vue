<script setup lang="ts">
// Marca pequeña del riesgo de una cita (US-07.02): SOLO para medio (amarilla) y
// alto (roja); con bajo, o sin nivel, no pinta nada. La usan la fila de "Citas
// de hoy", el voucher y la pestaña "Riesgo de ausencia". Presentacional: el
// nivel lo calcula el backend. Habla de la cita, nunca de la persona.
import { computed } from 'vue'
import { descripcionRiesgo, ETIQUETA_NIVEL, llevaMarca } from '../model/presentacion'
import type { MotivoRiesgo, NivelRiesgo } from '../model/types'

const props = withDefaults(
  defineProps<{
    nivel: NivelRiesgo | null | undefined
    /** Para el `title` (al pasar el mouse) y el nombre accesible. */
    motivos?: readonly MotivoRiesgo[]
    /** Solo un punto, sin texto (filas estrechas). El texto queda en el nombre accesible. */
    compacta?: boolean
  }>(),
  { motivos: () => [], compacta: false },
)

const visible = computed(() => llevaMarca(props.nivel))
const descripcion = computed(() => (props.nivel ? descripcionRiesgo(props.nivel, props.motivos) : ''))
</script>

<template>
  <span
    v-if="visible && nivel"
    class="marca"
    :class="[`marca--${nivel}`, { 'marca--compacta': compacta }]"
    :title="descripcion"
    role="img"
    :aria-label="descripcion"
  >
    <span class="marca__punto" aria-hidden="true" />
    <span v-if="!compacta" class="marca__texto" aria-hidden="true">{{ ETIQUETA_NIVEL[nivel] }}</span>
  </span>
</template>

<style scoped>
.marca {
  display: inline-flex;
  align-items: center;
  gap: 0.3rem;
  padding: 0.12rem 0.5rem;
  border-radius: var(--radius-full);
  font-size: 0.72rem;
  font-weight: 700;
  line-height: 1.3;
  white-space: nowrap;
}
.marca--compacta {
  padding: 0.2rem;
}
.marca__punto {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: currentColor;
  flex-shrink: 0;
}
.marca--medio {
  color: var(--color-warning);
  background: var(--color-warning-soft);
}
.marca--alto {
  color: var(--color-danger);
  background: var(--color-danger-soft);
}
</style>
