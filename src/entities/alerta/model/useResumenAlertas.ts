import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { getResumenAlertas, postAlertasLeidas } from '../api/alertaApi'
import type { MarcarLeidas } from './types'

/** Cada cuánto se consulta el resumen con la pestaña visible (US-05, D2). */
const INTERVALO_MS = 30_000
/** Una consulta que no responde en este tiempo se corta, para no frenar las siguientes. */
const ESPERA_MAXIMA_MS = 15_000
/** Tope de la píldora del sidebar. */
const TOPE_ETIQUETA = 99

/**
 * Contador de alertas sin leer y aviso de que hay algo nuevo (US-05, entrega 1a).
 *
 * `PanelLayout` llama a `iniciar()` al montarse y a `detener()` al desmontarse o
 * al cerrarse la sesión. Entre medio se consulta `GET /alertas/resumen` al
 * empezar, cada 30 s y al volver a la pestaña; con la pestaña oculta, nunca. La
 * siguiente consulta se programa al terminar la anterior, así que no se solapan.
 *
 * Un fallo no se muestra ni toca el contador: se reintenta en la próxima. El 401
 * lo resuelve `httpClient` (cierra la sesión), como en cualquier petición.
 */
export const useResumenAlertas = defineStore('resumenAlertas', () => {
  /** null hasta la primera respuesta. */
  const noLeidas = ref<number | null>(null)
  /**
   * Sube en uno cada vez que una consulta trae algo nuevo respecto de la
   * anterior. Quien muestra citas o solicitudes lo escucha con `useAlHaberAlertas`.
   */
  const novedades = ref(0)

  /** Última consulta aplicada, para comparar; null antes de la primera. */
  let anterior: { ultimaEn: string | null } | null = null
  let activo = false
  let timer: ReturnType<typeof setTimeout> | undefined
  let enCurso: AbortController | null = null
  /** Sube al marcar leídas: una consulta que salió antes trae un número viejo. */
  let version = 0

  function visible(): boolean {
    return document.visibilityState === 'visible'
  }

  function programar(): void {
    clearTimeout(timer)
    if (activo && visible()) timer = setTimeout(() => void consultar(), INTERVALO_MS)
  }

  async function consultar(): Promise<void> {
    if (!activo || enCurso) return
    clearTimeout(timer)
    const control = new AbortController()
    enCurso = control
    const limite = setTimeout(() => control.abort(), ESPERA_MAXIMA_MS)
    const versionPedida = version
    try {
      const resumen = await getResumenAlertas(control.signal)
      if (enCurso !== control || versionPedida !== version) return
      const hayNuevas =
        anterior !== null &&
        ((resumen.ultimaEn !== null && resumen.ultimaEn !== anterior.ultimaEn) ||
          resumen.noLeidas > (noLeidas.value ?? 0))
      anterior = { ultimaEn: resumen.ultimaEn }
      noLeidas.value = resumen.noLeidas
      if (hayNuevas) novedades.value += 1
    } catch {
      // Sin aviso: se conserva el último contador y se vuelve a intentar.
    } finally {
      clearTimeout(limite)
      // Si se detuvo (o se volvió a iniciar) mientras tanto, esta ya no manda.
      if (enCurso === control) {
        enCurso = null
        programar()
      }
    }
  }

  function alCambiarVisibilidad(): void {
    if (visible()) void consultar()
    else clearTimeout(timer)
  }

  function iniciar(): void {
    if (activo) return
    activo = true
    document.addEventListener('visibilitychange', alCambiarVisibilidad)
    if (visible()) void consultar()
  }

  /** Deja de consultar y olvida lo que había: la próxima sesión puede ser de otra persona. */
  function detener(): void {
    activo = false
    clearTimeout(timer)
    document.removeEventListener('visibilitychange', alCambiarVisibilidad)
    enCurso?.abort()
    enCurso = null
    anterior = null
    noLeidas.value = null
  }

  /** Marca como leídas y deja el contador con la respuesta. Lanza si falla. */
  async function marcarLeidas(que: MarcarLeidas): Promise<void> {
    const respuesta = await postAlertasLeidas(que)
    if (!activo) return
    version += 1
    noLeidas.value = respuesta.noLeidas
  }

  /** Texto de la píldora: null si no hay nada que mostrar. */
  const etiqueta = computed<string | null>(() => {
    if (!noLeidas.value) return null
    return noLeidas.value > TOPE_ETIQUETA ? `${TOPE_ETIQUETA}+` : String(noLeidas.value)
  })

  return { noLeidas, novedades, etiqueta, iniciar, detener, marcarLeidas }
})
