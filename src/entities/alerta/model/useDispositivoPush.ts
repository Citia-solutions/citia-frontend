import { defineStore } from 'pinia'
import { ref } from 'vue'
import { HttpError } from '@/shared/api/httpClient'
import { deleteDispositivo, getClavePush, postDispositivo } from '../api/dispositivosApi'
import { esIOS, nombreDeEsteDispositivo } from './nombreDispositivo'

/**
 * Notificaciones en ESTE dispositivo:
 *
 * - `cargando`: todavía no se sabe.
 * - `sin_soporte`: el navegador no las tiene.
 * - `instalar`: iPhone o iPad sin Citia en la pantalla de inicio (ahí no existen).
 * - `no_disponible`: el servidor no tiene claves de envío.
 * - `bloqueado`: la persona rechazó el permiso; solo se revierte en el navegador.
 * - `inactivo` / `activo`.
 * - `error`: no se pudo consultar.
 */
export type EstadoPush =
  | 'cargando'
  | 'sin_soporte'
  | 'instalar'
  | 'no_disponible'
  | 'bloqueado'
  | 'inactivo'
  | 'activo'
  | 'error'

/** De quién es la suscripción de este navegador. No es un secreto. */
interface RegistroLocal {
  usuarioId: string
  dispositivoId: string
}

const CLAVE_REGISTRO = 'citia.push'
/** Tope para dar de baja al cerrar sesión: si la red no responde, se cierra igual. */
const ESPERA_BAJA_MS = 2_000
/** Esperas entre intentos de verificar: el servicio push del navegador falla a ratos. */
const REINTENTOS_VERIFICAR_MS = [5_000, 30_000]

/**
 * Activación de las notificaciones push (US-05, entrega 2, ADR-19 §4).
 *
 * `PanelLayout` llama a `iniciar` al entrar al panel: si estaban activas, vuelve a
 * registrar el dispositivo, que es lo que lo mantiene vigente. También después de
 * cambiar la contraseña, porque el cambio deja fuera a los demás.
 */
export const useDispositivoPush = defineStore('dispositivoPush', () => {
  const estado = ref<EstadoPush>('cargando')
  /** Id de este dispositivo en el backend, para reconocerlo en la lista. */
  const dispositivoId = ref<string | null>(null)

  let usuarioId: string | null = null
  let clavePublica: string | null = null

  async function iniciar(usuario: string): Promise<void> {
    usuarioId = usuario
    estado.value = 'cargando'
    const local = leerRegistro()
    dispositivoId.value = local?.usuarioId === usuario ? local.dispositivoId : null

    if (!haySoporte()) {
      estado.value = esIOS() && !estaInstalada() ? 'instalar' : 'sin_soporte'
      return
    }
    try {
      let suscripcion = await suscripcionActual()
      // Quedó de otra persona que usó este navegador: sus avisos no se muestran acá.
      if (suscripcion && local?.usuarioId !== usuario) {
        await suscripcion.unsubscribe()
        borrarRegistro()
        suscripcion = null
      }

      const clave = await getClavePush()
      if (usuarioId !== usuario) return
      clavePublica = clave.activo ? clave.clavePublica : null
      if (!clavePublica) {
        estado.value = 'no_disponible'
        return
      }
      if (Notification.permission === 'denied') {
        estado.value = 'bloqueado'
        return
      }
      if (Notification.permission !== 'granted' || dispositivoId.value === null) {
        estado.value = 'inactivo'
        return
      }
    } catch {
      if (usuarioId === usuario) estado.value = 'error'
      return
    }
    // Estaba activo: se comprueba. Si solo falló la red, sigue activo.
    estado.value = 'activo'
    await verificar()
  }

  /** Al salir del panel. No da de baja nada: eso es `alCerrarSesion`. */
  function detener(): void {
    usuarioId = null
    clavePublica = null
    dispositivoId.value = null
    estado.value = 'cargando'
  }

  /**
   * Activa este dispositivo. Llamar directamente desde el clic: Safari solo
   * muestra el permiso dentro del gesto, así que pedirlo es lo primero.
   * Lanza si falla; un rechazo del permiso no es un error.
   */
  async function activar(): Promise<void> {
    const permiso = await Notification.requestPermission()
    if (permiso === 'denied') {
      estado.value = 'bloqueado'
      return
    }
    // Cerró la pregunta sin responder: se puede volver a intentar.
    if (permiso !== 'granted') return
    await registrar()
    estado.value = 'activo'
  }

  /**
   * Vuelve a registrar el dispositivo si está activo, con reintentos. Nunca lanza.
   * Si solo falla la red sigue activo, porque la suscripción anterior aún sirve;
   * si el navegador se quedó sin ninguna, pasa a `inactivo` para no mentir.
   */
  async function verificar(): Promise<void> {
    const usuario = usuarioId
    const vigente = (): boolean => usuarioId === usuario && estado.value === 'activo'

    for (const espera of [0, ...REINTENTOS_VERIFICAR_MS]) {
      if (espera > 0) await new Promise((resolver) => setTimeout(resolver, espera))
      if (!vigente()) return
      try {
        await registrar()
        return
      } catch (e) {
        if (e instanceof HttpError && e.status === 409) {
          if (vigente()) estado.value = 'no_disponible'
          return
        }
      }
    }
    const suscripcion = await suscripcionActual().catch(() => null)
    if (vigente() && !suscripcion) estado.value = 'inactivo'
  }

  /** Suscribe el navegador (o reutiliza la suscripción) y la manda al backend. */
  async function registrar(): Promise<void> {
    const usuario = usuarioId
    if (!usuario || !clavePublica) throw new Error('push: falta la sesión o la clave del servidor')

    const registro = await registrarServiceWorker()
    const clave = bytesDeBase64Url(clavePublica)
    let suscripcion = await registro.pushManager.getSubscription()
    // Las claves del servidor cambiaron: la suscripción anterior ya no sirve.
    if (suscripcion && !mismaClave(suscripcion.options.applicationServerKey, clave)) {
      await suscripcion.unsubscribe()
      suscripcion = null
    }
    suscripcion ??= await registro.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: clave,
    })

    const { endpoint, keys } = suscripcion.toJSON()
    if (!endpoint || !keys?.p256dh || !keys.auth) throw new Error('push: suscripción incompleta')
    const dispositivo = await postDispositivo({
      endpoint,
      claves: { p256dh: keys.p256dh, auth: keys.auth },
      nombre: nombreDeEsteDispositivo(),
    })
    // La sesión se cerró mientras tanto: no se deja nada activo.
    if (usuarioId !== usuario) {
      await suscripcion.unsubscribe()
      return
    }
    const anterior = dispositivoId.value
    guardarRegistro({ usuarioId: usuario, dispositivoId: dispositivo.id })
    dispositivoId.value = dispositivo.id
    // Se resuscribió: el registro anterior era este mismo dispositivo y ya no recibe.
    if (anterior && anterior !== dispositivo.id) {
      await deleteDispositivo(anterior).catch(() => undefined)
    }
  }

  /** Apaga este dispositivo. Lanza si el backend no respondió. */
  async function desactivar(): Promise<void> {
    if (dispositivoId.value) await deleteDispositivo(dispositivoId.value)
    await olvidarAca()
    estado.value = 'inactivo'
  }

  /**
   * Antes de borrar el token. Corta la suscripción del navegador además de darla
   * de baja en el backend, así deja de avisar aunque falle la red. Nunca lanza ni
   * tarda más de `ESPERA_BAJA_MS`.
   */
  async function alCerrarSesion(): Promise<void> {
    const id = dispositivoId.value
    if (!id) return
    // Desde ahora ninguna verificación en curso puede volver a activarlo.
    usuarioId = null
    const control = new AbortController()
    await Promise.race([
      Promise.allSettled([deleteDispositivo(id, control.signal), olvidarAca()]),
      new Promise((resolver) => setTimeout(resolver, ESPERA_BAJA_MS)),
    ])
    control.abort()
  }

  async function olvidarAca(): Promise<void> {
    borrarRegistro()
    dispositivoId.value = null
    await (await suscripcionActual())?.unsubscribe()
  }

  return { estado, dispositivoId, iniciar, detener, activar, verificar, desactivar, alCerrarSesion }
})

function haySoporte(): boolean {
  return 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window
}

/** Abierta desde la pantalla de inicio. */
function estaInstalada(): boolean {
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  )
}

/** `sw.js` no pasa por Vite: la base de la API va en su URL. */
async function registrarServiceWorker(): Promise<ServiceWorkerRegistration> {
  const api = new URL(import.meta.env.VITE_API_URL ?? '/api', window.location.origin).href
  await navigator.serviceWorker.register(`/sw.js?api=${encodeURIComponent(api)}`)
  return navigator.serviceWorker.ready
}

async function suscripcionActual(): Promise<PushSubscription | null> {
  const registro = await navigator.serviceWorker.getRegistration()
  return (await registro?.pushManager.getSubscription()) ?? null
}

function bytesDeBase64Url(texto: string): Uint8Array<ArrayBuffer> {
  const base64 = texto.replace(/-/g, '+').replace(/_/g, '/')
  const relleno = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), '=')
  return Uint8Array.from(atob(relleno), (c) => c.charCodeAt(0))
}

/** Un navegador que no informa la clave (`null`) se da por bueno. */
function mismaClave(actual: ArrayBuffer | null, esperada: Uint8Array): boolean {
  if (!actual) return true
  const bytes = new Uint8Array(actual)
  return bytes.length === esperada.length && bytes.every((b, i) => b === esperada[i])
}

function leerRegistro(): RegistroLocal | null {
  try {
    const valor: unknown = JSON.parse(localStorage.getItem(CLAVE_REGISTRO) ?? 'null')
    if (typeof valor !== 'object' || valor === null) return null
    const { usuarioId, dispositivoId } = valor as Record<string, unknown>
    return typeof usuarioId === 'string' && typeof dispositivoId === 'string'
      ? { usuarioId, dispositivoId }
      : null
  } catch {
    return null
  }
}

function guardarRegistro(registro: RegistroLocal): void {
  localStorage.setItem(CLAVE_REGISTRO, JSON.stringify(registro))
}

function borrarRegistro(): void {
  localStorage.removeItem(CLAVE_REGISTRO)
}
