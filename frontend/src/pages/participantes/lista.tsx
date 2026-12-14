import { useMemo, useState } from "react"
import { Link, useNavigate } from "react-router-dom"
import type { ColumnDef } from "@tanstack/react-table"
import { ChevronRight, Download, Upload } from "lucide-react"
import type { Bootstrap, Participante } from "@/api/types"
import { Button } from "@/components/ds/button"
import { Chip, Status } from "@/components/ds/badge"
import { DataTable } from "@/components/ds/data-table"
import { EmptyState } from "@/components/ds/empty-state"
import { Confirm } from "@/components/confirm"
import {
  Buscador,
  FiltroSelect,
  FiltrosActivos,
  useFiltros,
} from "@/components/filtros"
import { ErrorState, PageHeader, PageSkeleton } from "@/components/page"
import { useDatos, useIndices } from "@/hooks/use-datos"
import { useYo } from "@/hooks/use-sesion"
import {
  CONSENTIMIENTO,
  ETAPA_SEPA,
  ORIGEN,
  RESULTADO,
  enSepa,
  etapaSepa,
  resultadoDe,
  type EtapaSepa,
} from "@/lib/domain"
import { celular, fechaCorta, normalizar, plural } from "@/lib/format"

const CLAVES = [
  "q",
  "campana",
  "resultado",
  "sepa",
  "consentimiento",
  "origen",
  "region",
  "prueba",
] as const

type Fila = Participante & {
  _etapa: EtapaSepa
  _campana: string
  _region: string
}

export function filtrarParticipantes(
  data: Bootstrap,
  f: Record<(typeof CLAVES)[number], string>,
) {
  const camp = new Map(data.store.campanas.map((c) => [c.id, c]))
  const q = normalizar(f.q)
  const qDigitos = f.q.replace(/\D/g, "")
  return data.store.records
    .map((p): Fila => ({
      ...p,
      _etapa: etapaSepa(p),
      _campana: camp.get(p.campaignId)?.nombre ?? p.campaignId,
      _region: camp.get(p.campaignId)?.region ?? "",
    }))
    .filter((p) => {
      if (f.campana && p.campaignId !== f.campana) return false
      if (
        f.resultado === "alerta"
          ? !(
              p.screeningResult === "POSITIVE" ||
              p.screeningResult === "SUSPECTED"
            )
          : f.resultado && (p.screeningResult ?? "NONE") !== f.resultado
      )
        return false
      if (
        f.sepa &&
        (f.sepa === "en-sepa" ? !enSepa(p._etapa) : p._etapa !== f.sepa)
      )
        return false
      if (f.consentimiento && p.consentStatus !== f.consentimiento) return false
      if (f.origen && p.origen !== f.origen) return false
      if (f.region && p._region !== f.region) return false
      if (
        f.prueba &&
        !(p.testTaken || p.examsTaken.length || p.screeningResult)
      )
        return false
      if (q) {
        const enTexto = normalizar(`${p.fullName} ${p.dni}`).includes(q)
        const enCel =
          qDigitos.length >= 3 &&
          (p.phone.includes(qDigitos) || p.dni.includes(qDigitos))
        if (!enTexto && !enCel) return false
      }
      return true
    })
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
}

/** P-09 · Participantes. Con `campanaFija` es la pestaña P-05 de una campaña. */
export default function ParticipantesPage() {
  return <ListaParticipantes />
}

export function ListaParticipantes({ campanaFija }: { campanaFija?: string }) {
  const yo = useYo()
  const navigate = useNavigate()
  const { data, isLoading, isError, refetch } = useDatos()
  const idx = useIndices(data)
  const { valores, set, limpiar } = useFiltros(CLAVES)
  const f = campanaFija ? { ...valores, campana: campanaFija } : valores
  const [exportar, setExportar] = useState(false)

  // La clave son los valores de los filtros: `f` es un objeto nuevo en cada render.
  const clave = JSON.stringify(f)
  const filas = useMemo(
    () =>
      data ? filtrarParticipantes(data, JSON.parse(clave) as typeof f) : [],
    [data, clave],
  )

  const columnas = useMemo<ColumnDef<Fila>[]>(
    () => [
      {
        id: "nombre",
        header: "Nombre",
        accessorKey: "fullName",
        enableSorting: true,
        cell: ({ row: { original: p } }) => (
          <div className="min-w-44">
            <p className="font-medium">{p.fullName || "Sin nombre"}</p>
            <p className="text-[13px] text-zinc-500 tabular-nums">
              {celular(p.phone)}
            </p>
          </div>
        ),
      },
      {
        id: "dni",
        header: "Documento",
        cell: ({ row: { original: p } }) => (
          <span className="tabular-nums">{p.dni || "Sin registrar"}</span>
        ),
      },
      ...(campanaFija
        ? []
        : [
            {
              id: "campana",
              header: "Campaña",
              cell: ({ row: { original: p } }) => (
                <span className="text-zinc-700">{p._campana}</span>
              ),
            } as ColumnDef<Fila>,
          ]),
      {
        id: "resultado",
        header: "Resultado",
        cell: ({ row: { original: p } }) => {
          const r = resultadoDe(p)
          return p.screeningResult ? (
            <Chip tone={r.tone}>{r.label}</Chip>
          ) : (
            <span className="text-[13px] text-zinc-400">{r.label}</span>
          )
        },
      },
      {
        id: "sepa",
        header: "Derivación SEPA",
        cell: ({ row: { original: p } }) =>
          p._etapa === "no-aplica" ? (
            <span className="text-[13px] text-zinc-400">No aplica</span>
          ) : (
            <Status tone={ETAPA_SEPA[p._etapa].tone}>
              {ETAPA_SEPA[p._etapa].label}
            </Status>
          ),
      },
      {
        id: "origen",
        header: "Origen",
        cell: ({ row: { original: p } }) => (
          <span className="text-[13px] text-zinc-600">
            {ORIGEN[p.origen] ?? p.origen}
          </span>
        ),
      },
      {
        id: "fecha",
        header: "Registro",
        accessorKey: "createdAt",
        enableSorting: true,
        cell: ({ row: { original: p } }) => (
          <span className="whitespace-nowrap text-zinc-700 tabular-nums">
            {fechaCorta(p.createdAt)}
          </span>
        ),
      },
    ],
    [campanaFija],
  )

  if (isLoading) return <PageSkeleton />
  if (isError || !data || !idx)
    return <ErrorState onRetry={() => void refetch()} />

  const campanas = data.store.campanas
  const regiones = [
    ...new Set(campanas.map((c) => c.region).filter(Boolean)),
  ].sort()
  const etiqueta: Record<string, (v: string) => string> = {
    q: (v) => `«${v}»`,
    campana: (v) => idx.campana.get(v)?.nombre ?? v,
    resultado: (v) =>
      v === "alerta"
        ? "Sospechoso o positivo"
        : (RESULTADO[v as keyof typeof RESULTADO]?.label ?? v),
    sepa: (v) =>
      v === "en-sepa" ? "En SEPA" : (ETAPA_SEPA[v as EtapaSepa]?.label ?? v),
    consentimiento: (v) =>
      `Consentimiento: ${CONSENTIMIENTO[v as Participante["consentStatus"]]?.label.toLowerCase() ?? v}`,
    origen: (v) => ORIGEN[v as Participante["origen"]] ?? v,
    region: (v) => v,
    prueba: () => "Con prueba",
  }
  const activos = CLAVES.filter(
    (k) => valores[k] && !(campanaFija && k === "campana"),
  ).map((k) => ({ clave: k, label: etiqueta[k](valores[k]) }))
  const alcance = [
    plural(filas.length, "participante", "participantes"),
    ...activos.map((a) => a.label),
  ].join(" · ")
  const total = campanaFija
    ? (idx.porCampana.get(campanaFija)?.length ?? 0)
    : data.store.records.length
  const vacio = total === 0
  const opera = yo.rol === "Coordinador"
  const busquedaSinResultado = !!f.q && filas.length === 0

  const acciones = (
    <>
      <Button
        icon={Download}
        onClick={() => setExportar(true)}
        disabled={!filas.length}
      >
        Exportar
      </Button>
      {opera && !campanaFija && (
        <Button
          variant="dark"
          icon={Upload}
          className="max-md:hidden"
          onClick={() => navigate("/participantes/importar")}
        >
          Importar participantes
        </Button>
      )}
    </>
  )

  return (
    <div>
      {campanaFija ? (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <p className="text-[13px] text-zinc-500">
            Mostrando solo:{" "}
            <span className="font-medium text-zinc-700">
              {idx.campana.get(campanaFija)?.nombre}
            </span>
          </p>
          <div className="flex gap-2">{acciones}</div>
        </div>
      ) : (
        <PageHeader
          title="Participantes"
          description={alcance}
          actions={acciones}
        />
      )}

      <div className="mb-4 space-y-3">
        <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
          <Buscador
            value={valores.q}
            onChange={(v) => set("q", v)}
            label="Buscar por DNI, nombre o celular"
            className="sm:w-80"
          />
          {!campanaFija && (
            <FiltroSelect
              label="Campaña"
              value={f.campana}
              todos="Todas"
              onChange={(v) => set("campana", v)}
              options={campanas.map((c) => ({ value: c.id, label: c.nombre }))}
            />
          )}
          <FiltroSelect
            label="Resultado"
            value={f.resultado}
            onChange={(v) => set("resultado", v)}
            options={[
              { value: "alerta", label: "Sospechoso o positivo" },
              ...(["POSITIVE", "SUSPECTED", "NEGATIVE", "NONE"] as const).map(
                (r) => ({ value: r, label: RESULTADO[r].label }),
              ),
            ]}
          />
          <FiltroSelect
            label="SEPA"
            value={f.sepa}
            onChange={(v) => set("sepa", v)}
            options={[
              { value: "en-sepa", label: "En SEPA" },
              ...(Object.keys(ETAPA_SEPA) as EtapaSepa[]).map((e) => ({
                value: e,
                label: ETAPA_SEPA[e].label,
              })),
            ]}
          />
          <FiltroSelect
            label="Consentimiento"
            value={f.consentimiento}
            onChange={(v) => set("consentimiento", v)}
            options={(
              Object.keys(CONSENTIMIENTO) as Participante["consentStatus"][]
            ).map((c) => ({ value: c, label: CONSENTIMIENTO[c].label }))}
          />
          <FiltroSelect
            label="Origen"
            value={f.origen}
            onChange={(v) => set("origen", v)}
            options={(Object.keys(ORIGEN) as Participante["origen"][]).map(
              (o) => ({ value: o, label: ORIGEN[o] }),
            )}
          />
          {!campanaFija && (
            <FiltroSelect
              label="Región"
              value={f.region}
              todos="Todas"
              onChange={(v) => set("region", v)}
              options={regiones.map((r) => ({ value: r, label: r }))}
            />
          )}
        </div>
        <FiltrosActivos
          activos={activos}
          onQuitar={(k) => set(k as "q", "")}
          onLimpiar={() => limpiar()}
        />
      </div>

      <div className="hidden md:block">
        <DataTable
          data={filas}
          columns={columnas}
          onRowClick={(p) =>
            navigate(`/participantes/${encodeURIComponent(p.clientId)}`)
          }
          emptyTitle={
            busquedaSinResultado
              ? `No encontramos a nadie con «${f.q}»`
              : vacio
                ? "Todavía no hay participantes"
                : "Nadie coincide con estos filtros"
          }
          emptyBody={
            busquedaSinResultado
              ? "Revisa el número o busca por nombre."
              : vacio
                ? "Llegan desde la app de campo o con Importar participantes."
                : "Quita algún filtro para ver más personas."
          }
          emptyAction={activos.length ? "Limpiar filtros" : undefined}
          onEmptyAction={() => limpiar()}
        />
      </div>

      <ul className="space-y-2 md:hidden">
        {filas.length === 0 && (
          <li>
            <EmptyState
              title={
                busquedaSinResultado
                  ? `No encontramos a nadie con «${f.q}»`
                  : "Nadie coincide"
              }
              body="Revisa el número, busca por nombre o quita algún filtro."
            />
          </li>
        )}
        {filas.slice(0, 60).map((p) => {
          const r = resultadoDe(p)
          return (
            <li key={p.clientId}>
              <Link
                to={`/participantes/${encodeURIComponent(p.clientId)}`}
                className="flex items-center gap-3 rounded-[20px] border border-zinc-200 bg-white p-4 active:bg-zinc-50"
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium text-zinc-900">
                    {p.fullName || "Sin nombre"}
                  </p>
                  <p className="text-[13px] text-zinc-500 tabular-nums">
                    DNI {p.dni}
                  </p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    <Chip tone={r.tone}>{r.label}</Chip>
                    {p._etapa !== "no-aplica" && (
                      <Chip tone={ETAPA_SEPA[p._etapa].tone}>
                        {ETAPA_SEPA[p._etapa].label}
                      </Chip>
                    )}
                  </div>
                </div>
                <ChevronRight className="size-4 shrink-0 text-zinc-400" />
              </Link>
            </li>
          )
        })}
        {filas.length > 60 && (
          <li className="px-1 text-[13px] text-zinc-500">
            Mostrando 60 de {filas.length}. Busca o filtra para encontrar a
            alguien.
          </li>
        )}
      </ul>

      <Confirm
        open={exportar}
        title="Exportar participantes"
        description={plural(filas.length, "persona", "personas")}
        confirm="Descargar Excel"
        onClose={() => setExportar(false)}
        onConfirm={() => {
          void exportarExcel(filas, idx.examen)
          setExportar(false)
        }}
      >
        <p>
          El archivo tendrá nombres, documentos, celulares y resultados de
          salud.
        </p>
        <p>
          Guárdalo en una carpeta de la fundación y no lo envíes por correo
          personal ni por WhatsApp.
        </p>
      </Confirm>
    </div>
  )
}

async function exportarExcel(
  filas: Fila[],
  examen: Map<string, { name: string }>,
) {
  const XLSX = await import("xlsx")
  const hoja = XLSX.utils.json_to_sheet(
    filas.map((p) => ({
      Nombre: p.fullName,
      Documento: p.dni,
      Celular: p.phone,
      Edad: p.age ?? "",
      Campaña: p._campana,
      Región: p._region,
      Pruebas: p.examsTaken.map((e) => examen.get(e)?.name ?? e).join(", "),
      Resultado: resultadoDe(p).label,
      "Derivación SEPA": ETAPA_SEPA[p._etapa].label,
      Consentimiento: CONSENTIMIENTO[p.consentStatus].label,
      Origen: ORIGEN[p.origen],
      Registro: p.createdAt.slice(0, 10),
    })),
  )
  const libro = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(libro, hoja, "Participantes")
  XLSX.writeFile(
    libro,
    `participantes-${new Date().toISOString().slice(0, 10)}.xlsx`,
  )
}
