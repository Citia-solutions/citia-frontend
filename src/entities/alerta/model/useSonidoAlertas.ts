import { defineStore } from 'pinia'
import { ref } from 'vue'
import { reproducirTono } from '@/shared/lib/sonido'

/** Preferencia de este dispositivo; sin valor = prendido. */
const CLAVE_PREFERENCIA = 'citia.alertas.sonido'
/** Último aviso que sonó en este navegador: dos ventanas a la vista no suenan las dos. */
const CLAVE_ULTIMO = 'citia.alertas.ultimoSonido'

/**
 * Sonido propio de los avisos con Citia a la vista (US-05, entrega 2). Suena una
 * vez por aviso, llegue antes por el push o por la consulta de 30 s. Un aviso se
 * reconoce por cuándo ocurrió (`ocurridaEn`).
 *
 * Solo los tres tipos que salen de la app: el backend los separa en
 * `ultimoAvisoEn`, así que una confirmación nunca suena.
 */
export const useSonidoAlertas = defineStore('sonidoAlertas', () => {
  const activo = ref(localStorage.getItem(CLAVE_PREFERENCIA) !== 'no')

  /** Avisos que ya sonaron, o que está sonando, en esta pestaña. */
  const sonados = new Set<number>()
  /** La consulta periódica no suena por nada anterior a esto. */
  let vistoHasta = 0

  /** Prende o apaga; al prender, suena una muestra. */
  function cambiar(valor: boolean): void {
    activo.value = valor
    localStorage.setItem(CLAVE_PREFERENCIA, valor ? 'si' : 'no')
    if (valor) void reproducirTono()
  }

  /** Lo que ya había al entrar, o lo que avisó el sistema con la pestaña oculta. */
  function marcarVisto(ocurridaEn: string | null | undefined): void {
    const cuando = instante(ocurridaEn)
    if (cuando !== null) vistoHasta = Math.max(vistoHasta, cuando)
  }

  async function sonar(cuando: number): Promise<boolean> {
    vistoHasta = Math.max(vistoHasta, cuando)
    if (sonados.has(cuando) || localStorage.getItem(CLAVE_ULTIMO) === String(cuando)) return true
    // Antes de esperar al audio: el push y la consulta pueden llegar juntos.
    sonados.add(cuando)
    localStorage.setItem(CLAVE_ULTIMO, String(cuando))
    const sono = await reproducirTono().catch(() => false)
    if (!sono) {
      sonados.delete(cuando)
      localStorage.removeItem(CLAVE_ULTIMO)
    }
    return sono
  }

  /**
   * Llegó un push con esta pestaña a la vista. Devuelve `true` si la notificación
   * del sistema debe ir en silencio.
   */
  async function alLlegarPush(ocurridaEn: string | null): Promise<boolean> {
    if (!activo.value) {
      marcarVisto(ocurridaEn)
      return true
    }
    return sonar(instante(ocurridaEn) ?? Date.now())
  }

  /** La consulta trajo el resumen: suena solo si hay un aviso más nuevo. */
  function alConsultar(ultimoAvisoEn: string | null | undefined): void {
    const cuando = instante(ultimoAvisoEn)
    if (cuando === null || cuando <= vistoHasta) return
    if (activo.value) void sonar(cuando)
    else marcarVisto(ultimoAvisoEn)
  }

  return { activo, cambiar, marcarVisto, alLlegarPush, alConsultar }
})

function instante(iso: string | null | undefined): number | null {
  if (!iso) return null
  const ms = Date.parse(iso)
  return Number.isNaN(ms) ? null : ms
}
