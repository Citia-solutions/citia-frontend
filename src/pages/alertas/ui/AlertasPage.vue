<script setup lang="ts">
// Página "Alertas" (`/alertas`, US-05): el historial de lo que hicieron los
// pacientes. La lista es autocontenida; la página solo pone el encabezado.
import { HistorialAlertas } from '@/features/ver-alertas'
</script>

<template>
  <main class="page">
    <header>
      <h1 class="page__title">Alertas</h1>
      <p class="page__subtitle">
        Lo que hicieron tus pacientes con sus horas en los últimos 90 días. Toca una para ver la cita o la
        solicitud.
      </p>
    </header>

    <HistorialAlertas />
  </main>
</template>

<style scoped>
.page {
  flex: 1;
  min-width: 0;
  padding: 1.75rem 2rem;
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
}
.page__title {
  margin: 0;
  font-size: 1.5rem;
  font-weight: 700;
  color: var(--color-text);
}
.page__subtitle {
  margin: 0.2rem 0 0;
  max-width: 60ch;
  font-size: 0.85rem;
  color: var(--color-text-muted);
}
@media (max-width: 560px) {
  .page {
    padding: 1.25rem 1rem;
  }
}
</style>
