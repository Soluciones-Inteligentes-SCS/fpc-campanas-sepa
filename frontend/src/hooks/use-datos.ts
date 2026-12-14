import { useQuery, useQueryClient } from "@tanstack/react-query"
import { useMemo } from "react"
import { datos } from "@/api/endpoints"
import type { Bootstrap, Campana, Participante } from "@/api/types"

/**
 * Todo lo que el portal muestra sale de /bootstrap (una sola consulta). Las
 * pantallas derivan sus listas con `useMemo` y las mutaciones invalidan esta clave.
 */
export function useDatos() {
  return useQuery({
    queryKey: ["bootstrap"],
    queryFn: datos.bootstrap,
    staleTime: 30_000,
    refetchOnWindowFocus: true,
  })
}

export function useRefrescar() {
  const qc = useQueryClient()
  return () => qc.invalidateQueries({ queryKey: ["bootstrap"] })
}

export type Indices = {
  campana: Map<string, Campana>
  examen: Map<
    string,
    { name: string; cancer: string; cancerId: string; color: string | null }
  >
  porCampana: Map<string, Participante[]>
  porDni: Map<string, Participante[]>
}

export function useIndices(d?: Bootstrap): Indices | undefined {
  return useMemo(() => {
    if (!d) return undefined
    const campana = new Map(d.store.campanas.map((c) => [c.id, c]))
    const examen = new Map<
      string,
      { name: string; cancer: string; cancerId: string; color: string | null }
    >()
    for (const t of d.store.cancerTypes)
      for (const e of t.exams)
        examen.set(e.id, {
          name: e.name,
          cancer: t.name,
          cancerId: t.id,
          color: t.color,
        })
    const porCampana = new Map<string, Participante[]>()
    const porDni = new Map<string, Participante[]>()
    for (const r of d.store.records) {
      porCampana.set(r.campaignId, [...(porCampana.get(r.campaignId) ?? []), r])
      if (r.dni) porDni.set(r.dni, [...(porDni.get(r.dni) ?? []), r])
    }
    return { campana, examen, porCampana, porDni }
  }, [d])
}
