import { useMemo, useState } from "react"
import { Navigate, useParams } from "react-router-dom"
import { Printer, Shuffle } from "lucide-react"
import type { Campana, EncuestaGrupal, PreguntaEncuesta } from "@/api/types"
import { Button } from "@/components/ds/button"
import { Card } from "@/components/ds/card"
import { ChoiceGroup, Field } from "@/components/ds/form"
import { ErrorState, PageHeader, PageSkeleton } from "@/components/page"
import { useDatos } from "@/hooks/use-datos"
import { MAX_GRUPAL, PREGUNTAS_GRUPAL, azar, sortear } from "@/lib/encuestas"
import { plural } from "@/lib/format"

type Momento = "pre" | "post"
type Ficha = {
  numero: number
  codigo: string
  pre: PreguntaEncuesta[]
  post: PreguntaEncuesta[]
}

const CODIGO = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"

/**
 * Fichas impresas del test grupal: cada una con su pre y su post. El sorteo se
 * puede repetir; con «distinto en cada ficha», cada copia lleva otras preguntas.
 */
export default function FichasGrupalesPage() {
  const { id = "" } = useParams()
  const { data, isLoading, isError, refetch } = useDatos()
  if (isLoading) return <PageSkeleton rows={6} />
  if (isError || !data) return <ErrorState onRetry={() => void refetch()} />
  const c = data.store.campanas.find((x) => x.id === id)
  if (!c) return <ErrorState title="No encontramos esta campaña" />
  if (!c.encuestaGrupal?.preguntas.length)
    return <Navigate to={`/campanas/${c.id}/encuestas`} replace />
  return <Fichas c={c} t={c.encuestaGrupal} />
}

function Fichas({ c, t }: { c: Campana; t: EncuestaGrupal }) {
  const [cantidad, setCantidad] = useState(1)
  const [porFicha, setPorFicha] = useState(false)
  const [incluir, setIncluir] = useState<"ambos" | Momento>("ambos")
  const [clave, setClave] = useState(true)
  const [semilla, setSemilla] = useState(() =>
    Math.floor(Math.random() * 2 ** 31),
  )
  const k = Math.min(PREGUNTAS_GRUPAL, t.preguntas.length)
  const sorteable = t.preguntas.length > PREGUNTAS_GRUPAL

  const fichas = useMemo<Ficha[]>(() => {
    const rnd = azar(semilla)
    const sortearUna = (): Pick<Ficha, "pre" | "post"> => {
      const pre = sortear(t.preguntas, k, rnd)
      return { pre, post: t.mismoSorteo ? pre : sortear(t.preguntas, k, rnd) }
    }
    const comun = sortearUna()
    return Array.from({ length: cantidad }, (_, i) => ({
      numero: i + 1,
      codigo: Array.from(
        { length: 4 },
        () => CODIGO[Math.floor(rnd() * CODIGO.length)],
      ).join(""),
      ...(porFicha ? sortearUna() : comun),
    }))
  }, [semilla, cantidad, porFicha, t, k])

  const momentos: Momento[] = incluir === "ambos" ? ["pre", "post"] : [incluir]
  const hojas = fichas.length * momentos.length + (clave ? 1 : 0)
  const hayCorrectas = t.preguntas.some((q) => q.tipo === "CORRECTA")

  return (
    <div>
      <div className="print:hidden">
        <PageHeader
          back={{ to: `/campanas/${c.id}/encuestas`, label: c.nombre }}
          title="Imprimir fichas del test grupal"
          description={`${t.nombre} · ${k} preguntas por ficha${sorteable ? `, sorteadas de un banco de ${t.preguntas.length}` : ""}, sobre ${MAX_GRUPAL} puntos.`}
          actions={
            <Button
              variant="dark"
              size="md"
              icon={Printer}
              onClick={() => window.print()}
            >
              Imprimir {plural(hojas, "hoja", "hojas")}
            </Button>
          }
        />
        <Card className="mb-6">
          <div className="grid gap-5 md:grid-cols-[auto_1fr_1fr]">
            <Field label="Fichas">
              {(fid) => (
                <input
                  id={fid}
                  type="number"
                  inputMode="numeric"
                  min={1}
                  max={200}
                  value={cantidad}
                  onChange={(e) =>
                    setCantidad(
                      Math.min(200, Math.max(1, Number(e.target.value) || 1)),
                    )
                  }
                  className="h-9 w-24 rounded-[10px] bg-white px-3 text-sm tabular-nums ring-1 ring-zinc-200 outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20"
                />
              )}
            </Field>
            <div className="space-y-1.5">
              <p className="text-[13px] font-medium text-zinc-700">Imprimir</p>
              <ChoiceGroup
                label="Qué imprimir"
                value={incluir}
                onChange={setIncluir}
                options={[
                  { value: "ambos", label: "Pre y post" },
                  { value: "pre", label: "Solo pre" },
                  { value: "post", label: "Solo post" },
                ]}
              />
            </div>
            <div className="space-y-1.5">
              <p className="text-[13px] font-medium text-zinc-700">Sorteo</p>
              {sorteable ? (
                <div className="flex flex-wrap items-center gap-2">
                  <ChoiceGroup
                    label="Sorteo de preguntas"
                    value={porFicha ? "ficha" : "todas"}
                    onChange={(v) => setPorFicha(v === "ficha")}
                    options={[
                      { value: "todas", label: "Igual en todas" },
                      { value: "ficha", label: "Distinto en cada ficha" },
                    ]}
                  />
                  <Button
                    icon={Shuffle}
                    size="md"
                    onClick={() =>
                      setSemilla(Math.floor(Math.random() * 2 ** 31))
                    }
                  >
                    Volver a sortear
                  </Button>
                </div>
              ) : (
                <p className="pt-2 text-[13px] text-zinc-500">
                  El banco tiene {t.preguntas.length}: todas van en cada ficha.
                </p>
              )}
            </div>
          </div>
          {hayCorrectas && (
            <label className="mt-4 flex items-center gap-2 text-[13px] text-zinc-700">
              <input
                type="checkbox"
                className="size-4 accent-zinc-900"
                checked={clave}
                onChange={(e) => setClave(e.target.checked)}
              />
              Incluir la hoja de respuestas correctas para el equipo
            </label>
          )}
          <p className="mt-3 text-xs text-zinc-500">
            {t.mismoSorteo || !sorteable
              ? "El post lleva las mismas preguntas que el pre de su ficha."
              : "El pre y el post de cada ficha tienen sorteos distintos (se cambia al editar el test)."}{" "}
            Cada ficha lleva un código para cruzarla con la hoja de respuestas.
          </p>
        </Card>
      </div>

      <div className="space-y-6 print:space-y-0">
        {fichas.flatMap((f) =>
          momentos.map((m) => (
            <Hoja key={`${f.numero}-${m}`} c={c} t={t} f={f} m={m} />
          )),
        )}
        {clave && hayCorrectas && <Clave fichas={fichas} momentos={momentos} />}
      </div>
    </div>
  )
}

const hoja =
  "mx-auto max-w-[210mm] bg-white p-10 shadow-sm ring-1 ring-zinc-200 print:max-w-none print:p-0 print:shadow-none print:ring-0 break-after-page last:break-after-auto"

function Hoja({
  c,
  t,
  f,
  m,
}: {
  c: Campana
  t: EncuestaGrupal
  f: Ficha
  m: Momento
}) {
  const preguntas = m === "pre" ? f.pre : f.post
  return (
    <section className={hoja}>
      <header className="flex items-start justify-between gap-6 border-b-2 border-zinc-900 pb-3">
        <div className="min-w-0">
          <p className="text-xs font-medium tracking-wide text-zinc-500 uppercase">
            {c.nombre}
          </p>
          <h2 className="mt-0.5 text-lg font-semibold text-zinc-900">
            {t.nombre}
          </h2>
          <p className="text-sm text-zinc-700">
            {m === "pre"
              ? "Test de entrada (antes de la charla)"
              : "Test de salida (después de la charla)"}
          </p>
        </div>
        <div className="shrink-0 text-right text-xs text-zinc-500 tabular-nums">
          <p>
            Ficha {f.numero} ·{" "}
            <span className="font-semibold text-zinc-900">{f.codigo}</span>
          </p>
          <p className="mt-0.5 font-semibold text-zinc-900 uppercase">{m}</p>
        </div>
      </header>

      <div className="mt-4 grid grid-cols-[1fr_auto] gap-x-6 gap-y-3 text-sm text-zinc-800">
        <Linea label="Nombres y apellidos" />
        <Linea label="DNI" corta />
        <Linea label="Fecha" />
        <div className="flex items-end gap-2">
          <span className="text-zinc-600">Puntaje</span>
          <span className="inline-block w-12 border-b border-zinc-400" />
          <span className="text-zinc-600">/ {MAX_GRUPAL}</span>
        </div>
      </div>
      <p className="mt-4 text-[13px] text-zinc-600">
        Marca con una X tu respuesta. En las preguntas que lo indican, puedes
        marcar varias.
      </p>

      <ol className="mt-4 space-y-4">
        {preguntas.map((q, i) => (
          <li key={q.id} className="break-inside-avoid">
            <p className="text-sm font-medium text-zinc-900">
              {i + 1}. {q.texto}
              {q.tipo === "MULTIPLE" && (
                <span className="font-normal text-zinc-500">
                  {" "}
                  (puedes marcar varias)
                </span>
              )}
            </p>
            <ul className="mt-1.5 grid grid-cols-2 gap-x-6 gap-y-1 pl-4">
              {q.opciones.map((o) => (
                <li
                  key={o.id}
                  className="flex items-start gap-2 text-sm text-zinc-800"
                >
                  <span
                    aria-hidden
                    className="mt-0.5 inline-block size-3.5 shrink-0 border border-zinc-500"
                  />
                  {o.texto}
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ol>
    </section>
  )
}

function Linea({ label, corta }: { label: string; corta?: boolean }) {
  return (
    <div className="flex items-end gap-2">
      <span className="shrink-0 text-zinc-600">{label}</span>
      <span
        className={
          corta
            ? "inline-block w-32 border-b border-zinc-400"
            : "flex-1 border-b border-zinc-400"
        }
      />
    </div>
  )
}

/** Hoja para el equipo: la respuesta correcta de cada pregunta, por ficha. */
function Clave({ fichas, momentos }: { fichas: Ficha[]; momentos: Momento[] }) {
  const correcta = (q: PreguntaEncuesta) =>
    q.tipo === "CORRECTA"
      ? (q.opciones.find((o) => o.correcta)?.texto ?? "—")
      : "—"
  // Con el mismo sorteo en todas, basta una fila.
  const distintas = fichas.filter(
    (f, i) => i === 0 || f.pre !== fichas[0].pre || f.post !== fichas[0].post,
  )
  return (
    <section className={hoja}>
      <header className="border-b-2 border-zinc-900 pb-3">
        <h2 className="text-lg font-semibold text-zinc-900">
          Respuestas correctas
        </h2>
        <p className="text-sm text-zinc-600">
          Para el equipo. «—»: pregunta sin respuesta correcta definida.
        </p>
      </header>
      <div className="mt-4 space-y-5">
        {distintas.map((f) => (
          <div key={f.numero} className="break-inside-avoid">
            <p className="text-sm font-semibold text-zinc-900">
              {distintas.length === 1
                ? "Todas las fichas"
                : `Ficha ${f.numero} · ${f.codigo}`}
            </p>
            <div className="mt-1.5 grid gap-4 sm:grid-cols-2 print:grid-cols-2">
              {momentos.map((m) => (
                <ol key={m} className="space-y-0.5 text-[13px] text-zinc-800">
                  <li className="font-medium text-zinc-500 uppercase">{m}</li>
                  {(m === "pre" ? f.pre : f.post).map((q, i) => (
                    <li key={q.id}>
                      {i + 1}. {correcta(q)}
                    </li>
                  ))}
                </ol>
              ))}
            </div>
          </div>
        ))}
      </div>
    </section>
  )
}
