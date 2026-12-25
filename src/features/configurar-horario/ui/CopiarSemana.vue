<script setup lang="ts">
// Repite la semana visible en las siguientes (por ejemplo, todo el mes). Va
// dentro del formulario de la semana: por eso sus botones no son `submit`.
import BaseButton from '@/shared/ui/BaseButton.vue'
import { useCopiarSemana } from '../model/useCopiarSemana'

const props = defineProps<{
  lunes: string
  /** Se copia lo guardado: con cambios pendientes, primero hay que guardarlos. */
  hayCambios: boolean
  disabled: boolean
}>()

const {
  abierto,
  hasta,
  desde,
  maximo,
  disponible,
  fechaValida,
  reemplazados,
  copiando,
  error,
  exito,
  abrir,
  cerrar,
  copiar,
} = useCopiarSemana(() => props.lunes)
</script>

<template>
  <div v-if="disponible" class="copia">
    <p v-if="exito" class="copia__alerta copia__alerta--exito" role="status">{{ exito }}</p>

    <template v-if="!abierto">
      <button
        type="button"
        class="copia__link"
        :disabled="hayCambios || disabled"
        aria-describedby="copiar-semana-ayuda"
        @click="abrir"
      >
        Copiar esta semana a las siguientes
      </button>
      <p id="copiar-semana-ayuda" class="copia__texto">
        {{
          hayCambios
            ? 'Guarda primero los cambios de esta semana para poder copiarla.'
            : 'Sirve para dejar un mes completo igual, sin repetirlo semana por semana.'
        }}
      </p>
    </template>

    <template v-else>
      <label class="copia__label" for="copiar-semana-hasta">Copiar esta semana hasta el</label>
      <input
        id="copiar-semana-hasta"
        v-model="hasta"
        class="copia__input"
        type="date"
        :min="desde"
        :max="maximo"
        :disabled="copiando"
        @keydown.enter.prevent
      />
      <p v-if="!fechaValida" class="copia__texto copia__texto--error" role="alert">
        Elige una fecha posterior a esta semana y dentro de los próximos cuatro meses.
      </p>
      <p v-else class="copia__texto" role="status">
        Los días distintos de esta semana se repiten; los demás siguen tu horario habitual.
        <strong v-if="reemplazados === null">
          Se reemplazan los días distintos que ya tengas en ese período.
        </strong>
        <strong v-else-if="reemplazados === 1">
          En ese período ya tienes 1 día con horario distinto: se reemplaza.
        </strong>
        <strong v-else-if="reemplazados > 1">
          En ese período ya tienes {{ reemplazados }} días con horario distinto: se reemplazan.
        </strong>
      </p>
      <p v-if="error" class="copia__alerta copia__alerta--error" role="alert">{{ error }}</p>
      <div class="copia__acciones">
        <BaseButton
          type="button"
          variant="outline"
          :block="false"
          :disabled="copiando"
          @click="cerrar"
        >
          Cancelar
        </BaseButton>
        <BaseButton
          type="button"
          :block="false"
          :loading="copiando"
          :disabled="!fechaValida || hayCambios || disabled"
          @click="copiar"
        >
          Copiar semana
        </BaseButton>
      </div>
    </template>
  </div>
</template>

<style scoped>
.copia {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 0.4rem;
  margin-top: 1rem;
  padding-top: 1rem;
  border-top: 1px solid var(--color-border);
}
.copia__link {
  border: none;
  background: none;
  padding: 0.15rem 0;
  font: inherit;
  font-size: 0.88rem;
  font-weight: 600;
  text-align: left;
  color: var(--color-primary);
  cursor: pointer;
}
.copia__link:hover:not(:disabled) {
  text-decoration: underline;
}
.copia__link:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}
.copia__label {
  font-size: 0.88rem;
  font-weight: 600;
  color: var(--color-text);
}
.copia__input {
  padding: 0.5rem 0.6rem;
  font: inherit;
  font-size: 0.92rem;
  color: var(--color-text);
  background: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
}
.copia__input:focus {
  outline: none;
  border-color: var(--color-primary);
  box-shadow: 0 0 0 3px var(--color-primary-soft);
}
.copia__texto {
  margin: 0;
  font-size: 0.83rem;
  line-height: 1.45;
  color: var(--color-text-muted);
}
.copia__texto strong {
  color: var(--color-text);
}
.copia__texto--error {
  color: var(--color-danger);
}
.copia__alerta {
  align-self: stretch;
  margin: 0;
  padding: 0.6rem 0.8rem;
  font-size: 0.86rem;
  border-radius: var(--radius-md);
}
.copia__alerta--exito {
  color: var(--color-success);
  background: var(--color-success-soft);
}
.copia__alerta--error {
  color: var(--color-danger);
  background: var(--color-danger-soft);
}
.copia__acciones {
  display: flex;
  align-self: flex-end;
  flex-wrap: wrap;
  gap: 0.7rem;
  margin-top: 0.35rem;
}
</style>
