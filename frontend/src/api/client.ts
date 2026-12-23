declare const __API_URL__: string

/** URL del backend. Vacía en desarrollo: Vite envía /api al backend local. */
export const API_BASE = __API_URL__

const TOKEN_KEY = "fpc_sepa_auth_token"

export const token = {
  get: () => {
    try {
      return sessionStorage.getItem(TOKEN_KEY)
    } catch {
      return null
    }
  },
  set: (value: string | null) => {
    try {
      if (value) sessionStorage.setItem(TOKEN_KEY, value)
      else sessionStorage.removeItem(TOKEN_KEY)
    } catch {
      // Sin almacenamiento la sesión dura lo que la pestaña.
    }
  },
}

/** Error del backend con el código y el mensaje que devolvió. */
export class ApiError extends Error {
  status: number
  code?: string
  body: unknown
  constructor(
    status: number,
    body: { error?: string; message?: string } | null,
  ) {
    super(body?.message ?? mensajePorCodigo(status, body?.error))
    this.status = status
    this.code = body?.error
    this.body = body
  }
}

function mensajePorCodigo(status: number, code?: string) {
  if (code === "SEPA_NOT_CONFIGURED" || code === "NOT_CONFIGURED")
    return "La conexión con SEPA no está configurada en este servidor."
  if (code === "USER_EXISTS") return "Ya hay un usuario con ese correo."
  if (code === "INVALID_PERIOD")
    return "Revisa las fechas: el inicio no puede ser posterior al fin."
  if (code === "FORBIDDEN_ROLE")
    return "Solo un administrador puede crear o editar administradores."
  if (code === "INVALID_TEAM")
    return "Revisa el equipo de campo: hay una ventana de acceso incompleta."
  if (code === "INVALID_GROUP_TEST")
    return "El puntaje del test grupal va de 0 a 20."
  if (code === "NO_GROUP_TEST") return "Esta campaña no tiene test grupal."
  if (code === "STALE")
    return "SEPA tiene una versión más nueva de esta derivación. Actualiza y vuelve a intentarlo."
  if (status === 401) return "Tu sesión terminó. Vuelve a ingresar."
  if (status === 403) return "No tienes permiso para hacer esto."
  if (status === 404)
    return "No encontramos lo que buscas. Puede que otra persona lo haya quitado."
  if (status >= 500)
    return "El servidor no respondió. Inténtalo de nuevo en unos minutos."
  return "No se pudo completar. Revisa los datos e inténtalo de nuevo."
}

/** Avisa a la app cuando la sesión venció para llevar a Ingresar. */
export const onUnauthorized = new EventTarget()

export async function api<T>(
  path: string,
  init: { method?: string; body?: unknown; auth?: boolean } = {},
): Promise<T> {
  const headers = new Headers()
  const jwt = token.get()
  if (jwt) headers.set("Authorization", `Bearer ${jwt}`)
  if (init.body !== undefined) headers.set("Content-Type", "application/json")
  let res: Response
  try {
    res = await fetch(`${API_BASE}/api/web${path}`, {
      method: init.method ?? (init.body !== undefined ? "POST" : "GET"),
      headers,
      credentials: "include",
      body: init.body !== undefined ? JSON.stringify(init.body) : undefined,
    })
  } catch {
    throw new ApiError(0, {
      message:
        "No hay conexión con el servidor. Revisa tu internet e inténtalo de nuevo.",
    })
  }
  const data = await res.json().catch(() => null)
  if (!res.ok) {
    if (res.status === 401 && init.auth !== false)
      onUnauthorized.dispatchEvent(new Event("401"))
    throw new ApiError(res.status, data)
  }
  return data as T
}
