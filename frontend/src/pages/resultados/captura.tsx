import { useMemo, useRef, useState } from "react"
import { Link, useNavigate, useSearchParams } from "react-router-dom"
import { useMutation } from "@tanstack/react-query"
import { toast } from "sonner"
import type { Participante, Resultado } from "@/api/types"
import { participantes as api } from "@/api/endpoints"
import { Button } from "@/components/ds/button"
import { Card } from "@/components/ds/card"
import { SelectField } from "@/components/ds/form"
import { InlineAlert } from "@/components/ds/inline-alert"
import { FilterToggles } from "@/components/ds/filter-toggles"
import {
  AvisoComputadora,
  ErrorState,
  PageHeader,
  PageSkeleton,
} from "@/components/page"
import { useDatos, useIndices, useRefrescar } from "@/hooks/use-datos"
import { useCambiosSinGuardar } from "@/hooks/use-guard"
import { esperaResultado } from "@/lib/domain"
import { normalizar, plural } from "@/lib/format"
import { cn } from "@/lib/utils"

const OPCIONES: {
  v: Resultado
  corto: string
  label: string
  activo: string
}[] = [
  {
    v: "NEGATIVE",
    corto: "N",
    label: "Negativo",
    activo: "bg-zinc-700 text-white",
  },
  {
    v: "SUSPECTED",
    corto: "S",
    label: "Sospechoso",
    activo: "bg-amber-500 text-white",
  },
  {
    v: "POSITIVE",
    corto: "P",
    label: "Positivo",
    activo: "bg-red-700 text-white",
  },
]
const TECLA: Record<string, Resultado> = {
  n: "NEGATIVE",
  s: "SUSPECTED",
  p: "POSITIVE",
}

type Cambios = Record<string, Record<string, Resultado | null>>

/** P-14 · Captura rápida: escribir resultados de una campaña con el teclado. */
export default function CapturaPage() {
  const [params, setParams] = useSearchParams()
  const navigate = useNavigate()
  const { data, isLoading, isError, refetch } = useDatos()
  const idx = useIndices(data)
  const refrescar = useRefrescar()
  const [cambios, setCambios] = useState<Cambios>({})
  const [ver, setVer] = useState<"pendientes" | "todos">("pendientes")
  const [q, setQ] = useState("")
  const tabla = useRef<HTMLTableElement>(null)
  const campanaId = params.get("campana") ?? ""
  const n = Object.values(cambios).reduce(
    (s, c) => s + Object.keys(c).length,
    0,
  )
  const guard = useCambiosSinGuardar(n > 0)

  const c = idx?.campana.get(campanaId)
  const pruebas = useMemo(
    () => (c ? [...new Set(Object.values(c.screenings).flat())] : []),
    [c],
  )
  const todos = useMemo(
    () =>
      data && c
        ? data.store.records.filter(
            (p) => p.campaignId === c.id && p.form !== "AWARENESS",
          )
        : [],
    [data, c],
  )
  const filas = useMemo(() => {
    const base =
      ver === "pendientes"
        ? todos.filter((p) => esperaResultado(p, c) || cambios[p.clientId])
        : todos
    const t = normalizar(q)
    return t
      ? base.filter((p) => normalizar(`${p.fullName} ${p.dni}`).includes(t))
      : base
  }, [todos, ver, q, c, cambios])

  const guardar = useMutation({
    mutationFn: async () => {
      const fallos: string[] = []
      for (const [id, cs] of Object.entries(cambios)) {
        const p = todos.find((x) => x.clientId === id)
        if (!p) continue
        const examResults = { ...p.examResults }
        for (const [e, r] of Object.entries(cs)) {
          if (r) examResults[e] = r
          else delete examResults[e]
        }
        try {
          // El servidor recalcula el resultado general y si corresponde SEPA.
          await api.actualizar(id, { examResults })
        } catch {
          fallos.push(p.fullName)
        }
      }
      return fallos
    },
    onSuccess: async (fallos) => {
      await refrescar()
      if (fallos.length) {
        toast.error(
          `No se guardaron ${plural(fallos.length, "persona", "personas")}`,
          { description: fallos.join(", ") },
        )
        setCambios((cs) =>
          Object.fromEntries(
            Object.entries(cs).filter(([id]) =>
              fallos.includes(
                todos.find((p) => p.clientId === id)?.fullName ?? "",
              ),
            ),
          ),
        )
      } else {
        toast.success(
          `Resultados guardados de ${plural(Object.keys(cambios).length, "persona", "personas")}`,
        )
        setCambios({})
      }
    },
  })

  if (isLoading) return <PageSkeleton />
  if (isError || !data || !idx)
    return <ErrorState onRetry={() => void refetch()} />

  const conPruebas = data.store.campanas.filter(
    (x) => Object.values(x.screenings).flat().length > 0,
  )
  const valor = (p: Participante, e: string): Resultado | null =>
    cambios[p.clientId] && e in cambios[p.clientId]
      ? cambios[p.clientId][e]
      : (p.examResults[e] ?? null)
  const poner = (p: Participante, e: string, r: Resultado | null) => {
    const original = p.examResults[e] ?? null
    setCambios((cs) => {
      const fila = { ...(cs[p.clientId] ?? {}) }
      if (r === original) delete fila[e]
      else fila[e] = r
      const sig = { ...cs, [p.clientId]: fila }
      if (!Object.keys(fila).length) delete sig[p.clientId]
      return sig
    })
  }
  const mover = (fila: number, col: number) => {
    tabla.current
      ?.querySelector<HTMLElement>(`[data-celda="${fila}-${col}"]`)
      ?.focus()
  }

  return (
    <div>
      <PageHeader
        back={{ to: "/resultados", label: "Resultados" }}
        title="Captura rápida"
        description="Elige la celda y escribe N, S o P. Las flechas mueven entre celdas; Supr borra."
        actions={
          <Button
            variant="dark"
            disabled={!n || guardar.isPending}
            onClick={() => guardar.mutate()}
          >
            {guardar.isPending
              ? "Guardando…"
              : n
                ? `Guardar ${plural(n, "resultado", "resultados")}`
                : "Sin cambios"}
          </Button>
        }
      />
      <AvisoComputadora />
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end">
        <div className="sm:w-96">
          <SelectField
            value={campanaId || null}
            placeholder="Elige la campaña"
            onChange={(v) => {
              if (
                n &&
                !confirm(
                  "Tienes resultados sin guardar. ¿Cambiar de campaña y perderlos?",
                )
              )
                return
              setCambios({})
              setParams({ campana: v })
            }}
            options={conPruebas.map((x) => ({ value: x.id, label: x.nombre }))}
          />
        </div>
        {c && (
          <>
            <FilterToggles
              value={ver}
              onChange={(v) => setVer(v as "pendientes" | "todos")}
              options={[
                {
                  id: "pendientes",
                  label: "Sin resultado",
                  count: todos.filter((p) => esperaResultado(p, c)).length,
                },
                { id: "todos", label: "Todos", count: todos.length },
              ]}
            />
            <input
              type="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Buscar nombre o DNI"
              aria-label="Buscar nombre o DNI"
              className="h-9 rounded-[10px] bg-white px-3 text-sm ring-1 ring-zinc-200 outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 sm:w-60"
            />
          </>
        )}
      </div>

      {!c ? (
        <Card>
          <p className="text-[13px] text-zinc-500">
            Elige una campaña con pruebas de tamizaje para escribir sus
            resultados.
          </p>
        </Card>
      ) : !pruebas.length ? (
        <InlineAlert tone="neutral">
          Esta campaña no ofrece pruebas de tamizaje.
        </InlineAlert>
      ) : (
        <div className="overflow-x-auto rounded-[20px] border border-zinc-200 bg-white">
          <table
            ref={tabla}
            className="w-full text-left text-sm"
            role="grid"
            aria-label={`Resultados de ${c.nombre}`}
          >
            <thead>
              <tr className="border-b border-zinc-200 text-[13px] text-zinc-500">
                <th className="sticky left-0 bg-white px-4 py-2.5 font-medium">
                  Participante
                </th>
                {pruebas.map((e) => (
                  <th
                    key={e}
                    className="px-3 py-2.5 font-medium whitespace-nowrap"
                  >
                    {idx.examen.get(e)?.name ?? e}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filas.map((p, i) => (
                <tr
                  key={p.clientId}
                  className={cn(
                    "border-b border-zinc-100 last:border-0",
                    cambios[p.clientId] && "bg-amber-50/40",
                  )}
                >
                  <th
                    scope="row"
                    className="sticky left-0 bg-inherit px-4 py-2 text-left font-normal"
                  >
                    <Link
                      to={`/participantes/${encodeURIComponent(p.clientId)}`}
                      className="font-medium text-zinc-900 hover:underline"
                    >
                      {p.fullName}
                    </Link>
                    <p className="text-[13px] text-zinc-500 tabular-nums">
                      DNI {p.dni}
                    </p>
                  </th>
                  {pruebas.map((e, j) => {
                    const v = valor(p, e)
                    const tomada =
                      p.examsTaken.includes(e) || !!p.examResults[e]
                    const cambiada =
                      !!cambios[p.clientId] && e in cambios[p.clientId]
                    return (
                      <td key={e} className="px-3 py-2">
                        <div
                          role="gridcell"
                          tabIndex={i === 0 && j === 0 ? 0 : -1}
                          data-celda={`${i}-${j}`}
                          aria-label={`${p.fullName}, ${idx.examen.get(e)?.name ?? e}: ${OPCIONES.find((o) => o.v === v)?.label ?? "sin resultado"}`}
                          onKeyDown={(ev) => {
                            const k = ev.key.toLowerCase()
                            if (TECLA[k]) {
                              poner(p, e, TECLA[k])
                              mover(i + 1, j)
                            } else if (
                              ev.key === "Delete" ||
                              ev.key === "Backspace"
                            )
                              poner(p, e, null)
                            else if (
                              ev.key === "ArrowDown" ||
                              ev.key === "Enter"
                            )
                              mover(i + 1, j)
                            else if (ev.key === "ArrowUp") mover(i - 1, j)
                            else if (ev.key === "ArrowRight") mover(i, j + 1)
                            else if (ev.key === "ArrowLeft") mover(i, j - 1)
                            else return
                            ev.preventDefault()
                          }}
                          className={cn(
                            "inline-flex gap-1 rounded-[12px] p-0.5 outline-none focus-visible:ring-2 focus-visible:ring-zinc-900",
                            cambiada && "ring-1 ring-amber-400",
                            !tomada && !v && "opacity-60",
                          )}
                        >
                          {OPCIONES.map((o) => (
                            <button
                              key={o.v}
                              type="button"
                              tabIndex={-1}
                              title={o.label}
                              aria-pressed={v === o.v}
                              onClick={() =>
                                poner(p, e, v === o.v ? null : o.v)
                              }
                              className={cn(
                                "size-8 rounded-[9px] text-[13px] font-semibold transition-colors",
                                v === o.v
                                  ? o.activo
                                  : "bg-zinc-100 text-zinc-500 hover:bg-zinc-200",
                              )}
                            >
                              {o.corto}
                            </button>
                          ))}
                        </div>
                      </td>
                    )
                  })}
                </tr>
              ))}
              {!filas.length && (
                <tr>
                  <td
                    colSpan={pruebas.length + 1}
                    className="px-4 py-10 text-center text-[13px] text-zinc-500"
                  >
                    {ver === "pendientes"
                      ? "Todos tienen resultado en esta campaña."
                      : "Nadie coincide con la búsqueda."}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
      <p className="mt-3 text-xs text-zinc-500">
        N = Negativo · S = Sospechoso · P = Positivo. Si alguien queda
        sospechoso o positivo, pasa a{" "}
        <button
          type="button"
          className="underline"
          onClick={() => navigate("/sepa/por-derivar")}
        >
          Derivación SEPA
        </button>
        .
      </p>
      {guard}
    </div>
  )
}
