import { useMemo, useState } from "react"
import { Link, useNavigate } from "react-router-dom"
import { useMutation } from "@tanstack/react-query"
import { toast } from "sonner"
import {
  ClipboardList,
  ExternalLink,
  Paperclip,
  Pencil,
  Printer,
  Smartphone,
  Trash2,
  Users,
} from "lucide-react"
import type { Campana, Participante } from "@/api/types"
import { campanas as api, participantes as apiP } from "@/api/endpoints"
import { Button } from "@/components/ds/button"
import { Card } from "@/components/ds/card"
import { FilterToggles } from "@/components/ds/filter-toggles"
import { TextInput } from "@/components/ds/form"
import { RowMenu } from "@/components/ds/row-menu"
import { Confirm } from "@/components/confirm"
import { useRefrescar } from "@/hooks/use-datos"
import { MAX_GRUPAL, PREGUNTAS_GRUPAL, rangoMaximo } from "@/lib/encuestas"
import { normalizar, plural } from "@/lib/format"
import { cn } from "@/lib/utils"

const dec = (n: number) =>
  n.toLocaleString("es-PE", { maximumFractionDigits: 1 })
const promedio = (xs: number[]) =>
  xs.length ? xs.reduce((s, x) => s + x, 0) / xs.length : null

/** Pestaña Encuestas de la campaña: la individual (app) y el test grupal (impreso). */
export function EncuestasCampana({
  c,
  participantes,
  opera,
}: {
  c: Campana
  participantes: Participante[]
  opera: boolean
}) {
  const navigate = useNavigate()
  const refrescar = useRefrescar()
  const [quitar, setQuitar] = useState<"individual" | "grupal" | null>(null)
  const quitarM = useMutation({
    mutationFn: (t: "individual" | "grupal") => api.quitarEncuesta(c.id, t),
    onSuccess: async (_, t) => {
      await refrescar()
      setQuitar(null)
      toast.success(t === "grupal" ? "Test grupal quitado" : "Encuesta quitada")
    },
    onError: (e) =>
      toast.error("No se pudo quitar", { description: e.message }),
  })
  const subirAdjunto = useMutation({
    mutationFn: (file: File) => api.subirAdjuntoGrupal(c.id, file),
    onSuccess: async () => {
      await refrescar()
      toast.success("Instrumento adjuntado como verificable")
    },
    onError: (e) =>
      toast.error("No se pudo adjuntar el archivo", { description: e.message }),
  })
  const quitarAdjunto = useMutation({
    mutationFn: () => api.quitarAdjuntoGrupal(c.id),
    onSuccess: async () => {
      await refrescar()
      toast.success("Adjunto eliminado")
    },
    onError: (e) =>
      toast.error("No se pudo quitar el adjunto", { description: e.message }),
  })

  function manejarAdjunto(file?: File | null) {
    if (!file) return
    if (file.size > 3 * 1024 * 1024) {
      toast.error("Archivo demasiado grande", {
        description: "El tamaño máximo permitido es 3 MB (PDF, JPG o PNG).",
      })
      return
    }
    if (!["application/pdf", "image/jpeg", "image/png"].includes(file.type)) {
      toast.error("Formato no permitido", {
        description: "Solo se aceptan archivos PDF, JPG o PNG.",
      })
      return
    }
    subirAdjunto.mutate(file)
  }

  const ind = c.encuestaIndividual
  const grp = c.encuestaGrupal
  const respondidas = participantes.filter((p) => p.surveyScore != null)
  const prom = promedio(respondidas.map((p) => p.surveyScore!))
  const rango = ind ? rangoMaximo(ind) : null
  const conPre = participantes.filter((p) => p.groupTest?.pre != null)
  const conPost = participantes.filter((p) => p.groupTest?.post != null)
  const ambos = participantes.filter(
    (p) => p.groupTest?.pre != null && p.groupTest?.post != null,
  )
  const mejora = promedio(
    ambos.map((p) => p.groupTest!.post! - p.groupTest!.pre!),
  )
  const base = `/campanas/${c.id}/encuestas`

  return (
    <div className="space-y-4">
      <div className="grid gap-4 lg:grid-cols-2">
        <Card
          title="Encuesta individual"
          icon={Smartphone}
          tone="teal"
          description="Se responde en la app por cada participante. La app suma los puntos de cada respuesta."
          action={
            ind && opera ? (
              <div className="flex items-center gap-1">
                <Button
                  icon={Pencil}
                  onClick={() => navigate(`${base}/individual`)}
                >
                  Editar
                </Button>
                <RowMenu
                  items={[
                    {
                      label: "Quitar encuesta",
                      icon: Trash2,
                      destructive: true,
                      onSelect: () => setQuitar("individual"),
                    },
                  ]}
                />
              </div>
            ) : undefined
          }
        >
          {ind ? (
            <div className="space-y-4">
              <div>
                <p className="text-sm font-medium text-zinc-900">
                  {ind.nombre}
                </p>
                <p className="mt-0.5 text-[13px] text-zinc-500">
                  {ind.aplicar < ind.preguntas.length
                    ? `Se sortean ${ind.aplicar} de ${plural(ind.preguntas.length, "pregunta", "preguntas")}`
                    : plural(
                        ind.preguntas.length,
                        "pregunta",
                        "preguntas",
                      )}{" "}
                  · hasta{" "}
                  {rango!.desde === rango!.hasta
                    ? rango!.hasta
                    : `${rango!.desde}–${rango!.hasta}`}{" "}
                  puntos
                </p>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <Cifra
                  label="Respondieron"
                  valor={`${respondidas.length}`}
                  detalle={`de ${participantes.length}`}
                />
                <Cifra
                  label="Puntaje promedio"
                  valor={prom == null ? "—" : dec(prom)}
                  detalle={
                    prom == null
                      ? "Aún sin respuestas"
                      : `de ${dec(promedio(respondidas.map((p) => p.surveyMaxScore ?? 0)) ?? 0)}`
                  }
                />
              </div>
            </div>
          ) : (
            <Vacia
              texto="Esta campaña no tiene encuesta individual."
              accion={opera ? "Agregar encuesta individual" : undefined}
              onAccion={() => navigate(`${base}/individual`)}
            />
          )}
        </Card>

        <Card
          title="Test grupal"
          icon={Users}
          tone="indigo"
          description={`Fichas impresas de ${PREGUNTAS_GRUPAL} preguntas, pre y post, sobre ${MAX_GRUPAL} puntos.`}
          action={
            grp && opera ? (
              <div className="flex items-center gap-1">
                <Button
                  icon={Pencil}
                  onClick={() => navigate(`${base}/grupal`)}
                >
                  Editar
                </Button>
                <RowMenu
                  items={[
                    {
                      label: "Quitar test grupal",
                      icon: Trash2,
                      destructive: true,
                      onSelect: () => setQuitar("grupal"),
                    },
                  ]}
                />
              </div>
            ) : undefined
          }
        >
          {grp ? (
            <div className="space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-zinc-900">
                    {grp.nombre}
                  </p>
                  <p className="mt-0.5 text-[13px] text-zinc-500">
                    {grp.preguntas.length
                      ? `Banco de ${plural(grp.preguntas.length, "pregunta", "preguntas")} · ${
                          grp.preguntas.length <= PREGUNTAS_GRUPAL ||
                          grp.mismoSorteo
                            ? "pre y post iguales"
                            : "pre y post con sorteo distinto"
                        }`
                      : "Sin banco de preguntas: solo se registran los puntajes"}
                  </p>
                </div>
                {grp.preguntas.length > 0 && (
                  <Button
                    icon={Printer}
                    onClick={() => navigate(`${base}/grupal/imprimir`)}
                  >
                    Imprimir fichas
                  </Button>
                )}
              </div>
              <div className="grid grid-cols-3 gap-2">
                <Cifra
                  label="Pre promedio"
                  valor={
                    conPre.length
                      ? dec(promedio(conPre.map((p) => p.groupTest!.pre!))!)
                      : "—"
                  }
                  detalle={`${conPre.length} con puntaje`}
                />
                <Cifra
                  label="Post promedio"
                  valor={
                    conPost.length
                      ? dec(promedio(conPost.map((p) => p.groupTest!.post!))!)
                      : "—"
                  }
                  detalle={`${conPost.length} con puntaje`}
                />
                <Cifra
                  label="Mejora"
                  valor={
                    mejora == null
                      ? "—"
                      : `${mejora > 0 ? "+" : ""}${dec(mejora)}`
                  }
                  detalle={`${ambos.length} con ambos`}
                />
              </div>

              <div className="rounded-[14px] bg-zinc-50 px-3.5 py-3 ring-1 ring-zinc-200/70">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-zinc-700">
                      Verificable del instrumento (foto o PDF · máx. 3 MB)
                    </p>
                    <p className="truncate text-xs text-zinc-500">
                      {grp.adjunto
                        ? `${grp.adjunto.nombre} · ${(grp.adjunto.tamano / 1024).toFixed(0)} KB`
                        : "Opcional: adjunta el archivo o foto del test impreso."}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {grp.adjunto && (
                      <Button
                        icon={ExternalLink}
                        onClick={() =>
                          void api
                            .abrirAdjuntoGrupal(c.id)
                            .catch((e) =>
                              toast.error("No se pudo abrir el adjunto", {
                                description: e.message,
                              }),
                            )
                        }
                      >
                        Ver archivo
                      </Button>
                    )}
                    {opera && (
                      <label className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-[10px] bg-white px-3 text-sm font-medium text-zinc-700 ring-1 ring-zinc-200 hover:bg-zinc-50">
                        <Paperclip className="size-3.5" />
                        <span>
                          {subirAdjunto.isPending
                            ? "Subiendo…"
                            : grp.adjunto
                              ? "Reemplazar"
                              : "Adjuntar"}
                        </span>
                        <input
                          type="file"
                          className="sr-only"
                          accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
                          disabled={subirAdjunto.isPending}
                          onChange={(e) => {
                            manejarAdjunto(e.target.files?.[0])
                            e.target.value = ""
                          }}
                        />
                      </label>
                    )}
                    {opera && grp.adjunto && (
                      <Button
                        icon={Trash2}
                        disabled={quitarAdjunto.isPending}
                        onClick={() => quitarAdjunto.mutate()}
                      >
                        Quitar
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <Vacia
              texto="Esta campaña no tiene test grupal. El banco de preguntas es opcional."
              accion={opera ? "Agregar test grupal" : undefined}
              onAccion={() => navigate(`${base}/grupal`)}
            />
          )}
        </Card>
      </div>

      {grp && (
        <PuntajesGrupales
          key={c.id}
          participantes={participantes}
          opera={opera}
        />
      )}

      <Confirm
        open={!!quitar}
        title={
          quitar === "grupal"
            ? "Quitar el test grupal"
            : "Quitar la encuesta individual"
        }
        description={
          quitar === "grupal"
            ? "Los puntajes pre y post ya registrados se conservan en cada participante."
            : "La app deja de pedirla. Las respuestas ya registradas se conservan, pero dejan de sumar puntaje."
        }
        confirm="Quitar"
        tone="brand"
        pending={quitarM.isPending}
        onClose={() => setQuitar(null)}
        onConfirm={() => quitar && quitarM.mutate(quitar)}
      />
    </div>
  )
}

function Cifra({
  label,
  valor,
  detalle,
}: {
  label: string
  valor: string
  detalle: string
}) {
  return (
    <div className="rounded-[14px] bg-zinc-50 px-3 py-2.5 ring-1 ring-zinc-200/60">
      <p className="text-xs text-zinc-500">{label}</p>
      <p className="mt-0.5 text-lg leading-7 font-semibold text-zinc-900 tabular-nums">
        {valor}
      </p>
      <p className="truncate text-xs text-zinc-500 tabular-nums">{detalle}</p>
    </div>
  )
}

function Vacia({
  texto,
  accion,
  onAccion,
}: {
  texto: string
  accion?: string
  onAccion: () => void
}) {
  return (
    <div className="flex min-h-[132px] flex-col items-center justify-center gap-3 rounded-[14px] border border-dashed border-zinc-300 px-4 py-5 text-center">
      <ClipboardList className="size-5 text-zinc-400" aria-hidden />
      <p className="max-w-xs text-[13px] text-zinc-500">{texto}</p>
      {accion && (
        <Button variant="dark" onClick={onAccion}>
          {accion}
        </Button>
      )}
    </div>
  )
}

type Celda = { pre: string; post: string }
type Filtro = "todos" | "faltan" | "completos"
const aTexto = (n: number | null | undefined) => (n == null ? "" : String(n))

/**
 * Puntajes pre y post de cada participante, como se copian de las fichas
 * impresas. Se guarda al salir de la celda; Enter baja a la fila siguiente.
 */
function PuntajesGrupales({
  participantes,
  opera,
}: {
  participantes: Participante[]
  opera: boolean
}) {
  const refrescar = useRefrescar()
  const [q, setQ] = useState("")
  const [filtro, setFiltro] = useState<Filtro>("todos")
  const [celdas, setCeldas] = useState<Record<string, Celda>>(() =>
    Object.fromEntries(
      participantes.map((p) => [
        p.clientId,
        { pre: aTexto(p.groupTest?.pre), post: aTexto(p.groupTest?.post) },
      ]),
    ),
  )
  const [estado, setEstado] = useState<
    Record<string, "guardando" | "ok" | "error">
  >({})
  const [guardado, setGuardado] = useState<Record<string, Celda>>(celdas)

  const guardar = useMutation({
    mutationFn: (x: { id: string; pre: number | null; post: number | null }) =>
      apiP.testGrupal(x.id, { pre: x.pre, post: x.post }),
  })

  const completos = (id: string) => !!celdas[id]?.pre && !!celdas[id]?.post
  const ordenados = useMemo(
    () =>
      [...participantes].sort((a, b) => a.fullName.localeCompare(b.fullName)),
    [participantes],
  )
  const visibles = ordenados.filter(
    (p) =>
      (filtro === "todos" ||
        (filtro === "completos"
          ? completos(p.clientId)
          : !completos(p.clientId))) &&
      (!q || normalizar(`${p.fullName} ${p.dni}`).includes(normalizar(q))),
  )

  const valido = (t: string) =>
    t === "" || (/^\d{1,2}$/.test(t) && Number(t) <= MAX_GRUPAL)

  function salir(id: string) {
    const c = celdas[id]
    const g = guardado[id]
    if (!c || (g && c.pre === g.pre && c.post === g.post)) return
    if (!valido(c.pre) || !valido(c.post)) {
      setEstado((s) => ({ ...s, [id]: "error" }))
      return
    }
    setEstado((s) => ({ ...s, [id]: "guardando" }))
    guardar.mutate(
      {
        id,
        pre: c.pre === "" ? null : Number(c.pre),
        post: c.post === "" ? null : Number(c.post),
      },
      {
        onSuccess: () => {
          setGuardado((s) => ({ ...s, [id]: c }))
          setEstado((s) => ({ ...s, [id]: "ok" }))
          void refrescar()
        },
        onError: (e) => {
          setEstado((s) => ({ ...s, [id]: "error" }))
          toast.error("No se pudo guardar el puntaje", {
            description: e.message,
          })
        },
      },
    )
  }

  function siguiente(i: number, col: "pre" | "post") {
    document
      .querySelector<HTMLInputElement>(`[data-celda="${i + 1}-${col}"]`)
      ?.focus()
  }

  const conAmbos = participantes.filter((p) => completos(p.clientId)).length
  return (
    <Card
      title="Puntajes del test grupal"
      description={
        opera
          ? `Copia el puntaje de cada ficha, de 0 a ${MAX_GRUPAL}. Se guarda al salir de la celda; Enter pasa a la fila siguiente. También se puede registrar desde la app.`
          : `Puntaje de cada ficha, de 0 a ${MAX_GRUPAL}.`
      }
    >
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <TextInput
          className="w-full sm:w-64"
          placeholder="Buscar por nombre o DNI"
          aria-label="Buscar participante"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
        <FilterToggles<Filtro>
          value={filtro}
          onChange={setFiltro}
          options={[
            { id: "todos", label: "Todos", count: participantes.length },
            {
              id: "faltan",
              label: "Por completar",
              count: participantes.length - conAmbos,
            },
            { id: "completos", label: "Completos", count: conAmbos },
          ]}
        />
      </div>
      {participantes.length === 0 ? (
        <p className="rounded-[14px] bg-zinc-50 px-4 py-6 text-center text-[13px] text-zinc-500">
          Aún no hay participantes en esta campaña.
        </p>
      ) : (
        <div className="overflow-x-auto rounded-[14px] ring-1 ring-zinc-200">
          <table className="w-full min-w-[560px] text-sm">
            <thead className="bg-zinc-50 text-left text-[13px] text-zinc-500">
              <tr>
                <th className="px-3 py-2 font-medium">Participante</th>
                <th className="w-24 px-3 py-2 text-center font-medium">Pre</th>
                <th className="w-24 px-3 py-2 text-center font-medium">Post</th>
                <th className="w-24 px-3 py-2 text-right font-medium">
                  Cambio
                </th>
                <th className="w-24 px-3 py-2 font-medium">
                  <span className="sr-only">Estado</span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {visibles.map((p, i) => {
                const c = celdas[p.clientId] ?? { pre: "", post: "" }
                const cambio =
                  c.pre !== "" &&
                  c.post !== "" &&
                  valido(c.pre) &&
                  valido(c.post)
                    ? Number(c.post) - Number(c.pre)
                    : null
                const st = estado[p.clientId]
                return (
                  <tr key={p.clientId} className="bg-white">
                    <td className="px-3 py-2">
                      <Link
                        to={`/participantes/${encodeURIComponent(p.clientId)}`}
                        className="font-medium text-zinc-900 hover:underline"
                      >
                        {p.fullName}
                      </Link>
                      <span className="block text-[13px] text-zinc-500 tabular-nums">
                        {p.dni || "Sin documento"}
                      </span>
                    </td>
                    {(["pre", "post"] as const).map((col) => (
                      <td key={col} className="px-3 py-2 text-center">
                        {opera ? (
                          <input
                            data-celda={`${i}-${col}`}
                            inputMode="numeric"
                            aria-label={`${col === "pre" ? "Pre" : "Post"} de ${p.fullName}`}
                            value={c[col]}
                            maxLength={2}
                            placeholder="—"
                            onChange={(e) =>
                              setCeldas((s) => ({
                                ...s,
                                [p.clientId]: {
                                  ...c,
                                  [col]: e.target.value.replace(/\D/g, ""),
                                },
                              }))
                            }
                            onBlur={() => salir(p.clientId)}
                            onKeyDown={(e) => {
                              if (e.key === "Enter") {
                                e.preventDefault()
                                siguiente(i, col)
                              }
                            }}
                            className={cn(
                              "h-9 w-16 rounded-[10px] bg-white text-center text-sm font-semibold tabular-nums ring-1 outline-none placeholder:text-zinc-300 focus-visible:ring-2",
                              valido(c[col])
                                ? "ring-zinc-200 focus-visible:ring-zinc-900/20"
                                : "text-red-700 ring-red-300 focus-visible:ring-red-300",
                            )}
                          />
                        ) : (
                          <span className="font-semibold tabular-nums">
                            {c[col] || "—"}
                          </span>
                        )}
                      </td>
                    ))}
                    <td
                      className={cn(
                        "px-3 py-2 text-right font-medium tabular-nums",
                        cambio == null
                          ? "text-zinc-300"
                          : cambio > 0
                            ? "text-emerald-700"
                            : cambio < 0
                              ? "text-red-700"
                              : "text-zinc-600",
                      )}
                    >
                      {cambio == null
                        ? "—"
                        : `${cambio > 0 ? "+" : ""}${cambio}`}
                    </td>
                    <td className="px-3 py-2 text-xs">
                      <span
                        className={cn(
                          st === "error" ? "text-red-700" : "text-zinc-500",
                        )}
                        aria-live="polite"
                      >
                        {st === "guardando"
                          ? "Guardando…"
                          : st === "ok"
                            ? "Guardado"
                            : st === "error"
                              ? valido(c.pre) && valido(c.post)
                                ? "No se guardó"
                                : `De 0 a ${MAX_GRUPAL}`
                              : ""}
                      </span>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
          {visibles.length === 0 && (
            <p className="bg-white px-4 py-6 text-center text-[13px] text-zinc-500">
              Nadie coincide con la búsqueda.
            </p>
          )}
        </div>
      )}
    </Card>
  )
}
