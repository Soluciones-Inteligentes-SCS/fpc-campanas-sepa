import { useMemo, useState } from "react"
import { Link, useNavigate, useSearchParams } from "react-router-dom"
import { useMutation } from "@tanstack/react-query"
import { toast } from "sonner"
import { Download, FileSpreadsheet, Upload } from "lucide-react"
import { participantes as api, type FilaImportacion } from "@/api/endpoints"
import { Button } from "@/components/ds/button"
import { Chip } from "@/components/ds/badge"
import { Card } from "@/components/ds/card"
import { Field, FileField, SelectField } from "@/components/ds/form"
import { InlineAlert } from "@/components/ds/inline-alert"
import { SlidingTabs } from "@/components/ds/sliding-tabs"
import {
  AvisoComputadora,
  ErrorState,
  PageHeader,
  PageSkeleton,
} from "@/components/page"
import { useDatos, useRefrescar } from "@/hooks/use-datos"
import { useCambiosSinGuardar } from "@/hooks/use-guard"
import { RESULTADO } from "@/lib/domain"
import { columna, descargar, leerExcel, leerResultado } from "@/lib/excel"
import { plural } from "@/lib/format"
import { cn } from "@/lib/utils"

type Fila = {
  n: number
  dni: string
  nombre: string
  telefono: string
  contactoSecundario: string
  tipoContactoSecundario: string
  telefonoSecundario: string
  resultado: string
  consentimiento: string
  problemas: string[]
}

const A_API = {
  NEGATIVE: "Negativo",
  SUSPECTED: "Sospecha",
  POSITIVE: "Positivo",
} as const

/** P-11 · Importar participantes desde la plantilla, con revisión antes de guardar. */
export default function ImportarParticipantesPage() {
  const [params, setParams] = useSearchParams()
  const navigate = useNavigate()
  const { data, isLoading, isError, refetch } = useDatos()
  const refrescar = useRefrescar()
  const [archivo, setArchivo] = useState<File | null>(null)
  const [filas, setFilas] = useState<Fila[] | null>(null)
  const [leyendo, setLeyendo] = useState(false)
  const [errorArchivo, setErrorArchivo] = useState<string>()
  const [tab, setTab] = useState<"listas" | "problemas" | "existentes">(
    "listas",
  )
  const campanaId = params.get("campana") ?? ""
  const guard = useCambiosSinGuardar(!!filas?.length)

  const existentes = useMemo(
    () =>
      new Set(
        data?.store.records
          .filter((r) => r.campaignId === campanaId && r.dni)
          .map((r) => r.dni) ?? [],
      ),
    [data, campanaId],
  )
  const grupos = useMemo(() => {
    const f = filas ?? []
    return {
      listas: f.filter(
        (x) => !x.problemas.length && (!x.dni || !existentes.has(x.dni)),
      ),
      problemas: f.filter((x) => x.problemas.length),
      existentes: f.filter(
        (x) => !x.problemas.length && !!x.dni && existentes.has(x.dni),
      ),
    }
  }, [filas, existentes])

  const importar = useMutation({
    mutationFn: () =>
      api.importar(
        campanaId,
        grupos.listas.map<FilaImportacion>((f) => {
          const r = leerResultado(f.resultado)
          return {
            documento_identidad: f.dni || undefined,
            nombres: f.nombre,
            telefono: f.telefono || undefined,
            contacto_secundario: f.contactoSecundario || undefined,
            tipo_contacto_secundario: f.tipoContactoSecundario || undefined,
            telefono_secundario: f.telefonoSecundario || undefined,
            resultado: r ? A_API[r] : undefined,
            consentimiento: /^no$/i.test(f.consentimiento)
              ? "No"
              : f.consentimiento
                ? "Sí"
                : undefined,
          }
        }),
      ),
    onSuccess: async (r) => {
      const n = Number(
        (r as { importedCount?: number }).importedCount ?? grupos.listas.length,
      )
      setFilas(null)
      await refrescar()
      toast.success(
        `${plural(n, "participante importado", "participantes importados")}`,
        {
          description:
            "La constancia de consentimiento queda pendiente hasta que se firme.",
        },
      )
      setTimeout(() => navigate(`/campanas/${campanaId}/participantes`))
    },
  })

  if (isLoading) return <PageSkeleton />
  if (isError || !data) return <ErrorState onRetry={() => void refetch()} />
  const campanas = data.store.campanas.filter((c) => c.estado !== "Cerrada")

  async function leer(file: File | null) {
    setArchivo(file)
    setFilas(null)
    setErrorArchivo(undefined)
    if (!file) return
    setLeyendo(true)
    try {
      const crudas = await leerExcel(file)
      if (!crudas.length) throw new Error("vacío")
      const vistos = new Map<string, number>()
      const leidas = crudas.map((c, i): Fila => {
        const dni = columna(c, "documento", "dni").replace(/\D/g, "")
        const nombre = columna(c, "nombre")
        const telefono = columna(c, "telefono", "celular").replace(
          /[^\d+]/g,
          "",
        )
        const contactoSecundario = columna(c, "contacto_secundario", "otro_contacto")
        const tipoContactoSecundario = columna(c, "tipo_contacto", "relacion")
        const telefonoSecundario = columna(c, "telefono_secundario", "celular_secundario").replace(
          /[^\d+]/g,
          "",
        )
        const resultado = columna(c, "resultado")
        const consentimiento = columna(c, "consentimiento")
        const problemas: string[] = []
        if (dni && !/^\d{8,9}$/.test(dni))
          problemas.push("Documento con dígitos de más o de menos")
        if (!nombre) problemas.push("Falta el nombre")
        if (telefono && !/^(\+?51)?9\d{8}$/.test(telefono))
          problemas.push("Celular no válido")
        if (telefonoSecundario && !/^(\+?51)?9\d{8}$/.test(telefonoSecundario))
          problemas.push("Celular secundario no válido")
        if (leerResultado(resultado) === undefined)
          problemas.push(`Resultado «${resultado}» no reconocido`)
        if (dni && vistos.has(dni))
          problemas.push(`Repetido en la fila ${vistos.get(dni)}`)
        else if (dni) vistos.set(dni, i + 2)
        return {
          n: i + 2,
          dni,
          nombre,
          telefono,
          contactoSecundario,
          tipoContactoSecundario,
          telefonoSecundario,
          resultado,
          consentimiento,
          problemas,
        }
      })
      setFilas(leidas)
      setTab(
        leidas.some((f) => f.problemas.length) &&
          !leidas.some((f) => !f.problemas.length)
          ? "problemas"
          : "listas",
      )
    } catch {
      setErrorArchivo(
        "No pudimos leer el archivo. Usa la plantilla en formato .xlsx o .csv.",
      )
    } finally {
      setLeyendo(false)
    }
  }

  const visibles = filas ? grupos[tab] : []

  return (
    <div>
      <PageHeader
        back={{ to: "/participantes", label: "Participantes" }}
        title="Importar participantes"
        description="Para registros hechos en papel o en otro sistema. Revisas todo antes de guardar."
      />
      <AvisoComputadora />
      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[360px_minmax(0,1fr)]">
        <Card title="Archivo" icon={FileSpreadsheet} tone="teal">
          <div className="space-y-4">
            <Field label="Campaña">
              {(id) => (
                <SelectField
                  id={id}
                  value={campanaId || null}
                  placeholder="Elige la campaña"
                  onChange={(v) => setParams({ campana: v }, { replace: true })}
                  options={campanas.map((c) => ({
                    value: c.id,
                    label: c.nombre,
                  }))}
                />
              )}
            </Field>
            <div>
              <p className="mb-1.5 text-[13px] font-medium text-zinc-700">
                Plantilla
              </p>
              <Button
                icon={Download}
                onClick={() =>
                  void descargar("plantilla-participantes.xlsx", {
                    Participantes: [
                      {
                        "Documento (opcional)": "",
                        Nombres: "",
                        "Telefono (opcional)": "",
                        "Contacto secundario": "",
                        "Tipo contacto (Familiar/Enfermera)": "",
                        "Telefono secundario": "",
                        "Resultado (Negativo, Sospechoso o Positivo)": "",
                        "Consentimiento (Sí o No)": "",
                      },
                    ],
                  })
                }
              >
                Descargar plantilla
              </Button>
              <p className="mt-1.5 text-xs text-zinc-500">
                Solo nombres es obligatorio. Documento, celular y resultado son
                opcionales.
              </p>
            </div>
            <Field label="Archivo lleno" error={errorArchivo}>
              {(id) => (
                <FileField
                  id={id}
                  file={archivo}
                  onChange={(f) => void leer(f)}
                  accept=".xlsx,.xls,.csv"
                  disabled={!campanaId || leyendo}
                />
              )}
            </Field>
            {!campanaId && (
              <p className="text-xs text-zinc-500">Elige primero la campaña.</p>
            )}
          </div>
        </Card>

        <Card
          title="Revisión"
          description={
            filas
              ? `${plural(filas.length, "fila leída", "filas leídas")} de ${archivo?.name}`
              : "Aquí verás qué se importa y qué no, fila por fila."
          }
          action={
            filas ? (
              <Button
                variant="dark"
                icon={Upload}
                disabled={!grupos.listas.length || importar.isPending}
                onClick={() => importar.mutate()}
              >
                {importar.isPending
                  ? "Importando…"
                  : `Importar ${grupos.listas.length}`}
              </Button>
            ) : undefined
          }
        >
          {importar.isError && (
            <div className="mb-3">
              <InlineAlert>{importar.error.message}</InlineAlert>
            </div>
          )}
          {leyendo ? (
            <p className="text-[13px] text-zinc-500">Leyendo el archivo…</p>
          ) : filas ? (
            <>
              <SlidingTabs
                value={tab}
                onChange={setTab}
                label="Filas"
                options={[
                  {
                    id: "listas",
                    label: "Se importan",
                    count: grupos.listas.length,
                  },
                  {
                    id: "problemas",
                    label: "Con problemas",
                    count: grupos.problemas.length,
                  },
                  {
                    id: "existentes",
                    label: "Ya registrados",
                    count: grupos.existentes.length,
                  },
                ]}
              />
              <p className="mt-3 text-[13px] text-zinc-500">
                {tab === "listas"
                  ? "Estas filas se agregan a la campaña."
                  : tab === "problemas"
                    ? "Corrígelas en el archivo y vuelve a subirlo. Las demás filas se pueden importar igual."
                    : "Ya están en esta campaña: no se tocan, para no reemplazar su ficha ni su consentimiento."}
              </p>
              <div className="mt-3 max-h-[480px] overflow-auto rounded-[14px] ring-1 ring-zinc-200/70">
                <table className="w-full text-left text-sm">
                  <thead className="sticky top-0 bg-zinc-50 text-[13px] text-zinc-500">
                    <tr>
                      <th className="px-3 py-2 font-medium">Fila</th>
                      <th className="px-3 py-2 font-medium">Documento</th>
                      <th className="px-3 py-2 font-medium">Nombre</th>
                      <th className="px-3 py-2 font-medium">Resultado</th>
                      {tab === "problemas" && (
                        <th className="px-3 py-2 font-medium">Problema</th>
                      )}
                    </tr>
                  </thead>
                  <tbody>
                    {visibles.map((f) => {
                      const r = leerResultado(f.resultado)
                      return (
                        <tr key={f.n} className="border-t border-zinc-100">
                          <td className="px-3 py-2 text-zinc-400 tabular-nums">
                            {f.n}
                          </td>
                          <td className="px-3 py-2 tabular-nums">
                            {f.dni || "—"}
                          </td>
                          <td className="px-3 py-2">{f.nombre || "—"}</td>
                          <td className="px-3 py-2">
                            {r ? (
                              <Chip tone={RESULTADO[r].tone}>
                                {RESULTADO[r].label}
                              </Chip>
                            ) : (
                              <span className="text-zinc-400">
                                {f.resultado || "Sin resultado"}
                              </span>
                            )}
                          </td>
                          {tab === "problemas" && (
                            <td
                              className={cn(
                                "px-3 py-2 text-[13px] text-red-700",
                              )}
                            >
                              {f.problemas.join(" · ")}
                            </td>
                          )}
                        </tr>
                      )
                    })}
                    {!visibles.length && (
                      <tr>
                        <td
                          colSpan={5}
                          className="px-3 py-8 text-center text-[13px] text-zinc-500"
                        >
                          Ninguna fila aquí.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </>
          ) : (
            <ol className="list-decimal space-y-1 pl-5 text-[13px] text-zinc-600">
              <li>Elige la campaña.</li>
              <li>Descarga la plantilla y llénala, una persona por fila.</li>
              <li>Sube el archivo y revisa antes de importar.</li>
            </ol>
          )}
          {campanaId && filas && (
            <p className="mt-3 text-xs text-zinc-500">
              Ver la campaña:{" "}
              <Link className="underline" to={`/campanas/${campanaId}`}>
                {data.store.campanas.find((c) => c.id === campanaId)?.nombre}
              </Link>
            </p>
          )}
        </Card>
      </div>
      {guard}
    </div>
  )
}
