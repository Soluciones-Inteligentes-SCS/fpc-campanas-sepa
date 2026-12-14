import { useMemo, useState } from "react"
import { Clock, HeartHandshake } from "lucide-react"
import type { Bootstrap, Embudo as DatosEmbudo } from "@/api/types"
import { Card } from "@/components/ds/card"
import { SlidingTabs } from "@/components/ds/sliding-tabs"
import { StatTile } from "@/components/ds/stat-tile"
import { Embudo } from "@/components/embudo"
import { FiltroSelect, FiltrosActivos, useFiltros } from "@/components/filtros"
import { ErrorState, PageHeader, PageSkeleton } from "@/components/page"
import { useDatos } from "@/hooks/use-datos"
import { MOTIVO_CIERRE, elegible } from "@/lib/domain"
import { fechaHora, haceCuanto, numero, porcentaje } from "@/lib/format"

const CAMPOS: (keyof DatosEmbudo)[] = [
  "participantes",
  "evaluados",
  "diagnosticoSospecha",
  "enColaSepa",
  "contactados",
  "enroladosSepa",
  "activos",
  "previos",
  "intentos",
]

function sumar(lista: DatosEmbudo[]): DatosEmbudo {
  const e = {
    horasContacto: null,
    horasEnrolamiento: null,
    cierres: {},
  } as unknown as DatosEmbudo
  for (const k of CAMPOS)
    (e[k] as number) = lista.reduce((n, x) => n + ((x[k] as number) ?? 0), 0)
  for (const x of lista)
    for (const [m, n] of Object.entries(x.cierres ?? {}))
      e.cierres[m] = (e.cierres[m] ?? 0) + n
  return e
}

type Dim = "region" | "financiador" | "cancer"

/** P-16 · Indicadores: cuántos atendimos y cuántos llegaron a SEPA. */
export default function IndicadoresPage() {
  const { data, isLoading, isError, refetch } = useDatos()
  const {
    valores: f,
    set,
    limpiar,
  } = useFiltros(["anio", "ceco", "region", "tipo"] as const)
  const [dim, setDim] = useState<Dim>("region")

  const { anio, ceco, region, tipo } = f
  const vista = useMemo(
    () => (data ? calcular(data, { anio, ceco, region, tipo }) : null),
    [data, anio, ceco, region, tipo],
  )

  if (isLoading) return <PageSkeleton rows={8} />
  if (isError || !data || !vista)
    return <ErrorState onRetry={() => void refetch()} />

  const anios = [
    ...new Set(data.store.campanas.map((c) => c.fechaInicio.slice(0, 4))),
  ]
    .sort()
    .reverse()
  const regiones = [
    ...new Set(data.store.campanas.map((c) => c.region).filter(Boolean)),
  ].sort()
  const tipos = [...new Set(data.store.campanas.map((c) => c.tipo))].sort()
  const activos = [
    f.anio && { clave: "anio", label: f.anio },
    f.ceco && {
      clave: "ceco",
      label:
        data.store.cecos.find((c) => c.codigo === f.ceco)?.proyecto ?? f.ceco,
    },
    f.region && { clave: "region", label: f.region },
    f.tipo && { clave: "tipo", label: f.tipo },
  ].filter(Boolean) as { clave: string; label: string }[]
  const filtro = new URLSearchParams(
    Object.entries({ region: f.region }).filter(([, v]) => v),
  ).toString()
  const filas = vista.comparacion[dim]
  const max = Math.max(1, ...filas.map((x) => x.abordados))
  const cierres = Object.entries(vista.embudo.cierres).sort(
    (a, b) => b[1] - a[1],
  )
  const totalCierres = cierres.reduce((n, [, v]) => n + v, 0)
  const etapas = [
    [
      "Abordados → con prueba",
      vista.embudo.participantes,
      vista.embudo.evaluados,
    ],
    [
      "Con prueba → sospechoso o positivo",
      vista.embudo.evaluados,
      vista.embudo.diagnosticoSospecha,
    ],
    [
      "Sospechoso o positivo → derivados",
      vista.embudo.diagnosticoSospecha,
      vista.embudo.enColaSepa,
    ],
    [
      "Derivados → contactados",
      vista.embudo.enColaSepa,
      vista.embudo.contactados,
    ],
    [
      "Contactados → pacientes activos",
      vista.embudo.contactados,
      vista.embudo.activos,
    ],
  ] as const
  const peor = etapas
    .filter(([, a]) => a > 0)
    .map(([l, a, b]) => ({ l, perdidos: a - b }))
    .sort((a, b) => b.perdidos - a.perdidos)[0]
  const frescura = data.sync.last
    ? `actualizado ${haceCuanto(data.sync.last)}`
    : undefined

  return (
    <div>
      <PageHeader
        title="Indicadores"
        description={`${vista.campanas} campañas en este alcance`}
      />
      <div className="mb-4 space-y-3">
        <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
          <FiltroSelect
            label="Año"
            value={f.anio}
            todos="Todos"
            onChange={(v) => set("anio", v)}
            options={anios.map((a) => ({ value: a, label: a }))}
          />
          <FiltroSelect
            label="Financiador"
            value={f.ceco}
            onChange={(v) => set("ceco", v)}
            options={data.store.cecos.map((c) => ({
              value: c.codigo,
              label: c.proyecto,
            }))}
          />
          <FiltroSelect
            label="Región"
            value={f.region}
            todos="Todas"
            onChange={(v) => set("region", v)}
            options={regiones.map((r) => ({ value: r, label: r }))}
          />
          <FiltroSelect
            label="Tipo"
            value={f.tipo}
            onChange={(v) => set("tipo", v)}
            options={tipos.map((t) => ({ value: t, label: t }))}
          />
        </div>
        <FiltrosActivos
          activos={activos}
          onQuitar={(k) => set(k as "anio", "")}
          onLimpiar={() => limpiar()}
        />
      </div>

      <div className="space-y-4">
        <Card
          title="Flujo de participantes"
          description="Cada número lleva a la lista de participantes."
        >
          <Embudo datos={vista.embudo} filtro={filtro} actualizado={frescura} />
        </Card>

        <div className="grid gap-4 lg:grid-cols-2">
          <Card
            title="Pérdidas"
            description="Dónde se queda la gente en el camino."
          >
            {peor && peor.perdidos > 0 ? (
              <p className="mb-4 rounded-xl bg-zinc-50 px-3 py-2 text-[13px] text-zinc-700 ring-1 ring-zinc-200/60">
                La mayor pérdida está en{" "}
                <span className="font-medium text-zinc-900">
                  {peor.l.toLowerCase()}
                </span>
                : {numero(peor.perdidos)} personas.
              </p>
            ) : null}
            <p className="mb-2 text-[13px] font-medium text-zinc-500">
              No enrolados por motivo, según SEPA
            </p>
            {cierres.length ? (
              <ul className="space-y-2">
                {cierres.map(([m, n]) => (
                  <li
                    key={m}
                    className="grid grid-cols-[1fr_auto] items-center gap-3 text-[13px]"
                  >
                    <span className="text-zinc-700">
                      {MOTIVO_CIERRE[m] ?? m}
                    </span>
                    <span className="font-medium tabular-nums">
                      {n}{" "}
                      <span className="font-normal text-zinc-400">
                        · {porcentaje(n, totalCierres)}
                      </span>
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-[13px] text-zinc-500">
                SEPA aún no cerró ningún caso como no enrolado.
              </p>
            )}
          </Card>

          <Card
            title="Tiempos"
            description="Promedios de todas las campañas, según SEPA."
          >
            <div className="grid gap-3 sm:grid-cols-2">
              <StatTile
                icon={Clock}
                label="De derivado a primer contacto"
                value={
                  data.embudo.horasContacto === null
                    ? "Sin datos"
                    : `${data.embudo.horasContacto} h`
                }
                hint="Lo que tarda SEPA en llamar."
              />
              <StatTile
                icon={HeartHandshake}
                label="De derivado a enrolado"
                value={
                  data.embudo.horasEnrolamiento === null
                    ? "Sin datos"
                    : `${data.embudo.horasEnrolamiento} h`
                }
                hint="Hasta que empieza el acompañamiento."
              />
            </div>
          </Card>
        </div>

        <Card
          title="Comparación"
          description="Abordados y casos sospechosos o positivos."
          action={
            <SlidingTabs
              value={dim}
              onChange={setDim}
              label="Comparar por"
              options={[
                { id: "region", label: "Región" },
                { id: "financiador", label: "Financiador" },
                { id: "cancer", label: "Tipo de cáncer" },
              ]}
            />
          }
        >
          {filas.length ? (
            <>
              <p className="mb-3 flex flex-wrap gap-4 text-xs text-zinc-500">
                <span className="inline-flex items-center gap-1.5">
                  <span className="size-2.5 rounded-full bg-zinc-300" />
                  Abordados
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="size-2.5 rounded-full bg-zinc-900" />
                  Sospechoso o positivo
                </span>
              </p>
              <ul className="space-y-3">
                {filas.map((x) => (
                  <li
                    key={x.nombre}
                    className="grid gap-1 sm:grid-cols-[180px_1fr_120px] sm:items-center sm:gap-4"
                  >
                    <span className="truncate text-[13px] font-medium text-zinc-700">
                      {x.nombre}
                    </span>
                    <span className="relative h-2 overflow-hidden rounded-full bg-zinc-100">
                      <span
                        className="absolute inset-y-0 left-0 rounded-full bg-zinc-300"
                        style={{ width: `${(x.abordados / max) * 100}%` }}
                      />
                      <span
                        className="absolute inset-y-0 left-0 rounded-full bg-zinc-900"
                        style={{ width: `${(x.alerta / max) * 100}%` }}
                      />
                    </span>
                    <span className="text-right text-[13px] tabular-nums">
                      <span className="font-medium text-zinc-900">
                        {numero(x.abordados)}
                      </span>{" "}
                      <span className="text-zinc-400">
                        · {numero(x.alerta)} con alerta
                      </span>
                    </span>
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <p className="text-[13px] text-zinc-500">
              Sin datos para comparar.
            </p>
          )}
          <p className="mt-4 text-xs text-zinc-500">
            Fuente: registros del portal y la app de campo
            {data.sync.last ? ` · SEPA al ${fechaHora(data.sync.last)}` : ""}.
          </p>
        </Card>
      </div>
    </div>
  )
}

function calcular(
  d: Bootstrap,
  f: { anio: string; ceco: string; region: string; tipo: string },
) {
  const camps = d.store.campanas.filter(
    (c) =>
      (!f.anio || c.fechaInicio.startsWith(f.anio)) &&
      (!f.ceco || c.cecoCodigo === f.ceco) &&
      (!f.region || c.region === f.region) &&
      (!f.tipo || c.tipo === f.tipo),
  )
  const ids = new Set(camps.map((c) => c.id))
  const embudo = sumar(d.byCampaign.filter((b) => ids.has(b.campaignId)))
  const records = d.store.records.filter((r) => ids.has(r.campaignId))
  const agrupar = (clave: (cid: string) => string) => {
    const m = new Map<
      string,
      { nombre: string; abordados: number; alerta: number }
    >()
    for (const r of records) {
      const k = clave(r.campaignId)
      const x = m.get(k) ?? { nombre: k, abordados: 0, alerta: 0 }
      x.abordados++
      if (elegible(r.screeningResult)) x.alerta++
      m.set(k, x)
    }
    return [...m.values()].sort((a, b) => b.abordados - a.abordados)
  }
  const camp = new Map(camps.map((c) => [c.id, c]))
  const cancer = new Map<
    string,
    { nombre: string; abordados: number; alerta: number }
  >()
  const tipoDeExamen = new Map(
    d.store.cancerTypes.flatMap((t) =>
      t.exams.map((e) => [e.id, t.name] as const),
    ),
  )
  for (const r of records) {
    const tiposR = new Set(
      r.examsTaken.map((e) => tipoDeExamen.get(e)).filter(Boolean) as string[],
    )
    for (const t of tiposR) {
      const x = cancer.get(t) ?? { nombre: t, abordados: 0, alerta: 0 }
      x.abordados++
      if (
        Object.entries(r.examResults).some(
          ([e, v]) => tipoDeExamen.get(e) === t && elegible(v),
        )
      )
        x.alerta++
      cancer.set(t, x)
    }
  }
  return {
    campanas: camps.length,
    embudo,
    comparacion: {
      region: agrupar((cid) => camp.get(cid)?.region || "Sin región"),
      financiador: agrupar(
        (cid) => camp.get(cid)?.cecoProyecto || "Sin financiador",
      ),
      cancer: [...cancer.values()].sort((a, b) => b.abordados - a.abordados),
    },
  }
}
