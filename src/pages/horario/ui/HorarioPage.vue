<script setup lang="ts">
// Página "Horario": los días y horas en que el profesional atiende. Solo
// compone el feature.
import { ConfiguracionHorario } from '@/features/configurar-horario'
</script>

<template>
  <main class="page">
    <header class="page__head">
      <h1 class="page__title">Horario de atención</h1>
      <p class="page__subtitle">
        Tus pacientes solo pueden pedir horas dentro de este horario. Tú puedes agendar fuera de él:
        te avisamos, pero no te lo impedimos.
      </p>
    </header>

    <ConfiguracionHorario />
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
  max-width: 64ch;
  font-size: 0.85rem;
  color: var(--color-text-muted);
}
@media (max-width: 560px) {
  .page {
    padding: 1.25rem 1rem;
  }
}
</style>
