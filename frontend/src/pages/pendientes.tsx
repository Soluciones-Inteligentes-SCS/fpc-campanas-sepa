import { useMemo, useState } from "react"
import { Link, useNavigate } from "react-router-dom"
import {
  AlertTriangle,
  ChevronDown,
  ChevronRight,
  CircleCheck,
  ClipboardList,
  FlaskConical,
  RefreshCw,
  Send,
  UserRoundX,
} from "lucide-react"
import type { LucideIcon } from "lucide-react"
import { Item } from "@/components/ds/card"
import { ToneIcon } from "@/components/ds/icon"
import { InlineAlert } from "@/components/ds/inline-alert"
import { ErrorState, PageHeader, PageSkeleton } from "@/components/page"
import { useDatos } from "@/hooks/use-datos"
import { pendientesDe, type Pendiente } from "@/lib/derivados"
import { estadoCampana } from "@/lib/domain"
import { fechaHora, haceCuanto } from "@/lib/format"
import { cn } from "@/lib/utils"

const ICONO: Record<string, LucideIcon> = {
  fallos: AlertTriangle,
  listos: Send,
  incompletos: UserRoundX,
  resultados: FlaskConical,
  cerrar: ClipboardList,
  borradores: ClipboardList,
}

/** P-01 · Pendientes: qué requiere la acción del equipo hoy. */
export default function PendientesPage() {
  const { data, isLoading, isError, refetch } = useDatos()
  const grupos = useMemo(() => (data ? pendientesDe(data) : []), [data])

  const frescura = useMemo(() => {
    if (!data) return null
    const enCurso = new Set(
      data.store.campanas
        .filter((c) => estadoCampana(c) === "en-curso")
        .map((c) => c.id),
    )
    const ultimos = data.store.records
      .filter((r) => enCurso.has(r.campaignId) && r.origen === "APP_MOVIL")
      .map((r) => r.updatedAt)
    const ultimo = ultimos.sort().at(-1)
    return { enCurso: enCurso.size, ultimo }
  }, [data])

  if (isLoading) return <PageSkeleton rows={8} />
  if (isError || !data)
    return (
      <ErrorState
        title="No se pudieron cargar los pendientes"
        onRetry={() => void refetch()}
      />
    )

  const sepaCaido =
    data.sync.unavailable || (data.sync.configured && !!data.sync.error)

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        title="Pendientes"
        description="Lo que requiere la acción del equipo hoy, de lo más urgente a lo menos."
      />

      <div className="space-y-3">
        {sepaCaido && (
          <InlineAlert
            tone="warning"
            aside={
              data.sync.last
                ? `Última respuesta ${fechaHora(data.sync.last)}`
                : undefined
            }
          >
            SEPA no responde. Las derivaciones quedan en cola y se envían solas
            cuando vuelva.
          </InlineAlert>
        )}

        {grupos.length === 0 ? (
          <div className="rounded-[20px] border border-zinc-200 bg-white px-6 py-14 text-center">
            <CircleCheck
              className="mx-auto size-8 text-emerald-600"
              strokeWidth={1.75}
            />
            <p className="mt-3 text-sm font-semibold text-zinc-900">
              Todo al día
            </p>
            <p className="mt-1 text-[13px] text-zinc-500">
              No hay tareas pendientes para el equipo.
            </p>
          </div>
        ) : (
          grupos.map((g) => <Grupo key={g.id} g={g} />)
        )}

        {frescura && frescura.enCurso > 0 && (
          <p className="flex items-center gap-2 px-1 pt-2 text-[13px] text-zinc-500">
            <RefreshCw className="size-3.5" />
            {frescura.ultimo
              ? `Último registro recibido de campo ${haceCuanto(frescura.ultimo)} (${fechaHora(frescura.ultimo)}) · ${frescura.enCurso} campañas en curso`
              : `Aún no llegan registros de las ${frescura.enCurso} campañas en curso`}
          </p>
        )}
      </div>
    </div>
  )
}

function Grupo({ g }: { g: Pendiente }) {
  const [abierto, setAbierto] = useState(false)
  const navigate = useNavigate()
  const Icono = ICONO[g.id] ?? ClipboardList
  return (
    <section
      className="rounded-[20px] border border-zinc-200 bg-white p-5"
      aria-labelledby={`g-${g.id}`}
    >
      <header className="flex items-center gap-3">
        <ToneIcon icon={Icono} tone={g.tone} />
        <div className="min-w-0 flex-1">
          <h2
            id={`g-${g.id}`}
            className="text-[15px] font-semibold text-zinc-900"
          >
            {g.titulo}
          </h2>
        </div>
        <Link
          to={g.to}
          className="hidden h-8 shrink-0 items-center gap-1 rounded-[10px] bg-white px-3 text-sm font-medium text-zinc-700 ring-1 ring-zinc-200 transition-[background-color,transform] hover:bg-zinc-50 active:scale-[0.97] md:inline-flex"
        >
          {g.accion}
          <ChevronRight className="size-4" />
        </Link>
        <button
          type="button"
          onClick={() => setAbierto(!abierto)}
          aria-expanded={abierto}
          aria-controls={`l-${g.id}`}
          aria-label={abierto ? "Ocultar elementos" : "Ver elementos"}
          className="flex size-8 items-center justify-center rounded-[10px] text-zinc-500 md:hidden"
        >
          <ChevronDown
            className={cn(
              "size-4 transition-transform duration-200",
              abierto && "rotate-180",
            )}
          />
        </button>
      </header>
      <div
        id={`l-${g.id}`}
        className={cn("mt-4 space-y-2", !abierto && "hidden md:block")}
      >
        {g.items.map((it) => (
          <Item
            key={it.id}
            title={it.titulo}
            meta={it.detalle}
            highlight={it.grave}
            onOpen={() => navigate(it.to)}
            openLabel={`Abrir ${it.titulo}`}
          />
        ))}
        <div className="flex items-center justify-between gap-3 pt-1">
          <p className="px-1 text-[13px] text-zinc-500 tabular-nums">
            {g.total > g.items.length
              ? `Y ${g.total - g.items.length} más`
              : ""}
          </p>
          <Link
            to={g.to}
            className="text-[13px] font-medium text-zinc-700 underline-offset-4 hover:underline md:hidden"
          >
            {g.accion}
          </Link>
          {g.total > g.items.length && (
            <Link
              to={g.to}
              className="hidden text-[13px] font-medium text-zinc-700 underline-offset-4 hover:underline md:inline"
            >
              Ver todos
            </Link>
          )}
        </div>
      </div>
    </section>
  )
}
