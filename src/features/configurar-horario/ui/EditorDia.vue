<script setup lang="ts">
// Una fila del horario: el día, si se atiende, y de 1 a 3 tramos. Lo usan el
// horario habitual y la semana con horario distinto.
import { computed, useId } from 'vue'
import type { Tramo } from '@/entities/horario'
import {
  copiarTramos,
  errorTramos,
  OPCIONES_DESDE,
  OPCIONES_HASTA,
  siguienteTramo,
  TRAMO_INICIAL,
} from '../model/reglas'

const props = withDefaults(
  defineProps<{
    /** 'Lunes' o 'Lunes 4 de enero'. */
    titulo: string
    tramos: Tramo[]
    disabled?: boolean
  }>(),
  { disabled: false },
)

const emit = defineEmits<{ cambiar: [tramos: Tramo[]] }>()

const id = useId()
const error = computed(() => errorTramos(props.tramos))
const propuesto = computed(() => siguienteTramo(props.tramos))

function alternar(e: Event): void {
  const atiende = (e.target as HTMLInputElement).checked
  emit('cambiar', atiende ? [{ ...TRAMO_INICIAL }] : [])
}

function editar(indice: number, campo: keyof Tramo, e: Event): void {
  const copia = copiarTramos(props.tramos)
  copia[indice]![campo] = (e.target as HTMLSelectElement).value
  emit('cambiar', copia)
}

function quitar(indice: number): void {
  emit('cambiar', copiarTramos(props.tramos).filter((_, i) => i !== indice))
}

function agregar(): void {
  if (propuesto.value) emit('cambiar', [...copiarTramos(props.tramos), propuesto.value])
}
</script>

<template>
  <div class="dia" role="group" :aria-labelledby="`${id}-titulo`">
    <label class="dia__cabecera">
      <input
        type="checkbox"
        class="dia__check"
        :checked="tramos.length > 0"
        :disabled="disabled"
        @change="alternar"
      />
      <span :id="`${id}-titulo`" class="dia__titulo">{{ titulo }}</span>
    </label>

    <div class="dia__tramos">
      <p v-if="tramos.length === 0" class="dia__cerrado">No atiendo</p>
      <div v-for="(tramo, i) in tramos" :key="i" class="dia__tramo">
        <select
          class="dia__hora"
          :value="tramo.desde"
          :disabled="disabled"
          :aria-label="`${titulo}: atiendo desde`"
          @change="editar(i, 'desde', $event)"
        >
          <option v-for="hora in OPCIONES_DESDE" :key="hora" :value="hora">{{ hora }}</option>
        </select>
        <span class="dia__sep">a</span>
        <select
          class="dia__hora"
          :value="tramo.hasta"
          :disabled="disabled"
          :aria-label="`${titulo}: atiendo hasta`"
          @change="editar(i, 'hasta', $event)"
        >
          <option v-for="hora in OPCIONES_HASTA" :key="hora" :value="hora">{{ hora }}</option>
        </select>
        <button
          v-if="tramos.length > 1 && !disabled"
          type="button"
          class="dia__link"
          :aria-label="`${titulo}: quitar el tramo de ${tramo.desde} a ${tramo.hasta}`"
          @click="quitar(i)"
        >
          Quitar
        </button>
      </div>
      <p v-if="error" class="dia__error" role="alert">{{ error }}</p>
    </div>

    <div class="dia__acciones">
      <button
        v-if="tramos.length > 0 && propuesto && !disabled"
        type="button"
        class="dia__link"
        :aria-label="`${titulo}: agregar otro tramo`"
        @click="agregar"
      >
        + Agregar tramo
      </button>
      <slot />
    </div>
  </div>
</template>

<style scoped>
.dia {
  display: grid;
  grid-template-columns: 12.5rem 1fr auto;
  gap: 0.75rem;
  align-items: start;
  padding: 0.75rem 0;
  border-top: 1px solid var(--color-border);
}
.dia:first-child {
  border-top: none;
}
.dia__cabecera {
  display: flex;
  align-items: center;
  gap: 0.55rem;
  min-height: 2.4rem;
  cursor: pointer;
}
.dia__check {
  width: 17px;
  height: 17px;
  flex-shrink: 0;
  accent-color: var(--color-primary);
}
.dia__titulo {
  font-size: 0.92rem;
  font-weight: 600;
  color: var(--color-text);
}
.dia__tramos {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  min-width: 0;
}
.dia__cerrado {
  margin: 0;
  line-height: 2.4rem;
  font-size: 0.88rem;
  color: var(--color-text-muted);
}
.dia__tramo {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}
.dia__hora {
  padding: 0.5rem 0.6rem;
  font: inherit;
  font-size: 0.92rem;
  color: var(--color-text);
  background: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
}
.dia__hora:focus {
  outline: none;
  border-color: var(--color-primary);
  box-shadow: 0 0 0 3px var(--color-primary-soft);
}
.dia__hora:disabled {
  opacity: 0.6;
}
.dia__sep {
  font-size: 0.88rem;
  color: var(--color-text-muted);
}
.dia__error {
  margin: 0;
  font-size: 0.8rem;
  color: var(--color-danger);
}
.dia__acciones {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  justify-content: center;
  gap: 0.35rem;
  min-height: 2.4rem;
  white-space: nowrap;
}
.dia__link,
.dia__acciones :slotted(button) {
  border: none;
  background: none;
  padding: 0.15rem;
  font: inherit;
  font-size: 0.83rem;
  font-weight: 600;
  color: var(--color-primary);
  cursor: pointer;
}
.dia__link:hover,
.dia__acciones :slotted(button:hover) {
  text-decoration: underline;
}
@media (max-width: 640px) {
  .dia {
    grid-template-columns: 1fr;
    gap: 0.35rem;
  }
  .dia__acciones {
    flex-flow: row wrap;
    align-items: center;
    justify-content: flex-start;
    min-height: 0;
    gap: 0.35rem 1rem;
  }
}
</style>
