import { useState } from "react"
import { Navigate, useNavigate, useParams } from "react-router-dom"
import { useMutation } from "@tanstack/react-query"
import { toast } from "sonner"
import {
  ArrowDown,
  ArrowUp,
  Check,
  CopyPlus,
  Files,
  Plus,
  Trash2,
  X,
} from "lucide-react"
import type {
  Bootstrap,
  Campana,
  EncuestaGrupal,
  PreguntaEncuesta,
  TipoPregunta,
} from "@/api/types"
import { campanas as api } from "@/api/endpoints"
import { Button, IconButton } from "@/components/ds/button"
import { Card } from "@/components/ds/card"
import {
  ChoiceGroup,
  Field,
  SelectField,
  TextInput,
} from "@/components/ds/form"
import { InlineAlert } from "@/components/ds/inline-alert"
import { Modal } from "@/components/ds/modal"
import { ErrorState, PageHeader, PageSkeleton } from "@/components/page"
import { useDatos, useRefrescar } from "@/hooks/use-datos"
import { useCambiosSinGuardar } from "@/hooks/use-guard"
import {
  MAX_GRUPAL,
  PREGUNTAS_GRUPAL,
  TIPOS,
  TIPO_PREGUNTA,
  cambiarTipo,
  hayErrores,
  maxPregunta,
  nuevaPregunta,
  nuevoId,
  puntosRespuesta,
  rangoMaximo,
  validarEncuesta,
} from "@/lib/encuestas"
import { plural } from "@/lib/format"
import { cn } from "@/lib/utils"

type Tipo = "individual" | "grupal"
type Borrador = Omit<EncuestaGrupal, "id">

const MAX_OPCIONES = 8

/** Generador de encuestas de una campaña: la individual (app) o el test grupal (impreso). */
export default function EncuestaEditorPage() {
  const { id = "", tipo = "" } = useParams()
  const { data, isLoading, isError, refetch } = useDatos()
  if (tipo !== "individual" && tipo !== "grupal")
    return <Navigate to={`/campanas/${id}/encuestas`} replace />
  if (isLoading) return <PageSkeleton rows={8} />
  if (isError || !data) return <ErrorState onRetry={() => void refetch()} />
  const c = data.store.campanas.find((x) => x.id === id)
  if (!c) return <ErrorState title="No encontramos esta campaña" />
  const actual = tipo === "individual" ? c.encuestaIndividual : c.encuestaGrupal
  return (
    <Editor
      key={`${c.id}-${tipo}`}
      c={c}
      d={data}
      tipo={tipo}
      inicial={
        actual
          ? {
              nombre: actual.nombre,
              preguntas: actual.preguntas,
              aplicar: actual.aplicar,
              mismoSorteo:
                (actual as Partial<EncuestaGrupal>).mismoSorteo ?? true,
            }
          : {
              nombre: tipo === "grupal" ? `Test de ${c.nombre}` : "",
              preguntas: tipo === "grupal" ? [] : [nuevaPregunta("SI_NO")],
              aplicar: tipo === "grupal" ? PREGUNTAS_GRUPAL : 1,
              mismoSorteo: true,
            }
      }
      nueva={!actual}
    />
  )
}

function Editor({
  c,
  d,
  tipo,
  inicial,
  nueva,
}: {
  c: Campana
  d: Bootstrap
  tipo: Tipo
  inicial: Borrador
  nueva: boolean
}) {
  const grupal = tipo === "grupal"
  const navigate = useNavigate()
  const refrescar = useRefrescar()
  const [e, setE] = useState<Borrador>(inicial)
  const [dirty, setDirty] = useState(false)
  const [intento, setIntento] = useState(false)
  const [activa, setActiva] = useState<string | null>(
    inicial.preguntas[0]?.id ?? null,
  )
  const [copiar, setCopiar] = useState(false)
  const guard = useCambiosSinGuardar(dirty)
  const errores = validarEncuesta(e, grupal)
  const volver = `/campanas/${c.id}/encuestas`

  const respondieron = d.store.records.filter(
    (r) =>
      r.campaignId === c.id &&
      (grupal
        ? r.groupTest?.pre != null || r.groupTest?.post != null
        : Object.keys(r.surveyAnswers ?? {}).length > 0),
  ).length

  function cambiar(p: Partial<Borrador>) {
    setE((x) => ({ ...x, ...p }))
    setDirty(true)
  }
  /** Con «todas» elegidas, el número a aplicar sigue al banco. */
  function conPreguntas(preguntas: PreguntaEncuesta[]) {
    const todas = e.aplicar >= e.preguntas.length
    cambiar({
      preguntas,
      aplicar: grupal
        ? PREGUNTAS_GRUPAL
        : todas
          ? Math.max(1, preguntas.length)
          : Math.min(e.aplicar, Math.max(1, preguntas.length)),
    })
  }
  const editar = (qid: string, q: PreguntaEncuesta) =>
    conPreguntas(e.preguntas.map((x) => (x.id === qid ? q : x)))
  function agregar(t: TipoPregunta) {
    const q = nuevaPregunta(t)
    conPreguntas([...e.preguntas, q])
    setActiva(q.id)
    requestAnimationFrame(() =>
      document
        .querySelector<HTMLInputElement>(`[data-pregunta="${q.id}"] input`)
        ?.focus(),
    )
  }
  function mover(i: number, paso: -1 | 1) {
    const xs = [...e.preguntas]
    ;[xs[i], xs[i + paso]] = [xs[i + paso], xs[i]]
    conPreguntas(xs)
  }
  function duplicar(i: number) {
    const q = e.preguntas[i]
    const copia = {
      ...structuredClone(q),
      id: nuevoId(),
      opciones: q.opciones.map((o) => ({ ...o, id: nuevoId() })),
    }
    conPreguntas([
      ...e.preguntas.slice(0, i + 1),
      copia,
      ...e.preguntas.slice(i + 1),
    ])
    setActiva(copia.id)
  }

  const guardar = useMutation({
    mutationFn: () =>
      api.guardarEncuesta(c.id, tipo, {
        nombre: e.nombre.trim(),
        preguntas: e.preguntas,
        aplicar: grupal ? PREGUNTAS_GRUPAL : e.aplicar,
        ...(grupal ? { mismoSorteo: e.mismoSorteo } : {}),
      }),
    onSuccess: async () => {
      setDirty(false)
      await refrescar()
      toast.success(grupal ? "Test grupal guardado" : "Encuesta guardada")
      navigate(volver)
    },
    onError: (x) =>
      toast.error("No se pudo guardar", { description: x.message }),
  })
  function enviar() {
    setIntento(true)
    if (hayErrores(errores)) {
      const primera = e.preguntas.find((q) => errores.preguntas[q.id])
      document
        .querySelector(
          primera ? `[data-pregunta="${primera.id}"]` : "[data-campo=nombre]",
        )
        ?.scrollIntoView({ behavior: "smooth", block: "center" })
      return
    }
    guardar.mutate()
  }

  const conError = Object.keys(errores.preguntas).length
  const rango = rangoMaximo(e)
  const otras = d.store.campanas.filter(
    (x) =>
      x.id !== c.id &&
      (grupal ? x.encuestaGrupal?.preguntas.length : x.encuestaIndividual),
  )

  return (
    <div>
      {guard}
      <PageHeader
        back={{ to: volver, label: c.nombre }}
        title={
          grupal
            ? nueva
              ? "Nuevo test grupal"
              : "Editar test grupal"
            : nueva
              ? "Nueva encuesta individual"
              : "Editar encuesta individual"
        }
        description={
          grupal
            ? `Ficha impresa de ${PREGUNTAS_GRUPAL} preguntas, pre y post, sobre ${MAX_GRUPAL} puntos. El banco de preguntas es opcional: queda como constancia y de él salen las fichas.`
            : "Se responde en la app de campo por cada participante. Cada respuesta vale de 1 a 3 puntos y la app suma el total."
        }
        actions={
          otras.length > 0 ? (
            <Button icon={Files} onClick={() => setCopiar(true)}>
              Copiar de otra campaña
            </Button>
          ) : undefined
        }
      />

      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="min-w-0 space-y-3">
          {respondieron > 0 && (
            <InlineAlert tone="warning">
              {grupal
                ? `${plural(respondieron, "participante ya tiene", "participantes ya tienen")} puntaje del test. Los puntajes registrados no cambian.`
                : `${plural(respondieron, "participante ya respondió", "participantes ya respondieron")}. Si cambias los valores, su puntaje se recalcula; si quitas una pregunta o respuesta, deja de sumar.`}
            </InlineAlert>
          )}
          <Card>
            <div data-campo="nombre">
              <Field
                label={grupal ? "Nombre del test" : "Nombre de la encuesta"}
                error={intento ? errores.nombre : undefined}
              >
                {(fid) => (
                  <TextInput
                    id={fid}
                    value={e.nombre}
                    maxLength={120}
                    placeholder={
                      grupal
                        ? "Ej.: Test de prevención del cáncer de mama"
                        : "Ej.: Conocimientos sobre cáncer de cuello uterino"
                    }
                    onChange={(x) => cambiar({ nombre: x.target.value })}
                  />
                )}
              </Field>
            </div>
          </Card>

          {e.preguntas.length === 0 && (
            <div className="rounded-[20px] border border-dashed border-zinc-300 bg-white px-5 py-8 text-center">
              <p className="text-sm font-medium text-zinc-900">
                {grupal
                  ? "El banco de preguntas está vacío"
                  : "Aún no hay preguntas"}
              </p>
              <p className="mx-auto mt-1 max-w-md text-[13px] text-zinc-500">
                {grupal
                  ? `Puedes guardar el test sin preguntas y registrar solo los puntajes. Con preguntas podrás imprimir las fichas; si son más de ${PREGUNTAS_GRUPAL}, se sortean.`
                  : "Agrega la primera pregunta con los botones de abajo."}
              </p>
            </div>
          )}

          <ol className="space-y-3">
            {e.preguntas.map((q, i) => (
              <PreguntaCard
                key={q.id}
                q={q}
                i={i}
                total={e.preguntas.length}
                grupal={grupal}
                activa={activa === q.id}
                error={intento ? errores.preguntas[q.id] : undefined}
                onFocus={() => setActiva(q.id)}
                onChange={(x) => editar(q.id, x)}
                onMover={(paso) => mover(i, paso)}
                onDuplicar={() => duplicar(i)}
                onQuitar={() =>
                  conPreguntas(e.preguntas.filter((x) => x.id !== q.id))
                }
              />
            ))}
          </ol>

          <div className="rounded-[20px] border border-zinc-200 bg-white p-4">
            <p className="mb-2.5 text-[13px] font-medium text-zinc-700">
              Agregar pregunta
            </p>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {TIPOS.map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => agregar(t)}
                  className="flex min-h-16 flex-col items-start justify-center gap-0.5 rounded-[14px] bg-zinc-50 px-3 py-2.5 text-left ring-1 ring-zinc-200 transition-[background-color,transform] hover:bg-zinc-100 active:scale-[0.98]"
                >
                  <span className="inline-flex items-center gap-1.5 text-sm font-medium text-zinc-900">
                    <Plus className="size-3.5 text-zinc-500" aria-hidden />
                    {TIPO_PREGUNTA[t].label}
                  </span>
                  <span className="text-xs leading-snug text-zinc-500">
                    {grupal
                      ? t === "CORRECTA"
                        ? "Con su respuesta correcta"
                        : t === "MULTIPLE"
                          ? "Se marcan varias"
                          : t === "SI_NO"
                            ? "Dos respuestas"
                            : "Una respuesta"
                      : t === "SI_NO"
                        ? "Sí = 3, No = 1"
                        : t === "MULTIPLE"
                          ? "Suman las marcadas"
                          : t === "CORRECTA"
                            ? "Acierta o no"
                            : "Una respuesta"}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Resumen fijo al costado. */}
        <aside className="space-y-3 lg:sticky lg:top-20">
          <div className="rounded-[20px] border border-zinc-200 bg-white p-4">
            <p className="mb-3 text-[15px] font-semibold text-zinc-900">
              Resumen
            </p>
            <dl className="space-y-3 text-sm">
              <div className="flex items-center justify-between gap-3">
                <dt className="text-zinc-500">Preguntas en el banco</dt>
                <dd className="font-medium text-zinc-900 tabular-nums">
                  {e.preguntas.length}
                </dd>
              </div>
              {grupal ? (
                <>
                  <div className="flex items-center justify-between gap-3">
                    <dt className="text-zinc-500">Por ficha</dt>
                    <dd className="font-medium text-zinc-900 tabular-nums">
                      {PREGUNTAS_GRUPAL} · {MAX_GRUPAL} puntos
                    </dd>
                  </div>
                  <div className="space-y-2 border-t border-zinc-100 pt-3">
                    <dt className="text-[13px] font-medium text-zinc-700">
                      Pre y post
                    </dt>
                    <dd>
                      <ChoiceGroup
                        label="Preguntas del pre y del post"
                        value={e.mismoSorteo ? "mismo" : "distinto"}
                        onChange={(v) =>
                          cambiar({ mismoSorteo: v === "mismo" })
                        }
                        options={[
                          { value: "mismo", label: "Mismas preguntas" },
                          { value: "distinto", label: "Sorteo distinto" },
                        ]}
                      />
                      <p className="mt-1.5 min-h-8 text-xs text-zinc-500">
                        {e.preguntas.length <= PREGUNTAS_GRUPAL
                          ? `Con ${PREGUNTAS_GRUPAL} preguntas o menos, el pre y el post llevan las mismas.`
                          : e.mismoSorteo
                            ? "El post repite las preguntas que salieron en el pre."
                            : "El pre y el post sortean sus preguntas por separado."}
                      </p>
                    </dd>
                  </div>
                </>
              ) : (
                <>
                  <div className="space-y-1.5 border-t border-zinc-100 pt-3">
                    <dt className="flex items-center justify-between gap-3">
                      <span className="text-[13px] font-medium text-zinc-700">
                        Se aplican
                      </span>
                      <span className="text-xs text-zinc-500">
                        de {e.preguntas.length}
                      </span>
                    </dt>
                    <dd>
                      <Contador
                        value={e.aplicar}
                        min={1}
                        max={Math.max(1, e.preguntas.length)}
                        onChange={(aplicar) => cambiar({ aplicar })}
                      />
                      <p
                        className={cn(
                          "mt-1.5 min-h-8 text-xs",
                          intento && errores.aplicar
                            ? "text-red-700"
                            : "text-zinc-500",
                        )}
                      >
                        {intento && errores.aplicar
                          ? errores.aplicar
                          : e.aplicar < e.preguntas.length
                            ? `La app sortea ${e.aplicar} para cada participante.`
                            : "Cada participante responde todas."}
                      </p>
                    </dd>
                  </div>
                  <div className="flex items-start justify-between gap-3 border-t border-zinc-100 pt-3">
                    <dt className="text-zinc-500">Puntaje máximo</dt>
                    <dd className="text-right font-medium text-zinc-900 tabular-nums">
                      {rango.desde === rango.hasta
                        ? `${rango.hasta} pts`
                        : `${rango.desde} a ${rango.hasta} pts`}
                      {rango.desde !== rango.hasta && (
                        <span className="block text-xs font-normal text-zinc-500">
                          según las que le toquen
                        </span>
                      )}
                    </dd>
                  </div>
                </>
              )}
            </dl>
            <p className="mt-3 min-h-4 text-xs text-red-700" aria-live="polite">
              {intento &&
                (errores.general ??
                  (conError
                    ? `${plural(conError, "pregunta por completar", "preguntas por completar")}`
                    : errores.nombre
                      ? "Falta el nombre"
                      : ""))}
            </p>
            <div className="mt-2 flex gap-2">
              <Button
                variant="dark"
                size="md"
                className="flex-1"
                disabled={guardar.isPending}
                onClick={enviar}
              >
                {guardar.isPending ? "Guardando…" : "Guardar"}
              </Button>
              <Button size="md" onClick={() => navigate(volver)}>
                Cancelar
              </Button>
            </div>
          </div>
          {!grupal && (
            <VistaPrevia
              pregunta={
                e.preguntas.find((q) => q.id === activa) ?? e.preguntas[0]
              }
              numero={
                Math.max(
                  0,
                  e.preguntas.findIndex((q) => q.id === activa),
                ) + 1
              }
              total={e.aplicar}
              banco={e.preguntas.length}
            />
          )}
        </aside>
      </div>

      <Modal
        open={copiar}
        onClose={() => setCopiar(false)}
        icon={Files}
        title={
          grupal
            ? "Copiar el test de otra campaña"
            : "Copiar la encuesta de otra campaña"
        }
        description="Reemplaza lo que tienes en el editor. Podrás revisarla antes de guardar."
      >
        <ul className="divide-y divide-zinc-100 overflow-hidden rounded-[14px] bg-white ring-1 ring-zinc-200">
          {otras.map((x) => {
            const s = (grupal ? x.encuestaGrupal : x.encuestaIndividual)!
            return (
              <li key={x.id}>
                <button
                  type="button"
                  className="flex w-full items-center gap-3 px-3 py-2.5 text-left transition-colors hover:bg-zinc-50"
                  onClick={() => {
                    cambiar({
                      nombre: s.nombre,
                      // Ids nuevos: la copia es independiente de la original.
                      preguntas: s.preguntas.map((q) => ({
                        ...q,
                        id: nuevoId(),
                        opciones: q.opciones.map((o) => ({
                          ...o,
                          id: nuevoId(),
                        })),
                      })),
                      aplicar: s.aplicar,
                      mismoSorteo:
                        "mismoSorteo" in s
                          ? (s as EncuestaGrupal).mismoSorteo
                          : true,
                    })
                    setActiva(null)
                    setCopiar(false)
                    toast(`Copiada de ${x.nombre}`, {
                      description: "Revisa las preguntas y guarda.",
                    })
                  }}
                >
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium text-zinc-900">
                      {s.nombre}
                    </span>
                    <span className="block truncate text-[13px] text-zinc-500">
                      {x.nombre} ·{" "}
                      {plural(s.preguntas.length, "pregunta", "preguntas")}
                    </span>
                  </span>
                  <CopyPlus
                    className="size-4 shrink-0 text-zinc-400"
                    aria-hidden
                  />
                </button>
              </li>
            )
          })}
        </ul>
      </Modal>
    </div>
  )
}

function PreguntaCard({
  q,
  i,
  total,
  grupal,
  activa,
  error,
  onFocus,
  onChange,
  onMover,
  onDuplicar,
  onQuitar,
}: {
  q: PreguntaEncuesta
  i: number
  total: number
  grupal: boolean
  activa: boolean
  error?: string
  onFocus: () => void
  onChange: (q: PreguntaEncuesta) => void
  onMover: (paso: -1 | 1) => void
  onDuplicar: () => void
  onQuitar: () => void
}) {
  const siNo = q.tipo === "SI_NO"
  const correcta = q.tipo === "CORRECTA"
  const conValor = !grupal && !correcta
  const opcion = (
    oid: string,
    p: Partial<PreguntaEncuesta["opciones"][number]>,
  ) =>
    onChange({
      ...q,
      opciones: q.opciones.map((o) => (o.id === oid ? { ...o, ...p } : o)),
    })
  return (
    <li
      data-pregunta={q.id}
      onFocusCapture={onFocus}
      onClick={onFocus}
      className={cn(
        "rounded-[20px] border bg-white p-4 transition-[border-color,box-shadow]",
        error
          ? "border-red-300"
          : activa
            ? "border-zinc-300 shadow-[0_6px_24px_-14px_rgb(0_0_0/0.3)]"
            : "border-zinc-200",
      )}
    >
      <div className="flex flex-wrap items-center gap-2">
        <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-zinc-100 text-[13px] font-semibold text-zinc-700 tabular-nums">
          {i + 1}
        </span>
        <div className="w-48">
          <SelectField
            value={q.tipo}
            onChange={(t) => onChange(cambiarTipo(q, t))}
            options={TIPOS.map((t) => ({
              value: t,
              label: TIPO_PREGUNTA[t].label,
              sublabel: TIPO_PREGUNTA[t].ayuda,
            }))}
          />
        </div>
        {!grupal && (
          <span className="text-[13px] text-zinc-500 tabular-nums">
            hasta {plural(maxPregunta(q), "punto", "puntos")}
          </span>
        )}
        <div className="ml-auto flex items-center">
          <IconButton
            icon={ArrowUp}
            label="Subir"
            disabled={i === 0}
            className="disabled:opacity-30"
            onClick={() => onMover(-1)}
          />
          <IconButton
            icon={ArrowDown}
            label="Bajar"
            disabled={i === total - 1}
            className="disabled:opacity-30"
            onClick={() => onMover(1)}
          />
          <IconButton icon={CopyPlus} label="Duplicar" onClick={onDuplicar} />
          <IconButton
            icon={Trash2}
            label="Quitar pregunta"
            className="hover:text-red-700"
            onClick={onQuitar}
          />
        </div>
      </div>

      <TextInput
        className="mt-3"
        aria-label={`Pregunta ${i + 1}`}
        value={q.texto}
        maxLength={300}
        placeholder="Escribe la pregunta"
        onChange={(x) => onChange({ ...q, texto: x.target.value })}
      />

      <div className="mt-3 space-y-2">
        {conValor && (
          <p className="flex justify-end pr-10 text-xs text-zinc-500">Vale</p>
        )}
        {q.opciones.map((o, j) => (
          <div key={o.id} className="flex items-center gap-2">
            {correcta ? (
              <button
                type="button"
                role="radio"
                aria-checked={!!o.correcta}
                aria-label={`Marcar «${o.texto || `respuesta ${j + 1}`}» como la correcta`}
                title="Marcar como la correcta"
                onClick={() =>
                  onChange({
                    ...q,
                    opciones: q.opciones.map((x) => ({
                      ...x,
                      correcta: x.id === o.id,
                    })),
                  })
                }
                className={cn(
                  "flex size-6 shrink-0 items-center justify-center rounded-full ring-1 transition-colors",
                  o.correcta
                    ? "bg-emerald-600 text-white ring-emerald-600"
                    : "bg-white text-transparent ring-zinc-300 hover:ring-zinc-400",
                )}
              >
                <Check className="size-3.5" strokeWidth={3} />
              </button>
            ) : (
              <span
                aria-hidden
                className={cn(
                  "size-4 shrink-0 ring-1 ring-zinc-300",
                  q.tipo === "MULTIPLE" ? "rounded-[4px]" : "rounded-full",
                )}
              />
            )}
            <TextInput
              aria-label={`Respuesta ${j + 1}`}
              value={o.texto}
              readOnly={siNo}
              maxLength={160}
              placeholder={`Respuesta ${j + 1}`}
              className={cn("flex-1", siNo && "bg-zinc-50 text-zinc-700")}
              onChange={(x) => opcion(o.id, { texto: x.target.value })}
            />
            {conValor && (
              <Valor
                label={`Puntos de «${o.texto || `respuesta ${j + 1}`}»`}
                value={o.valor}
                onChange={(valor) => opcion(o.id, { valor })}
              />
            )}
            {!siNo && (
              <IconButton
                icon={X}
                label="Quitar respuesta"
                disabled={q.opciones.length <= 2}
                className="disabled:invisible"
                onClick={() =>
                  onChange({
                    ...q,
                    opciones: q.opciones.filter((x) => x.id !== o.id),
                  })
                }
              />
            )}
          </div>
        ))}
      </div>

      {(!siNo || (correcta && !grupal)) && (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
          {!siNo && q.opciones.length < MAX_OPCIONES ? (
            <button
              type="button"
              onClick={() =>
                onChange({
                  ...q,
                  opciones: [
                    ...q.opciones,
                    {
                      id: nuevoId(),
                      texto: "",
                      valor: correcta ? 0 : 1,
                      ...(correcta ? { correcta: false } : {}),
                    },
                  ],
                })
              }
              className="inline-flex h-8 items-center gap-1.5 rounded-[10px] px-2 text-[13px] font-medium text-zinc-600 transition-colors hover:bg-zinc-50 hover:text-zinc-900"
            >
              <Plus className="size-3.5" aria-hidden />
              Agregar respuesta
            </button>
          ) : (
            <span />
          )}
          {correcta && !grupal && (
            <span className="inline-flex items-center gap-2 text-[13px] text-zinc-600">
              Si acierta, vale
              <Valor
                label="Puntos al acertar"
                value={q.puntos ?? 1}
                onChange={(puntos) => onChange({ ...q, puntos })}
              />
            </span>
          )}
        </div>
      )}
      <p className="mt-1 min-h-4 text-xs text-red-700" aria-live="polite">
        {error}
      </p>
    </li>
  )
}

/** Valor de 1 a 3 de un toque. */
function Valor({
  value,
  onChange,
  label,
}: {
  value: number
  onChange: (v: number) => void
  label: string
}) {
  return (
    <div
      role="radiogroup"
      aria-label={label}
      className="inline-flex shrink-0 rounded-[10px] bg-zinc-100 p-0.5"
    >
      {[1, 2, 3].map((v) => (
        <button
          key={v}
          type="button"
          role="radio"
          aria-checked={value === v}
          onClick={() => onChange(v)}
          className={cn(
            "h-8 w-8 rounded-[8px] text-sm font-semibold tabular-nums transition-[background-color,color,box-shadow]",
            value === v
              ? "bg-white text-zinc-900 shadow-sm ring-1 ring-zinc-200"
              : "text-zinc-500 hover:text-zinc-800",
          )}
        >
          {v}
        </button>
      ))}
    </div>
  )
}

function Contador({
  value,
  min,
  max,
  onChange,
}: {
  value: number
  min: number
  max: number
  onChange: (v: number) => void
}) {
  const fijar = (v: number) => onChange(Math.min(max, Math.max(min, v)))
  return (
    <div className="flex items-center gap-2">
      <Button
        aria-label="Una menos"
        disabled={value <= min}
        onClick={() => fijar(value - 1)}
      >
        −
      </Button>
      <input
        type="number"
        inputMode="numeric"
        aria-label="Preguntas que se aplican"
        min={min}
        max={max}
        value={value}
        onChange={(x) => fijar(Number(x.target.value) || min)}
        className="h-8 w-16 [appearance:textfield] rounded-[10px] bg-white text-center text-sm font-semibold text-zinc-900 tabular-nums ring-1 ring-zinc-200 outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
      />
      <Button
        aria-label="Una más"
        disabled={value >= max}
        onClick={() => fijar(value + 1)}
      >
        +
      </Button>
      <Button
        className="ml-auto"
        disabled={value >= max}
        onClick={() => fijar(max)}
      >
        Todas
      </Button>
    </div>
  )
}

/** Así ve el promotor la pregunta en la app: marca y el puntaje se suma solo. */
function VistaPrevia({
  pregunta,
  numero,
  total,
  banco,
}: {
  pregunta?: PreguntaEncuesta
  numero: number
  total: number
  banco: number
}) {
  const [marcas, setMarcas] = useState<Record<string, string[]>>({})
  const m = pregunta ? (marcas[pregunta.id] ?? []) : []
  return (
    <div className="rounded-[20px] border border-zinc-200 bg-white p-4">
      <p className="mb-2 text-[13px] font-medium text-zinc-500">
        Así la ve el promotor
      </p>
      <div className="rounded-[22px] bg-zinc-900 p-2.5">
        <div className="min-h-[260px] rounded-[14px] bg-white p-3.5">
          {pregunta ? (
            <>
              <p className="text-xs text-zinc-500 tabular-nums">
                {total < banco
                  ? `Pregunta ${numero} del banco · se sortean ${total}`
                  : `Pregunta ${numero} de ${total}`}
              </p>
              <p className="mt-1 min-h-10 text-sm font-medium text-zinc-900">
                {pregunta.texto.trim() || "Escribe la pregunta"}
              </p>
              <div className="mt-3 space-y-1.5">
                {pregunta.opciones.map((o, j) => {
                  const on = m.includes(o.id)
                  return (
                    <button
                      key={o.id}
                      type="button"
                      onClick={() =>
                        setMarcas({
                          ...marcas,
                          [pregunta.id]:
                            pregunta.tipo === "MULTIPLE"
                              ? on
                                ? m.filter((x) => x !== o.id)
                                : [...m, o.id]
                              : [o.id],
                        })
                      }
                      className={cn(
                        "flex w-full items-center gap-2 rounded-[10px] px-3 py-2 text-left text-[13px] font-medium transition-colors",
                        on
                          ? "bg-zinc-900 text-white"
                          : "bg-zinc-50 text-zinc-800 ring-1 ring-zinc-200",
                      )}
                    >
                      <span className="min-w-0 flex-1 truncate">
                        {o.texto.trim() || `Respuesta ${j + 1}`}
                      </span>
                    </button>
                  )
                })}
              </div>
              <p className="mt-3 border-t border-zinc-100 pt-2 text-xs text-zinc-500 tabular-nums">
                Suma{" "}
                <span className="font-semibold text-zinc-900">
                  {puntosRespuesta(pregunta, m)}
                </span>{" "}
                de {maxPregunta(pregunta)}
              </p>
            </>
          ) : (
            <p className="pt-20 text-center text-[13px] text-zinc-400">
              Agrega una pregunta para verla aquí
            </p>
          )}
        </div>
      </div>
    </div>
  )
}
