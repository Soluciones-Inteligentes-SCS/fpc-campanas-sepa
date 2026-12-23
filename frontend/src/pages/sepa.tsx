import { useMemo, useState } from "react"
import { useMutation } from "@tanstack/react-query"
import { sepa } from "@/api/endpoints"
import { useRefrescar } from "@/hooks/use-datos"
import { Link, Navigate, useNavigate, useParams } from "react-router-dom"
import type { ColumnDef } from "@tanstack/react-table"
import {
  CircleCheck,
  Pencil,
  RotateCw,
  Send,
  Wifi,
  WifiOff,
} from "lucide-react"
import type { Participante } from "@/api/types"
import { Button } from "@/components/ds/button"
import { Chip, Status } from "@/components/ds/badge"
import { Card } from "@/components/ds/card"
import { DataTable } from "@/components/ds/data-table"
import { EmptyState } from "@/components/ds/empty-state"
import { FilterToggles } from "@/components/ds/filter-toggles"
import { InlineAlert } from "@/components/ds/inline-alert"
import { DialogoDerivar } from "@/components/derivar"
import { ErrorState, PageHeader, PageSkeleton } from "@/components/page"
import { RouteTabs } from "@/components/route-tabs"
import { useDatos, useIndices } from "@/hooks/use-datos"
import { useYo } from "@/hooks/use-sesion"
import { porEtapa } from "@/lib/derivados"
import {
  DATO_FALTANTE,
  ESTADO_DERIVACION,
  FALTANTE_EDITABLE,
  estadoDerivacion,
  resultadoDe,
  type EtapaSepa,
} from "@/lib/domain"
import {
  aFecha,
  celular,
  diasEntre,
  fechaCorta,
  fechaHora,
  plural,
} from "@/lib/format"
import { cn } from "@/lib/utils"

type Tab = "por-derivar" | "con-error" | "seguimiento"

/** P-15 · Derivación SEPA: a quién hay que derivar y qué pasó con los derivados. */
export default function SepaPage() {
  const { tab } = useParams()
  const yo = useYo()
  const { data, isLoading, isError, refetch } = useDatos()
  const idx = useIndices(data)
  const etapas = useMemo(
    () => (data ? porEtapa(data) : new Map<EtapaSepa, Participante[]>()),
    [data],
  )
  const [derivar, setDerivar] = useState<Participante[] | null>(null)
  const jefatura = yo.rol === "Jefatura"

  if (!tab)
    return (
      <Navigate
        to={jefatura ? "/sepa/seguimiento" : "/sepa/por-derivar"}
        replace
      />
    )
  if (jefatura && tab !== "seguimiento")
    return <Navigate to="/sepa/seguimiento" replace />
  if (isLoading) return <PageSkeleton />
  if (isError || !data || !idx)
    return <ErrorState onRetry={() => void refetch()} />

  const listos = etapas.get("por-derivar") ?? []
  const incompletos = etapas.get("faltan-datos") ?? []
  const fallos = etapas.get("fallo") ?? []
  const casos = data.store.records.filter((p) => estadoDerivacion(p))
  const nombreCampana = (id: string) => idx.campana.get(id)?.nombre ?? id

  const tabs = [
    ...(jefatura
      ? []
      : [
          {
            id: "por-derivar" as const,
            label: "Por aprobar",
            to: "/sepa/por-derivar",
            count: listos.length + incompletos.length,
          },
          {
            id: "con-error" as const,
            label: "No se pudo derivar",
            to: "/sepa/con-error",
            count: fallos.length,
          },
        ]),
    {
      id: "seguimiento" as const,
      label: "Casos",
      to: "/sepa/seguimiento",
      count: casos.length,
    },
  ]

  return (
    <div>
      <PageHeader
        title="Derivación SEPA"
        description="Personas con resultado sospechoso o positivo. El equipo revisa y aprueba qué casos se envían a SEPA como prospectos."
      />
      <Conexion sync={data.sync} />
      <div className="mb-5">
        <RouteTabs
          value={tab as Tab}
          label="Etapas de la derivación"
          options={tabs}
        />
      </div>

      {tab === "por-derivar" && (
        <PorDerivar
          listos={listos}
          incompletos={incompletos}
          campana={nombreCampana}
          onDerivar={setDerivar}
        />
      )}
      {tab === "con-error" && (
        <ConError
          fallos={fallos}
          campana={nombreCampana}
          onDerivar={setDerivar}
        />
      )}
      {tab === "seguimiento" && <Casos lista={casos} campana={nombreCampana} />}

      {derivar && (
        <DialogoDerivar
          personas={derivar}
          campana={nombreCampana}
          onClose={() => setDerivar(null)}
        />
      )}
    </div>
  )
}

function Conexion({
  sync,
}: {
  sync: {
    configured: boolean
    last?: string
    error?: string
    stale: boolean
    unavailable: boolean
  }
}) {
  const refrescar = useRefrescar()
  const actualizar = useMutation({
    mutationFn: sepa.sincronizar,
    onSettled: () => refrescar(),
  })
  if (!sync.configured)
    return (
      <div className="mb-4">
        <InlineAlert tone="neutral">
          La conexión con SEPA no está configurada en este servidor: se puede
          preparar la derivación, pero no enviarla.
        </InlineAlert>
      </div>
    )
  const caido = sync.unavailable || !!sync.error || actualizar.isError
  return (
    <div className="mb-4 flex flex-wrap items-center gap-2">
      <p
        className={cn(
          "inline-flex items-center gap-2 rounded-full px-3 py-1 text-[13px]",
          caido
            ? "bg-amber-50 text-amber-900"
            : "bg-emerald-50 text-emerald-800",
        )}
      >
        {caido ? (
          <WifiOff className="size-3.5" />
        ) : (
          <Wifi className="size-3.5" />
        )}
        {caido
          ? "SEPA no responde: las derivaciones quedan en cola y se envían solas"
          : "SEPA conectado"}
        {sync.last && ` · última actualización ${fechaHora(sync.last)}`}
      </p>
      <Button
        icon={RotateCw}
        disabled={actualizar.isPending}
        onClick={() => actualizar.mutate()}
      >
        Actualizar ahora
      </Button>
    </div>
  )
}

function PorDerivar({
  listos,
  incompletos,
  campana,
  onDerivar,
}: {
  listos: Participante[]
  incompletos: Participante[]
  campana: (id: string) => string
  onDerivar: (p: Participante[]) => void
}) {
  const [sel, setSel] = useState<Set<string>>(new Set())
  const todos = listos.length > 0 && listos.every((p) => sel.has(p.clientId))
  const elegidos = listos.filter((p) => sel.has(p.clientId))
  const dias = (p: Participante) =>
    diasEntre(aFecha(p.updatedAt) ?? new Date(), new Date())

  return (
    <div className="space-y-4">
      <Card
        title="Listos para aprobar"
        description={
          listos.length
            ? "Tienen todos los datos que pide SEPA. Elige a quiénes aprobar: antes de enviar verás exactamente lo que recibe SEPA."
            : undefined
        }
        action={
          listos.length ? (
            <Button
              variant="brand"
              icon={Send}
              onClick={() => onDerivar(elegidos.length ? elegidos : listos)}
            >
              {elegidos.length
                ? `Revisar y aprobar (${elegidos.length})`
                : `Revisar y aprobar todos (${listos.length})`}
            </Button>
          ) : undefined
        }
      >
        {listos.length === 0 ? (
          <EmptyState
            title="Nadie por aprobar"
            body="Cuando una persona tenga resultado sospechoso o positivo y todos sus datos, aparecerá aquí."
          />
        ) : (
          <div className="-mx-5 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-zinc-200 text-[13px] text-zinc-500">
                  <th className="w-10 py-2.5 pl-5">
                    <input
                      type="checkbox"
                      aria-label="Elegir todos"
                      className="size-4 accent-zinc-900"
                      checked={todos}
                      onChange={() =>
                        setSel(
                          todos
                            ? new Set()
                            : new Set(listos.map((p) => p.clientId)),
                        )
                      }
                    />
                  </th>
                  <th className="px-3 py-2.5 font-medium">Nombre</th>
                  <th className="px-3 py-2.5 font-medium">Campaña</th>
                  <th className="px-3 py-2.5 font-medium">Resultado</th>
                  <th className="px-3 py-2.5 font-medium">Esperando</th>
                  <th className="py-2.5 pr-5 pl-3 font-medium">Celular</th>
                </tr>
              </thead>
              <tbody>
                {listos.map((p) => {
                  const r = resultadoDe(p)
                  return (
                    <tr
                      key={p.clientId}
                      className={cn(
                        "border-b border-zinc-100 last:border-0",
                        sel.has(p.clientId) && "bg-zinc-50",
                      )}
                    >
                      <td className="py-3 pl-5">
                        <input
                          type="checkbox"
                          aria-label={`Elegir a ${p.fullName}`}
                          className="size-4 accent-zinc-900"
                          checked={sel.has(p.clientId)}
                          onChange={() => {
                            const n = new Set(sel)
                            if (n.has(p.clientId)) n.delete(p.clientId)
                            else n.add(p.clientId)
                            setSel(n)
                          }}
                        />
                      </td>
                      <td className="px-3 py-3">
                        <Link
                          to={`/participantes/${encodeURIComponent(p.clientId)}`}
                          className="font-medium hover:underline"
                        >
                          {p.fullName}
                        </Link>
                        <p className="text-[13px] text-zinc-500 tabular-nums">
                          DNI {p.dni}
                        </p>
                      </td>
                      <td className="px-3 py-3 text-zinc-700">
                        {campana(p.campaignId)}
                      </td>
                      <td className="px-3 py-3">
                        <Chip tone={r.tone}>{r.label}</Chip>
                      </td>
                      <td
                        className={cn(
                          "px-3 py-3 tabular-nums",
                          dias(p) > 7 ? "text-red-700" : "text-zinc-700",
                        )}
                      >
                        {plural(dias(p), "día", "días")}
                      </td>
                      <td className="py-3 pr-5 pl-3 tabular-nums">
                        {celular(p.phone)}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Card
        title={`Datos incompletos (${incompletos.length})`}
        description="Cuando se complete lo que falta pasarán a Listos para aprobar. La constancia firmada llega desde la app de campo."
      >
        {incompletos.length === 0 ? (
          <p className="text-[13px] text-zinc-500">
            No hay casos con datos incompletos.
          </p>
        ) : (
          <ul className="space-y-2">
            {incompletos.map((p) => {
              const r = resultadoDe(p)
              return (
                <li
                  key={p.clientId}
                  className="flex flex-col gap-3 rounded-[14px] bg-zinc-50 p-3 ring-1 ring-zinc-200/60 sm:flex-row sm:items-center"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-medium text-zinc-900">
                        {p.fullName || `DNI ${p.dni}`}
                      </span>
                      <Chip tone={r.tone}>{r.label}</Chip>
                    </div>
                    <p className="text-[13px] text-zinc-500">
                      {campana(p.campaignId)}
                    </p>
                    <p className="mt-1 text-[13px] text-amber-800">
                      {p.problems.map((m) => DATO_FALTANTE[m] ?? m).join(" · ")}
                    </p>
                  </div>
                  <Link
                    to={`/participantes/${encodeURIComponent(p.clientId)}`}
                    className="inline-flex h-8 shrink-0 items-center justify-center gap-1.5 self-start rounded-[10px] bg-white px-3 text-sm font-medium text-zinc-700 ring-1 ring-zinc-200 hover:bg-zinc-50 sm:self-auto"
                  >
                    {p.problems.some((m) => FALTANTE_EDITABLE.has(m)) ? (
                      <Pencil className="size-4" />
                    ) : null}
                    {p.problems.some((m) => FALTANTE_EDITABLE.has(m))
                      ? "Corregir datos"
                      : "Ver ficha"}
                  </Link>
                </li>
              )
            })}
          </ul>
        )}
      </Card>
    </div>
  )
}

function ConError({
  fallos,
  campana,
  onDerivar,
}: {
  fallos: Participante[]
  campana: (id: string) => string
  onDerivar: (p: Participante[]) => void
}) {
  const navigate = useNavigate()
  const columnas = useMemo<ColumnDef<Participante>[]>(
    () => [
      {
        id: "n",
        header: "Nombre",
        cell: ({ row: { original: p } }) => (
          <span className="font-medium">{p.fullName}</span>
        ),
      },
      {
        id: "c",
        header: "Campaña",
        cell: ({ row: { original: p } }) => (
          <span className="text-zinc-700">{campana(p.campaignId)}</span>
        ),
      },
      {
        id: "m",
        header: "Motivo del rechazo",
        cell: ({ row: { original: p } }) => (
          <span className="text-red-700">
            {p.deliveryError?.message ?? "Sin detalle"}
          </span>
        ),
      },
      {
        id: "f",
        header: "Intento",
        cell: ({ row: { original: p } }) => (
          <span className="whitespace-nowrap tabular-nums">
            {p.requestedAt ? fechaHora(p.requestedAt) : "Sin registrar"}
          </span>
        ),
      },
      {
        id: "a",
        header: () => <span className="sr-only">Acciones</span>,
        meta: { align: "right" },
        cell: ({ row: { original: p } }) => (
          <div className="flex justify-end gap-2">
            <Button
              icon={Pencil}
              onClick={() =>
                navigate(`/participantes/${encodeURIComponent(p.clientId)}`)
              }
            >
              Corregir
            </Button>
            <Button
              variant="dark"
              icon={RotateCw}
              onClick={() => onDerivar([p])}
            >
              Reintentar
            </Button>
          </div>
        ),
      },
    ],
    [campana, navigate, onDerivar],
  )
  if (!fallos.length)
    return (
      <div className="rounded-[20px] border border-zinc-200 bg-white px-6 py-12 text-center">
        <CircleCheck
          className="mx-auto size-8 text-emerald-600"
          strokeWidth={1.75}
        />
        <p className="mt-3 text-sm font-semibold text-zinc-900">
          Todas las derivaciones llegaron
        </p>
        <p className="mt-1 text-[13px] text-zinc-500">
          Si SEPA rechaza alguna, aparecerá aquí con el motivo.
        </p>
      </div>
    )
  return (
    <DataTable
      data={fallos}
      columns={columnas}
      onRowClick={(p) =>
        navigate(`/participantes/${encodeURIComponent(p.clientId)}`)
      }
    />
  )
}

const FILTROS = [
  { id: "todos", label: "Todos" },
  { id: "derivado", label: "Derivado" },
  { id: "no-derivado", label: "No derivado" },
] as const

/** Casos con hallazgo y si se derivaron. Lo que pasa después en SEPA no se muestra aquí. */
function Casos({
  lista,
  campana,
}: {
  lista: Participante[]
  campana: (id: string) => string
}) {
  const navigate = useNavigate()
  const [filtro, setFiltro] = useState<(typeof FILTROS)[number]["id"]>("todos")
  const cumple = (p: Participante, id: string) =>
    id === "todos" ||
    (id === "derivado") === (estadoDerivacion(p) === "derivado")
  const visibles = lista.filter((p) => cumple(p, filtro))
  const columnas = useMemo<ColumnDef<Participante>[]>(
    () => [
      {
        id: "n",
        header: "Nombre",
        cell: ({ row: { original: p } }) => (
          <span className="font-medium">{p.fullName}</span>
        ),
      },
      {
        id: "c",
        header: "Campaña",
        cell: ({ row: { original: p } }) => (
          <span className="text-zinc-700">{campana(p.campaignId)}</span>
        ),
      },
      {
        id: "r",
        header: "Resultado",
        cell: ({ row: { original: p } }) => {
          const r = resultadoDe(p)
          return <Chip tone={r.tone}>{r.label}</Chip>
        },
      },
      {
        id: "e",
        header: "Derivación",
        cell: ({ row: { original: p } }) => {
          const e = ESTADO_DERIVACION[estadoDerivacion(p)!]
          return <Status tone={e.tone}>{e.label}</Status>
        },
      },
      {
        id: "f",
        header: "Derivado el",
        cell: ({ row: { original: p } }) => (
          <span className="whitespace-nowrap text-zinc-600 tabular-nums">
            {estadoDerivacion(p) === "derivado"
              ? fechaCorta(p.requestedAt ?? p.sepa?.receivedAt)
              : "—"}
          </span>
        ),
      },
    ],
    [campana],
  )
  return (
    <div className="space-y-4">
      <FilterToggles
        value={filtro}
        onChange={(v) => setFiltro(v as typeof filtro)}
        options={FILTROS.map((x) => ({
          id: x.id,
          label: x.label,
          count: lista.filter((p) => cumple(p, x.id)).length,
        }))}
      />
      <DataTable
        data={visibles}
        columns={columnas}
        onRowClick={(p) =>
          navigate(`/participantes/${encodeURIComponent(p.clientId)}`)
        }
        emptyTitle={
          lista.length
            ? "Nadie con este filtro"
            : "Aún no hay casos con hallazgo"
        }
        emptyBody={
          lista.length
            ? "Elige otro filtro."
            : "Cuando una persona tenga resultado sospechoso o positivo, aparecerá aquí."
        }
      />
      <p className="text-xs text-zinc-500">
        SEPA recibe cada caso como prospecto marcado con su campaña de origen.
      </p>
    </div>
  )
}
