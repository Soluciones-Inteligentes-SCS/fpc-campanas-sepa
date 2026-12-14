import { useState } from "react"
import { Link, Navigate, useNavigate, useParams } from "react-router-dom"
import { useMutation } from "@tanstack/react-query"
import { toast } from "sonner"
import {
  Building2,
  ChevronRight,
  ClipboardList,
  FlaskConical,
  Info,
  Plus,
  Tags,
  X,
} from "lucide-react"
import type { Bootstrap } from "@/api/types"
import { catalogos } from "@/api/endpoints"
import { AddButton, Button } from "@/components/ds/button"
import { Status } from "@/components/ds/badge"
import { Card } from "@/components/ds/card"
import { Field, TextArea, TextInput } from "@/components/ds/form"
import { InlineAlert } from "@/components/ds/inline-alert"
import { Modal } from "@/components/ds/modal"
import { Switch } from "@/components/ui/switch"
import { ErrorState, PageHeader, PageSkeleton } from "@/components/page"
import { RouteTabs } from "@/components/route-tabs"
import { useDatos, useRefrescar } from "@/hooks/use-datos"
import { useYo } from "@/hooks/use-sesion"
import { puedeEditarConfig } from "@/lib/domain"
import { numero, plural } from "@/lib/format"
import { cn } from "@/lib/utils"

type Catalogo = "tipos" | "financiadores" | "tamizajes" | "encuestas"

/** Una fila de catálogo, igual para los cuatro. */
interface Fila {
  id: string
  nombre: string
  meta: string
  activo: boolean
  color?: string | null
  to?: string
  /** Solo si el servidor permite desactivar este catálogo. */
  alternar?: () => Promise<unknown>
}

const COLORES = [
  "#c2410c",
  "#be123c",
  "#15803d",
  "#1d4ed8",
  "#ca8a04",
  "#7e22ce",
  "#0f766e",
  "#71717a",
]

/** P-19 · Configuración: los catálogos que usa el formulario de campaña y la app. */
export default function ConfiguracionPage() {
  const { catalogo } = useParams()
  const yo = useYo()
  const edita = puedeEditarConfig(yo.rol)
  const { data, isLoading, isError, refetch } = useDatos()
  const [nuevo, setNuevo] = useState(false)
  const navigate = useNavigate()

  if (!catalogo) return <Navigate to="/configuracion/tipos" replace />
  if (isLoading) return <PageSkeleton />
  if (isError || !data) return <ErrorState onRetry={() => void refetch()} />
  const c = catalogo as Catalogo
  const filas = filasDe(c, data)
  const info = INFO[c]

  return (
    <div>
      <PageHeader
        title="Configuración"
        description={
          edita
            ? "Lo que agregues aquí aparece en el formulario de campaña y en la app de campo."
            : "Solo consulta: los cambios los hace un administrador."
        }
      />
      <div className="mb-5">
        <RouteTabs
          value={c}
          label="Catálogos"
          options={[
            {
              id: "tipos",
              label: "Tipos de campaña",
              to: "/configuracion/tipos",
              count: data.store.tiposCampana.length,
            },
            {
              id: "financiadores",
              label: "Financiadores",
              to: "/configuracion/financiadores",
              count: data.store.cecos.length,
            },
            {
              id: "tamizajes",
              label: "Pruebas de tamizaje",
              to: "/configuracion/tamizajes",
              count: data.store.cancerTypes.length,
            },
            {
              id: "encuestas",
              label: "Encuestas",
              to: "/configuracion/encuestas",
              count: data.store.surveys.length,
            },
          ]}
        />
      </div>

      <Card
        icon={info.icon}
        tone={info.tone}
        title={info.titulo}
        description={info.descripcion}
        action={
          edita ? (
            <AddButton
              onClick={() =>
                c === "encuestas"
                  ? navigate("/configuracion/encuestas/nueva")
                  : setNuevo(true)
              }
            >
              {info.nuevo}
            </AddButton>
          ) : undefined
        }
      >
        <Lista filas={filas} edita={edita} />
        {info.nota && (
          <p className="mt-4 flex items-start gap-2 text-xs text-zinc-500">
            <Info className="mt-px size-3.5 shrink-0" />
            {info.nota}
          </p>
        )}
      </Card>

      {nuevo && c === "tipos" && (
        <NuevoTipo
          onClose={() => setNuevo(false)}
          existentes={data.store.tiposCampana.map((t) => t.nombre)}
        />
      )}
      {nuevo && c === "financiadores" && (
        <NuevoFinanciador
          onClose={() => setNuevo(false)}
          existentes={data.store.cecos.map((x) => x.codigo)}
        />
      )}
      {nuevo && c === "tamizajes" && (
        <NuevoTamizaje
          onClose={() => setNuevo(false)}
          existentes={data.store.cancerTypes.map((t) => t.name)}
        />
      )}
    </div>
  )
}

const INFO: Record<
  Catalogo,
  {
    titulo: string
    descripcion: string
    nuevo: string
    icon: typeof Tags
    tone: "teal" | "indigo" | "rose"
    nota?: string
  }
> = {
  tipos: {
    titulo: "Tipos de campaña",
    descripcion:
      "Los que tengan «Caravana» en el nombre se organizan por días, cada uno con su lugar.",
    nuevo: "Nuevo tipo",
    icon: Tags,
    tone: "indigo",
    nota: "Por ahora no se puede renombrar un tipo. Si un nombre está mal, desactívalo y crea uno nuevo.",
  },
  financiadores: {
    titulo: "Financiadores",
    descripcion: "Centros de costo a los que se cargan las campañas.",
    nuevo: "Nuevo financiador",
    icon: Building2,
    tone: "teal",
    nota: "Por ahora los financiadores no se pueden editar ni desactivar desde el portal.",
  },
  tamizajes: {
    titulo: "Pruebas de tamizaje",
    descripcion:
      "Tipos de cáncer y las pruebas de cada uno. Se eligen en «Agregar prueba» del formulario de campaña.",
    nuevo: "Nuevo tipo de cáncer",
    icon: FlaskConical,
    tone: "rose",
    nota: "Por ahora no se pueden agregar pruebas a un tipo ya creado. Desactivar un tipo no cambia las campañas que ya lo usan.",
  },
  encuestas: {
    titulo: "Encuestas de sensibilización",
    descripcion:
      "Preguntas que el promotor hace en la tableta. Cada pregunta tiene una sola respuesta.",
    nuevo: "Nueva encuesta",
    icon: ClipboardList,
    tone: "indigo",
    nota: "Una encuesta guardada no se puede editar: así las respuestas ya registradas siguen teniendo sentido.",
  },
}

function filasDe(c: Catalogo, d: Bootstrap): Fila[] {
  const usos = (n: number) =>
    n ? plural(n, "campaña", "campañas") : "Sin campañas"
  switch (c) {
    case "tipos":
      return d.store.tiposCampana.map((t) => ({
        id: String(t.id),
        nombre: t.nombre,
        meta: `${t.esCaravana ? "Por días" : "En un lugar"} · ${usos(d.store.campanas.filter((x) => x.tipo === t.nombre).length)}`,
        activo: t.activo,
        alternar: () => catalogos.activarTipo(t.id, !t.activo),
      }))
    case "financiadores":
      return d.store.cecos.map((x) => ({
        id: x.codigo,
        nombre: x.proyecto,
        meta: [
          `Código ${x.codigo}`,
          x.descripcion,
          usos(
            d.store.campanas.filter((cp) => cp.cecoCodigo === x.codigo).length,
          ),
        ]
          .filter(Boolean)
          .join(" · "),
        activo: x.activo,
      }))
    case "tamizajes":
      return d.store.cancerTypes.map((t) => ({
        id: t.id,
        nombre: t.name,
        color: t.color,
        meta: `${t.exams.map((e) => e.name).join(", ") || "Sin pruebas"} · ${numero(t.abordadosHistoricos)} abordados`,
        activo: t.activo,
        alternar: () => catalogos.activarCancer(t.id, !t.activo),
      }))
    case "encuestas":
      return d.store.surveys.map((s) => ({
        id: s.id,
        nombre: s.name,
        meta: `${plural(s.questions.length, "pregunta", "preguntas")} · ${usos(d.store.campanas.filter((cp) => cp.surveyIds.includes(s.id)).length)}`,
        activo: s.activo,
        to: `/configuracion/encuestas/${encodeURIComponent(s.id)}`,
      }))
  }
}

function Lista({ filas, edita }: { filas: Fila[]; edita: boolean }) {
  const refrescar = useRefrescar()
  const alternar = useMutation({
    mutationFn: (f: Fila) => f.alternar!(),
    onSuccess: async (_, f) => {
      await refrescar()
      toast.success(
        f.activo
          ? `«${f.nombre}» ya no aparece en el formulario`
          : `«${f.nombre}» vuelve a aparecer en el formulario`,
      )
    },
    onError: (e) =>
      toast.error("No se pudo cambiar", { description: e.message }),
  })
  if (!filas.length)
    return (
      <p className="text-[13px] text-zinc-500">
        Todavía no hay nada en este catálogo.
      </p>
    )
  return (
    <ul className="divide-y divide-zinc-100 overflow-hidden rounded-[14px] ring-1 ring-zinc-200/70">
      {filas.map((f) => {
        const cuerpo = (
          <>
            {f.color !== undefined && (
              <span
                className="size-2.5 shrink-0 rounded-full"
                style={{ background: f.color ?? "#a1a1aa" }}
              />
            )}
            <div className="min-w-0 flex-1">
              <p
                className={cn(
                  "text-sm font-medium",
                  f.activo ? "text-zinc-900" : "text-zinc-500",
                )}
              >
                {f.nombre}
              </p>
              <p className="truncate text-[13px] text-zinc-500">{f.meta}</p>
            </div>
          </>
        )
        return (
          <li
            key={f.id}
            className="flex min-h-14 items-center gap-3 bg-white px-4 py-2.5"
          >
            {f.to ? (
              <Link
                to={f.to}
                className="-my-2.5 flex min-w-0 flex-1 items-center gap-3 py-2.5 hover:underline"
              >
                {cuerpo}
                <ChevronRight className="size-4 shrink-0 text-zinc-400" />
              </Link>
            ) : (
              cuerpo
            )}
            {edita && f.alternar ? (
              <label className="flex shrink-0 items-center gap-2 text-[13px] text-zinc-600">
                <span className="hidden w-16 text-right sm:inline">
                  {f.activo ? "Activo" : "Inactivo"}
                </span>
                <Switch
                  checked={f.activo}
                  disabled={
                    alternar.isPending && alternar.variables?.id === f.id
                  }
                  onCheckedChange={() => alternar.mutate(f)}
                  aria-label={`${f.nombre}: ${f.activo ? "desactivar" : "activar"}`}
                />
              </label>
            ) : (
              !f.to && (
                <Status tone={f.activo ? "green" : "gray"}>
                  {f.activo ? "Activo" : "Inactivo"}
                </Status>
              )
            )}
          </li>
        )
      })}
    </ul>
  )
}

/** Editor en modal (P-19): guarda, cierra y refresca la lista. */
function Editor({
  titulo,
  descripcion,
  icon,
  onClose,
  onGuardar,
  pendiente,
  error,
  children,
}: {
  titulo: string
  descripcion: string
  icon: typeof Tags
  onClose: () => void
  onGuardar: () => void
  pendiente: boolean
  error?: string
  children: React.ReactNode
}) {
  return (
    <Modal
      open
      onClose={onClose}
      icon={icon}
      title={titulo}
      description={descripcion}
      footer={
        <>
          <Button onClick={onClose}>Cancelar</Button>
          <Button variant="dark" disabled={pendiente} onClick={onGuardar}>
            {pendiente ? "Guardando…" : "Guardar"}
          </Button>
        </>
      }
    >
      {error && <InlineAlert>{error}</InlineAlert>}
      <div className="space-y-4 rounded-[18px] bg-white p-4 ring-1 ring-zinc-200/70">
        {children}
      </div>
    </Modal>
  )
}

function useCrear<T>(fn: () => Promise<T>, ok: string, onClose: () => void) {
  const refrescar = useRefrescar()
  return useMutation({
    mutationFn: fn,
    onSuccess: async () => {
      await refrescar()
      toast.success(ok)
      onClose()
    },
  })
}

const igual = (a: string, b: string) =>
  a.trim().toLowerCase() === b.trim().toLowerCase()

function NuevoTipo({
  onClose,
  existentes,
}: {
  onClose: () => void
  existentes: string[]
}) {
  const [nombre, setNombre] = useState("")
  const [intento, setIntento] = useState(false)
  const err = !nombre.trim()
    ? "Escribe el nombre del tipo"
    : existentes.some((e) => igual(e, nombre))
      ? "Ya existe un tipo con ese nombre"
      : undefined
  const crear = useCrear(
    () => catalogos.crearTipo(nombre.trim()),
    "Tipo de campaña creado",
    onClose,
  )
  return (
    <Editor
      titulo="Nuevo tipo de campaña"
      descripcion="Aparecerá como opción al crear una campaña."
      icon={Tags}
      onClose={onClose}
      pendiente={crear.isPending}
      error={crear.error?.message}
      onGuardar={() => {
        setIntento(true)
        if (!err) crear.mutate()
      }}
    >
      <Field
        label="Nombre"
        hint={
          /caravana/i.test(nombre)
            ? "Se organizará por días, cada uno con su lugar."
            : "Si incluye «Caravana», la campaña se organiza por días."
        }
        error={intento ? err : undefined}
      >
        {(id) => (
          <TextInput
            id={id}
            autoFocus
            maxLength={60}
            value={nombre}
            onChange={(e) => setNombre(e.target.value)}
          />
        )}
      </Field>
    </Editor>
  )
}

function NuevoFinanciador({
  onClose,
  existentes,
}: {
  onClose: () => void
  existentes: string[]
}) {
  const [f, setF] = useState({ codigo: "", proyecto: "", descripcion: "" })
  const [intento, setIntento] = useState(false)
  const err = {
    codigo: !f.codigo.trim()
      ? "Escribe el código del centro de costo"
      : existentes.some((e) => igual(e, f.codigo))
        ? "Ese código ya existe"
        : undefined,
    proyecto: !f.proyecto.trim()
      ? "Escribe el nombre del financiador o proyecto"
      : undefined,
  }
  const crear = useCrear(
    () =>
      catalogos.crearCeco({
        codigo: f.codigo.trim(),
        proyecto: f.proyecto.trim(),
        descripcion: f.descripcion.trim(),
      }),
    "Financiador creado",
    onClose,
  )
  return (
    <Editor
      titulo="Nuevo financiador"
      descripcion="Revisa el código con contabilidad: después no se puede cambiar."
      icon={Building2}
      onClose={onClose}
      pendiente={crear.isPending}
      error={crear.error?.message}
      onGuardar={() => {
        setIntento(true)
        if (!err.codigo && !err.proyecto) crear.mutate()
      }}
    >
      <div className="grid gap-4 sm:grid-cols-[160px_1fr]">
        <Field label="Código" error={intento ? err.codigo : undefined}>
          {(id) => (
            <TextInput
              id={id}
              autoFocus
              value={f.codigo}
              onChange={(e) =>
                setF({ ...f, codigo: e.target.value.toUpperCase() })
              }
              className="tabular-nums"
            />
          )}
        </Field>
        <Field
          label="Financiador o proyecto"
          error={intento ? err.proyecto : undefined}
        >
          {(id) => (
            <TextInput
              id={id}
              value={f.proyecto}
              onChange={(e) => setF({ ...f, proyecto: e.target.value })}
            />
          )}
        </Field>
      </div>
      <Field label="Descripción (opcional)">
        {(id) => (
          <TextArea
            id={id}
            rows={2}
            value={f.descripcion}
            onChange={(e) => setF({ ...f, descripcion: e.target.value })}
          />
        )}
      </Field>
    </Editor>
  )
}

function NuevoTamizaje({
  onClose,
  existentes,
}: {
  onClose: () => void
  existentes: string[]
}) {
  const [nombre, setNombre] = useState("")
  const [color, setColor] = useState(COLORES[0])
  const [pruebas, setPruebas] = useState<string[]>([""])
  const [intento, setIntento] = useState(false)
  const limpias = pruebas.map((p) => p.trim()).filter(Boolean)
  const err = {
    nombre: !nombre.trim()
      ? "Escribe el tipo de cáncer"
      : existentes.some((e) => igual(e, nombre))
        ? "Ya existe ese tipo de cáncer"
        : undefined,
    pruebas: !limpias.length
      ? "Agrega al menos una prueba"
      : new Set(limpias.map((p) => p.toLowerCase())).size < limpias.length
        ? "Hay pruebas repetidas"
        : undefined,
  }
  const crear = useCrear(
    () =>
      catalogos.crearCancer({
        nombre: nombre.trim(),
        subdetalles: limpias,
        color,
      }),
    "Tipo de cáncer creado",
    onClose,
  )
  return (
    <Editor
      titulo="Nuevo tipo de cáncer"
      descripcion="Con sus pruebas de tamizaje. Aparecerá en «Agregar prueba»."
      icon={FlaskConical}
      onClose={onClose}
      pendiente={crear.isPending}
      error={crear.error?.message}
      onGuardar={() => {
        setIntento(true)
        if (!err.nombre && !err.pruebas) crear.mutate()
      }}
    >
      <Field label="Tipo de cáncer" error={intento ? err.nombre : undefined}>
        {(id) => (
          <TextInput
            id={id}
            autoFocus
            value={nombre}
            onChange={(e) => setNombre(e.target.value)}
          />
        )}
      </Field>
      <fieldset>
        <legend className="mb-1.5 text-[13px] font-medium text-zinc-700">
          Color en gráficos y listas
        </legend>
        <div className="flex flex-wrap gap-2">
          {COLORES.map((c) => (
            <button
              key={c}
              type="button"
              aria-label={`Color ${c}`}
              aria-pressed={color === c}
              onClick={() => setColor(c)}
              className={cn(
                "size-8 rounded-full ring-offset-2 transition-shadow",
                color === c ? "ring-2 ring-zinc-900" : "ring-1 ring-zinc-200",
              )}
              style={{ background: c }}
            />
          ))}
        </div>
      </fieldset>
      <fieldset>
        <legend
          className={cn(
            "mb-1.5 text-[13px] font-medium",
            intento && err.pruebas ? "text-red-700" : "text-zinc-700",
          )}
        >
          Pruebas
        </legend>
        <div className="space-y-2">
          {pruebas.map((p, i) => (
            <div key={i} className="flex gap-2">
              <TextInput
                aria-label={`Prueba ${i + 1}`}
                value={p}
                placeholder="Por ejemplo, Mamografía"
                onChange={(e) =>
                  setPruebas(
                    pruebas.map((x, j) => (j === i ? e.target.value : x)),
                  )
                }
              />
              <button
                type="button"
                aria-label={`Quitar prueba ${i + 1}`}
                disabled={pruebas.length === 1}
                onClick={() => setPruebas(pruebas.filter((_, j) => j !== i))}
                className="flex size-9 shrink-0 items-center justify-center rounded-[10px] text-zinc-500 ring-1 ring-zinc-200 hover:bg-zinc-50 disabled:opacity-40"
              >
                <X className="size-4" />
              </button>
            </div>
          ))}
        </div>
        <Button
          className="mt-2"
          icon={Plus}
          onClick={() => setPruebas([...pruebas, ""])}
        >
          Agregar prueba
        </Button>
        {intento && err.pruebas && (
          <p className="mt-1.5 text-xs text-red-700">{err.pruebas}</p>
        )}
      </fieldset>
    </Editor>
  )
}
