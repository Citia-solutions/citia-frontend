// API pública del slice `alerta` (US-05, ADR-19): alertas al profesional por lo
// que hacen los pacientes. Nombra en español, como el backend.
export type { Alerta, EstadoAlertas, MarcarLeidas, PaginaAlertas, TipoAlerta } from './model/types'
export { textoDeAlerta } from './model/presentacion'
export { useResumenAlertas } from './model/useResumenAlertas'
export { useAlHaberAlertas } from './model/useAlHaberAlertas'
export { useSonidoAlertas } from './model/useSonidoAlertas'
export { useDispositivoPush, type EstadoPush } from './model/useDispositivoPush'
export { getAlertas } from './api/alertaApi'
export { deleteDispositivo, getDispositivos, type DispositivoPush } from './api/dispositivosApi'
