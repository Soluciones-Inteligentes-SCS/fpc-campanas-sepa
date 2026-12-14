import { useMemo, useState } from "react"
import { useNavigate, useSearchParams } from "react-router-dom"
import { useMutation } from "@tanstack/react-query"
import { toast } from "sonner"
import { FileSpreadsheet, Upload } from "lucide-react"
import type { Participante, Resultado } from "@/api/types"
import { participantes as api } from "@/api/endpoints"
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
import { useDatos, useIndices, useRefrescar } from "@/hooks/use-datos"
import { useCambiosSinGuardar } from "@/hooks/use-guard"
import { RESULTADO } from "@/lib/domain"
import { columna, leerExcel, leerResultado } from "@/lib/excel"
import { normalizar, plural } from "@/lib/format"

type Fila = {
  n: number
  dni: string
  nombre: string
  prueba: string
  examen?: string
  resultado?: Resultado
  p?: Participante
  problema?: string
  cambia?: boolean
}

/** P-13 · Importar resultados con la plantilla que se descarga en Resultados. */
export default function ImportarResultadosPage() {
  const [params, setParams] = useSearchParams()
  const navigate = useNavigate()
  const { data, isLoading, isError, refetch } = useDatos()
  const idx = useIndices(data)
  const refrescar = useRefrescar()
  const [archivo, setArchivo] = useState<File | null>(null)
  const [filas, setFilas] = useState<Fila[] | null>(null)
  const [errorArchivo, setErrorArchivo] = useState<string>()
  const [tab, setTab] = useState<"listas" | "problemas" | "iguales">("listas")
  const campanaId = params.get("campana") ?? ""
  const guard = useCambiosSinGuardar(!!filas?.length)

  const grupos = useMemo(() => {
    const f = filas ?? []
    return {
      listas: f.filter((x) => !x.problema && x.cambia),
      problemas: f.filter((x) => x.problema),
      iguales: f.filter((x) => !x.problema && !x.cambia),
    }
  }, [filas])

  const guardar = useMutation({
    mutationFn: async () => {
      const porPersona = new Map<
        string,
        { p: Participante; r: Record<string, Resultado> }
      >()
      for (const f of grupos.listas) {
        const x = porPersona.get(f.p!.clientId) ?? {
          p: f.p!,
          r: { ...f.p!.examResults },
        }
        x.r[f.examen!] = f.resultado!
        porPersona.set(f.p!.clientId, x)
      }
      const fallos: string[] = []
      for (const { p, r } of porPersona.values()) {
        try {
          await api.actualizar(p.clientId, { examResults: r })
        } catch {
          fallos.push(p.fullName)
        }
      }
      return { personas: porPersona.size, fallos }
    },
    onSuccess: async ({ personas, fallos }) => {
      await refrescar()
      if (fallos.length)
        toast.error(
          `No se guardaron ${plural(fallos.length, "persona", "personas")}`,
          { description: fallos.join(", ") },
        )
      else
        toast.success(
          `Resultados guardados de ${plural(personas, "persona", "personas")}`,
        )
      setFilas(null)
      setTimeout(() =>
        navigate(`/resultados${campanaId ? `?campana=${campanaId}` : ""}`),
      )
    },
  })

  if (isLoading) return <PageSkeleton />
  if (isError || !data || !idx)
    return <ErrorState onRetry={() => void refetch()} />
  const campanas = data.store.campanas.filter(
    (c) => Object.values(c.screenings).flat().length,
  )

  async function leer(file: File | null) {
    setArchivo(file)
    setFilas(null)
    setErrorArchivo(undefined)
    if (!file || !idx) return
    try {
      const crudas = await leerExcel(file)
      if (!crudas.length) throw new Error("vacío")
      const c = idx.campana.get(campanaId)
      const ofrecidas = new Set(c ? Object.values(c.screenings).flat() : [])
      const personas = (idx.porCampana.get(campanaId) ?? []) as Participante[]
      const nombreExamen = new Map(
        [...ofrecidas].map((e) => [
          normalizar(idx.examen.get(e)?.name ?? e),
          e,
        ]),
      )
      const leidas = crudas.map((x, i): Fila => {
        const dni = columna(x, "documento", "dni").replace(/\D/g, "")
        const prueba = columna(x, "codigo", "prueba")
        const examen = ofrecidas.has(prueba)
          ? prueba
          : nombreExamen.get(normalizar(columna(x, "prueba")))
        const resultado = leerResultado(columna(x, "resultado"))
        const p = personas.find((r) => r.dni === dni)
        const base = {
          n: i + 2,
          dni,
          nombre: p?.fullName ?? columna(x, "nombre"),
          prueba: idx.examen.get(examen ?? "")?.name ?? prueba,
        }
        if (!p)
          return {
            ...base,
            problema: dni
              ? "No está registrado en esta campaña"
              : "Falta el documento",
          }
        if (!examen)
          return {
            ...base,
            p,
            problema: `La campaña no ofrece «${prueba || "sin prueba"}»`,
          }
        if (resultado === undefined)
          return {
            ...base,
            p,
            examen,
            problema: `Resultado «${columna(x, "resultado")}» no reconocido`,
          }
        if (resultado === null)
          return {
            ...base,
            p,
            examen,
            problema: "Sin resultado: la fila se ignora",
          }
        return {
          ...base,
          p,
          examen,
          resultado,
          cambia: p.examResults[examen] !== resultado,
        }
      })
      setFilas(leidas)
      setTab(
        leidas.some((f) => !f.problema && f.cambia) ? "listas" : "problemas",
      )
    } catch {
      setErrorArchivo(
        "No pudimos leer el archivo. Usa la plantilla descargada en Resultados.",
      )
    }
  }

  const visibles = filas ? grupos[tab] : []
  const personas = new Set(grupos.listas.map((f) => f.p!.clientId)).size

  return (
    <div>
      <PageHeader
        back={{ to: "/resultados", label: "Resultados" }}
        title="Importar resultados"
        description="Con la plantilla que descargas en Resultados, una fila por prueba."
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
                  onChange={(v) => {
                    setParams({ campana: v }, { replace: true })
                    setArchivo(null)
                    setFilas(null)
                  }}
                  options={campanas.map((c) => ({
                    value: c.id,
                    label: c.nombre,
                  }))}
                />
              )}
            </Field>
            <Field
              label="Plantilla llena"
              hint="Se aceptan Negativo, Sospechoso o Positivo (o N, S, P)."
              error={errorArchivo}
            >
              {(id) => (
                <FileField
                  id={id}
                  file={archivo}
                  onChange={(f) => void leer(f)}
                  accept=".xlsx,.xls,.csv"
                  disabled={!campanaId}
                />
              )}
            </Field>
          </div>
        </Card>
        <Card
          title="Revisión"
          description={
            filas
              ? `${plural(filas.length, "fila leída", "filas leídas")} de ${archivo?.name}`
              : "Verás qué resultados cambian antes de guardar."
          }
          action={
            filas ? (
              <Button
                variant="dark"
                icon={Upload}
                disabled={!grupos.listas.length || guardar.isPending}
                onClick={() => guardar.mutate()}
              >
                {guardar.isPending
                  ? "Guardando…"
                  : `Guardar ${plural(grupos.listas.length, "resultado", "resultados")}`}
              </Button>
            ) : undefined
          }
        >
          {guardar.isError && (
            <InlineAlert>{guardar.error.message}</InlineAlert>
          )}
          {filas ? (
            <>
              <SlidingTabs
                value={tab}
                onChange={setTab}
                label="Filas"
                options={[
                  {
                    id: "listas",
                    label: "Se guardan",
                    count: grupos.listas.length,
                  },
                  {
                    id: "problemas",
                    label: "Con problemas",
                    count: grupos.problemas.length,
                  },
                  {
                    id: "iguales",
                    label: "Sin cambios",
                    count: grupos.iguales.length,
                  },
                ]}
              />
              {tab === "listas" && grupos.listas.length > 0 && (
                <p className="mt-3 text-[13px] text-zinc-500">
                  {plural(personas, "persona", "personas")}. Quien quede
                  sospechoso o positivo pasará a Derivación SEPA.
                </p>
              )}
              <div className="mt-3 max-h-[480px] overflow-auto rounded-[14px] ring-1 ring-zinc-200/70">
                <table className="w-full text-left text-sm">
                  <thead className="sticky top-0 bg-zinc-50 text-[13px] text-zinc-500">
                    <tr>
                      <th className="px-3 py-2 font-medium">Fila</th>
                      <th className="px-3 py-2 font-medium">Participante</th>
                      <th className="px-3 py-2 font-medium">Prueba</th>
                      <th className="px-3 py-2 font-medium">
                        {tab === "problemas" ? "Problema" : "Resultado"}
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {visibles.map((f) => (
                      <tr key={f.n} className="border-t border-zinc-100">
                        <td className="px-3 py-2 text-zinc-400 tabular-nums">
                          {f.n}
                        </td>
                        <td className="px-3 py-2">
                          {f.nombre || "—"}
                          <span className="block text-[13px] text-zinc-500 tabular-nums">
                            {f.dni || "Sin documento"}
                          </span>
                        </td>
                        <td className="px-3 py-2">{f.prueba || "—"}</td>
                        <td className="px-3 py-2">
                          {f.problema ? (
                            <span className="text-[13px] text-red-700">
                              {f.problema}
                            </span>
                          ) : f.resultado ? (
                            <span className="inline-flex flex-wrap items-center gap-1.5">
                              {f.cambia && f.p!.examResults[f.examen!] && (
                                <>
                                  <span className="text-[13px] text-zinc-400 line-through">
                                    {
                                      RESULTADO[f.p!.examResults[f.examen!]]
                                        .label
                                    }
                                  </span>
                                  →
                                </>
                              )}
                              <Chip tone={RESULTADO[f.resultado].tone}>
                                {RESULTADO[f.resultado].label}
                              </Chip>
                            </span>
                          ) : null}
                        </td>
                      </tr>
                    ))}
                    {!visibles.length && (
                      <tr>
                        <td
                          colSpan={4}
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
              <li>En Resultados, descarga la plantilla del establecimiento.</li>
              <li>Escribe el resultado de cada prueba.</li>
              <li>Sube el archivo aquí y revisa antes de guardar.</li>
            </ol>
          )}
        </Card>
      </div>
      {guard}
    </div>
  )
}
