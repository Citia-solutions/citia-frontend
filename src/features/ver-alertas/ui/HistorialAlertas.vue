<script setup lang="ts">
// Historial de alertas del profesional (US-05, entrega 1a): filtro Todas / No
// leídas, "Cargar más" y "Marcar todas como leídas".
//
// Cada alerta es un enlace a su cita o a la bandeja; tocarla la marca leída. Si
// no lleva a ningún lado (un tipo que el front no conoce), es un botón que solo
// la marca. Las sin leer se distinguen por el punto, la negrita y la etiqueta
// "Sin leer", no solo por el color.
import { onMounted } from 'vue'
import { RouterLink } from 'vue-router'
import BaseBadge from '@/shared/ui/BaseBadge.vue'
import BaseButton from '@/shared/ui/BaseButton.vue'
import BaseCard from '@/shared/ui/BaseCard.vue'
import { formatearMomentoCorto } from '@/shared/lib/fecha'
import { textoDeAlerta, useAlHaberAlertas, type Alerta, type EstadoAlertas } from '@/entities/alerta'
import { destinoDeAlerta } from '../model/destino'
import { useHistorialAlertas } from '../model/useHistorialAlertas'

const {
  estado,
  alertas,
  siguienteCursor,
  loading,
  loaded,
  error,
  cargandoMas,
  errorMas,
  marcandoTodas,
  errorMarcar,
  hayNoLeidas,
  cargar,
  cambiarEstado,
  cargarMas,
  traerNuevas,
  marcarLeida,
  marcarTodas,
} = useHistorialAlertas()

const FILTROS: readonly { estado: EstadoAlertas; etiqueta: string }[] = [
  { estado: 'todas', etiqueta: 'Todas' },
  { estado: 'no_leidas', etiqueta: 'No leídas' },
]

const VACIO: Record<EstadoAlertas, string> = {
  todas: 'Todavía no tienes alertas. Aquí verás cuando un paciente confirme, cancele o pida una hora.',
  no_leidas: 'No tienes alertas sin leer.',
}

function cuando(alerta: Alerta): string {
  const ocurrida = new Date(alerta.ocurridaEn)
  return Number.isNaN(ocurrida.getTime()) ? '' : formatearMomentoCorto(ocurrida)
}

onMounted(() => void cargar())
useAlHaberAlertas(() => void traerNuevas())
</script>

<template>
  <BaseCard>
    <template #header>
      <div class="alertas__head">
        <div class="alertas__filtros" role="group" aria-label="Filtrar alertas">
          <button
            v-for="f in FILTROS"
            :key="f.estado"
            type="button"
            class="alertas__filtro"
            :class="{ 'alertas__filtro--on': estado === f.estado }"
            :aria-pressed="estado === f.estado"
            @click="cambiarEstado(f.estado)"
          >
            {{ f.etiqueta }}
          </button>
        </div>
        <BaseButton
          v-if="hayNoLeidas"
          variant="outline"
          class="alertas__marcar"
          :block="false"
          :loading="marcandoTodas"
          @click="marcarTodas()"
        >
          Marcar todas como leídas
        </BaseButton>
      </div>
    </template>

    <p v-if="errorMarcar" class="alertas__warning" role="alert">{{ errorMarcar }}</p>

    <!-- Primera carga (también al cambiar de filtro) -->
    <ul v-if="loading && !loaded" class="alertas__list" aria-busy="true" aria-label="Cargando alertas">
      <li v-for="n in 4" :key="n" class="alertas__skel-row">
        <span class="alertas__skel" />
        <span class="alertas__skel alertas__skel--corto" />
      </li>
    </ul>

    <div v-else-if="error && !loaded" class="alertas__state" role="alert">
      <p class="alertas__state-text">{{ error }}</p>
      <BaseButton variant="outline" :block="false" @click="cargar()">Reintentar</BaseButton>
    </div>

    <template v-else-if="loaded">
      <div v-if="error" class="alertas__warning" role="alert">
        <span>{{ error }} Mostramos la última versión cargada.</span>
        <button type="button" class="alertas__link" :disabled="loading" @click="cargar()">Reintentar</button>
      </div>

      <div v-if="alertas.length === 0" class="alertas__state">
        <p class="alertas__state-text">{{ VACIO[estado] }}</p>
      </div>

      <ul v-else class="alertas__list">
        <li v-for="a in alertas" :key="a.id">
          <component
            :is="destinoDeAlerta(a) ? RouterLink : 'button'"
            v-bind="destinoDeAlerta(a) ? { to: destinoDeAlerta(a) } : { type: 'button' }"
            class="alertas__item"
            :class="{ 'alertas__item--sin-leer': a.leidaEn === null }"
            @click="marcarLeida(a)"
          >
            <span class="alertas__punto" aria-hidden="true" />
            <span class="alertas__info">
              <span class="alertas__texto">{{ textoDeAlerta(a) }}</span>
              <time class="alertas__cuando" :datetime="a.ocurridaEn">{{ cuando(a) }}</time>
            </span>
            <BaseBadge v-if="a.leidaEn === null" variant="info">Sin leer</BaseBadge>
          </component>
        </li>
      </ul>

      <div v-if="siguienteCursor" class="alertas__mas">
        <p v-if="errorMas" class="alertas__state-text" role="alert">{{ errorMas }}</p>
        <BaseButton variant="outline" :block="false" :loading="cargandoMas" @click="cargarMas()">
          {{ errorMas ? 'Reintentar' : 'Cargar más' }}
        </BaseButton>
      </div>
    </template>
  </BaseCard>
</template>

<style scoped>
.alertas__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem 1rem;
  flex-wrap: wrap;
}
.alertas__filtros {
  display: inline-flex;
  gap: 0.25rem;
  padding: 0.25rem;
  background: var(--color-surface-muted);
  border-radius: var(--radius-md);
}
.alertas__filtro {
  border: none;
  background: transparent;
  color: var(--color-text-muted);
  font: inherit;
  font-size: 0.85rem;
  font-weight: 600;
  padding: 0.45rem 0.9rem;
  border-radius: var(--radius-sm);
  cursor: pointer;
  transition: background 0.15s, color 0.15s;
}
.alertas__filtro:hover {
  color: var(--color-text);
}
.alertas__filtro--on {
  background: var(--color-surface);
  color: var(--color-text);
  box-shadow: var(--shadow-card);
}
.alertas__filtro:focus-visible {
  outline: 2px solid var(--color-primary);
  outline-offset: 1px;
}
.alertas__marcar {
  padding: 0.5rem 0.9rem;
  font-size: 0.85rem;
}
.alertas__list {
  list-style: none;
  margin: 0;
  padding: 0;
}
.alertas__list > li {
  border-bottom: 1px solid var(--color-border);
}
.alertas__list > li:last-child {
  border-bottom: none;
}
.alertas__item {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  width: 100%;
  padding: 0.85rem 0.5rem;
  border: none;
  border-radius: var(--radius-sm);
  background: transparent;
  color: var(--color-text);
  font: inherit;
  text-align: left;
  text-decoration: none;
  cursor: pointer;
  transition: background 0.15s;
}
.alertas__item:hover {
  background: var(--color-surface-muted);
}
.alertas__item:focus-visible {
  outline: 2px solid var(--color-primary);
  outline-offset: -2px;
}
/* El punto ocupa su lugar también en las leídas, para que el texto no se corra. */
.alertas__punto {
  width: 9px;
  height: 9px;
  flex-shrink: 0;
  border-radius: 50%;
}
.alertas__item--sin-leer .alertas__punto {
  background: var(--color-primary);
}
.alertas__info {
  display: flex;
  flex-direction: column;
  gap: 0.2rem;
  flex: 1;
  min-width: 0;
}
.alertas__texto {
  font-size: 0.92rem;
  overflow-wrap: anywhere;
}
.alertas__item--sin-leer .alertas__texto {
  font-weight: 700;
}
.alertas__cuando {
  font-size: 0.8rem;
  color: var(--color-text-muted);
}
.alertas__mas {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.6rem;
  padding-top: 1rem;
}
.alertas__state {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.75rem;
  padding: 2rem 1rem;
  text-align: center;
}
.alertas__state-text {
  margin: 0;
  max-width: 48ch;
  font-size: 0.92rem;
  color: var(--color-text-muted);
}
.alertas__warning {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
  margin: 0 0 0.75rem;
  padding: 0.6rem 0.8rem;
  font-size: 0.85rem;
  color: var(--color-danger);
  background: var(--color-danger-soft);
  border-radius: var(--radius-md);
}
.alertas__link {
  flex-shrink: 0;
  padding: 0;
  border: none;
  background: transparent;
  color: inherit;
  font: inherit;
  font-weight: 700;
  cursor: pointer;
}
.alertas__link:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}
.alertas__skel-row {
  display: flex;
  flex-direction: column;
  gap: 0.45rem;
  padding: 0.95rem 0.5rem;
}
.alertas__skel {
  height: 0.85rem;
  width: 70%;
  border-radius: var(--radius-sm);
  background: var(--color-surface-muted);
  animation: alertas-pulse 1.2s ease-in-out infinite;
}
.alertas__skel--corto {
  width: 30%;
}
@keyframes alertas-pulse {
  0%,
  100% {
    opacity: 1;
  }
  50% {
    opacity: 0.45;
  }
}
@media (max-width: 560px) {
  .alertas__filtros,
  .alertas__marcar {
    width: 100%;
  }
  .alertas__filtro {
    flex: 1;
  }
  /* La etiqueta "Sin leer" baja debajo del texto, para no angostarlo. */
  .alertas__item {
    flex-wrap: wrap;
    row-gap: 0.4rem;
  }
  .alertas__info {
    flex-basis: calc(100% - 2rem);
  }
  .alertas__item :deep(.badge) {
    margin-left: calc(9px + 0.75rem);
  }
}
</style>
