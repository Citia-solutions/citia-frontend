import { watch } from 'vue'
import { useResumenAlertas } from './useResumenAlertas'

/**
 * Llama a `refrescar` cuando llegan alertas nuevas, mientras el componente está
 * montado. Lo usan las pantallas que muestran lo que un paciente puede cambiar.
 *
 * Con `ocupado()` en true (un modal o un formulario abierto) espera: refresca una
 * sola vez, al cerrarse. Así no se mueve nada por debajo de lo que se escribe.
 */
export function useAlHaberAlertas(refrescar: () => void, ocupado: () => boolean = () => false): void {
  const resumen = useResumenAlertas()
  let pendiente = false

  watch([() => resumen.novedades, ocupado], ([novedades, estaOcupado], [novedadesAntes]) => {
    if (novedades !== novedadesAntes) pendiente = true
    if (!pendiente || estaOcupado) return
    pendiente = false
    refrescar()
  })
}
