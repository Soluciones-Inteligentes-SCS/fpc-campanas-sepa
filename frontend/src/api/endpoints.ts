import { API_BASE, ApiError, api, token } from "./client"
import type {
  Bootstrap,
  Campana,
  Ceco,
  Encuesta,
  EncuestaGrupal,
  Establecimiento,
  Participante,
  Pregunta,
  Sesion,
  TipoCampana,
  TipoCancer,
  Usuario,
} from "./types"

type LoginPaso1 =
  | {
      requires2FA: true
      challengeId: string
      maskedEmail: string
      expiresInSec: number
      demoOtpCode?: string
    }
  | { requires2FA: false; token: string; user: Sesion }

export const auth = {
  login: (identifier: string, password: string) =>
    api<LoginPaso1>("/auth/login", {
      body: { identifier, username: identifier, password },
      auth: false,
    }),
  verificar: async (challengeId: string, otp: string) => {
    const r = await api<{ token: string; user: Sesion }>("/auth/verify-otp", {
      body: { challengeId, otp, otpCode: otp },
      auth: false,
    })
    token.set(r.token)
    return r.user
  },
  sesion: async () =>
    (await api<{ user: Sesion }>("/auth/me", { auth: false })).user,
  salir: async () => {
    try {
      await api("/auth/logout", { method: "POST", auth: false })
    } finally {
      token.set(null)
    }
  },
  olvido: (email: string) =>
    api<{ challengeId?: string; maskedEmail?: string; demoOtpCode?: string }>(
      "/auth/forgot-password",
      { body: { email }, auth: false },
    ),
  restablecer: (challengeId: string, otp: string, newPassword: string) =>
    api("/auth/reset-password", {
      body: { challengeId, otp, otpCode: otp, newPassword },
      auth: false,
    }),
  infoActivacion: (setup: string) =>
    api<
      { nombre?: string; email?: string; rol?: string } & Record<
        string,
        unknown
      >
    >(`/auth/setup-info?token=${encodeURIComponent(setup)}`, { auth: false }),
  activar: async (setup: string, email: string, newPassword: string) => {
    const r = await api<{ token?: string; user?: Sesion }>(
      "/auth/setup-password",
      { body: { token: setup, email, newPassword }, auth: false },
    )
    if (r.token) token.set(r.token)
    return r
  },
}

export const datos = {
  bootstrap: () => api<Bootstrap>("/bootstrap"),
  establecimientos: (q: {
    region?: string
    provincia?: string
    distrito?: string
    q?: string
    limit?: number
  }) => {
    const p = new URLSearchParams()
    for (const [k, v] of Object.entries(q))
      if (v !== undefined && v !== "") p.set(k, String(v))
    return api<
      {
        totalEncontrados: number
        establecimientos?: Establecimiento[]
        resultados?: Establecimiento[]
      } & Record<string, unknown>
    >(`/establecimientos?${p}`)
  },
}

export const campanas = {
  crear: (c: Partial<Campana>) => api<Campana>("/campanas", { body: c }),
  actualizar: (id: string, c: Partial<Campana>) =>
    api<Campana>(`/campanas/${encodeURIComponent(id)}`, {
      method: "PUT",
      body: c,
    }),
  guardarEncuesta: (
    id: string,
    tipo: "individual" | "grupal",
    e: Omit<EncuestaGrupal, "id" | "mismoSorteo"> & { mismoSorteo?: boolean },
  ) =>
    api<Campana>(`/campanas/${encodeURIComponent(id)}/encuestas/${tipo}`, {
      method: "PUT",
      body: e,
    }),
  quitarEncuesta: (id: string, tipo: "individual" | "grupal") =>
    api<Campana>(`/campanas/${encodeURIComponent(id)}/encuestas/${tipo}`, {
      method: "DELETE",
    }),
  regenerarCodigo: (id: string) =>
    api<{ codigoAcceso: string }>(
      `/campanas/${encodeURIComponent(id)}/codigo`,
      { method: "POST" },
    ),
  subirAdjuntoGrupal: async (id: string, file: File): Promise<Campana> => {
    const headers = new Headers()
    const jwt = token.get()
    if (jwt) headers.set("Authorization", `Bearer ${jwt}`)
    headers.set("Content-Type", file.type || "application/octet-stream")
    headers.set("X-File-Name", encodeURIComponent(file.name))
    const res = await fetch(
      `${API_BASE}/api/web/campanas/${encodeURIComponent(id)}/encuestas/grupal/adjunto`,
      {
        method: "PUT",
        headers,
        credentials: "include",
        body: await file.arrayBuffer(),
      },
    )
    const data = await res.json().catch(() => null)
    if (!res.ok) throw new ApiError(res.status, data)
    return data as Campana
  },
  abrirAdjuntoGrupal: async (id: string): Promise<void> => {
    const headers = new Headers()
    const jwt = token.get()
    if (jwt) headers.set("Authorization", `Bearer ${jwt}`)
    const res = await fetch(
      `${API_BASE}/api/web/campanas/${encodeURIComponent(id)}/encuestas/grupal/adjunto`,
      { headers, credentials: "include" },
    )
    if (!res.ok) throw new ApiError(res.status, await res.json().catch(() => null))
    const blob = await res.blob()
    const url = URL.createObjectURL(blob)
    window.open(url, "_blank", "noopener,noreferrer")
    setTimeout(() => URL.revokeObjectURL(url), 60_000)
  },
  quitarAdjuntoGrupal: (id: string) =>
    api<Campana>(
      `/campanas/${encodeURIComponent(id)}/encuestas/grupal/adjunto`,
      { method: "DELETE" },
    ),
}

export type FilaImportacion = {
  documento_identidad?: string
  nombres: string
  telefono?: string
  contacto_secundario?: string
  tipo_contacto_secundario?: string
  telefono_secundario?: string
  resultado?: "Sospecha" | "Positivo" | "Negativo"
  seguimiento?: "Sí" | "No"
  consentimiento?: "Sí" | "No"
}

export const participantes = {
  testGrupal: (
    clientId: string,
    t: { pre: number | null; post: number | null },
  ) =>
    api<{ clientId: string; groupTest: Participante["groupTest"] }>(
      `/beneficiarios/${encodeURIComponent(clientId)}/test-grupal`,
      { method: "PATCH", body: t },
    ),
  actualizar: (clientId: string, p: Partial<Participante>) =>
    api<Participante>(`/beneficiarios/${encodeURIComponent(clientId)}`, {
      method: "PUT",
      body: p,
    }),
  importar: (campaignId: string, rows: FilaImportacion[]) =>
    api<{ importados?: number; created?: number } & Record<string, unknown>>(
      "/beneficiarios/import",
      { body: { campaignId, rows } },
    ),
}

export type ResultadoDerivacion = {
  clientId: string
  state: string
  reasons?: string[]
}

export const sepa = {
  derivar: (clientIds: string[]) =>
    api<{ results?: ResultadoDerivacion[] } & Record<string, unknown>>(
      "/sepa/derivar",
      { body: { clientIds } },
    ),
  /** Trae ahora los cambios de SEPA (además de la sincronización cada 5 minutos). */
  sincronizar: () => api<{ ok: boolean }>("/sepa/sync", { body: {} }),
  gestionar: (
    referralId: string,
    accion: "contact" | "reopen" | "cancel" | "refresh",
    body: Record<string, unknown> = {},
  ) => api(`/sepa/${encodeURIComponent(referralId)}/${accion}`, { body }),
}

export const catalogos = {
  crearUsuario: (u: {
    nombre: string
    email: string
    username: string
    rol: string
    vigenciaDesde?: string | null
    vigenciaHasta?: string | null
    usaAppCampo?: boolean
    accesoPermanente?: boolean
  }) =>
    api<Usuario & { setupToken: string; emailSent: boolean }>(
      "/catalogos/usuarios",
      { body: { ...u, activo: true } },
    ),
  invitar: (id: string) =>
    api<Usuario & { setupToken: string; emailSent: boolean }>(
      `/catalogos/usuarios/${id}/invite`,
      { method: "POST" },
    ),
  editarUsuario: (
    id: string,
    u: Pick<
      Usuario,
      | "nombre"
      | "email"
      | "rol"
      | "vigenciaDesde"
      | "vigenciaHasta"
      | "usaAppCampo"
      | "accesoPermanente"
    >,
  ) => api<Usuario>(`/catalogos/usuarios/${id}`, { method: "PUT", body: u }),
  activarUsuario: (id: string, activo: boolean) =>
    api<Usuario>(`/catalogos/usuarios/${id}`, {
      method: "PATCH",
      body: { activo },
    }),
  crearTipo: (nombre: string) =>
    api<TipoCampana>("/catalogos/tipos-campana", { body: { nombre } }),
  activarTipo: (id: number, activo: boolean) =>
    api<TipoCampana>(`/catalogos/tipos-campana/${id}`, {
      method: "PATCH",
      body: { activo },
    }),
  crearCancer: (c: { nombre: string; subdetalles: string[]; color?: string }) =>
    api<TipoCancer>("/catalogos/tamizajes", { body: c }),
  activarCancer: (id: string, activo: boolean) =>
    api<TipoCancer>(`/catalogos/tamizajes/${encodeURIComponent(id)}`, {
      method: "PATCH",
      body: { activo },
    }),
  crearCeco: (c: { codigo: string; proyecto: string; descripcion: string }) =>
    api<Ceco>("/catalogos/cecos", { body: c }),
  /** El backend guarda cada pregunta como de una opción (SINGLE). */
  crearEncuesta: (
    nombre: string,
    preguntas: Pick<Pregunta, "text" | "options">[],
  ) =>
    api<Encuesta>("/catalogos/encuestas", {
      body: {
        nombre,
        preguntas: preguntas.map((q) => ({
          texto: q.text,
          opciones: q.options,
        })),
      },
    }),
}
