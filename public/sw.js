// Service worker de citiahealth (US-05, entrega 2, ADR-19 §4). Hace cuatro cosas:
// muestra el aviso, acusa recibo, avisa a las pestañas abiertas y abre el enlace.
//
// NO guarda nada en caché ni intercepta peticiones (sin `fetch`), a propósito:
// así nadie queda con una versión vieja de la app. `_headers` lo sirve sin caché.
//
// La base de la API llega en la URL del registro (`/sw.js?api=…`): este archivo
// no pasa por Vite y no conoce `VITE_API_URL`.
//
// Mensajes con la app (los atiende `app/providers/avisosPush.ts`):
//   → { tipo: 'citia:aviso', ocurridaEn, sonar }  ← { silencio: boolean }
//   → { tipo: 'citia:abrir', url }                ← { abierto: boolean }

const API = new URL(self.location.href).searchParams.get('api') || '/api'

/** Lo que se espera a la pestaña antes de seguir sin ella. */
const ESPERA_SONIDO_MS = 800
const ESPERA_ABRIR_MS = 500

self.addEventListener('install', () => self.skipWaiting())
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()))

self.addEventListener('push', (event) => event.waitUntil(alLlegar(event.data)))
self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  event.waitUntil(abrir(event.notification.data))
})

async function alLlegar(datos) {
  const aviso = leer(datos)
  const silencio = await avisarPestanas(aviso.ocurridaEn)

  // El navegador exige mostrar siempre algo, también con Citia a la vista.
  await self.registration.showNotification(aviso.titulo, {
    body: aviso.cuerpo,
    icon: '/icon-192.png',
    badge: '/badge-96.png',
    lang: 'es',
    // Un reintento del mismo aviso reemplaza al anterior en lugar de sumarse.
    ...(aviso.alertaId ? { tag: aviso.alertaId } : {}),
    data: { url: aviso.url, alertaId: aviso.alertaId },
    silent: silencio,
  })

  // Recién ahora: el acuse dice que el aviso se mostró, y evita el correo.
  if (aviso.envioId) await acusar(aviso.envioId)
}

/** Contenido ilegible o de otra versión: un aviso genérico, nunca silencio. */
function leer(datos) {
  let crudo = null
  try {
    crudo = datos ? datos.json() : null
  } catch {
    // cae al genérico
  }
  const texto = (valor) => (typeof valor === 'string' && valor !== '' ? valor : null)
  return {
    envioId: texto(crudo?.envioId),
    alertaId: texto(crudo?.alertaId),
    titulo: texto(crudo?.titulo) ?? 'citiahealth',
    cuerpo: texto(crudo?.cuerpo) ?? 'Hay una novedad en tu agenda',
    url: rutaInterna(crudo?.url),
    ocurridaEn: texto(crudo?.ocurridaEn),
  }
}

/** Solo rutas de este sitio. Cualquier otra cosa lleva al historial. */
function rutaInterna(valor) {
  if (typeof valor !== 'string') return '/alertas'
  try {
    const url = new URL(valor, self.location.origin)
    return url.origin === self.location.origin ? url.pathname + url.search : '/alertas'
  } catch {
    return '/alertas'
  }
}

function ventanas() {
  return self.clients.matchAll({ type: 'window', includeUncontrolled: true })
}

/**
 * Todas las pestañas se ponen al día; solo una, la que está a la vista, decide el
 * sonido. Devuelve `true` si la notificación va en silencio: porque la pestaña ya
 * sonó, o porque el sonido está apagado en este dispositivo.
 */
async function avisarPestanas(ocurridaEn) {
  const abiertas = await ventanas()
  const visible =
    abiertas.find((c) => c.focused) ?? abiertas.find((c) => c.visibilityState === 'visible')

  for (const cliente of abiertas) {
    if (cliente !== visible) cliente.postMessage({ tipo: 'citia:aviso', ocurridaEn, sonar: false })
  }
  if (!visible) return false
  const respuesta = await preguntar(
    visible,
    { tipo: 'citia:aviso', ocurridaEn, sonar: true },
    ESPERA_SONIDO_MS,
  )
  return respuesta?.silencio === true
}

async function abrir(datos) {
  const url = new URL(rutaInterna(datos?.url), self.location.origin)
  // El panel la marca leída y quita el parámetro (`PanelLayout`).
  if (datos?.alertaId) url.searchParams.set('alerta', datos.alertaId)
  const destino = url.pathname + url.search

  const abiertas = await ventanas()
  const orden = [...abiertas].sort((a, b) => Number(b.focused) - Number(a.focused))
  for (const cliente of orden) {
    // Una pestaña sin sesión, o con una página de pacientes, no lo acepta.
    const respuesta = await preguntar(cliente, { tipo: 'citia:abrir', url: destino }, ESPERA_ABRIR_MS)
    if (respuesta?.abierto === true) {
      await cliente.focus().catch(() => undefined)
      return
    }
  }
  await self.clients.openWindow(destino)
}

/** Manda un mensaje y espera la respuesta; `null` si no llega a tiempo. */
function preguntar(cliente, mensaje, esperaMs) {
  return new Promise((resolver) => {
    const canal = new MessageChannel()
    const limite = setTimeout(() => resolver(null), esperaMs)
    canal.port1.onmessage = (event) => {
      clearTimeout(limite)
      resolver(event.data)
    }
    cliente.postMessage(mensaje, [canal.port2])
  })
}

/** Si se pierde, sale un correo de más (ADR-19): no vale la pena reintentar. */
async function acusar(envioId) {
  try {
    await fetch(`${API}/publico/push/acuse`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ envioId }),
      credentials: 'omit',
      keepalive: true,
    })
  } catch {
    // sin red
  }
}
