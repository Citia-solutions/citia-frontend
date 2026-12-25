<script setup lang="ts">
// Horario de atención del profesional logueado: el habitual (por día de la
// semana) y las semanas que son distintas. El paciente solo puede pedir horas
// dentro de él; al profesional se le avisa, pero puede agendar fuera.
//
// Guardar no mueve ni cancela citas: dice cuántas quedaron fuera.
import { computed, onMounted } from 'vue'
import { onBeforeRouteLeave } from 'vue-router'
import BaseCard from '@/shared/ui/BaseCard.vue'
import {
  capitalizar,
  esDiaPasado,
  fechaCalendario,
  formatearFecha,
  sumarDias,
} from '@/shared/lib/fecha'
import { useHorarioHabitual } from '../model/useHorarioHabitual'
import { useSemana } from '../model/useSemana'
import CopiarSemana from './CopiarSemana.vue'
import EditorDia from './EditorDia.vue'
import PieGuardar from './PieGuardar.vue'

const habitual = useHorarioHabitual()
const semana = useSemana(
  (dia) => habitual.guardado.value?.dias.find((d) => d.dia === dia)?.tramos ?? [],
)

const {
  guardado,
  dias: diasHabituales,
  errorCarga: errorHabitual,
  cargando: cargandoHabitual,
} = habitual
const { lunes, dias: diasSemana, errorCarga: errorSemana, cargando: cargandoSemana } = semana

function diaYMes(fecha: string): string {
  return formatearFecha(fechaCalendario(fecha), { day: 'numeric', month: 'long' })
}

const tituloSemana = computed(
  () => `Semana del ${diaYMes(lunes.value)} al ${diaYMes(sumarDias(lunes.value, 6))}`,
)

function tituloDia(fecha: string): string {
  const texto = formatearFecha(fechaCalendario(fecha), {
    weekday: 'long',
    day: 'numeric',
    month: 'short',
  })
  return capitalizar(texto.replace(',', ''))
}

async function cargar(): Promise<void> {
  await Promise.all([habitual.cargar(), semana.cargar()])
}

async function guardarHabitual(): Promise<void> {
  // Los días sin horario propio de la semana visible dependen del habitual. Si
  // hay cambios sin guardar en la semana, no se pisan.
  if ((await habitual.guardar()) && !semana.hayCambios.value) await semana.cargar()
}

async function cambiarSemana(paso: -1 | 1): Promise<void> {
  if (
    semana.hayCambios.value &&
    !window.confirm('Tienes cambios sin guardar en esta semana. ¿Cambiar de semana sin guardarlos?')
  ) {
    return
  }
  await semana.irA(paso)
}

onBeforeRouteLeave(() => {
  if (!habitual.hayCambios.value && !semana.hayCambios.value) return true
  return window.confirm('Tienes cambios sin guardar en tu horario. ¿Salir sin guardarlos?')
})

onMounted(() => void cargar())
</script>

<template>
  <BaseCard v-if="!guardado">
    <div v-if="errorHabitual" class="horario__estado" role="alert">
      <p class="horario__estado-texto">{{ errorHabitual }}</p>
      <button type="button" class="horario__boton" :disabled="cargandoHabitual" @click="cargar()">
        Reintentar
      </button>
    </div>
    <p v-else class="horario__estado-texto" role="status">Cargando tu horario…</p>
  </BaseCard>

  <div v-else class="horario">
    <p v-if="!guardado.configurado" class="horario__nota" role="note">
      <strong>Todavía no defines tu horario.</strong> Mientras tanto, tus pacientes pueden pedir hora
      todos los días de 07:00 a 22:00.
    </p>

    <form novalidate @submit.prevent="guardarHabitual">
      <BaseCard>
        <template #header>
          <h2 class="horario__titulo">Horario habitual</h2>
          <p class="horario__sub">
            Se repite todas las semanas. Se ofrece una hora cada 60 minutos desde el inicio de cada
            tramo: de 11:00 a 17:00, la última es a las 16:00.
          </p>
        </template>

        <EditorDia
          v-for="d in diasHabituales"
          :key="d.dia"
          :titulo="capitalizar(habitual.nombreDia(d.dia))"
          :tramos="d.tramos"
          :disabled="habitual.guardando.value"
          @cambiar="habitual.cambiar(d.dia, $event)"
        >
          <button v-if="d.dia === 1" type="button" @click="habitual.copiarLunesAViernes()">
            Copiar a martes–viernes
          </button>
        </EditorDia>

        <PieGuardar
          :hay-cambios="habitual.hayCambios.value"
          :hay-errores="habitual.hayErrores.value"
          :guardando="habitual.guardando.value"
          :exito="habitual.exito.value"
          :error="habitual.errorGuardado.value"
          texto-guardar="Guardar horario habitual"
          @descartar="habitual.descartar()"
        />
      </BaseCard>
    </form>

    <form novalidate @submit.prevent="semana.guardar()">
      <BaseCard>
        <template #header>
          <h2 class="horario__titulo">Semanas con horario distinto</h2>
          <p class="horario__sub">
            Cambia solo los días que sean distintos esa semana. Los demás siguen tu horario habitual.
          </p>
        </template>

        <div class="horario__semana">
          <button
            type="button"
            class="horario__boton"
            aria-label="Semana anterior"
            :disabled="!semana.puedeRetroceder.value || semana.guardando.value"
            @click="cambiarSemana(-1)"
          >
            ‹
          </button>
          <span class="horario__semana-titulo" aria-live="polite">{{ tituloSemana }}</span>
          <button
            type="button"
            class="horario__boton"
            aria-label="Semana siguiente"
            :disabled="!semana.puedeAvanzar.value || semana.guardando.value"
            @click="cambiarSemana(1)"
          >
            ›
          </button>
        </div>

        <div v-if="errorSemana" class="horario__estado" role="alert">
          <p class="horario__estado-texto">{{ errorSemana }}</p>
          <button type="button" class="horario__boton" @click="semana.cargar()">Reintentar</button>
        </div>

        <template v-else>
          <EditorDia
            v-for="(d, i) in diasSemana"
            :key="d.fecha"
            :titulo="tituloDia(d.fecha)"
            :tramos="d.tramos"
            :disabled="cargandoSemana || semana.guardando.value || esDiaPasado(d.fecha)"
            @cambiar="semana.cambiar(i, $event)"
          >
            <template v-if="d.propio">
              <span class="horario__marca">Distinto esta semana</span>
              <button
                v-if="!esDiaPasado(d.fecha)"
                type="button"
                @click="semana.volverAlHabitual(i)"
              >
                Volver al habitual
              </button>
            </template>
          </EditorDia>

          <PieGuardar
            :hay-cambios="semana.hayCambios.value"
            :hay-errores="semana.hayErrores.value"
            :guardando="semana.guardando.value"
            :exito="semana.exito.value"
            :error="semana.errorGuardado.value"
            texto-guardar="Guardar esta semana"
            @descartar="semana.descartar()"
          />

          <CopiarSemana
            :lunes="lunes"
            :hay-cambios="semana.hayCambios.value"
            :disabled="cargandoSemana || semana.guardando.value"
          />
        </template>
      </BaseCard>
    </form>
  </div>
</template>

<style scoped>
.horario {
  display: flex;
  flex-direction: column;
  gap: 1.25rem;
  max-width: 760px;
}
.horario__nota {
  margin: 0;
  padding: 0.7rem 0.9rem;
  font-size: 0.88rem;
  line-height: 1.45;
  color: var(--color-text);
  background: var(--color-info-soft);
  border-radius: var(--radius-md);
}
.horario__titulo {
  margin: 0;
  font-size: 1rem;
  font-weight: 700;
  color: var(--color-text);
}
.horario__sub {
  margin: 0.25rem 0 0;
  font-size: 0.85rem;
  line-height: 1.45;
  color: var(--color-text-muted);
}
.horario__semana {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
  margin-bottom: 0.5rem;
}
.horario__semana-titulo {
  font-size: 0.95rem;
  font-weight: 700;
  text-align: center;
  color: var(--color-text);
}
.horario__marca {
  padding: 0.15rem 0.5rem;
  font-size: 0.75rem;
  font-weight: 600;
  color: var(--color-primary-strong);
  background: var(--color-primary-soft);
  border-radius: var(--radius-full);
}
.horario__estado {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.75rem;
  padding: 1.5rem 1rem;
  text-align: center;
}
.horario__estado-texto {
  margin: 0;
  font-size: 0.92rem;
  color: var(--color-text-muted);
}
.horario__boton {
  border: 1px solid var(--color-border);
  background: var(--color-surface);
  color: var(--color-text);
  font: inherit;
  font-size: 0.9rem;
  font-weight: 600;
  padding: 0.4rem 0.8rem;
  border-radius: var(--radius-sm);
  cursor: pointer;
}
.horario__boton:hover:not(:disabled) {
  background: var(--color-surface-muted);
}
.horario__boton:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}
</style>
