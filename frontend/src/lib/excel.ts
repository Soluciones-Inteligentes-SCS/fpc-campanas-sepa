import type { Resultado } from "@/api/types"
import { normalizar } from "@/lib/format"

/** Lee la primera hoja de un .xlsx o .csv como filas con las cabeceras normalizadas (sin tildes, minúsculas). */
export async function leerExcel(file: File): Promise<Record<string, string>[]> {
  const XLSX = await import("xlsx")
  const libro = XLSX.read(await file.arrayBuffer(), { type: "array" })
  const hoja = libro.Sheets[libro.SheetNames[0]]
  if (!hoja) return []
  const filas = XLSX.utils.sheet_to_json<Record<string, unknown>>(hoja, {
    defval: "",
    raw: false,
  })
  return filas.map((f) =>
    Object.fromEntries(
      Object.entries(f).map(([k, v]) => [
        normalizar(k).trim(),
        String(v ?? "").trim(),
      ]),
    ),
  )
}

/** Busca una columna por el comienzo de su cabecera, p. ej. «documento» o «resultado». */
export function columna(fila: Record<string, string>, ...prefijos: string[]) {
  for (const p of prefijos) {
    const k = Object.keys(fila).find((x) => x.startsWith(p))
    if (k !== undefined) return fila[k]
  }
  return ""
}

/** Acepta Negativo/Sospechoso/Sospecha/Positivo y sus iniciales. */
export function leerResultado(v: string): Resultado | null | undefined {
  const t = normalizar(v).trim()
  if (!t) return null
  if (t === "n" || t.startsWith("neg")) return "NEGATIVE"
  if (t === "s" || t.startsWith("sosp")) return "SUSPECTED"
  if (t === "p" || t.startsWith("pos")) return "POSITIVE"
  return undefined
}

export async function descargar(
  nombre: string,
  hojas: Record<string, Record<string, unknown>[]>,
) {
  const XLSX = await import("xlsx")
  const libro = XLSX.utils.book_new()
  for (const [n, filas] of Object.entries(hojas))
    XLSX.utils.book_append_sheet(libro, XLSX.utils.json_to_sheet(filas), n)
  XLSX.writeFile(libro, nombre)
}
