import { useState } from "react"
import { useNavigate, useParams } from "react-router-dom"
import { useMutation } from "@tanstack/react-query"
import { toast } from "sonner"
import {
  ArrowDown,
  ArrowUp,
  ClipboardList,
  Plus,
  Trash2,
  X,
} from "lucide-react"
import type { Pregunta } from "@/api/types"
import { catalogos } from "@/api/endpoints"
import { Button } from "@/components/ds/button"
import { Status } from "@/components/ds/badge"
import { Card } from "@/components/ds/card"
import { ChoiceGroup, Field, TextInput } from "@/components/ds/form"
import { InlineAlert } from "@/components/ds/inline-alert"
import { ErrorState, PageHeader, PageSkeleton } from "@/components/page"
import { useDatos, useRefrescar } from "@/hooks/use-datos"
import { useCambiosSinGuardar } from "@/hooks/use-guard"
import { useYo } from "@/hooks/use-sesion"
import { puedeEditarConfig } from "@/lib/domain"
import { plural } from "@/lib/format"
import { cn } from "@/lib/utils"

type Borrador = { key: number; text: string; options: string[] }

/** P-20/P-22 · Encuesta: ver una guardada, o crear una nueva con vista previa de la tableta. */
export default function EncuestaPage() {
  const { id = "" } = useParams()
  const { data, isLoading, isError, refetch } = useDatos()
  if (id === "nueva") return <EncuestaNueva />
  if (isLoading) return <PageSkeleton />
  if (isError || !data) return <ErrorState onRetry={() => void refetch()} />
  const s = data.store.surveys.find((x) => x.id === id)
  if (!s) return <ErrorState title="No encontramos esta encuesta" />
  const campanas = data.store.campanas.filter((c) => c.surveyIds.includes(s.id))
  return (
    <div>
      <PageHeader
        back={{ to: "/configuracion/encuestas", label: "Encuestas" }}
        title={s.name}
        tags={
          <Status tone={s.activo ? "green" : "gray"}>
            {s.activo ? "Activa" : "Inactiva"}
          </Status>
        }
        description={`${plural(s.questions.length, "pregunta", "preguntas")} · ${campanas.length ? `se usa en ${plural(campanas.length, "campaña", "campañas")}` : "no se usa en ninguna campaña"}`}
      />
      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[minmax(0,1fr)_380px]">
        <Card
          title="Preguntas"
          description="Una encuesta guardada no se puede editar: así las respuestas ya registradas siguen teniendo sentido."
        >
          <ol className="space-y-3">
            {s.questions.map((q, i) => (
              <li
                key={q.id}
                className="rounded-[14px] bg-zinc-50 p-3 ring-1 ring-zinc-200/60"
              >
                <p className="text-sm font-medium text-zinc-900">
                  <span className="mr-1.5 text-zinc-400 tabular-nums">
                    {i + 1}.
                  </span>
                  {q.text}
                </p>
                <p className="mt-1 text-[13px] text-zinc-500">
                  {q.type === "MULTIPLE"
                    ? "Varias respuestas"
                    : "Una respuesta"}
                  : {q.options.join(" · ")}
                </p>
              </li>
            ))}
          </ol>
        </Card>
        <VistaPrevia nombre={s.name} preguntas={s.questions} />
      </div>
    </div>
  )
}

function VistaPrevia({
  nombre,
  preguntas,
}: {
  nombre: string
  preguntas: Pick<Pregunta, "id" | "text" | "options">[]
}) {
  const [v, setV] = useState<Record<string, string>>({})
  const visibles = preguntas.filter((q) => q.text.trim())
  return (
    <div className="lg:sticky lg:top-20">
      <p className="mb-2 px-1 text-[13px] font-medium text-zinc-500">
        Así la verá el promotor
      </p>
      <div className="rounded-[28px] bg-zinc-900 p-3">
        <div className="max-h-[560px] overflow-y-auto rounded-[18px] bg-white p-4">
          <p className="mb-3 text-[15px] font-semibold text-zinc-900">
            {nombre.trim() || "Nombre de la encuesta"}
          </p>
          {visibles.length ? (
            <div className="space-y-4">
              {visibles.map((q, n) => (
                <div key={q.id} className="space-y-2">
                  <p className="text-sm font-medium text-zinc-800">
                    {n + 1}. {q.text}
                  </p>
                  <ChoiceGroup
                    label={q.text}
                    value={v[q.id] ?? null}
                    onChange={(x) => setV({ ...v, [q.id]: x })}
                    options={[
                      ...new Set(
                        q.options.map((o) => o.trim()).filter(Boolean),
                      ),
                    ].map((o) => ({ value: o, label: o }))}
                  />
                </div>
              ))}
            </div>
          ) : (
            <p className="text-[13px] text-zinc-400">
              Las preguntas aparecerán aquí.
            </p>
          )}
        </div>
      </div>
    </div>
  )
}

let siguiente = 1
const vacia = (): Borrador => ({
  key: siguiente++,
  text: "",
  options: ["Sí", "No"],
})

function EncuestaNueva() {
  const yo = useYo()
  const navigate = useNavigate()
  const refrescar = useRefrescar()
  const [nombre, setNombre] = useState("")
  const [preguntas, setPreguntas] = useState<Borrador[]>(() => [vacia()])
  const [intento, setIntento] = useState(false)
  const [guardada, setGuardada] = useState(false)
  const sucio =
    !guardada && (!!nombre.trim() || preguntas.some((q) => q.text.trim()))
  const guard = useCambiosSinGuardar(sucio)

  const errores: Record<string, string> = {}
  if (!nombre.trim()) errores.nombre = "Escribe el nombre de la encuesta"
  preguntas.forEach((q, i) => {
    if (!q.text.trim()) errores[`q${i}`] = "Escribe la pregunta"
    const ops = q.options.map((o) => o.trim()).filter(Boolean)
    if (ops.length < 2) errores[`o${i}`] = "Necesita al menos dos respuestas"
    else if (new Set(ops.map((o) => o.toLowerCase())).size < ops.length)
      errores[`o${i}`] = "Hay respuestas repetidas"
  })
  const ver = (k: string) => (intento ? errores[k] : undefined)
  const n = Object.keys(errores).length

  const crear = useMutation({
    mutationFn: () =>
      catalogos.crearEncuesta(
        nombre.trim(),
        preguntas.map((q) => ({
          text: q.text.trim(),
          options: q.options.map((o) => o.trim()).filter(Boolean),
        })),
      ),
    onSuccess: async (s) => {
      setGuardada(true)
      await refrescar()
      toast.success("Encuesta creada", {
        description: "Ya se puede elegir en el formulario de campaña.",
      })
      // Esperar a que el guardia vea `guardada` antes de salir.
      setTimeout(() =>
        navigate(`/configuracion/encuestas/${encodeURIComponent(s.id)}`, {
          replace: true,
        }),
      )
    },
  })

  const cambiar = (i: number, q: Partial<Borrador>) =>
    setPreguntas(preguntas.map((x, j) => (j === i ? { ...x, ...q } : x)))
  const mover = (i: number, d: -1 | 1) => {
    const c = [...preguntas]
    ;[c[i], c[i + d]] = [c[i + d], c[i]]
    setPreguntas(c)
  }

  if (!puedeEditarConfig(yo.rol))
    return <ErrorState title="Solo un administrador puede crear encuestas" />

  return (
    <div>
      <PageHeader
        back={{ to: "/configuracion/encuestas", label: "Encuestas" }}
        title="Nueva encuesta"
        description="Preguntas de una sola respuesta. Una vez guardada no se puede editar."
      />
      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[minmax(0,1fr)_380px]">
        <div className="space-y-4">
          {crear.isError && <InlineAlert>{crear.error.message}</InlineAlert>}
          <Card icon={ClipboardList} tone="indigo" title="La encuesta">
            <Field
              label="Nombre"
              hint="Como la verán en el formulario de campaña y en la tableta."
              error={ver("nombre")}
            >
              {(id) => (
                <TextInput
                  id={id}
                  autoFocus
                  maxLength={80}
                  value={nombre}
                  onChange={(e) => setNombre(e.target.value)}
                />
              )}
            </Field>
          </Card>

          {preguntas.map((q, i) => (
            <section
              key={q.key}
              className="rounded-[20px] border border-zinc-200 bg-white p-5"
              aria-label={`Pregunta ${i + 1}`}
            >
              <div className="mb-3 flex items-center gap-2">
                <p className="flex-1 text-[15px] font-semibold text-zinc-900">
                  Pregunta {i + 1}
                </p>
                <IconoBoton
                  label="Subir"
                  icon={ArrowUp}
                  disabled={i === 0}
                  onClick={() => mover(i, -1)}
                />
                <IconoBoton
                  label="Bajar"
                  icon={ArrowDown}
                  disabled={i === preguntas.length - 1}
                  onClick={() => mover(i, 1)}
                />
                <IconoBoton
                  label="Quitar pregunta"
                  icon={Trash2}
                  disabled={preguntas.length === 1}
                  onClick={() =>
                    setPreguntas(preguntas.filter((_, j) => j !== i))
                  }
                />
              </div>
              <div className="space-y-4">
                <Field label="Pregunta" error={ver(`q${i}`)}>
                  {(id) => (
                    <TextInput
                      id={id}
                      value={q.text}
                      placeholder="Por ejemplo, ¿Se hizo alguna vez una mamografía?"
                      onChange={(e) => cambiar(i, { text: e.target.value })}
                    />
                  )}
                </Field>
                <fieldset>
                  <legend
                    className={cn(
                      "mb-1.5 text-[13px] font-medium",
                      ver(`o${i}`) ? "text-red-700" : "text-zinc-700",
                    )}
                  >
                    Respuestas
                  </legend>
                  <div className="space-y-2">
                    {q.options.map((o, k) => (
                      <div key={k} className="flex gap-2">
                        <TextInput
                          aria-label={`Respuesta ${k + 1} de la pregunta ${i + 1}`}
                          value={o}
                          onChange={(e) =>
                            cambiar(i, {
                              options: q.options.map((x, m) =>
                                m === k ? e.target.value : x,
                              ),
                            })
                          }
                        />
                        <IconoBoton
                          label={`Quitar respuesta ${k + 1}`}
                          icon={X}
                          disabled={q.options.length <= 2}
                          onClick={() =>
                            cambiar(i, {
                              options: q.options.filter((_, m) => m !== k),
                            })
                          }
                        />
                      </div>
                    ))}
                  </div>
                  <Button
                    className="mt-2"
                    icon={Plus}
                    onClick={() => cambiar(i, { options: [...q.options, ""] })}
                  >
                    Agregar respuesta
                  </Button>
                  {ver(`o${i}`) && (
                    <p className="mt-1.5 text-xs text-red-700">
                      {ver(`o${i}`)}
                    </p>
                  )}
                </fieldset>
              </div>
            </section>
          ))}

          <div className="flex flex-wrap items-center gap-3">
            <Button
              icon={Plus}
              onClick={() => setPreguntas([...preguntas, vacia()])}
            >
              Agregar pregunta
            </Button>
            <span className="flex-1" />
            {intento && n > 0 && (
              <span className="text-[13px] text-red-700">
                {plural(n, "dato falta", "datos faltan")} para guardar
              </span>
            )}
            <Button
              variant="dark"
              size="md"
              disabled={crear.isPending}
              onClick={() => {
                setIntento(true)
                if (!n) crear.mutate()
                else
                  requestAnimationFrame(() =>
                    document
                      .querySelector<HTMLElement>(
                        "[aria-invalid=true], .text-red-700 + input, label.text-red-700",
                      )
                      ?.scrollIntoView({ block: "center", behavior: "smooth" }),
                  )
              }}
            >
              {crear.isPending ? "Guardando…" : "Guardar encuesta"}
            </Button>
          </div>
        </div>
        <VistaPrevia
          nombre={nombre}
          preguntas={preguntas.map((q) => ({
            id: String(q.key),
            text: q.text,
            options: q.options,
          }))}
        />
      </div>
      {guard}
    </div>
  )
}

function IconoBoton({
  label,
  icon: Icon,
  disabled,
  onClick,
}: {
  label: string
  icon: typeof X
  disabled?: boolean
  onClick: () => void
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      disabled={disabled}
      onClick={onClick}
      className="flex size-9 shrink-0 items-center justify-center rounded-[10px] text-zinc-500 ring-1 ring-zinc-200 transition-colors hover:bg-zinc-50 disabled:opacity-40"
    >
      <Icon className="size-4" />
    </button>
  )
}
