import { useMemo } from "react"
import { useNavigate } from "react-router-dom"
import type { ColumnDef } from "@tanstack/react-table"
import { Download, Keyboard, Upload } from "lucide-react"
import type { Bootstrap } from "@/api/types"
import { Button, IconButton } from "@/components/ds/button"
import { Card } from "@/components/ds/card"
import { Chip } from "@/components/ds/badge"
import { DataTable } from "@/components/ds/data-table"
import { EmptyState } from "@/components/ds/empty-state"
import { StatTile } from "@/components/ds/stat-tile"
import { FiltroSelect, useFiltros } from "@/components/filtros"
import { ErrorState, PageHeader, PageSkeleton } from "@/components/page"
import { Pastel } from "@/components/pastel"
import { useDatos, type Indices, useIndices } from "@/hooks/use-datos"
import {
  DIAS_ATRASO,
  resultadosPendientes,
  type GrupoResultados,
} from "@/lib/derivados"
import { plural } from "@/lib/format"
import { cn } from "@/lib/utils"
import { AlarmClock, FlaskConical } from "lucide-react"

/** Plantilla de resultados para el establecimiento: una fila por persona y prueba tomada. */
export async function descargarPlantilla(g: GrupoResultados, idx: Indices) {
  const XLSX = await import("xlsx")
  const filas = g.pendientes.flatMap((p) => {
    const pruebas = p.examsTaken.length
      ? p.examsTaken
      : Object.values(g.campana.screenings).flat()
    return (pruebas.length ? pruebas : [""]).map((e) => ({
      Campaña: g.campana.id,
      Establecimiento: g.establecimiento,
      Documento: p.dni,
      Nombre: p.fullName,
      Prueba: idx.examen.get(e)?.name ?? e,
      "Código de prueba": e,
      "Resultado (Negativo, Sospechoso o Positivo)": "",
    }))
  })
  const libro = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(
    libro,
    XLSX.utils.json_to_sheet(filas),
    "Resultados",
  )
  XLSX.writeFile(
    libro,
    `resultados-${g.campana.id}-${g.establecimiento.replace(/\W+/g, "-").toLowerCase()}.xlsx`,
  )
}

/** P-12 · Resultados: qué resultados nos deben y de quién. Con `campanaFija` es P-07. */
export default function ResultadosPage() {
  return <ListaResultados />
}

export function ListaResultados({ campanaFija }: { campanaFija?: string }) {
  const navigate = useNavigate()
  const { data, isLoading, isError, refetch } = useDatos()
  const idx = useIndices(data)
  const { valores: f, set } = useFiltros([
    "campana",
    "region",
    "atrasados",
  ] as const)
  const campana = campanaFija ?? f.campana
  const grupos = useMemo(
    () => (data ? filtrar(data, campana, f.region, f.atrasados === "1") : []),
    [data, campana, f.region, f.atrasados],
  )

  const columnas = useMemo<ColumnDef<GrupoResultados>[]>(
    () => [
      {
        id: "est",
        header: "Establecimiento",
        cell: ({ row: { original: g } }) => (
          <div className="min-w-48">
            <p className="font-medium">{g.establecimiento}</p>
            {!campanaFija && (
              <p className="text-[13px] text-zinc-500">{g.campana.nombre}</p>
            )}
          </div>
        ),
      },
      {
        id: "pend",
        header: "Pendientes",
        meta: { align: "right" },
        cell: ({ row: { original: g } }) => (
          <span className="tabular-nums">{g.pendientes.length}</span>
        ),
      },
      {
        id: "edad",
        header: "Antigüedad",
        cell: ({ row: { original: g } }) => (
          <div className="flex items-center gap-2">
            <span
              className={cn(
                "tabular-nums",
                g.atrasado ? "text-red-700" : "text-zinc-700",
              )}
            >
              {plural(g.antiguedad, "día", "días")}
            </span>
            {g.atrasado && <Chip tone="red">Atrasado</Chip>}
          </div>
        ),
      },
      {
        id: "acciones",
        header: () => <span className="sr-only">Acciones</span>,
        meta: { align: "right" },
        cell: ({ row: { original: g } }) => (
          <div className="flex justify-end gap-1" data-row-action>
            <IconButton
              icon={Download}
              label="Descargar plantilla"
              onClick={() => idx && void descargarPlantilla(g, idx)}
            />
            <IconButton
              icon={Upload}
              label="Importar plantilla"
              onClick={() =>
                navigate(`/resultados/importar?campana=${g.campana.id}`)
              }
            />
            <Button
              icon={Keyboard}
              onClick={() =>
                navigate(`/resultados/captura?campana=${g.campana.id}`)
              }
            >
              Captura rápida
            </Button>
          </div>
        ),
      },
    ],
    [campanaFija, idx, navigate],
  )

  if (isLoading) return <PageSkeleton />
  if (isError || !data) return <ErrorState onRetry={() => void refetch()} />

  const pendientes = grupos.reduce((n, g) => n + g.pendientes.length, 0)
  const atrasados = grupos.filter((g) => g.atrasado)
  const regiones = [
    ...new Set(data.store.campanas.map((c) => c.region).filter(Boolean)),
  ].sort()

  // Distribución para el gráfico pastel: abordados / tamizados con resultado / pendientes de resultado
  const campIdsAlcance = new Set(
    data.store.campanas
      .filter(
        (c) =>
          (!campana || c.id === campana) && (!f.region || c.region === f.region),
      )
      .map((c) => c.id),
  )
  const recsAlcance = data.store.records.filter((r) =>
    campIdsAlcance.has(r.campaignId),
  )
  const tamizadosConResultado = recsAlcance.filter(
    (r) => !!r.screeningResult,
  ).length
  const abordadosSinPrueba = Math.max(
    0,
    recsAlcance.length - tamizadosConResultado - pendientes,
  )
  const qsAlcance = new URLSearchParams(
    Object.entries({ campana, region: f.region }).filter(([, v]) => v),
  ).toString()

  const accion = (
    <Button
      variant="dark"
      icon={Upload}
      className="max-md:hidden"
      onClick={() =>
        navigate(`/resultados/importar${campana ? `?campana=${campana}` : ""}`)
      }
    >
      Importar resultados
    </Button>
  )

  return (
    <div>
      {campanaFija ? (
        <div className="mb-4 flex justify-end">{accion}</div>
      ) : (
        <PageHeader
          title="Resultados"
          description="Resultados que deben enviar los establecimientos, por campaña."
          actions={accion}
        />
      )}

      <div className="mb-4 grid gap-4 lg:grid-cols-[minmax(0,1fr)_320px]">
        <Card
          title="Avance de tamizaje y resultados"
          description="Distribución de participantes abordados frente a tamizados con resultado y pendientes."
        >
          <Pastel
            total="abordados"
            vacio="Aún no hay participantes registrados en este alcance."
            porciones={[
              {
                id: "tamizados",
                label: "Tamizados con resultado",
                color: "#0f766e",
                valor: tamizadosConResultado,
                to: `/participantes?${[qsAlcance, "prueba=1"].filter(Boolean).join("&")}`,
              },
              {
                id: "pendientes",
                label: "Pendientes de resultado",
                color: "#d97706",
                valor: pendientes,
                to: `/participantes?${[qsAlcance, "resultado=NONE"].filter(Boolean).join("&")}`,
              },
              {
                id: "sin-prueba",
                label: "Abordados sin prueba",
                color: "#a1a1aa",
                valor: abordadosSinPrueba,
                to: `/participantes?${qsAlcance}`,
              },
            ]}
          />
        </Card>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-1">
          <StatTile
            icon={FlaskConical}
            label="Resultados pendientes"
            value={pendientes}
            hint={plural(grupos.length, "establecimiento", "establecimientos")}
          />
          <StatTile
            icon={AlarmClock}
            label="Atrasados"
            value={atrasados.length}
            hint={`Más de ${DIAS_ATRASO} días sin resultado`}
          />
        </div>
      </div>

      <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:flex-wrap">
        {!campanaFija && (
          <FiltroSelect
            label="Campaña"
            value={f.campana}
            todos="Todas"
            onChange={(v) => set("campana", v)}
            options={data.store.campanas.map((c) => ({
              value: c.id,
              label: c.nombre,
            }))}
          />
        )}
        {!campanaFija && (
          <FiltroSelect
            label="Región"
            value={f.region}
            todos="Todas"
            onChange={(v) => set("region", v)}
            options={regiones.map((r) => ({ value: r, label: r }))}
          />
        )}
        <label className="inline-flex h-9 items-center gap-2 rounded-[10px] bg-white px-3 text-sm text-zinc-700 ring-1 ring-zinc-200">
          <input
            type="checkbox"
            className="size-4 accent-zinc-900"
            checked={f.atrasados === "1"}
            onChange={(e) => set("atrasados", e.target.checked ? "1" : "")}
          />
          Solo atrasados
        </label>
      </div>

      {grupos.length === 0 ? (
        <EmptyState
          title="No hay resultados pendientes"
          body="Cuando una campaña registre pruebas sin resultado, aparecerán aquí agrupadas por establecimiento."
        />
      ) : (
        <DataTable
          data={grupos}
          columns={columnas}
          onRowClick={(g) =>
            navigate(`/resultados/captura?campana=${g.campana.id}`)
          }
        />
      )}
    </div>
  )
}

function filtrar(
  d: Bootstrap,
  campana: string,
  region: string,
  soloAtrasados: boolean,
) {
  return resultadosPendientes(d).filter(
    (g) =>
      (!campana || g.campana.id === campana) &&
      (!region || g.campana.region === region) &&
      (!soloAtrasados || g.atrasado),
  )
}
