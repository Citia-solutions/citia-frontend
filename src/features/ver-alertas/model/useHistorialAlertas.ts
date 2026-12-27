import { computed, ref } from 'vue'
import { HttpError } from '@/shared/api/httpClient'
import { getAlertas, useResumenAlertas, type Alerta, type EstadoAlertas } from '@/entities/alerta'

function mensajeDeCarga(e: unknown): string {
  if (!(e instanceof HttpError)) return 'No pudimos conectar con el servidor. Revisa tu conexión.'
  if (e.status === 401) return 'Tu sesión expiró. Vuelve a iniciar sesión.'
  return 'No pudimos cargar tus alertas.'
}

/**
 * Caso de uso "ver mis alertas" (US-05): la lista del filtro elegido, paginada
 * con cursor, y marcar como leídas (una o todas).
 *
 * Gana el último pedido de la lista (cambiar de filtro rápido).
 */
export function useHistorialAlertas() {
  const resumen = useResumenAlertas()

  const estado = ref<EstadoAlertas>('todas')
  const alertas = ref<Alerta[]>([])
  const siguienteCursor = ref<string | null>(null)
  const loading = ref(false)
  const loaded = ref(false)
  const error = ref<string | null>(null)
  const cargandoMas = ref(false)
  const errorMas = ref<string | null>(null)
  const marcandoTodas = ref(false)
  const errorMarcar = ref<string | null>(null)

  let ultimaPeticion = 0
  /** Llegaron alertas mientras había otra carga en curso: se traen al terminar. */
  let faltanNuevas = false

  /** Hay algo que marcar: en lo cargado, o más atrás según el contador. */
  const hayNoLeidas = computed(
    () =>
      alertas.value.length > 0 &&
      ((resumen.noLeidas ?? 0) > 0 || alertas.value.some((a) => a.leidaEn === null)),
  )

  async function cargar(): Promise<void> {
    const peticion = ++ultimaPeticion
    loading.value = true
    cargandoMas.value = false
    errorMas.value = null
    faltanNuevas = false
    try {
      const pagina = await getAlertas(estado.value)
      if (peticion !== ultimaPeticion) return
      alertas.value = pagina.alertas
      siguienteCursor.value = pagina.siguienteCursor
      loaded.value = true
      error.value = null
    } catch (e) {
      if (peticion !== ultimaPeticion) return
      error.value = mensajeDeCarga(e)
    } finally {
      if (peticion === ultimaPeticion) {
        loading.value = false
        if (faltanNuevas) void traerNuevas()
      }
    }
  }

  function cambiarEstado(nuevo: EstadoAlertas): void {
    if (nuevo === estado.value) return
    estado.value = nuevo
    alertas.value = []
    siguienteCursor.value = null
    loaded.value = false
    error.value = null
    errorMarcar.value = null
    void cargar()
  }

  async function cargarMas(): Promise<void> {
    if (!siguienteCursor.value || cargandoMas.value || loading.value) return
    const peticion = ++ultimaPeticion
    cargandoMas.value = true
    errorMas.value = null
    try {
      const pagina = await getAlertas(estado.value, siguienteCursor.value)
      if (peticion !== ultimaPeticion) return
      const yaEstan = new Set(alertas.value.map((a) => a.id))
      alertas.value.push(...pagina.alertas.filter((a) => !yaEstan.has(a.id)))
      siguienteCursor.value = pagina.siguienteCursor
    } catch (e) {
      if (peticion !== ultimaPeticion) return
      errorMas.value = mensajeDeCarga(e)
    } finally {
      if (peticion === ultimaPeticion) {
        cargandoMas.value = false
        if (faltanNuevas) void traerNuevas()
      }
    }
  }

  /**
   * Suma arriba las alertas que acaban de llegar, sin perder las páginas ya
   * cargadas ni mostrar "cargando". Si falla, no dice nada: el contador del menú
   * ya avisa que hay algo nuevo.
   */
  async function traerNuevas(): Promise<void> {
    if (loading.value || cargandoMas.value) {
      faltanNuevas = true
      return
    }
    faltanNuevas = false
    if (!loaded.value) return cargar()
    const peticion = ++ultimaPeticion
    try {
      const pagina = await getAlertas(estado.value)
      if (peticion !== ultimaPeticion) return
      const locales = new Map(alertas.value.map((a) => [a.id, a]))
      // Una marca de leída que aún viaja al backend no se pierde.
      const primeras = pagina.alertas.map((a) => ({
        ...a,
        leidaEn: a.leidaEn ?? locales.get(a.id)?.leidaEn ?? null,
      }))
      const ultima = primeras[primeras.length - 1]
      const corte = ultima ? alertas.value.findIndex((a) => a.id === ultima.id) : -1
      const resto = corte >= 0 ? alertas.value.slice(corte + 1) : []
      alertas.value = [...primeras, ...resto]
      if (resto.length === 0) siguienteCursor.value = pagina.siguienteCursor
      error.value = null
    } catch {
      // Se queda la lista que había.
    }
  }

  /** Marca una al abrirla. No espera la respuesta ni avisa si falla: no debe frenar la navegación. */
  async function marcarLeida(alerta: Alerta): Promise<void> {
    if (alerta.leidaEn !== null) return
    ponerLeida(alerta.id, new Date().toISOString())
    try {
      await resumen.marcarLeidas({ ids: [alerta.id] })
    } catch {
      ponerLeida(alerta.id, null)
    }
  }

  function ponerLeida(id: string, leidaEn: string | null): void {
    const alerta = alertas.value.find((a) => a.id === id)
    if (alerta) alerta.leidaEn = leidaEn
  }

  /**
   * Marca todas hasta la más reciente que se ve: una que llegó recién y no está
   * en pantalla sigue sin leer.
   */
  async function marcarTodas(): Promise<void> {
    const masReciente = alertas.value[0]
    if (!masReciente || marcandoTodas.value) return
    const hasta = masReciente.ocurridaEn
    marcandoTodas.value = true
    errorMarcar.value = null
    try {
      await resumen.marcarLeidas({ hasta })
      if (estado.value === 'no_leidas') {
        await cargar()
        return
      }
      const limite = new Date(hasta).getTime()
      const ahora = new Date().toISOString()
      for (const a of alertas.value) {
        if (a.leidaEn === null && new Date(a.ocurridaEn).getTime() <= limite) a.leidaEn = ahora
      }
    } catch {
      errorMarcar.value = 'No pudimos marcar las alertas como leídas. Inténtalo de nuevo.'
    } finally {
      marcandoTodas.value = false
    }
  }

  return {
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
  }
}
