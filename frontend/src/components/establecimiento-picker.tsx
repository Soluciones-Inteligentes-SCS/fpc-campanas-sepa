import { useEffect, useState } from "react"
import { useQuery } from "@tanstack/react-query"
import { datos } from "@/api/endpoints"
import type { Establecimiento } from "@/api/types"
import { SearchSelect } from "@/components/ds/search-select"

export type Lugar = {
  region: string
  provincia: string
  distrito: string
  centroSalud: { id: string; nombre: string; distrito: string } | null
}

/**
 * Elegir el establecimiento basta: la región, la provincia y el distrito salen
 * de él (16 mil establecimientos de RENIPRESS; se busca en el servidor).
 */
export function EstablecimientoPicker({
  id,
  value,
  onChange,
}: {
  id?: string
  value: Lugar | null
  onChange: (l: Lugar) => void
}) {
  const [q, setQ] = useState("")
  const [debounced, setDebounced] = useState("")
  useEffect(() => {
    const t = setTimeout(() => setDebounced(q.trim()), 250)
    return () => clearTimeout(t)
  }, [q])
  const { data, isFetching } = useQuery({
    queryKey: ["establecimientos", debounced],
    queryFn: () => datos.establecimientos({ q: debounced, limit: 30 }),
    enabled: debounced.length >= 3,
    staleTime: 5 * 60_000,
  })
  const lista = (
    (data?.establecimientos as Establecimiento[] | undefined) ?? []
  ).map((e) => ({
    e,
    value: e.id,
    label: e.nombre,
    sublabel: [e.distrito, e.provincia, e.region].filter(Boolean).join(", "),
  }))
  const actual = value?.centroSalud
    ? [
        {
          value: value.centroSalud.id,
          label: value.centroSalud.nombre,
          sublabel: [value.distrito, value.region].filter(Boolean).join(", "),
        },
      ]
    : []
  const opciones = [
    ...actual,
    ...lista.filter((o) => o.value !== value?.centroSalud?.id),
  ]
  return (
    <SearchSelect
      id={id}
      value={value?.centroSalud?.id ?? null}
      options={opciones}
      placeholder="Busca por nombre o distrito"
      searchPlaceholder="Escribe al menos 3 letras"
      emptyMessage={
        debounced.length < 3
          ? "Escribe al menos 3 letras del nombre o del distrito"
          : "No hay establecimientos con ese nombre"
      }
      loading={isFetching}
      onQueryChange={setQ}
      onChange={(v) => {
        const e = lista.find((o) => o.value === v)?.e
        if (e)
          onChange({
            region: titulo(e.region),
            provincia: titulo(e.provincia),
            distrito: titulo(e.distrito),
            centroSalud: {
              id: e.id,
              nombre: e.nombre,
              distrito: titulo(e.distrito),
            },
          })
      }}
    />
  )
}

/** El catálogo de RENIPRESS viene en mayúsculas: «SAN JUAN DE LURIGANCHO» → «San Juan de Lurigancho». */
export function titulo(t?: string) {
  if (!t) return ""
  if (t !== t.toUpperCase()) return t
  const menores = new Set(["de", "del", "la", "las", "los", "y", "el"])
  return t
    .toLowerCase()
    .split(/\s+/)
    .map((w, i) =>
      i > 0 && menores.has(w) ? w : w.charAt(0).toUpperCase() + w.slice(1),
    )
    .join(" ")
}
