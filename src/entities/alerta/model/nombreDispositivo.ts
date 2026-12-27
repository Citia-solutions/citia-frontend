const NAVEGADORES: readonly [RegExp, string][] = [
  // El orden importa: Edge, Opera y Samsung también dicen "Chrome".
  [/Edg(e|A|iOS)?\//, 'Edge'],
  [/OPR\/|Opera/, 'Opera'],
  [/SamsungBrowser\//, 'Samsung Internet'],
  [/Firefox\/|FxiOS\//, 'Firefox'],
  [/Chrome\/|CriOS\//, 'Chrome'],
  [/Safari\//, 'Safari'],
]

const SISTEMAS: readonly [RegExp, string][] = [
  [/iPhone|iPod/, 'iPhone'],
  [/iPad/, 'iPad'],
  [/Android/, 'Android'],
  [/Windows/, 'Windows'],
  [/CrOS/, 'ChromeOS'],
  [/Mac OS X|Macintosh/, 'Mac'],
  [/Linux/, 'Linux'],
]

function buscar(tabla: readonly [RegExp, string][], agente: string): string | undefined {
  return tabla.find(([patron]) => patron.test(agente))?.[1]
}

/** `true` en iPhone y iPad. Un iPad se presenta como Mac, pero con pantalla táctil. */
export function esIOS(): boolean {
  return (
    /iPhone|iPad|iPod/.test(navigator.userAgent) ||
    (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1)
  )
}

/** "Chrome en Windows", para reconocerlo en la lista de Mi perfil. */
export function nombreDeEsteDispositivo(): string {
  const agente = navigator.userAgent
  const navegador = buscar(NAVEGADORES, agente) ?? 'Navegador'
  const esIPad = esIOS() && /Macintosh/.test(agente)
  const sistema = esIPad ? 'iPad' : buscar(SISTEMAS, agente)
  return sistema ? `${navegador} en ${sistema}` : navegador
}
