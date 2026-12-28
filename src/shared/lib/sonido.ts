/**
 * Tono propio de los avisos (US-05, entrega 2): dos notas cortas sintetizadas con
 * Web Audio, sin archivo de sonido.
 *
 * Los navegadores no dejan sonar a una página que nadie ha tocado: el audio se
 * prepara en el primer toque o tecla (`prepararSonido`) y, si aun así está
 * bloqueado, `reproducirTono` responde `false` en lugar de fallar.
 */

/** Lo que se espera a que el navegador suelte el audio. */
const ESPERA_REANUDAR_MS = 250
const VOLUMEN = 0.16
/** Frecuencia (Hz) e inicio (s) de cada nota. */
const NOTAS: readonly { hz: number; en: number }[] = [
  { hz: 659.25, en: 0 },
  { hz: 880, en: 0.16 },
]
const DURACION_NOTA_S = 0.38

let contexto: AudioContext | null = null

function obtenerContexto(): AudioContext | null {
  if (typeof AudioContext === 'undefined') return null
  contexto ??= new AudioContext()
  return contexto
}

/** Deja el audio listo en el primer gesto. Devuelve cómo dejar de escuchar. */
export function prepararSonido(): () => void {
  function alPrimerGesto(): void {
    soltar()
    void obtenerContexto()?.resume()
  }
  function soltar(): void {
    document.removeEventListener('pointerdown', alPrimerGesto)
    document.removeEventListener('keydown', alPrimerGesto)
  }
  document.addEventListener('pointerdown', alPrimerGesto)
  document.addEventListener('keydown', alPrimerGesto)
  return soltar
}

/** `true` si el tono empezó a sonar; `false` si el navegador no lo permite. */
export async function reproducirTono(): Promise<boolean> {
  const ctx = obtenerContexto()
  if (!ctx) return false
  if (ctx.state !== 'running') {
    // Sin un gesto previo, `resume()` puede no resolver nunca.
    await Promise.race([
      ctx.resume().catch(() => undefined),
      new Promise((resolver) => setTimeout(resolver, ESPERA_REANUDAR_MS)),
    ])
    if ((ctx.state as AudioContextState) !== 'running') return false
  }

  for (const { hz, en } of NOTAS) {
    const inicio = ctx.currentTime + en
    const oscilador = ctx.createOscillator()
    const volumen = ctx.createGain()
    oscilador.type = 'sine'
    oscilador.frequency.value = hz
    // Entrada suave y caída exponencial: sin chasquidos.
    volumen.gain.setValueAtTime(0.0001, inicio)
    volumen.gain.exponentialRampToValueAtTime(VOLUMEN, inicio + 0.02)
    volumen.gain.exponentialRampToValueAtTime(0.0001, inicio + DURACION_NOTA_S)
    oscilador.connect(volumen).connect(ctx.destination)
    oscilador.start(inicio)
    oscilador.stop(inicio + DURACION_NOTA_S)
  }
  return true
}
