import { http } from '@/shared/api/httpClient'

/** Un dispositivo del usuario que recibe notificaciones. */
export interface DispositivoPush {
  id: string
  /** "Chrome en Windows". */
  nombre: string
  /** Instante ISO de la última vez que se comprobó. */
  verificadoEn: string
}

export interface VerificarDispositivoRequest {
  endpoint: string
  claves: { p256dh: string; auth: string }
  nombre: string
}

/** GET /alertas/dispositivos/clave — `activo: false` si el servidor no tiene claves. */
export function getClavePush(): Promise<{ activo: boolean; clavePublica: string | null }> {
  return http.get('/alertas/dispositivos/clave')
}

/** GET /alertas/dispositivos — los míos, el más reciente primero. */
export async function getDispositivos(): Promise<DispositivoPush[]> {
  const { dispositivos } = await http.get<{ dispositivos: DispositivoPush[] }>('/alertas/dispositivos')
  return dispositivos
}

/** POST /alertas/dispositivos — alta, o verificación si ya estaba. */
export function postDispositivo(datos: VerificarDispositivoRequest): Promise<DispositivoPush> {
  return http.post<DispositivoPush>('/alertas/dispositivos', datos)
}

/** DELETE /alertas/dispositivos/:id — responde 204 también si no existe. */
export async function deleteDispositivo(id: string, signal?: AbortSignal): Promise<void> {
  await http.delete(`/alertas/dispositivos/${encodeURIComponent(id)}`, { signal })
}
