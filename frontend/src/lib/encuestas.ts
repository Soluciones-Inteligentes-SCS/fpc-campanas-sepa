import type {
  EncuestaCampana,
  OpcionEncuesta,
  PreguntaEncuesta,
  TipoPregunta,
} from "@/api/types"

// Generador de encuestas: lo que comparten el editor, la pestaña de la campaña,
// la ficha del participante y las fichas impresas. El servidor repite la misma
// validación y calcula el puntaje (encuestas.service.ts).

export const MAX_GRUPAL = 20
export const PREGUNTAS_GRUPAL = 10

export const TIPO_PREGUNTA: Record<
  TipoPregunta,
  { label: string; corto: string; ayuda: string }
> = {
  SI_NO: {
    label: "Sí o no",
    corto: "Sí/No",
    ayuda: "Dos respuestas. Elige cuánto vale cada una.",
  },
  UNICA: {
    label: "Una opción",
    corto: "Una opción",
    ayuda: "Se marca una sola respuesta. Cada una tiene su valor.",
  },
  MULTIPLE: {
    label: "Varias opciones",
    corto: "Varias",
    ayuda: "Se pueden marcar varias. Suman los valores de las marcadas.",
  },
  CORRECTA: {
    label: "Respuesta correcta",
    corto: "Correcta",
    ayuda: "Una sola es correcta y suma sus puntos. Las demás valen 0.",
  },
}

export const TIPOS: TipoPregunta[] = ["SI_NO", "UNICA", "MULTIPLE", "CORRECTA"]

let n = 0
export const nuevoId = () =>
  `${Date.now().toString(36)}${(++n).toString(36)}${Math.random().toString(36).slice(2, 5)}`

const opcion = (texto = "", valor = 1, correcta?: boolean): OpcionEncuesta => ({
  id: nuevoId(),
  texto,
  valor,
  ...(correcta !== undefined ? { correcta } : {}),
})

export function nuevaPregunta(tipo: TipoPregunta): PreguntaEncuesta {
  const base = { id: nuevoId(), tipo, texto: "" }
  if (tipo === "SI_NO")
    return { ...base, opciones: [opcion("Sí", 3), opcion("No", 1)] }
  if (tipo === "CORRECTA")
    return {
      ...base,
      puntos: 3,
      opciones: [opcion("", 0, true), opcion("", 0, false)],
    }
  return { ...base, opciones: [opcion("", 1), opcion("", 1)] }
}

/** Cambia el tipo conservando lo que ya se escribió. */
export function cambiarTipo(
  q: PreguntaEncuesta,
  tipo: TipoPregunta,
): PreguntaEncuesta {
  if (tipo === q.tipo) return q
  if (tipo === "SI_NO")
    return { ...nuevaPregunta("SI_NO"), id: q.id, texto: q.texto }
  const escritas =
    q.tipo === "SI_NO" ? [] : q.opciones.filter((o) => o.texto.trim())
  const base = escritas.length >= 2 ? escritas : nuevaPregunta(tipo).opciones
  if (tipo === "CORRECTA")
    return {
      id: q.id,
      tipo,
      texto: q.texto,
      puntos: q.puntos ?? 3,
      opciones: base.map((o, i) => ({ ...o, valor: 0, correcta: i === 0 })),
    }
  return {
    id: q.id,
    tipo,
    texto: q.texto,
    opciones: base.map((o) => ({
      id: o.id,
      texto: o.texto,
      valor: o.valor >= 1 && o.valor <= 3 ? o.valor : 1,
    })),
  }
}

/* ---------- Puntaje ---------- */

export function maxPregunta(q: PreguntaEncuesta): number {
  if (q.tipo === "CORRECTA") return q.puntos ?? 1
  if (q.tipo === "MULTIPLE") return q.opciones.reduce((s, o) => s + o.valor, 0)
  return Math.max(0, ...q.opciones.map((o) => o.valor))
}

export function minPregunta(q: PreguntaEncuesta): number {
  if (q.tipo === "CORRECTA") return 0
  return Math.min(...q.opciones.map((o) => o.valor))
}

/**
 * Puntaje máximo de una persona. Si se aplican menos preguntas que las del
 * banco, depende de cuáles le toquen: se da el rango entre el sorteo más bajo y
 * el más alto.
 */
export function rangoMaximo(e: Pick<EncuestaCampana, "preguntas" | "aplicar">) {
  const max = e.preguntas.map(maxPregunta).sort((a, b) => a - b)
  const k = Math.min(e.aplicar, max.length)
  const suma = (xs: number[]) => xs.reduce((s, x) => s + x, 0)
  return {
    desde: suma(max.slice(0, k)),
    hasta: suma(max.slice(-k || max.length)),
  }
}

/** Texto de la respuesta marcada: por id, o por texto en fichas anteriores al generador. */
export function textoRespuesta(q: PreguntaEncuesta | undefined, marca: string) {
  return (
    q?.opciones.find((o) => o.id === marca)?.texto ??
    q?.opciones.find((o) => o.texto === marca)?.texto ??
    marca
  )
}

export function puntosRespuesta(q: PreguntaEncuesta, marcas: string[]) {
  const elegidas = marcas
    .map(
      (m) =>
        q.opciones.find((o) => o.id === m) ??
        q.opciones.find((o) => o.texto === m),
    )
    .filter((o): o is OpcionEncuesta => !!o)
  if (!elegidas.length) return 0
  if (q.tipo === "CORRECTA") return elegidas[0].correcta ? (q.puntos ?? 1) : 0
  if (q.tipo === "MULTIPLE") return elegidas.reduce((s, o) => s + o.valor, 0)
  return elegidas[0].valor
}

/* ---------- Validación (igual que el servidor) ---------- */

export type ErroresEncuesta = {
  nombre?: string
  aplicar?: string
  general?: string
  preguntas: Record<string, string>
}

export function validarEncuesta(
  e: Pick<EncuestaCampana, "nombre" | "preguntas" | "aplicar">,
  grupal: boolean,
): ErroresEncuesta {
  const r: ErroresEncuesta = { preguntas: {} }
  if (!e.nombre.trim()) r.nombre = "Escribe el nombre"
  if (!grupal && !e.preguntas.length) r.general = "Agrega al menos una pregunta"
  if (
    !grupal &&
    e.preguntas.length &&
    (e.aplicar < 1 || e.aplicar > e.preguntas.length)
  )
    r.aplicar = `Elige de 1 a ${e.preguntas.length}`
  for (const q of e.preguntas) {
    const m = errorPregunta(q, grupal)
    if (m) r.preguntas[q.id] = m
  }
  return r
}

function errorPregunta(q: PreguntaEncuesta, grupal: boolean): string | null {
  if (!q.texto.trim()) return "Escribe la pregunta"
  if (q.opciones.length < 2) return "Agrega al menos dos respuestas"
  if (q.opciones.some((o) => !o.texto.trim()))
    return "Hay una respuesta sin texto"
  const textos = q.opciones.map((o) => o.texto.trim().toLowerCase())
  if (new Set(textos).size !== textos.length) return "Hay respuestas repetidas"
  if (
    q.tipo === "CORRECTA" &&
    q.opciones.filter((o) => o.correcta).length !== 1
  )
    return "Marca cuál es la respuesta correcta"
  if (
    !grupal &&
    q.tipo !== "CORRECTA" &&
    q.opciones.some((o) => o.valor < 1 || o.valor > 3)
  )
    return "Cada respuesta vale de 1 a 3 puntos"
  return null
}

export const hayErrores = (r: ErroresEncuesta) =>
  !!(r.nombre || r.aplicar || r.general || Object.keys(r.preguntas).length)

/* ---------- Sorteo ---------- */

/** Generador pseudoaleatorio con semilla: el mismo sorteo mientras no se vuelva a sortear. */
export function azar(semilla: number) {
  let a = semilla >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** `k` elementos al azar, en el orden del banco para que la ficha se lea igual. */
export function sortear<T>(lista: T[], k: number, rnd: () => number): T[] {
  if (k >= lista.length) return [...lista]
  const idx = lista.map((_, i) => i)
  for (let i = idx.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1))
    ;[idx[i], idx[j]] = [idx[j], idx[i]]
  }
  return idx
    .slice(0, k)
    .sort((a, b) => a - b)
    .map((i) => lista[i])
}
