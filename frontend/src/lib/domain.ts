import type { Tone } from "@/components/ds/tone"
import type {
  AccesoCampana,
  Bootstrap,
  Campana,
  ModoAcceso,
  Participante,
  Resultado,
  Rol,
  Usuario,
} from "@/api/types"
import { aFecha, diasEntre, fechaCorta, hoy, iso, rango } from "./format"

/* ---------- Campañas ---------- */

export type EstadoCampana =
  "borrador" | "proxima" | "en-curso" | "por-cerrar" | "cerrada"

export const ESTADO_CAMPANA: Record<
  EstadoCampana,
  { label: string; tone: Tone }
> = {
  "en-curso": { label: "En curso", tone: "green" },
  proxima: { label: "Próxima", tone: "blue" },
  "por-cerrar": { label: "Por cerrar", tone: "amber" },
  cerrada: { label: "Cerrada", tone: "gray" },
  borrador: { label: "Borrador", tone: "gray" },
}

/** El backend solo guarda Activa o Cerrada; el resto sale de las fechas y de si está publicada. */
export function estadoCampana(c: Campana): EstadoCampana {
  if (c.estado === "Cerrada") return "cerrada"
  if (!c.visibleApp) return "borrador"
  const t = hoy()
  const ini = aFecha(c.fechaInicio)
  const fin = aFecha(c.fechaFin)
  if (ini && diasEntre(t, ini) > 0) return "proxima"
  if (fin && diasEntre(fin, t) > 0) return "por-cerrar"
  return "en-curso"
}

export function esCaravana(
  c: Pick<Campana, "tipo" | "actividades">,
  tipos: Bootstrap["store"]["tiposCampana"],
) {
  const t = tipos.find((x) => x.nombre === c.tipo)
  return t ? t.esCaravana : c.actividades.length > 0
}

export function lugarCampana(c: Campana) {
  if (c.actividades.length > 1) {
    const distritos = [
      ...new Set(c.actividades.map((a) => a.distrito).filter(Boolean)),
    ]
    return distritos.length > 1
      ? `${distritos.length} distritos · ${c.region}`
      : `${distritos[0] ?? c.distrito}, ${c.region}`
  }
  return [c.distrito, c.region].filter(Boolean).join(", ")
}

export const FICHA: Record<Campana["form"], string> = {
  ADULT: "Ficha de adulto",
  CHILD: "Ficha pediátrica",
  AWARENESS: "Ficha de sensibilización",
}

export const INTERVENCION: Record<string, string> = {
  SCREENING: "Tamizaje",
  AWARENESS: "Sensibilización",
}

/* ---------- Resultados ---------- */

export const RESULTADO: Record<
  Resultado | "NONE",
  { label: string; tone: Tone }
> = {
  POSITIVE: { label: "Positivo", tone: "red" },
  SUSPECTED: { label: "Sospechoso", tone: "amber" },
  NEGATIVE: { label: "Negativo", tone: "gray" },
  NONE: { label: "Sin resultado", tone: "gray" },
}

export const resultadoDe = (p: Pick<Participante, "screeningResult">) =>
  RESULTADO[p.screeningResult ?? "NONE"]

export const elegible = (r?: Resultado | null) =>
  r === "POSITIVE" || r === "SUSPECTED"

/** Pendiente de resultado: se tomó prueba en una campaña de tamizaje y no hay resultado. */
export function esperaResultado(p: Participante, c?: Campana) {
  if (p.form === "AWARENESS") return false
  if (c && !c.intervenciones.includes("SCREENING")) return false
  return (
    !p.screeningResult && (p.testTaken !== false || p.examsTaken.length > 0)
  )
}

/* ---------- Derivación SEPA ---------- */

export type EtapaSepa =
  | "no-aplica"
  | "faltan-datos"
  | "por-derivar"
  | "enviando"
  | "fallo"
  | "recibido"
  | "en-contacto"
  | "enrolado"
  | "ya-paciente"
  | "no-enrolado"

export const ETAPA_SEPA: Record<
  EtapaSepa,
  { label: string; tone: Tone; corto?: string }
> = {
  "no-aplica": { label: "No aplica", tone: "gray" },
  "faltan-datos": { label: "Faltan datos", tone: "amber" },
  "por-derivar": { label: "Por aprobar", tone: "amber" },
  enviando: { label: "Enviando", tone: "blue" },
  fallo: { label: "No se pudo derivar", tone: "red" },
  // Lo que pasa después en SEPA es de SEPA: en el portal solo cuenta que se derivó.
  recibido: { label: "Derivado", tone: "green" },
  "en-contacto": { label: "Derivado", tone: "green" },
  enrolado: { label: "Derivado", tone: "green" },
  "ya-paciente": { label: "Derivado", tone: "green" },
  "no-enrolado": { label: "Derivado", tone: "green" },
}

export function etapaSepa(p: Participante): EtapaSepa {
  const s = p.sepa?.status
  if (s === "ENROLLED") return "enrolado"
  if (s === "ALREADY_ENROLLED") return "ya-paciente"
  if (s === "NOT_ENROLLED" || s === "CANCELLED") return "no-enrolado"
  if (s === "IN_CONTACT") return "en-contacto"
  if (s === "RECEIVED") return "recibido"
  switch (p.delivery) {
    case "READY":
      return "por-derivar"
    case "INCOMPLETE":
      return "faltan-datos"
    case "FAILED":
      return "fallo"
    case "PENDING":
    case "QUEUED":
      return "enviando"
    case "ACCEPTED":
      return "recibido"
    default:
      // Registros históricos marcados en el campo antes de la integración.
      if (p.sepaStatus === "ENROLLED") return "enrolado"
      if (p.sepaStatus === "REJECTED") return "no-enrolado"
      if (p.sepaStatus === "SENT") return "recibido"
      return "no-aplica"
  }
}

export const enSepa = (e: EtapaSepa) =>
  [
    "recibido",
    "en-contacto",
    "enrolado",
    "ya-paciente",
    "no-enrolado",
  ].includes(e)

export const MOTIVO_CIERRE: Record<string, string> = {
  DECLINED: "No aceptó",
  UNREACHABLE: "No se le pudo contactar",
  INVALID_DATA: "Datos de contacto inválidos",
  NOT_ELIGIBLE: "No cumple los criterios",
  ORIENTATION_ONLY: "Solo pidió orientación",
  DO_NOT_CONTACT: "Pidió no ser contactada",
  REFERRED_ELSEWHERE: "Derivada a otra institución",
  OTHER: "Otro motivo",
}

/** Explica cada dato que falta en lenguaje del equipo (backend sepa/referrals.ts → missing). */
export const DATO_FALTANTE: Record<string, string> = {
  Nombre: "Falta el nombre completo",
  Acompañante: "Falta el nombre del acompañante (es menor de edad)",
  "Celular del acompañante": "El celular del acompañante no es válido",
  Celular: "El celular no es válido",
  Documento: "El número de documento no es válido",
  "Constancia firmada": "Falta la constancia de consentimiento firmada",
  "Conciliar registro histórico":
    "Registro anterior a la integración: hay que conciliarlo con SEPA",
  "Resultado no elegible": "El resultado no es sospechoso ni positivo",
}

/** Lo que se corrige en «Corregir datos» de la ficha; lo demás llega de la tableta o de SEPA. */
export const FALTANTE_EDITABLE = new Set([
  "Nombre",
  "Celular del acompañante",
  "Celular",
  "Documento",
])

export const ORIGEN: Record<Participante["origen"], string> = {
  APP_MOVIL: "App de campo",
  // Registros antiguos cargados en el portal: cuentan como importados.
  WEB_MANUAL: "Importado",
  IMPORTACION_EXCEL: "Importado",
}

/** Las dos opciones que se filtran. */
export const ORIGENES = [
  { value: "APP_MOVIL", label: "App de campo" },
  { value: "IMPORTACION_EXCEL", label: "Importado" },
] as const

export const mismoOrigen = (p: Pick<Participante, "origen">, o: string) =>
  o === "APP_MOVIL" ? p.origen === "APP_MOVIL" : p.origen !== "APP_MOVIL"

/* ---------- Derivación: lo que el equipo aprueba y envía ---------- */

export type EstadoDerivacion =
  "por-aprobar" | "faltan-datos" | "derivado" | "fallo"

/** Solo para casos con hallazgo. «Enviando» ya está aprobado: cuenta como derivado. */
export function estadoDerivacion(p: Participante): EstadoDerivacion | null {
  const e = etapaSepa(p)
  if (e === "no-aplica") return null
  if (e === "por-derivar") return "por-aprobar"
  if (e === "faltan-datos") return "faltan-datos"
  if (e === "fallo") return "fallo"
  return "derivado"
}

export const ESTADO_DERIVACION: Record<
  EstadoDerivacion,
  { label: string; tone: Tone; color: string; ayuda: string }
> = {
  "por-aprobar": {
    label: "Por aprobar",
    tone: "amber",
    color: "#fbb315",
    ayuda: "Tienen todos los datos; falta que el equipo apruebe el envío.",
  },
  "faltan-datos": {
    label: "Faltan datos",
    tone: "amber",
    color: "#f18a59",
    ayuda: "Hay que completar datos antes de aprobar.",
  },
  derivado: {
    label: "Derivado",
    tone: "green",
    color: "#0aac23",
    ayuda: "Se aprobó y se envió a SEPA como prospecto.",
  },
  fallo: {
    label: "No se pudo derivar",
    tone: "red",
    color: "#dc3c3d",
    ayuda: "SEPA no aceptó el envío; hay que corregir y reintentar.",
  },
}

export const SEGURO: Record<string, string> = {
  SIS: "SIS",
  ESSALUD: "EsSalud",
  OTHER: "Otro",
}

export const CONSENTIMIENTO: Record<
  Participante["consentStatus"],
  { label: string; tone: Tone }
> = {
  SIGNED: { label: "Firmado", tone: "green" },
  PENDING: { label: "Sin constancia", tone: "amber" },
  REFUSED: { label: "No aceptó", tone: "gray" },
}

/* ---------- Roles ---------- */

export const ROL_LABEL: Record<Rol, string> = {
  Administrador: "Administración",
  Coordinador: "Coordinación",
  Jefatura: "Jefatura",
  Promotor: "Promotor",
}

export const puedeOperar = (rol?: Rol) =>
  rol === "Coordinador" || rol === "Administrador"
export const puedeEditarConfig = (rol?: Rol) => rol === "Administrador"

export function inicioDe(rol: Rol) {
  if (rol === "Promotor") return "/ingresar"
  if (rol === "Administrador") return "/admin/usuarios"
  if (rol === "Jefatura") return "/indicadores"
  return "/pendientes"
}

/* ---------- Usuarios y acceso a la app ---------- */

export type EstadoUsuario =
  "activo" | "pendiente" | "programado" | "vencido" | "desactivado"

export const ESTADO_USUARIO: Record<
  EstadoUsuario,
  { label: string; tone: Tone }
> = {
  activo: { label: "Activo", tone: "green" },
  pendiente: { label: "Sin primer ingreso", tone: "amber" },
  programado: { label: "Programado", tone: "blue" },
  vencido: { label: "Periodo terminado", tone: "gray" },
  desactivado: { label: "Desactivado", tone: "gray" },
}

/** El interruptor manda; después, el periodo de activación; al final, el primer ingreso. */
export function estadoUsuario(u: Usuario, dia = iso(hoy())): EstadoUsuario {
  if (!u.activo) return "desactivado"
  if (u.vigenciaDesde && dia < u.vigenciaDesde) return "programado"
  if (u.vigenciaHasta && dia > u.vigenciaHasta) return "vencido"
  if (u.estadoCuenta === "PENDIENTE_ACTIVACION") return "pendiente"
  return "activo"
}

/** «Del 1 dic al 31 dic», «Desde el 1 dic», «Hasta el 31 dic» o «Sin periodo». */
export function periodoTexto(desde?: string | null, hasta?: string | null) {
  if (desde && hasta) return rango(desde, hasta)
  if (desde) return `Desde el ${fechaCorta(desde)}`
  if (hasta) return `Hasta el ${fechaCorta(hasta)}`
  return "Sin periodo"
}

export const MODO_ACCESO: Record<ModoAcceso, string> = {
  CAMPANA: "Fechas de la campaña",
  MARGEN: "Con días de margen",
  RANGO: "Fechas a elegir",
  SIN_LIMITE: "Sin límite",
}

const sumarDias = (dia: string, n: number) => {
  const d = aFecha(dia)!
  d.setDate(d.getDate() + n)
  return iso(d)
}

/** Ventana efectiva de un integrante; sigue a las fechas de la campaña si cambian. */
export function ventanaAcceso(
  c: Pick<Campana, "fechaInicio" | "fechaFin">,
  a: AccesoCampana,
): { desde: string | null; hasta: string | null } {
  if (a.modo === "CAMPANA") return { desde: c.fechaInicio, hasta: c.fechaFin }
  if (a.modo === "MARGEN") {
    const n = a.margenDias ?? 0
    return {
      desde: c.fechaInicio ? sumarDias(c.fechaInicio, -n) : null,
      hasta: c.fechaFin ? sumarDias(c.fechaFin, n) : null,
    }
  }
  if (a.modo === "RANGO")
    return { desde: a.desde ?? null, hasta: a.hasta ?? null }
  return { desde: null, hasta: null }
}

export function ventanaTexto(
  c: Pick<Campana, "fechaInicio" | "fechaFin">,
  a: AccesoCampana,
) {
  if (a.modo === "SIN_LIMITE") return "Sin límite"
  const v = ventanaAcceso(c, a)
  return periodoTexto(v.desde, v.hasta)
}

/** Integrante incompleto: el margen o el rango sin llenar. */
export function errorAcceso(a: AccesoCampana): string | undefined {
  if (a.modo === "MARGEN" && !(Number(a.margenDias) >= 1))
    return "Escribe cuántos días antes y después"
  if (a.modo === "RANGO") {
    if (!a.desde || !a.hasta) return "Elige desde y hasta cuándo entra"
    if (a.hasta < a.desde) return "El fin no puede ser antes del inicio"
  }
  return undefined
}
