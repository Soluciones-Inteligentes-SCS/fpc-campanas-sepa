// Formatos del portal. Fechas cortas en minúscula (guía Síntesis §5).

const MESES = [
  "ene",
  "feb",
  "mar",
  "abr",
  "may",
  "jun",
  "jul",
  "ago",
  "set",
  "oct",
  "nov",
  "dic",
]

/** Convierte "2026-10-01" o un ISO completo en Date local, sin correr el día por la zona horaria. */
export function aFecha(valor?: string | null): Date | null {
  if (!valor) return null
  const solo = /^\d{4}-\d{2}-\d{2}$/.test(valor)
  const d = solo ? new Date(`${valor}T12:00:00`) : new Date(valor)
  return Number.isNaN(d.getTime()) ? null : d
}

export function hoy() {
  const d = new Date()
  d.setHours(12, 0, 0, 0)
  return d
}

export function iso(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`
}

/** «12 oct» o «12 oct 2025» si no es de este año. */
export function fechaCorta(valor?: string | null) {
  const d = aFecha(valor)
  if (!d) return "Sin registrar"
  const anio =
    d.getFullYear() !== new Date().getFullYear() ? ` ${d.getFullYear()}` : ""
  return `${d.getDate()} ${MESES[d.getMonth()]}${anio}`
}

export function mesCorto(valor?: string | null) {
  const d = aFecha(valor)
  return d ? MESES[d.getMonth()] : ""
}

/** «1 – 30 oct», «28 set – 3 oct» o «12 oct» si empieza y termina el mismo día. */
export function rango(inicio?: string | null, fin?: string | null) {
  const a = aFecha(inicio)
  const b = aFecha(fin)
  if (!a) return "Sin fechas"
  if (!b || iso(a) === iso(b)) return fechaCorta(inicio)
  const mismoAnio = a.getFullYear() === b.getFullYear()
  const mismoMes = mismoAnio && a.getMonth() === b.getMonth()
  const izq = mismoMes
    ? String(a.getDate())
    : mismoAnio
      ? `${a.getDate()} ${MESES[a.getMonth()]}`
      : fechaCorta(inicio)
  return `${izq} – ${fechaCorta(fin)}`
}

export function fechaHora(valor?: string | null) {
  const d = aFecha(valor)
  if (!d) return "Sin registrar"
  return `${fechaCorta(valor)}, ${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`
}

/** Días enteros entre dos fechas (b − a). */
export function diasEntre(a: Date, b: Date) {
  const x = new Date(a)
  const y = new Date(b)
  x.setHours(12, 0, 0, 0)
  y.setHours(12, 0, 0, 0)
  return Math.round((y.getTime() - x.getTime()) / 864e5)
}

/** «hoy», «ayer», «hace 3 días», «hace 2 meses». */
export function haceCuanto(valor?: string | null) {
  const d = aFecha(valor)
  if (!d) return "Sin registrar"
  const dias = diasEntre(d, new Date())
  if (dias <= 0) {
    const horas = Math.round((Date.now() - d.getTime()) / 36e5)
    return horas <= 1
      ? "hace un momento"
      : horas < 24 && horas > 0
        ? `hace ${horas} h`
        : "hoy"
  }
  if (dias === 1) return "ayer"
  if (dias < 30) return `hace ${dias} días`
  const meses = Math.round(dias / 30)
  return meses < 12
    ? `hace ${plural(meses, "mes", "meses")}`
    : `hace ${plural(Math.round(meses / 12), "año", "años")}`
}

export function plural(n: number, uno: string, varios: string) {
  return `${n.toLocaleString("es-PE")} ${n === 1 ? uno : varios}`
}

export function numero(n: number) {
  return n.toLocaleString("es-PE")
}

export function porcentaje(parte: number, total: number) {
  if (!total) return "—"
  const p = (parte / total) * 100
  return `${p < 10 && p > 0 ? p.toFixed(1) : Math.round(p)} %`
}

/** Celular peruano agrupado: 991 827 364. */
export function celular(valor?: string | null) {
  const v = (valor ?? "").replace(/\D/g, "").replace(/^51(?=9\d{8}$)/, "")
  if (!v) return "Sin registrar"
  return v.length === 9 ? `${v.slice(0, 3)} ${v.slice(3, 6)} ${v.slice(6)}` : v
}

export function iniciales(nombre: string) {
  return nombre
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("")
}

/** «Valeria Huamán Quispe» → «Valeria H.» para registros de quién hizo algo. */
export function nombreCorto(nombre?: string | null) {
  if (!nombre) return "Sin registrar"
  const [a, b] = nombre.split(/\s+/)
  return b ? `${a} ${b[0]}.` : a
}

export function normalizar(t: string) {
  return t.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim()
}
