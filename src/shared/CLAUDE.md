# Módulo: Shared

## Propósito

Utilidades, tipos y componentes base usados por CUALQUIER capa del proyecto.
CUALQUIER cambio aquí puede afectar a TODOS los módulos. Avisar al orquestador antes de modificar.

## Estructura

```
src/shared/
├── api/
│   └── httpClient.ts     # request<T>(), http.get/post/put/patch/delete()
│                         # Inyecta Bearer token automáticamente;
│                         # { auth: false } lo omite (rutas públicas)
│                         # Base URL: import.meta.env.VITE_API_URL ?? '/api'
│                         # Lanza HttpError con status + body en errores
│                         # onUnauthorized(handler): aviso ante 401 de una petición
│                         # autenticada (lo registra app/providers; ver abajo)
│   └── erroresValidacion.ts # mensajesDeValidacion(e): string[] de un 400 de NestJS
│                            # ({ message: string[] | string }); no traduce nada
│                            # mensajeDelBackend(e): el `message` cuando es UN texto (cualquier
│                            # status) o null: los errores de dominio y de límite, en español,
│                            # se muestran tal cual; las listas del ValidationPipe (inglés), no
├── config/
│   └── bloquesHorarios.ts # Jornada máxima: PRIMER_BLOQUE ('07:00'), ULTIMO_BLOQUE ('21:00'),
│                          # DURACION_BLOQUE_MIN (60) → BLOQUES_HORARIOS, FIN_DE_JORNADA ('22:00'),
│                          # HORAS_JORNADA (grilla de la agenda) y errorFinDeJornada(hora, duración).
│                          # Única fuente: modal "Nueva cita", reagendar, aceptar solicitud, flujo
│                          # público y agenda. Para cambiar el horario se tocan solo las 3 constantes
│                          # El horario de atención de cada profesional (US-12) viene del backend
│   └── zonaHoraria.ts     # ZONA_HORARIA ('America/Santiago', espejo de APP_TZ del backend) y
│                          # LOCALE_FECHAS ('es-CL'). Solo la lee lib/fecha.ts (DTF-07, cerrada)
│   └── terminosPaciente.ts # US-11: VERSION_TERMINOS_PACIENTE ('1.0', espejo del catálogo del
│                          # backend), FECHA_TERMINOS_PACIENTE (se actualiza al día del release a
│                          # production), RUTA_TERMINOS ('/terminos'), MENSAJE_VERSION_TERMINOS_NO_VIGENTE
│                          # (espejo exacto del 400 del backend) y esVersionTerminosNoVigente(e), que lo
│                          # busca contenido en `message` (texto o lista). Si cambia el backend, cambia aquí
├── lib/
│   └── authToken.ts      # getToken(), setToken(token, persistent), removeToken()
│                         # persistent=true → localStorage; false → sessionStorage
│                         # readTokenClaims(token) → { sub, exp } | null (sin verificar firma)
│                         # isTokenExpired(claims)
│                         # isTokenPersistent(): el token está en localStorage
│                         # replaceToken(token): lo reemplaza en el almacenamiento en que está
│                         # (sin token guardado no escribe); US-10, cambio de contraseña
│   └── fecha.ts          # Fechas sin librerías, SIEMPRE en la zona de la clínica (ZONA_HORARIA),
│                         # nunca en la del navegador. Instantes: aInicioISO(fecha, hora) (seguro
│                         # ante el cambio de horario), esInicioPasado, fechaEnClinicaISO,
│                         # horaEnClinica, esDiaPasado, esMismoDia, formatearFecha(Larga),
│                         # formatearMomentoCorto. Días 'YYYY-MM-DD': fechaCalendario (mediodía
│                         # UTC, solo para formatear), partesDeFecha, aFechaISO, diasDelMes,
│                         # sumarDias, diferenciaDias, diaDeLaSemana, inicioDeSemana (lunes), …
│   └── recarga.ts        # OpcionesRecarga: `silenciosa` para los refrescos que el usuario no pidió (US-05)
│   └── rut.ts            # Validación y formato del RUT (DTF-05)
├── assets/
│   └── marca/            # logotipo-negativo.png (588×120) e isotipo-negativo.png (132×96):
│                         # recortes del kit de marca; solo los usa ui/BaseLogo.vue
└── ui/
    ├── BaseButton.vue    # Props: variant('primary'|'outline'), loading, block
    ├── BaseInput.vue     # Props: modelValue, label, type, error, hint?, disabled; slot: icon
    │                     # (label/hint/error quedan asociados al input con useId).
    │                     # inheritAttrs: false — los demás atributos (maxlength, readonly,
    │                     # inputmode, name, @blur…) van al <input>; class y style, a la raíz
    ├── BaseCheckbox.vue  # Props: modelValue, label; slot por defecto para una etiqueta con marcado
    │                     # (US-11: el enlace a /terminos). Un clic en un enlace de la etiqueta no
    │                     # marca la casilla (lo resuelve el <label> del navegador)
    ├── BaseLogo.vue      # Logo de citiahealth en negativo (blanco), para fondo oscuro o azul.
    │                     # Props: variante('logotipo'|'isotipo'), alto (px). PNG en assets/marca/
    └── BaseSwitch.vue    # Interruptor (role="switch"). Props: modelValue, label, description?, disabled
```

Los favicons (`public/favicon-16x16.png`, `favicon-32x32.png`, `apple-touch-icon.png` y
`favicon.ico`) salen del ícono de app del kit de marca; se enlazan en `index.html`.

## Reglas Críticas

- No importar de `features/`, `entities/`, ni `pages/` — shared es la capa más baja
- `httpClient.ts` es transporte genérico; NO añadir lógica de negocio
- `authToken.ts` solo maneja el token; NO añadir estado de usuario aquí (los datos del usuario los
  persiste `entities/session/model/storedUser.ts`, con la misma regla de almacenamiento)
- Toda llamada a una ruta pública/anónima del backend pasa `{ auth: false }`: si el navegador tiene
  sesión, el token no debe viajar a una ruta que no la pide. **El login también** (`POST /auth/login`):
  ahí un 401 es "credenciales inválidas"
- **401 global:** una petición con `auth` (por defecto) que recibe 401 llama al handler de
  `onUnauthorized` y después lanza el `HttpError` como siempre. El handler vive en `app/providers`
  (cierra la sesión y lleva a `/login?redirect=<ruta>`); shared no conoce la sesión ni el router.
  **Excepción (US-10, F7):** si hay **otro** token guardado (`getToken()`) distinto del que viajó en la
  petición —otra pestaña inició sesión, o el cambio de contraseña lo reemplazó mientras la petición
  iba—, el 401 es de un token viejo: se lanza el `HttpError` **sin** avisar, para no cerrar la sesión
  nueva. Sin token guardado (otra pestaña cerró la sesión) sí se avisa.
- **Errores del backend, dos formas:** los 400 del `ValidationPipe` traen `message: string[]` en
  inglés (se leen con `mensajesDeValidacion` y cada feature los traduce por nombre de campo); los de
  dominio y el 429 traen `message: string` en español (`mensajeDelBackend`, se muestran tal cual)
- Cambios en `HttpError` o en la firma de `request<T>()` requieren verificar todos los módulos
- **Fechas y horas solo con `lib/fecha.ts`.** Dos clases de dato que no se mezclan: **instantes**
  (`Date`, ISO del backend), que se muestran y se arman en `ZONA_HORARIA`; y **días** 'YYYY-MM-DD', que
  se cuentan y formatean sin convertir zonas. Fuera de `fecha.ts` no se usan `getHours()`, `getDate()`,
  `new Date(año, mes, día)` ni `Intl.DateTimeFormat` (dependen de la zona del navegador o la olvidan):
  para un formato nuevo, `formatearFecha(fecha, opciones)`; para los números de un día, `partesDeFecha`

## Variables de Entorno

- `VITE_API_URL`: URL base del backend **incluido el prefijo `/api`** (default: `/api`).
  En local: `http://localhost:3000/api`
