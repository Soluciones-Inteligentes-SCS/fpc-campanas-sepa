import { useMemo } from "react"
import { Link, useNavigate } from "react-router-dom"
import type { ColumnDef } from "@tanstack/react-table"
import { CalendarDays, ChevronRight, EyeOff, MapPin } from "lucide-react"
import type { Campana } from "@/api/types"
import { AddButton } from "@/components/ds/button"
import { Chip } from "@/components/ds/badge"
import { DataTable } from "@/components/ds/data-table"
import { EmptyState } from "@/components/ds/empty-state"
import { FilterToggles } from "@/components/ds/filter-toggles"
import {
  Buscador,
  FiltroSelect,
  FiltrosActivos,
  useFiltros,
} from "@/components/filtros"
import { ErrorState, PageHeader, PageSkeleton } from "@/components/page"
import { useDatos, useIndices } from "@/hooks/use-datos"
import { useYo } from "@/hooks/use-sesion"
import {
  ESTADO_CAMPANA,
  estadoCampana,
  lugarCampana,
  type EstadoCampana,
} from "@/lib/domain"
import { normalizar, numero, plural, rango } from "@/lib/format"

const PESTANAS: { id: EstadoCampana | "todas"; label: string }[] = [
  { id: "todas", label: "Todas" },
  { id: "en-curso", label: "En curso" },
  { id: "proxima", label: "Próximas" },
  { id: "por-cerrar", label: "Por cerrar" },
  { id: "cerrada", label: "Cerradas" },
  { id: "borrador", label: "Borradores" },
]
const ORDEN: Record<EstadoCampana, number> = {
  "en-curso": 0,
  "por-cerrar": 1,
  proxima: 2,
  borrador: 3,
  cerrada: 4,
}

type Fila = Campana & { _estado: EstadoCampana; _participantes: number }

/** P-02 · Campañas: qué campañas hay y en qué estado están. */
export default function CampanasPage() {
  const yo = useYo()
  const navigate = useNavigate()
  const { data, isLoading, isError, refetch } = useDatos()
  const idx = useIndices(data)
  const {
    valores: f,
    set,
    limpiar,
  } = useFiltros(["estado", "q", "tipo", "region", "ceco"] as const)
  const opera = yo.rol === "Coordinador"

  const filas = useMemo<Fila[]>(
    () =>
      (data?.store.campanas ?? [])
        .map((c) => ({
          ...c,
          _estado: estadoCampana(c),
          _participantes: idx?.porCampana.get(c.id)?.length ?? 0,
        }))
        .sort(
          (a, b) =>
            ORDEN[a._estado] - ORDEN[b._estado] ||
            b.fechaInicio.localeCompare(a.fechaInicio),
        ),
    [data, idx],
  )

  const sinEstado = useMemo(
    () =>
      filas.filter((c) => {
        if (f.tipo && c.tipo !== f.tipo) return false
        if (f.region && c.region !== f.region) return false
        if (f.ceco && c.cecoCodigo !== f.ceco) return false
        if (f.q) {
          const q = normalizar(f.q)
          if (
            !normalizar(
              `${c.nombre} ${c.id} ${c.distrito} ${c.centroSalud?.nombre ?? ""}`,
            ).includes(q)
          )
            return false
        }
        return true
      }),
    [filas, f.tipo, f.region, f.ceco, f.q],
  )
  const visibles = f.estado
    ? sinEstado.filter((c) => c._estado === f.estado)
    : sinEstado
  const cuenta = (id: string) =>
    id === "todas"
      ? sinEstado.length
      : sinEstado.filter((c) => c._estado === id).length

  const columnas = useMemo<ColumnDef<Fila>[]>(
    () => [
      {
        id: "nombre",
        header: "Campaña",
        accessorKey: "nombre",
        enableSorting: true,
        cell: ({ row: { original: c } }) => (
          <div className="min-w-56">
            <Link
              to={`/campanas/${c.id}`}
              className="font-medium text-zinc-900 hover:underline"
              onClick={(e) => e.stopPropagation()}
            >
              {c.nombre}
            </Link>
            <p className="text-[13px] text-zinc-500">{c.tipo}</p>
          </div>
        ),
      },
      {
        id: "fechas",
        header: "Fechas",
        accessorKey: "fechaInicio",
        enableSorting: true,
        cell: ({ row: { original: c } }) => (
          <span className="whitespace-nowrap tabular-nums">
            {rango(c.fechaInicio, c.fechaFin)}
          </span>
        ),
      },
      {
        id: "lugar",
        header: "Lugar",
        cell: ({ row: { original: c } }) => (
          <span className="text-zinc-700">{lugarCampana(c)}</span>
        ),
      },
      {
        id: "estado",
        header: "Estado",
        cell: ({ row: { original: c } }) => (
          <div className="flex flex-col items-start gap-1">
            <Chip tone={ESTADO_CAMPANA[c._estado].tone}>
              {ESTADO_CAMPANA[c._estado].label}
            </Chip>
            {!c.visibleApp &&
              c._estado !== "borrador" &&
              c._estado !== "cerrada" && (
                <span className="inline-flex items-center gap-1 text-xs text-zinc-500">
                  <EyeOff className="size-3" />
                  No publicada en la app
                </span>
              )}
          </div>
        ),
      },
      {
        id: "participantes",
        header: "Participantes",
        accessorKey: "_participantes",
        enableSorting: true,
        meta: { align: "right" },
        cell: ({ row: { original: c } }) => (
          <span className="tabular-nums">{numero(c._participantes)}</span>
        ),
      },
    ],
    [],
  )

  if (isLoading) return <PageSkeleton />
  if (isError || !data) return <ErrorState onRetry={() => void refetch()} />

  const tipos = [...new Set(data.store.campanas.map((c) => c.tipo))].sort()
  const regiones = [
    ...new Set(data.store.campanas.map((c) => c.region).filter(Boolean)),
  ].sort()
  const activos = [
    f.tipo && { clave: "tipo", label: f.tipo },
    f.region && { clave: "region", label: f.region },
    f.ceco && {
      clave: "ceco",
      label:
        data.store.cecos.find((x) => x.codigo === f.ceco)?.proyecto ?? f.ceco,
    },
    f.q && { clave: "q", label: `«${f.q}»` },
  ].filter(Boolean) as { clave: string; label: string }[]
  const vacio = data.store.campanas.length === 0

  return (
    <div>
      <PageHeader
        title="Campañas"
        description={
          visibles.length === filas.length
            ? plural(filas.length, "campaña", "campañas")
            : `${visibles.length} de ${filas.length} campañas`
        }
        actions={
          opera && (
            <AddButton
              className="max-md:hidden"
              onClick={() => navigate("/campanas/nueva")}
            >
              Nueva campaña
            </AddButton>
          )
        }
      />

      <div className="mb-4 space-y-3">
        <div className="-mx-4 overflow-x-auto px-4 md:mx-0 md:px-0">
          <FilterToggles
            value={(f.estado || "todas") as EstadoCampana | "todas"}
            options={PESTANAS.map((p) => ({ ...p, count: cuenta(p.id) }))}
            onChange={(id) => set("estado", id === "todas" ? "" : id)}
          />
        </div>
        <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
          <Buscador
            value={f.q}
            onChange={(v) => set("q", v)}
            label="Buscar por nombre, distrito o establecimiento"
            className="sm:w-80"
          />
          <FiltroSelect
            label="Tipo"
            value={f.tipo}
            onChange={(v) => set("tipo", v)}
            options={tipos.map((t) => ({ value: t, label: t }))}
          />
          <FiltroSelect
            label="Región"
            value={f.region}
            onChange={(v) => set("region", v)}
            todos="Todas"
            options={regiones.map((r) => ({ value: r, label: r }))}
          />
          <FiltroSelect
            label="Financiador"
            value={f.ceco}
            onChange={(v) => set("ceco", v)}
            options={data.store.cecos.map((c) => ({
              value: c.codigo,
              label: c.proyecto,
            }))}
          />
        </div>
        <FiltrosActivos
          activos={activos}
          onQuitar={(k) => set(k as "q", "")}
          onLimpiar={() => limpiar(["estado"])}
        />
      </div>

      <div className="hidden md:block">
        <DataTable
          data={visibles}
          columns={columnas}
          onRowClick={(c) => navigate(`/campanas/${c.id}`)}
          emptyTitle={
            vacio ? "Todavía no hay campañas" : "Ninguna campaña coincide"
          }
          emptyBody={
            vacio
              ? "Crea la primera para publicarla en la app de los promotores."
              : "Prueba con otro estado o quita algún filtro."
          }
          emptyAction={
            vacio && opera
              ? "Nueva campaña"
              : activos.length
                ? "Limpiar filtros"
                : undefined
          }
          onEmptyAction={
            vacio
              ? () => navigate("/campanas/nueva")
              : () => limpiar(["estado"])
          }
        />
      </div>

      {/* Celular: tarjetas con lo esencial, las en curso primero. */}
      <ul className="space-y-2 md:hidden">
        {visibles.length === 0 && (
          <li>
            <EmptyState
              title="Ninguna campaña coincide"
              body="Prueba con otro estado o quita algún filtro."
            />
          </li>
        )}
        {visibles.map((c) => (
          <li key={c.id}>
            <Link
              to={`/campanas/${c.id}`}
              className="flex items-start gap-3 rounded-[20px] border border-zinc-200 bg-white p-4 active:bg-zinc-50"
            >
              <div className="min-w-0 flex-1">
                <div className="flex items-start justify-between gap-2">
                  <p className="font-medium text-zinc-900">{c.nombre}</p>
                  <Chip tone={ESTADO_CAMPANA[c._estado].tone}>
                    {ESTADO_CAMPANA[c._estado].label}
                  </Chip>
                </div>
                <p className="mt-1 flex items-center gap-1.5 text-[13px] text-zinc-500">
                  <CalendarDays className="size-3.5" />
                  <span className="tabular-nums">
                    {rango(c.fechaInicio, c.fechaFin)}
                  </span>
                </p>
                <p className="mt-0.5 flex items-center gap-1.5 text-[13px] text-zinc-500">
                  <MapPin className="size-3.5" />
                  {lugarCampana(c)}
                </p>
              </div>
              <ChevronRight className="mt-1 size-4 shrink-0 text-zinc-400" />
            </Link>
          </li>
        ))}
      </ul>
    </div>
  )
}
