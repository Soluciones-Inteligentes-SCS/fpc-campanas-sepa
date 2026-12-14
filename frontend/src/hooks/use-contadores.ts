import { useMemo } from "react"
import { useDatos } from "./use-datos"
import { pendientesDe, porEtapa, resultadosPendientes } from "@/lib/derivados"

/** Contadores de la barra: solo lo que pide acción. */
export function useContadores() {
  const { data } = useDatos()
  return useMemo(() => {
    if (!data)
      return {
        pendientes: undefined,
        resultados: undefined,
        porDerivar: undefined,
      }
    const e = porEtapa(data)
    return {
      pendientes: pendientesDe(data).reduce(
        (n, g) => n + (g.id === "resultados" ? g.items.length : g.total),
        0,
      ),
      resultados: resultadosPendientes(data).reduce(
        (n, g) => n + g.pendientes.length,
        0,
      ),
      porDerivar:
        (e.get("por-derivar")?.length ?? 0) + (e.get("fallo")?.length ?? 0),
    }
  }, [data])
}
