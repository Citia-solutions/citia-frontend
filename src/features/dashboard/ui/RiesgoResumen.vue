<script setup lang="ts">
// Card "Citas en riesgo" del Resumen (US-07.02): "Hoy: 1 alto · 4 medio · 12 en
// orden" y lo mismo para mañana, más discreto. Alto y medio se destacan; las de
// riesgo bajo solo se cuentan ("en orden"). "Ver detalle" emite `ver` y la
// página abre la pestaña "Riesgo de ausencia": este widget no sabe que existe.
//
// Lee del store `useRiesgoProximasCitas` (hoy y mañana; quién lo recarga lo
// decide la página). Con el cálculo apagado en el backend (`activo: false`) o
// antes de la primera respuesta, no se muestra. Solo informa: no hace nada solo.
import { computed } from 'vue'
import BaseCard from '@/shared/ui/BaseCard.vue'
import { fechaEnClinicaISO } from '@/shared/lib/fecha'
import { contarPorNivel, textoConteo, useRiesgoProximasCitas, type ConteoRiesgo } from '@/entities/riesgo'

const emit = defineEmits<{
  /** El profesional pidió ver la pestaña "Riesgo de ausencia". */
  ver: []
}>()

const store = useRiesgoProximasCitas()

/** Se muestra con el cálculo activo, o si la primera carga falló (para poder reintentar). */
const visible = computed(() => store.activo === true || (store.error !== null && !store.loaded))

function conteoDelDia(esHoy: boolean): ConteoRiesgo {
  return contarPorNivel(
    store.citas
      .filter((c) => (fechaEnClinicaISO(new Date(c.inicio)) === store.hoy) === esHoy)
      .map((c) => c.nivel),
  )
}

const hoy = computed(() => conteoDelDia(true))
const manana = computed(() => conteoDelDia(false))

function total(c: ConteoRiesgo): number {
  return c.alto + c.medio + c.bajo
}

function linea(c: ConteoRiesgo): string {
  return total(c) === 0 ? 'no quedan citas por delante' : textoConteo(c)
}
</script>

<template>
  <BaseCard v-if="visible">
    <template #header>
      <div class="riesgo__head">
        <h2 class="riesgo__title">Citas en riesgo</h2>
        <button v-if="store.loaded" type="button" class="riesgo__head-action" @click="emit('ver')">
          Ver detalle
        </button>
      </div>
    </template>

    <div v-if="!store.loaded" class="riesgo__state" role="alert">
      <p class="riesgo__muted">{{ store.error }}</p>
      <button type="button" class="riesgo__retry" :disabled="store.loading" @click="store.reload()">
        Reintentar
      </button>
    </div>

    <template v-else>
      <p class="riesgo__dia">
        <span class="riesgo__dia-nombre">Hoy:</span>
        <span v-if="hoy.alto > 0" class="riesgo__n riesgo__n--alto">{{ hoy.alto }} alto</span>
        <span v-if="hoy.medio > 0" class="riesgo__n riesgo__n--medio">{{ hoy.medio }} medio</span>
        <span class="riesgo__resto">
          <template v-if="total(hoy) === 0">no quedan citas por delante</template>
          <template v-else>{{ hoy.bajo }} en orden</template>
        </span>
      </p>
      <p class="riesgo__dia riesgo__dia--manana">Mañana: {{ linea(manana) }}</p>
      <p v-if="store.error" class="riesgo__aviso" role="alert">
        {{ store.error }} Mostramos el último cálculo.
      </p>
    </template>
  </BaseCard>
</template>

<style scoped>
.riesgo__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
}
.riesgo__title {
  margin: 0;
  font-size: 1.05rem;
  font-weight: 700;
  color: var(--color-text);
}
.riesgo__head-action {
  flex-shrink: 0;
  border: none;
  background: var(--color-surface-muted);
  color: var(--color-text);
  font-size: 0.82rem;
  font-weight: 600;
  padding: 0.45rem 0.8rem;
  border-radius: var(--radius-sm);
  cursor: pointer;
}
.riesgo__head-action:hover {
  background: var(--color-border);
}
.riesgo__dia {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.4rem;
  margin: 0;
  font-size: 0.95rem;
  color: var(--color-text);
}
.riesgo__dia-nombre {
  font-weight: 700;
}
.riesgo__n {
  padding: 0.1rem 0.5rem;
  border-radius: var(--radius-full);
  font-size: 0.85rem;
  font-weight: 700;
}
.riesgo__n--alto {
  color: var(--color-danger);
  background: var(--color-danger-soft);
}
.riesgo__n--medio {
  color: var(--color-warning);
  background: var(--color-warning-soft);
}
.riesgo__resto {
  color: var(--color-text-muted);
  font-size: 0.88rem;
}
.riesgo__dia--manana {
  margin-top: 0.5rem;
  font-size: 0.85rem;
  color: var(--color-text-muted);
}
.riesgo__state {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 0.5rem;
}
.riesgo__muted {
  margin: 0;
  font-size: 0.88rem;
  color: var(--color-text-muted);
}
.riesgo__retry {
  border: none;
  background: transparent;
  padding: 0;
  color: var(--color-primary);
  font: inherit;
  font-size: 0.85rem;
  font-weight: 600;
  cursor: pointer;
}
.riesgo__retry:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}
.riesgo__aviso {
  margin: 0.6rem 0 0;
  font-size: 0.8rem;
  color: var(--color-danger);
}
</style>
