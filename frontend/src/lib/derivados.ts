import type { Bootstrap, Campana, Participante } from "@/api/types"
import { aFecha, diasEntre, hoy } from "./format"
import {
  estadoCampana,
  esperaResultado,
  etapaSepa,
  type EtapaSepa,
} from "./domain"

/** Días tras los que un resultado pendiente se considera atrasado. */
export const DIAS_ATRASO = 14

export type Pendiente = {
  id: string
  titulo: string
  accion: string
  to: string
  tone: "red" | "amber" | "blue" | "gray"
  items: {
    id: string
    titulo: string
    detalle: string
    to: string
    grave?: boolean
  }[]
  total: number
}

export type GrupoResultados = {
  clave: string
  establecimiento: string
  campana: Campana
  pendientes: Participante[]
  antiguedad: number
  atrasado: boolean
}

export function resultadosPendientes(d: Bootstrap): GrupoResultados[] {
  const grupos = new Map<string, GrupoResultados>()
  const campana = new Map(d.store.campanas.map((c) => [c.id, c]))
  const t = hoy()
  for (const p of d.store.records) {
    const c = campana.get(p.campaignId)
    if (!c || !esperaResultado(p, c)) continue
    const est = c.centroSalud?.nombre ?? "Sin establecimiento"
    const clave = `${c.id}|${est}`
    const g = grupos.get(clave) ?? {
      clave,
      establecimiento: est,
      campana: c,
      pendientes: [],
      antiguedad: 0,
      atrasado: false,
    }
    g.pendientes.push(p)
    const desde = aFecha(p.createdAt)
    if (desde) g.antiguedad = Math.max(g.antiguedad, diasEntre(desde, t))
    g.atrasado = g.antiguedad > DIAS_ATRASO
    grupos.set(clave, g)
  }
  return [...grupos.values()].sort(
    (a, b) =>
      Number(b.atrasado) - Number(a.atrasado) || b.antiguedad - a.antiguedad,
  )
}

export function porEtapa(d: Bootstrap) {
  const m = new Map<EtapaSepa, Participante[]>()
  for (const p of d.store.records) {
    const e = etapaSepa(p)
    m.set(e, [...(m.get(e) ?? []), p])
  }
  return m
}

const gravedad = (p: Participante) => (p.screeningResult === "POSITIVE" ? 0 : 1)

export function pendientesDe(d: Bootstrap): Pendiente[] {
  const etapas = porEtapa(d)
  const campana = new Map(d.store.campanas.map((c) => [c.id, c]))
  const persona = (p: Participante, detalle: string) => ({
    id: p.clientId,
    titulo: p.fullName || `DNI ${p.dni}`,
    detalle: `${campana.get(p.campaignId)?.nombre ?? p.campaignId} · ${detalle}`,
    to: `/participantes/${encodeURIComponent(p.clientId)}`,
    grave: p.screeningResult === "POSITIVE",
  })
  const fallos = [...(etapas.get("fallo") ?? [])]
  const listos = [...(etapas.get("por-derivar") ?? [])].sort(
    (a, b) => gravedad(a) - gravedad(b),
  )
  const incompletos = [...(etapas.get("faltan-datos") ?? [])].sort(
    (a, b) => gravedad(a) - gravedad(b),
  )
  const res = resultadosPendientes(d).filter((g) => g.atrasado)
  const camps = d.store.campanas
  const porCerrar = camps.filter((c) => estadoCampana(c) === "por-cerrar")
  const borradores = camps.filter((c) => estadoCampana(c) === "borrador")
  const resLabel = (p: Participante) =>
    p.screeningResult === "POSITIVE" ? "Positivo" : "Sospechoso"

  const grupos: Pendiente[] = [
    {
      id: "fallos",
      titulo:
        fallos.length === 1
          ? "1 derivación no se pudo enviar"
          : `${fallos.length} derivaciones no se pudieron enviar`,
      accion: "Revisar y reintentar",
      to: "/sepa/con-error",
      tone: "red",
      items: fallos
        .slice(0, 3)
        .map((p) =>
          persona(p, p.deliveryError?.message ?? "SEPA rechazó el envío"),
        ),
      total: fallos.length,
    },
    {
      id: "listos",
      titulo:
        listos.length === 1
          ? "1 participante por derivar a SEPA"
          : `${listos.length} participantes por derivar a SEPA`,
      accion: "Derivar",
      to: "/sepa/por-derivar",
      tone: "amber",
      items: listos.slice(0, 3).map((p) => persona(p, resLabel(p))),
      total: listos.length,
    },
    {
      id: "incompletos",
      titulo:
        incompletos.length === 1
          ? "1 caso con datos incompletos para derivar"
          : `${incompletos.length} casos con datos incompletos para derivar`,
      accion: "Completar datos",
      to: "/sepa/por-derivar",
      tone: "amber",
      items: incompletos
        .slice(0, 3)
        .map((p) =>
          persona(
            p,
            `${resLabel(p)} · falta ${p.problems[0]?.toLowerCase() ?? "un dato"}`,
          ),
        ),
      total: incompletos.length,
    },
    {
      id: "resultados",
      titulo:
        res.length === 1
          ? "Resultados atrasados de 1 establecimiento"
          : `Resultados atrasados de ${res.length} establecimientos`,
      accion: "Registrar resultados",
      to: "/resultados?atrasados=1",
      tone: "amber",
      items: res.slice(0, 3).map((g) => ({
        id: g.clave,
        titulo: g.establecimiento,
        detalle: `${g.campana.nombre} · ${g.pendientes.length} pendientes · ${g.antiguedad} días`,
        to: `/resultados/captura?campana=${encodeURIComponent(g.campana.id)}`,
      })),
      total: res.length,
    },
    {
      id: "cerrar",
      titulo:
        porCerrar.length === 1
          ? "1 campaña terminó y falta cerrarla"
          : `${porCerrar.length} campañas terminaron y falta cerrarlas`,
      accion: "Revisar y cerrar",
      to: "/campanas?estado=por-cerrar",
      tone: "blue",
      items: porCerrar
        .slice(0, 3)
        .map((c) => ({
          id: c.id,
          titulo: c.nombre,
          detalle: `Terminó el ${c.fechaFin.split("-").reverse().join("/")}`,
          to: `/campanas/${c.id}`,
        })),
      total: porCerrar.length,
    },
    {
      id: "borradores",
      titulo:
        borradores.length === 1
          ? "1 campaña sin publicar en la app"
          : `${borradores.length} campañas sin publicar en la app`,
      accion: "Completar y publicar",
      to: "/campanas?estado=borrador",
      tone: "gray",
      items: borradores
        .slice(0, 3)
        .map((c) => ({
          id: c.id,
          titulo: c.nombre,
          detalle: c.tipo,
          to: `/campanas/${c.id}/editar`,
        })),
      total: borradores.length,
    },
  ]
  return grupos.filter((g) => g.total > 0)
}
