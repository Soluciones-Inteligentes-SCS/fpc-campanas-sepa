import { useMemo, useRef, useState } from "react"
import { useNavigate, useParams, useSearchParams } from "react-router-dom"
import { useMutation } from "@tanstack/react-query"
import { toast } from "sonner"
import {
  CalendarDays,
  Check,
  ClipboardList,
  Copy,
  FlaskConical,
  MapPin,
  Plus,
  Smartphone,
  Trash2,
} from "lucide-react"
import type {
  AccesoCampana,
  Actividad,
  Bootstrap,
  Campana,
  Ficha,
  Intervencion,
} from "@/api/types"
import { campanas as api } from "@/api/endpoints"
import { Button } from "@/components/ds/button"
import { Card } from "@/components/ds/card"
import { Field, SelectField, TextInput } from "@/components/ds/form"
import { InlineAlert } from "@/components/ds/inline-alert"
import { AgregarPrueba } from "@/components/agregar-prueba"
import { EquipoCampo } from "@/components/equipo-campo"
import {
  EstablecimientoPicker,
  type Lugar,
} from "@/components/establecimiento-picker"
import {
  AvisoComputadora,
  ErrorState,
  PageHeader,
  PageSkeleton,
} from "@/components/page"
import { useDatos, useRefrescar } from "@/hooks/use-datos"
import { useCambiosSinGuardar } from "@/hooks/use-guard"
import { FICHA, errorAcceso } from "@/lib/domain"
import { aFecha, diasEntre, fechaCorta, iso, plural } from "@/lib/format"
import { cn } from "@/lib/utils"

type Dia = {
  key: string
  id?: string
  fecha: string
  nombre: string
  lugar: Lugar | null
  excl: string[]
}
type Form = {
  tipo: string
  nombre: string
  ceco: string
  pruebas: Record<string, string[]>
  encuestas: string[]
  lugar: Lugar | null
  inicio: string
  fin: string
  dias: Dia[]
  equipo: AccesoCampana[]
}

const vacio: Form = {
  tipo: "",
  nombre: "",
  ceco: "",
  pruebas: {},
  encuestas: [],
  lugar: null,
  inicio: "",
  fin: "",
  dias: [],
  equipo: [],
}
let claves = 0
const nuevoDia = (fecha = "", lugar: Lugar | null = null): Dia => ({
  key: `d${++claves}`,
  fecha,
  nombre: "",
  lugar,
  excl: [],
})

const ofrecidos = (f: Form) => [
  ...Object.values(f.pruebas)
    .flat()
    .map((e) => `p:${e}`),
  ...f.encuestas.map((s) => `e:${s}`),
]
const lugarDe = (
  c: Pick<Campana, "region" | "provincia" | "distrito" | "centroSalud">,
): Lugar | null =>
  c.centroSalud
    ? {
        region: c.region,
        provincia: c.provincia,
        distrito: c.distrito,
        centroSalud: c.centroSalud,
      }
    : null

function desdeCampana(c: Campana, copia: boolean): Form {
  const ofrece = [
    ...Object.values(c.screenings)
      .flat()
      .map((e) => `p:${e}`),
    ...c.surveyIds.map((s) => `e:${s}`),
  ]
  return {
    tipo: c.tipo,
    nombre: copia ? `Copia de ${c.nombre}` : c.nombre,
    ceco: c.cecoCodigo,
    pruebas: Object.fromEntries(
      Object.entries(c.screenings).filter(([, v]) => v.length),
    ),
    encuestas: [...c.surveyIds],
    lugar: lugarDe(c),
    // Al copiar, las fechas a elegir no aplican: pasan a las fechas de la campaña.
    equipo: (c.equipo ?? []).map((a) =>
      copia && a.modo === "RANGO"
        ? { usuarioId: a.usuarioId, modo: "CAMPANA" }
        : a,
    ),
    inicio: copia ? "" : c.fechaInicio,
    fin: copia ? "" : c.fechaFin,
    dias: [...c.actividades]
      .sort(
        (a, b) => a.fechaInicio.localeCompare(b.fechaInicio) || a.dia - b.dia,
      )
      .map((a) => {
        const delDia = new Set([
          ...Object.values(a.screenings)
            .flat()
            .map((e) => `p:${e}`),
          ...a.surveyIds.map((s) => `e:${s}`),
        ])
        return {
          key: `d${++claves}`,
          id: copia ? undefined : a.id,
          fecha: copia ? "" : a.fechaInicio,
          nombre: /^Jornada Día \d+$/.test(a.nombre) ? "" : a.nombre,
          lugar: lugarDe(a),
          excl: ofrece.filter((k) => !delDia.has(k)),
        }
      }),
  }
}

type Errores = Record<string, string>

function validar(f: Form, caravana: boolean): Errores {
  const e: Errores = {}
  if (!f.tipo) e.tipo = "Elige el tipo de campaña"
  if (!f.nombre.trim()) e.nombre = "Escribe el nombre de la campaña"
  if (!f.ceco) e.ceco = "Elige el financiador"
  if (!ofrecidos(f).length)
    e.ofrece = "Agrega al menos una prueba o una encuesta"
  if (f.tipo && !caravana) {
    if (!f.lugar) e.lugar = "Elige el establecimiento"
    if (!f.inicio) e.inicio = "Escribe la fecha de inicio"
    if (!f.fin) e.fin = "Escribe la fecha de fin"
    else if (f.inicio && f.fin < f.inicio)
      e.fin = "El fin no puede ser antes del inicio"
  }
  f.equipo.forEach((a, i) => {
    const m = errorAcceso(a)
    if (m) e[`eq${i}`] = m
  })
  if (f.tipo && caravana) {
    if (!f.dias.length) e.dias = "Agrega al menos un día"
    const total = ofrecidos(f).length
    f.dias.forEach((d, i) => {
      if (!d.fecha) e[`d${i}.fecha`] = "Escribe la fecha"
      else if (f.dias.some((o, j) => j < i && o.fecha === d.fecha))
        e[`d${i}.fecha`] = "Otro día ya tiene esta fecha"
      if (!d.lugar) e[`d${i}.lugar`] = "Elige el establecimiento"
      if (total && d.excl.length >= total)
        e[`d${i}.ofrece`] = "Este día no ofrece nada"
    })
  }
  return e
}

/** Errores que solo se marcan al publicar (vacíos) frente a los de formato, que se marcan al salir del campo. */
const esDeFormato = (k: string, msg: string) =>
  k === "fin"
    ? msg.startsWith("El fin")
    : k.endsWith(".fecha") && msg.startsWith("Otro")

function inferirFicha(pruebas: Record<string, string[]>): Ficha {
  if (!Object.values(pruebas).some((v) => v.length)) return "AWARENESS"
  return pruebas.INFANTIL?.length ? "CHILD" : "ADULT"
}

/** P-08 · Crear o editar campaña. */
export default function CampanaFormPage() {
  const { id } = useParams()
  const [params] = useSearchParams()
  const { data, isLoading, isError, refetch } = useDatos()
  if (isLoading) return <PageSkeleton rows={10} />
  if (isError || !data) return <ErrorState onRetry={() => void refetch()} />
  const original = id ? data.store.campanas.find((c) => c.id === id) : undefined
  if (id && !original) return <ErrorState title="No encontramos esta campaña" />
  const copiar = params.get("copiar")
  const fuente =
    original ??
    (copiar ? data.store.campanas.find((c) => c.id === copiar) : undefined)
  return (
    <Formulario
      key={id ?? copiar ?? "nueva"}
      d={data}
      original={original}
      inicial={fuente ? desdeCampana(fuente, !original) : vacio}
    />
  )
}

function Formulario({
  d,
  original,
  inicial,
}: {
  d: Bootstrap
  original?: Campana
  inicial: Form
}) {
  const navigate = useNavigate()
  const refrescar = useRefrescar()
  const [f, setF] = useState<Form>(inicial)
  const [dirty, setDirty] = useState(false)
  const [intento, setIntento] = useState(false)
  const [tocados, setTocados] = useState<Set<string>>(new Set())
  const guard = useCambiosSinGuardar(dirty)
  const resumenRef = useRef<HTMLDivElement>(null)

  const tipos = d.store.tiposCampana.filter(
    (t) => t.activo || t.nombre === f.tipo,
  )
  const tipo = d.store.tiposCampana.find((t) => t.nombre === f.tipo)
  const caravana = !!tipo?.esCaravana
  const cancer = d.store.cancerTypes.filter((t) => t.activo)
  const examen = useMemo(
    () =>
      new Map(
        d.store.cancerTypes.flatMap((t) =>
          t.exams.map(
            (e) =>
              [e.id, { name: e.name, cancer: t.name, cancerId: t.id }] as const,
          ),
        ),
      ),
    [d],
  )
  const encuestas = d.store.surveys.filter(
    (s) => s.activo || f.encuestas.includes(s.id),
  )
  const errores = validar(f, caravana)
  const ver = (k: string): string | undefined =>
    errores[k] && (intento || (tocados.has(k) && esDeFormato(k, errores[k])))
      ? errores[k]
      : undefined
  const tocar = (k: string) => setTocados((s) => new Set(s).add(k))

  function cambiar(p: Partial<Form>) {
    setF((x) => ({ ...x, ...p }))
    setDirty(true)
  }

  const guardar = useMutation({
    mutationFn: (publicar: boolean) => {
      const intervenciones: Intervencion[] = [
        ...(Object.values(f.pruebas).some((v) => v.length)
          ? ["SCREENING" as const]
          : []),
        ...(f.encuestas.length ? ["AWARENESS" as const] : []),
      ]
      const tamizaje = intervenciones.includes("SCREENING")
      const dias = [...f.dias].sort((a, b) => a.fecha.localeCompare(b.fecha))
      const actividades: Actividad[] = caravana
        ? dias.map((dd, i) => {
            const pr = Object.fromEntries(
              Object.entries(f.pruebas)
                .map(([k, v]) => [
                  k,
                  v.filter((e) => !dd.excl.includes(`p:${e}`)),
                ])
                .filter(([, v]) => v.length),
            )
            const en = f.encuestas.filter((s) => !dd.excl.includes(`e:${s}`))
            return {
              id: dd.id ?? `ACT-${Date.now().toString(36)}-${i + 1}`,
              dia: i + 1,
              nombre: dd.nombre.trim() || `Jornada Día ${i + 1}`,
              intervenciones: [
                ...(Object.keys(pr).length ? ["SCREENING" as const] : []),
                ...(en.length ? ["AWARENESS" as const] : []),
              ],
              screenings: pr,
              surveyIds: en,
              region: dd.lugar?.region ?? "",
              provincia: dd.lugar?.provincia ?? "",
              distrito: dd.lugar?.distrito ?? "",
              centroPoblado: null,
              centroSalud: dd.lugar?.centroSalud ?? null,
              fechaInicio: dd.fecha,
              fechaFin: dd.fecha,
              registroBeneficiarios: true,
              consentimiento: Object.keys(pr).length > 0,
              resultados: Object.keys(pr).length > 0,
            }
          })
        : []
      const lugar = caravana ? (dias[0]?.lugar ?? null) : f.lugar
      const cuerpo: Partial<Campana> = {
        nombre: f.nombre.trim(),
        tipo: f.tipo,
        cecoCodigo: f.ceco || d.store.cecos[0]?.codigo,
        visibleApp: publicar,
        estado: "Activa",
        intervenciones,
        screenings: f.pruebas,
        surveyIds: f.encuestas,
        ...(lugar
          ? {
              region: lugar.region,
              provincia: lugar.provincia,
              distrito: lugar.distrito,
              centroSalud: lugar.centroSalud,
            }
          : {}),
        fechaInicio: caravana ? (dias[0]?.fecha ?? "") : f.inicio,
        fechaFin: caravana ? (dias.at(-1)?.fecha ?? "") : f.fin,
        actividades,
        equipo: f.equipo,
        registroBeneficiarios: true,
        consentimiento: tamizaje,
        resultados: tamizaje,
      }
      // En un borrador sin fechas no se mandan vacías: el backend pondría las suyas por defecto.
      if (!cuerpo.fechaInicio) delete cuerpo.fechaInicio
      if (!cuerpo.fechaFin) delete cuerpo.fechaFin
      return original ? api.actualizar(original.id, cuerpo) : api.crear(cuerpo)
    },
    onSuccess: async (c, publicar) => {
      setDirty(false)
      await refrescar()
      toast.success(
        publicar ? "Campaña publicada en la app" : "Guardada sin publicar",
        {
          description: publicar
            ? "Llega a las tabletas en la próxima sincronización."
            : "Publícala cuando esté lista.",
        },
      )
      // Esperar a que el guardia vea dirty = false antes de navegar.
      setTimeout(() => navigate(`/campanas/${c.id}`), 0)
    },
    onError: (e) =>
      toast.error("No se pudo guardar", { description: e.message }),
  })

  function publicar() {
    setIntento(true)
    const primero = Object.keys(errores)[0]
    if (primero) {
      const el = document.querySelector<HTMLElement>(
        `[data-campo="${primero}"]`,
      )
      el?.scrollIntoView({ block: "center", behavior: "smooth" })
      setTimeout(
        () =>
          (
            el?.querySelector<HTMLElement>("input, button, [role=combobox]") ??
            el
          )?.focus({ preventScroll: true }),
        300,
      )
      return
    }
    guardar.mutate(true)
  }

  function guardarBorrador() {
    if (!f.tipo || !f.nombre.trim()) {
      setIntento(true)
      document
        .querySelector<HTMLElement>(
          `[data-campo="${!f.tipo ? "tipo" : "nombre"}"]`,
        )
        ?.scrollIntoView({ block: "center", behavior: "smooth" })
      toast.error("Para guardar un borrador basta con el tipo y el nombre")
      return
    }
    guardar.mutate(false)
  }

  const todos = ofrecidos(f)
  const ficha = inferirFicha(f.pruebas)
  const pruebasElegidas = Object.entries(f.pruebas).flatMap(([c, ex]) =>
    ex.map((e) => ({ c, e })),
  )

  // Estado por sección para el resumen lateral.
  const secciones = [
    { id: "campana", titulo: "La campaña", claves: ["tipo", "nombre", "ceco"] },
    { id: "ofrece", titulo: "Qué se ofrece", claves: ["ofrece"] },
    {
      id: "lugar",
      titulo: caravana ? "Días" : "Dónde y cuándo",
      claves: Object.keys(errores).filter(
        (k) =>
          ["lugar", "inicio", "fin", "dias"].includes(k) || k.startsWith("d"),
      ),
    },
    {
      id: "equipo",
      titulo: "Equipo de campo",
      claves: Object.keys(errores).filter((k) => k.startsWith("eq")),
    },
  ].map((s) => {
    const faltan =
      s.id === "lugar" && !f.tipo ? null : s.claves.filter((k) => errores[k])
    const vacia =
      s.id === "campana"
        ? !f.tipo && !f.nombre && !f.ceco
        : s.id === "ofrece"
          ? todos.length === 0
          : s.id === "equipo"
            ? f.equipo.length === 0
            : caravana
              ? f.dias.every((x) => !x.fecha && !x.lugar)
              : !f.lugar && !f.inicio && !f.fin
    return { ...s, faltan, vacia }
  })
  const totalFaltan = Object.keys(errores).length

  return (
    <div>
      {guard}
      <PageHeader
        back={
          original
            ? { to: `/campanas/${original.id}`, label: original.nombre }
            : { to: "/campanas", label: "Campañas" }
        }
        title={original ? "Editar campaña" : "Nueva campaña"}
        description={
          original
            ? "Los cambios llegan a las tabletas en la próxima sincronización."
            : "Lo que pongas aquí es lo que verá el promotor en la app."
        }
      />
      <AvisoComputadora />

      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,680px)_300px] lg:justify-center">
        <form
          className="min-w-0 space-y-4"
          noValidate
          onSubmit={(e) => e.preventDefault()}
        >
          {/* 1. La campaña */}
          <Card title="La campaña" icon={ClipboardList} tone="indigo">
            <div className="space-y-5">
              <fieldset data-campo="tipo">
                <legend
                  className={cn(
                    "mb-1.5 text-[13px] font-medium",
                    ver("tipo") ? "text-red-700" : "text-zinc-700",
                  )}
                >
                  Tipo de campaña
                </legend>
                <p className="mb-2 text-xs text-zinc-500">
                  Es lo único que cambia la estructura del formulario.
                </p>
                <div className="grid gap-2 sm:grid-cols-2" role="radiogroup">
                  {tipos.map((t) => {
                    const activo = f.tipo === t.nombre
                    return (
                      <label
                        key={t.id}
                        className={cn(
                          "relative flex cursor-pointer items-start gap-3 rounded-[14px] bg-white p-3 ring-1 transition-[box-shadow,background-color] duration-200",
                          activo
                            ? "bg-zinc-50 ring-2 ring-zinc-900"
                            : "ring-zinc-200 hover:bg-zinc-50",
                        )}
                      >
                        <input
                          type="radio"
                          name="tipo"
                          className="peer sr-only"
                          checked={activo}
                          onChange={() =>
                            // Al pasar a una caravana sin días, el primer día arranca con lo que ya se había puesto.
                            cambiar(
                              t.esCaravana && f.dias.length === 0
                                ? {
                                    tipo: t.nombre,
                                    dias: [nuevoDia(f.inicio, f.lugar)],
                                  }
                                : { tipo: t.nombre },
                            )
                          }
                        />
                        <span
                          className={cn(
                            "mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-full ring-1 transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-zinc-900/40",
                            activo
                              ? "bg-zinc-900 ring-zinc-900"
                              : "bg-white ring-zinc-300",
                          )}
                        >
                          {activo && (
                            <span className="size-1.5 rounded-full bg-white" />
                          )}
                        </span>
                        <span className="min-w-0">
                          <span className="block text-sm font-medium text-zinc-900">
                            {t.nombre}
                          </span>
                          <span className="block text-[13px] text-zinc-500">
                            {t.esCaravana
                              ? "Por días: cada día con su lugar"
                              : "En un lugar, con inicio y fin"}
                          </span>
                        </span>
                      </label>
                    )
                  })}
                </div>
                <p className="mt-1.5 min-h-4 text-xs text-red-700">
                  {ver("tipo")}
                </p>
              </fieldset>
              <div data-campo="nombre">
                <Field
                  label="Nombre"
                  hint="Como lo verán los promotores en la tableta, por ejemplo «Caravana Huanta 2027»."
                  error={ver("nombre")}
                >
                  {(fid) => (
                    <TextInput
                      id={fid}
                      value={f.nombre}
                      onChange={(e) => cambiar({ nombre: e.target.value })}
                      maxLength={80}
                    />
                  )}
                </Field>
              </div>
              <div data-campo="ceco" className="sm:max-w-sm">
                <Field label="Financiador" error={ver("ceco")}>
                  {(fid) => (
                    <SelectField
                      id={fid}
                      value={f.ceco || null}
                      placeholder="Elige un financiador"
                      onChange={(v) => cambiar({ ceco: v })}
                      options={d.store.cecos
                        .filter((c) => c.activo || c.codigo === f.ceco)
                        .map((c) => ({
                          value: c.codigo,
                          label: c.proyecto,
                          sublabel: `${c.codigo} · ${c.descripcion}`,
                        }))}
                    />
                  )}
                </Field>
              </div>
            </div>
          </Card>

          {/* 2. Qué se ofrece */}
          <Card
            title="Qué se ofrece"
            icon={FlaskConical}
            tone="teal"
            description="Agrega pruebas de tamizaje, encuestas o ambas. La intervención y el tipo de ficha salen de lo que agregues."
          >
            <div className="space-y-5" data-campo="ofrece">
              <div>
                <h4 className="mb-2 text-[13px] font-medium text-zinc-700">
                  Pruebas de tamizaje
                </h4>
                {pruebasElegidas.length > 0 && (
                  <ul className="mb-2 divide-y divide-zinc-100 overflow-hidden rounded-[14px] ring-1 ring-zinc-200">
                    {pruebasElegidas.map(({ c, e }) => (
                      <li
                        key={e}
                        className="flex items-center gap-3 bg-white px-3 py-2.5"
                      >
                        <span
                          className="size-2 shrink-0 rounded-full"
                          style={{
                            background:
                              d.store.cancerTypes.find((t) => t.id === c)
                                ?.color ?? "#a1a1aa",
                          }}
                          aria-hidden
                        />
                        <span className="min-w-0 flex-1">
                          <span className="block text-sm font-medium text-zinc-900">
                            {examen.get(e)?.name ?? e}
                          </span>
                          <span className="block text-[13px] text-zinc-500">
                            {examen.get(e)?.cancer ?? c}
                          </span>
                        </span>
                        <Button
                          onClick={() => {
                            const resto = (f.pruebas[c] ?? []).filter(
                              (x) => x !== e,
                            )
                            const pruebas = { ...f.pruebas, [c]: resto }
                            if (!resto.length) delete pruebas[c]
                            cambiar({ pruebas })
                          }}
                          aria-label={`Quitar ${examen.get(e)?.name ?? e}`}
                        >
                          Quitar
                        </Button>
                      </li>
                    ))}
                  </ul>
                )}
                <AgregarPrueba
                  tipos={cancer}
                  elegidas={f.pruebas}
                  onAgregar={(c, e, nombre) => {
                    cambiar({
                      pruebas: {
                        ...f.pruebas,
                        [c]: [...(f.pruebas[c] ?? []), e],
                      },
                    })
                    toast(`${nombre} agregada`)
                  }}
                />
              </div>
              <div>
                <h4 className="mb-2 text-[13px] font-medium text-zinc-700">
                  Encuestas de sensibilización
                </h4>
                <ul className="divide-y divide-zinc-100 overflow-hidden rounded-[14px] ring-1 ring-zinc-200">
                  {encuestas.map((s) => {
                    const on = f.encuestas.includes(s.id)
                    return (
                      <li key={s.id}>
                        <label className="flex cursor-pointer items-center gap-3 bg-white px-3 py-2.5 transition-colors hover:bg-zinc-50">
                          <span className="min-w-0 flex-1">
                            <span className="block text-sm font-medium text-zinc-900">
                              {s.name}
                            </span>
                            <span className="block text-[13px] text-zinc-500">
                              {plural(
                                s.questions.length,
                                "pregunta",
                                "preguntas",
                              )}
                            </span>
                          </span>
                          <input
                            type="checkbox"
                            className="size-[18px] shrink-0 accent-zinc-900"
                            checked={on}
                            onChange={() =>
                              cambiar({
                                encuestas: on
                                  ? f.encuestas.filter((x) => x !== s.id)
                                  : [...f.encuestas, s.id],
                              })
                            }
                          />
                        </label>
                      </li>
                    )
                  })}
                </ul>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-zinc-50 px-3 py-2 text-[13px] text-zinc-600 ring-1 ring-zinc-200/60">
                <span>
                  {todos.length ? (
                    <>
                      Intervención:{" "}
                      <span className="font-medium text-zinc-900">
                        {[
                          pruebasElegidas.length && "Tamizaje",
                          f.encuestas.length && "Sensibilización",
                        ]
                          .filter(Boolean)
                          .join(" y ")}
                      </span>{" "}
                      · {FICHA[ficha]}
                    </>
                  ) : (
                    "La intervención aparecerá cuando agregues algo."
                  )}
                </span>
              </div>
              <p className="min-h-4 text-xs text-red-700" aria-live="polite">
                {ver("ofrece")}
              </p>
            </div>
          </Card>

          {/* 3. Dónde y cuándo, o Días */}
          {!f.tipo ? null : !caravana ? (
            <Card title="Dónde y cuándo" icon={MapPin} tone="rose">
              <div className="space-y-5">
                <div data-campo="lugar">
                  <Field
                    label="Establecimiento"
                    hint={
                      f.lugar
                        ? `${f.lugar.distrito}, ${f.lugar.provincia}, ${f.lugar.region}`
                        : "La región y el distrito se completan con el establecimiento."
                    }
                    error={ver("lugar")}
                  >
                    {(fid) => (
                      <EstablecimientoPicker
                        id={fid}
                        value={f.lugar}
                        onChange={(lugar) => cambiar({ lugar })}
                      />
                    )}
                  </Field>
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div data-campo="inicio">
                    <Field label="Inicio" error={ver("inicio")}>
                      {(fid) => (
                        <TextInput
                          id={fid}
                          type="date"
                          value={f.inicio}
                          onChange={(e) => cambiar({ inicio: e.target.value })}
                          onBlur={() => tocar("inicio")}
                        />
                      )}
                    </Field>
                  </div>
                  <div data-campo="fin">
                    <Field label="Fin" error={ver("fin")}>
                      {(fid) => (
                        <TextInput
                          id={fid}
                          type="date"
                          value={f.fin}
                          min={f.inicio || undefined}
                          onChange={(e) => cambiar({ fin: e.target.value })}
                          onBlur={() => tocar("fin")}
                        />
                      )}
                    </Field>
                  </div>
                </div>
              </div>
            </Card>
          ) : (
            <div id="dias" data-campo="dias" className="scroll-mt-20">
              <Card
                title="Días"
                icon={CalendarDays}
                tone="rose"
                description="Cada día con su fecha, su lugar y lo que se ofrece."
              >
                <ol className="space-y-3">
                  {f.dias.map((dd, i) => {
                    const set = (p: Partial<Dia>) =>
                      cambiar({
                        dias: f.dias.map((x) =>
                          x.key === dd.key ? { ...x, ...p } : x,
                        ),
                      })
                    const ofrece = todos.filter((k) => !dd.excl.includes(k))
                    return (
                      <li
                        key={dd.key}
                        className="rounded-[18px] bg-zinc-50 p-4 ring-1 ring-zinc-200/70"
                      >
                        <div className="mb-3 flex items-center justify-between gap-2">
                          <h4 className="text-sm font-semibold text-zinc-900">
                            Día {i + 1}
                            {dd.fecha && (
                              <span className="ml-2 font-normal text-zinc-500">
                                {fechaCorta(dd.fecha)}
                              </span>
                            )}
                          </h4>
                          {f.dias.length > 1 && (
                            <button
                              type="button"
                              onClick={() =>
                                cambiar({
                                  dias: f.dias.filter((x) => x.key !== dd.key),
                                })
                              }
                              className="inline-flex h-8 items-center gap-1 rounded-[10px] px-2 text-[13px] font-medium text-zinc-600 hover:bg-white hover:text-zinc-900"
                            >
                              <Trash2 className="size-3.5" />
                              Quitar día
                            </button>
                          )}
                        </div>
                        <div className="space-y-4">
                          <div className="grid gap-4 sm:grid-cols-[170px_minmax(0,1fr)]">
                            <div data-campo={`d${i}.fecha`}>
                              <Field label="Fecha" error={ver(`d${i}.fecha`)}>
                                {(fid) => (
                                  <TextInput
                                    id={fid}
                                    type="date"
                                    value={dd.fecha}
                                    onChange={(e) =>
                                      set({ fecha: e.target.value })
                                    }
                                    onBlur={() => tocar(`d${i}.fecha`)}
                                  />
                                )}
                              </Field>
                            </div>
                            <Field
                              label="Actividad (opcional)"
                              hint="Por ejemplo «Feria en la plaza»."
                            >
                              {(fid) => (
                                <TextInput
                                  id={fid}
                                  value={dd.nombre}
                                  onChange={(e) =>
                                    set({ nombre: e.target.value })
                                  }
                                />
                              )}
                            </Field>
                          </div>
                          <div data-campo={`d${i}.lugar`}>
                            <Field
                              label="Establecimiento"
                              hint={
                                dd.lugar
                                  ? `${dd.lugar.distrito}, ${dd.lugar.region}`
                                  : undefined
                              }
                              error={ver(`d${i}.lugar`)}
                            >
                              {(fid) => (
                                <EstablecimientoPicker
                                  id={fid}
                                  value={dd.lugar}
                                  onChange={(lugar) => set({ lugar })}
                                />
                              )}
                            </Field>
                          </div>
                          {todos.length > 0 && (
                            <fieldset data-campo={`d${i}.ofrece`}>
                              <legend
                                className={cn(
                                  "mb-2 text-[13px] font-medium",
                                  ver(`d${i}.ofrece`)
                                    ? "text-red-700"
                                    : "text-zinc-700",
                                )}
                              >
                                Qué se ofrece este día{" "}
                                <span className="font-normal text-zinc-500">
                                  · {ofrece.length} de {todos.length}
                                </span>
                              </legend>
                              <div className="flex flex-wrap gap-1.5">
                                {todos.map((k) => {
                                  const on = !dd.excl.includes(k)
                                  const nombre = k.startsWith("p:")
                                    ? (examen.get(k.slice(2))?.name ?? k)
                                    : (d.store.surveys.find(
                                        (s) => s.id === k.slice(2),
                                      )?.name ?? k)
                                  return (
                                    <label
                                      key={k}
                                      className={cn(
                                        "inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full px-3 text-[13px] font-medium ring-1 transition-[background-color,color,transform] active:scale-[0.97] has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-zinc-900/40",
                                        on
                                          ? "bg-zinc-900 text-white ring-zinc-900"
                                          : "bg-white text-zinc-600 ring-zinc-200",
                                      )}
                                    >
                                      <input
                                        type="checkbox"
                                        className="sr-only"
                                        checked={on}
                                        onChange={() =>
                                          set({
                                            excl: on
                                              ? [...dd.excl, k]
                                              : dd.excl.filter((x) => x !== k),
                                          })
                                        }
                                      />
                                      {/* El ✓ reserva su ancho: la pastilla no cambia de tamaño al marcarla. */}
                                      <Check
                                        className={cn(
                                          "size-3.5 transition-opacity",
                                          on ? "opacity-100" : "opacity-0",
                                        )}
                                      />
                                      {nombre}
                                    </label>
                                  )
                                })}
                              </div>
                              <p className="mt-1.5 min-h-4 text-xs text-red-700">
                                {ver(`d${i}.ofrece`)}
                              </p>
                            </fieldset>
                          )}
                        </div>
                      </li>
                    )
                  })}
                </ol>
                <div className="mt-3 flex flex-wrap gap-2">
                  <Button
                    icon={Plus}
                    onClick={() => {
                      const last = f.dias.at(-1)
                      const sig = last?.fecha
                        ? iso(new Date(aFecha(last.fecha)!.getTime() + 864e5))
                        : ""
                      cambiar({ dias: [...f.dias, nuevoDia(sig)] })
                    }}
                  >
                    Agregar día
                  </Button>
                  {f.dias.length > 0 && (
                    <Button
                      icon={Copy}
                      onClick={() => {
                        const last = f.dias.at(-1)!
                        const sig = last.fecha
                          ? iso(new Date(aFecha(last.fecha)!.getTime() + 864e5))
                          : ""
                        cambiar({
                          dias: [
                            ...f.dias,
                            {
                              ...nuevoDia(sig, last.lugar),
                              nombre: last.nombre,
                              excl: [...last.excl],
                            },
                          ],
                        })
                      }}
                    >
                      Copiar día anterior
                    </Button>
                  )}
                  {f.dias.some((x) => x.excl.length) && (
                    <Button
                      onClick={() => {
                        cambiar({
                          dias: f.dias.map((x) => ({ ...x, excl: [] })),
                        })
                        toast("Todos los días ofrecen todo lo de la campaña")
                      }}
                    >
                      Ofrecer todo en todos los días
                    </Button>
                  )}
                </div>
                <p className="mt-1.5 min-h-4 text-xs text-red-700">
                  {ver("dias")}
                </p>
              </Card>
            </div>
          )}

          {/* 4. Equipo de campo */}
          <EquipoCampo
            equipo={f.equipo}
            usuarios={d.store.usuarios}
            fechas={{
              fechaInicio: caravana
                ? ([...f.dias]
                    .map((x) => x.fecha)
                    .filter(Boolean)
                    .sort()[0] ?? "")
                : f.inicio,
              fechaFin: caravana
                ? ([...f.dias]
                    .map((x) => x.fecha)
                    .filter(Boolean)
                    .sort()
                    .at(-1) ?? "")
                : f.fin,
            }}
            onChange={(equipo) => cambiar({ equipo })}
            error={intento}
          />
        </form>

        {/* Resumen fijo al costado: estado de cada sección y las acciones. */}
        <aside
          ref={resumenRef}
          className="space-y-3 lg:sticky lg:top-20"
          aria-label="Resumen"
        >
          <div className="rounded-[20px] border border-zinc-200 bg-white p-5">
            <h3 className="mb-3 text-[15px] font-semibold text-zinc-900">
              Resumen
            </h3>
            <ol className="space-y-1">
              {secciones.map((s) => {
                const estado =
                  s.id === "equipo" && s.vacia
                    ? "Opcional · sin asignar"
                    : s.id === "equipo" && !s.faltan?.length
                      ? plural(f.equipo.length, "persona", "personas")
                      : s.faltan === null
                        ? "Depende del tipo"
                        : s.vacia && !intento
                          ? "Sin empezar"
                          : s.faltan.length
                            ? `Falta ${errores[s.faltan[0]].replace(/^(Escribe|Elige|Agrega) (el |la |al menos )?/i, "").toLowerCase()}`
                            : "Completa"
                const completa =
                  s.faltan !== null && !s.vacia && !s.faltan.length
                const mal = intento && !!s.faltan?.length
                return (
                  <li key={s.id}>
                    <button
                      type="button"
                      onClick={() =>
                        document
                          .querySelector(
                            `[data-campo="${s.faltan?.[0] ?? s.claves[0] ?? s.id}"]`,
                          )
                          ?.scrollIntoView({
                            block: "center",
                            behavior: "smooth",
                          })
                      }
                      className="flex w-full items-center gap-2.5 rounded-[10px] px-2 py-1.5 text-left hover:bg-zinc-50"
                      title={s.faltan?.map((k) => errores[k]).join(" · ")}
                    >
                      <span
                        className={cn(
                          "flex size-5 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold",
                          completa
                            ? "bg-emerald-600 text-white"
                            : mal
                              ? "bg-red-50 text-red-700 ring-1 ring-red-200"
                              : "bg-zinc-100 text-zinc-500",
                        )}
                      >
                        {completa ? (
                          <Check className="size-3" />
                        ) : (
                          secciones.indexOf(s) + 1
                        )}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-sm font-medium text-zinc-900">
                          {s.titulo}
                        </span>
                        <span
                          className={cn(
                            "block truncate text-xs",
                            mal ? "text-red-700" : "text-zinc-500",
                          )}
                        >
                          {estado}
                        </span>
                      </span>
                    </button>
                  </li>
                )
              })}
            </ol>
            <div className="mt-4 space-y-2">
              <Button
                variant="dark"
                size="md"
                icon={Smartphone}
                className="w-full"
                disabled={guardar.isPending}
                onClick={publicar}
              >
                {guardar.isPending && guardar.variables
                  ? "Publicando…"
                  : original?.visibleApp
                    ? "Guardar y mantener publicada"
                    : "Publicar en la app"}
              </Button>
              <Button
                size="md"
                className="w-full"
                disabled={guardar.isPending}
                onClick={guardarBorrador}
              >
                {original?.visibleApp
                  ? "Guardar y quitar de la app"
                  : "Guardar sin publicar"}
              </Button>
            </div>
            <p
              className="mt-3 min-h-4 text-center text-xs text-zinc-500 tabular-nums"
              aria-live="polite"
            >
              {intento && totalFaltan ? (
                <span className="text-red-700">
                  {plural(totalFaltan, "dato falta", "datos faltan")} para
                  publicar
                </span>
              ) : dirty ? (
                "Cambios sin guardar"
              ) : (
                ""
              )}
            </p>
          </div>
          <VistaTableta f={f} d={d} ficha={ficha} examen={examen} />
          {!original && dirty && (
            <button
              type="button"
              onClick={() => {
                setDirty(false)
                setTimeout(() => navigate("/campanas"), 0)
              }}
              className="w-full text-center text-[13px] font-medium text-zinc-500 hover:text-zinc-900"
            >
              Descartar borrador
            </button>
          )}
          {original &&
            diasEntre(aFecha(original.fechaInicio) ?? new Date(), new Date()) >
              0 &&
            original.visibleApp && (
              <InlineAlert tone="warning">
                La campaña ya empezó: los cambios afectan a los registros
                nuevos, no a los que ya llegaron.
              </InlineAlert>
            )}
        </aside>
      </div>
    </div>
  )
}

/** Vista previa de lo que verá el promotor en la tableta. */
function VistaTableta({
  f,
  d,
  ficha,
  examen,
}: {
  f: Form
  d: Bootstrap
  ficha: Ficha
  examen: Map<string, { name: string; cancer: string }>
}) {
  const pruebas = Object.values(f.pruebas).flat()
  return (
    <div className="rounded-[20px] border border-zinc-200 bg-white p-4">
      <p className="mb-2 text-[13px] font-medium text-zinc-500">
        En la tableta
      </p>
      <div className="rounded-[14px] bg-zinc-900 p-2.5">
        <div className="space-y-2 rounded-[10px] bg-white p-3">
          <p className="truncate text-sm font-semibold text-zinc-900">
            {f.nombre || "Nombre de la campaña"}
          </p>
          <p className="text-xs text-zinc-500">{FICHA[ficha]}</p>
          <div className="flex flex-wrap gap-1">
            {pruebas.slice(0, 6).map((e) => (
              <span
                key={e}
                className="rounded-md bg-zinc-100 px-1.5 py-0.5 text-[11px] text-zinc-700"
              >
                {examen.get(e)?.name ?? e}
              </span>
            ))}
            {f.encuestas.map((s) => (
              <span
                key={s}
                className="rounded-md bg-teal-50 px-1.5 py-0.5 text-[11px] text-teal-700"
              >
                {d.store.surveys.find((x) => x.id === s)?.name ?? s}
              </span>
            ))}
            {!pruebas.length && !f.encuestas.length && (
              <span className="text-[11px] text-zinc-400">
                Sin pruebas ni encuestas
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
