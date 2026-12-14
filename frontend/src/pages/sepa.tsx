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
  ETAPA_SEPA,
  FALTANTE_EDITABLE,
  MOTIVO_CIERRE,
  enSepa,
  etapaSepa,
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
  const enSepaLista = data.store.records.filter(
    (p) => enSepa(etapaSepa(p)) || etapaSepa(p) === "enviando",
  )
  const nombreCampana = (id: string) => idx.campana.get(id)?.nombre ?? id

  const tabs = [
    ...(jefatura
      ? []
      : [
          {
            id: "por-derivar" as const,
            label: "Por derivar",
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
      label: "En SEPA",
      to: "/sepa/seguimiento",
      count: enSepaLista.length,
    },
  ]

  return (
    <div>
      <PageHeader
        title="Derivación SEPA"
        description="Personas con resultado sospechoso o positivo, desde que se derivan hasta que SEPA las enrola."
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
      {tab === "seguimiento" && (
        <Seguimiento lista={enSepaLista} campana={nombreCampana} />
      )}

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
          caido ? "bg-amber-50 text-amber-900" : "bg-emerald-50 text-emerald-800",
        )}
      >
        {caido ? <WifiOff className="size-3.5" /> : <Wifi className="size-3.5" />}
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
        title="Listos para derivar"
        description={
          listos.length ? "Tienen todos los datos que pide SEPA." : undefined
        }
        action={
          listos.length ? (
            <Button
              variant="brand"
              icon={Send}
              onClick={() => onDerivar(elegidos.length ? elegidos : listos)}
            >
              {elegidos.length
                ? `Derivar a SEPA (${elegidos.length})`
                : `Derivar todos (${listos.length})`}
            </Button>
          ) : undefined
        }
      >
        {listos.length === 0 ? (
          <EmptyState
            title="Nadie listo para derivar"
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
        description="Cuando se complete lo que falta pasarán a Listos para derivar. La constancia firmada llega desde la tableta."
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
        header: "Motivo según SEPA",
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

const ESTADOS: { id: string; label: string; etapas: EtapaSepa[] }[] = [
  { id: "todos", label: "Todos", etapas: [] },
  { id: "prospecto", label: "Prospecto", etapas: ["enviando", "recibido"] },
  { id: "contacto", label: "En contacto", etapas: ["en-contacto"] },
  {
    id: "activo",
    label: "Paciente activo",
    etapas: ["enrolado", "ya-paciente"],
  },
  { id: "no", label: "No enrolado", etapas: ["no-enrolado"] },
]

function Seguimiento({
  lista,
  campana,
}: {
  lista: Participante[]
  campana: (id: string) => string
}) {
  const navigate = useNavigate()
  const [estado, setEstado] = useState("todos")
  const filtro = ESTADOS.find((e) => e.id === estado)!
  const visibles = filtro.etapas.length
    ? lista.filter((p) => filtro.etapas.includes(etapaSepa(p)))
    : lista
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
        id: "f",
        header: "Derivado",
        cell: ({ row: { original: p } }) => (
          <span className="whitespace-nowrap tabular-nums">
            {fechaCorta(p.requestedAt ?? p.sepa?.receivedAt)}
          </span>
        ),
      },
      {
        id: "e",
        header: "Estado según SEPA",
        cell: ({ row: { original: p } }) => {
          const e = etapaSepa(p)
          return (
            <Status tone={ETAPA_SEPA[e].tone}>{ETAPA_SEPA[e].label}</Status>
          )
        },
      },
      {
        id: "i",
        header: "Intentos",
        meta: { align: "right" },
        cell: ({ row: { original: p } }) => (
          <span className="tabular-nums">{p.sepa?.contactAttempts ?? 0}</span>
        ),
      },
      {
        id: "m",
        header: "Motivo",
        cell: ({ row: { original: p } }) => (
          <span className="text-zinc-600">
            {p.sepa?.closureReason ? MOTIVO_CIERRE[p.sepa.closureReason] : "—"}
          </span>
        ),
      },
      {
        id: "u",
        header: "Actualizado",
        cell: ({ row: { original: p } }) => (
          <span className="whitespace-nowrap text-zinc-600 tabular-nums">
            {p.sepa?.updatedAt ? fechaHora(p.sepa.updatedAt) : "Sin registrar"}
          </span>
        ),
      },
    ],
    [campana],
  )
  return (
    <div className="space-y-4">
      <FilterToggles
        value={estado}
        onChange={setEstado}
        options={ESTADOS.map((e) => ({
          id: e.id,
          label: e.label,
          count: e.etapas.length
            ? lista.filter((p) => e.etapas.includes(etapaSepa(p))).length
            : lista.length,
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
            ? "Nadie en este estado"
            : "Aún no hay derivaciones en SEPA"
        }
        emptyBody={
          lista.length
            ? "Elige otro estado."
            : "Cuando SEPA reciba una derivación, verás aquí su avance: contacto, enrolamiento o cierre."
        }
      />
      <p className="text-xs text-zinc-500">
        Los estados los actualiza SEPA. Desde el portal no se cambian.
      </p>
    </div>
  )
}
