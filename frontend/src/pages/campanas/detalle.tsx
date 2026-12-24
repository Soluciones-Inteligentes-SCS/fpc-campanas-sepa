import { useMemo, useState } from "react"
import { Link, Navigate, useNavigate, useParams } from "react-router-dom"
import { useMutation } from "@tanstack/react-query"
import { toast } from "sonner"
import {
  AlertTriangle,
  CalendarDays,
  Copy,
  MapPin,
  Pencil,
  PhoneOff,
  Send,
  Smartphone,
  UserRoundCheck,
  Users,
} from "lucide-react"
import type { Bootstrap, Campana, Participante } from "@/api/types"
import { campanas as api } from "@/api/endpoints"
import { Button } from "@/components/ds/button"
import { Chip, MetaTag } from "@/components/ds/badge"
import { Card, Item } from "@/components/ds/card"
import { DataList } from "@/components/ds/data"
import { EmptyState } from "@/components/ds/empty-state"
import { Confirm } from "@/components/confirm"
import { Embudo } from "@/components/embudo"
import { ErrorState, PageHeader, PageSkeleton } from "@/components/page"
import { RouteTabs } from "@/components/route-tabs"
import {
  useDatos,
  useIndices,
  useRefrescar,
  type Indices,
} from "@/hooks/use-datos"
import { useYo } from "@/hooks/use-sesion"
import {
  ESTADO_CAMPANA,
  FICHA,
  INTERVENCION,
  esCaravana,
  estadoCampana,
  lugarCampana,
  puedeOperar,
} from "@/lib/domain"
import { AccesoApp } from "@/components/acceso-app"
import { resultadosPendientes } from "@/lib/derivados"
import { fechaCorta, haceCuanto, numero, plural, rango } from "@/lib/format"
import { EncuestasCampana } from "@/pages/campanas/encuestas"
import { ListaParticipantes } from "@/pages/participantes/lista"
import { ListaResultados } from "@/pages/resultados/lista"

type Tab =
  | "resumen"
  | "seguimiento"
  | "participantes"
  | "encuestas"
  | "dias"
  | "resultados"

/** P-03 a P-07 · Campaña, con pestañas que tienen URL propia. */
export default function CampanaPage() {
  const { id = "", tab = "resumen" } = useParams()
  const yo = useYo()
  const navigate = useNavigate()
  const { data, isLoading, isError, refetch } = useDatos()
  const idx = useIndices(data)
  const refrescar = useRefrescar()
  const [cerrar, setCerrar] = useState(false)
  const opera = yo.rol === "Coordinador"

  const cambio = useMutation({
    mutationFn: (p: Partial<Campana>) => api.actualizar(id, p),
    onSuccess: async (_, p) => {
      await refrescar()
      toast.success(
        p.estado === "Cerrada"
          ? "Campaña cerrada"
          : p.visibleApp
            ? "Publicada en la app"
            : "Guardada",
      )
      setCerrar(false)
    },
    onError: (e) =>
      toast.error("No se pudo guardar", { description: e.message }),
  })

  if (isLoading) return <PageSkeleton />
  if (isError || !data || !idx)
    return <ErrorState onRetry={() => void refetch()} />
  const c = idx.campana.get(id)
  if (!c)
    return (
      <ErrorState
        title="No encontramos esta campaña"
        body="Puede que el enlace esté mal escrito."
      />
    )

  const estado = estadoCampana(c)
  const caravana = esCaravana(c, data.store.tiposCampana)
  const tabs: { id: Tab; label: string; to: string; count?: number }[] = [
    { id: "resumen", label: "Resumen", to: "" },
    { id: "seguimiento", label: "Seguimiento", to: "/seguimiento" },
    {
      id: "participantes",
      label: "Participantes",
      to: "/participantes",
      count: idx.porCampana.get(c.id)?.length,
    },
    {
      id: "encuestas",
      label: "Encuestas",
      to: "/encuestas",
      count: (c.encuestaIndividual ? 1 : 0) + (c.encuestaGrupal ? 1 : 0),
    },
    ...(caravana
      ? [
          {
            id: "dias" as const,
            label: "Días",
            to: "/dias",
            count: c.actividades.length,
          },
        ]
      : []),
    ...(c.intervenciones.includes("SCREENING")
      ? [{ id: "resultados" as const, label: "Resultados", to: "/resultados" }]
      : []),
  ]
  if (!tabs.some((t) => t.id === tab))
    return <Navigate to={`/campanas/${c.id}`} replace />

  const principal = !opera ? null : estado === "borrador" ? (
    <Button
      variant="dark"
      icon={Smartphone}
      disabled={cambio.isPending}
      onClick={() => cambio.mutate({ visibleApp: true })}
    >
      Publicar en la app
    </Button>
  ) : estado === "por-cerrar" ? (
    <Button variant="dark" onClick={() => setCerrar(true)}>
      Cerrar campaña
    </Button>
  ) : null

  const pendientesRes = resultadosPendientes(data).filter(
    (g) => g.campana.id === c.id,
  )
  const sinResultado = pendientesRes.reduce(
    (n, g) => n + g.pendientes.length,
    0,
  )
  const porDerivar = (idx.porCampana.get(c.id) ?? []).filter(
    (p) => p.delivery === "READY" || p.delivery === "INCOMPLETE",
  ).length

  return (
    <div>
      <PageHeader
        back={{ to: "/campanas", label: "Campañas" }}
        title={c.nombre}
        tags={
          <Chip tone={ESTADO_CAMPANA[estado].tone}>
            {ESTADO_CAMPANA[estado].label}
          </Chip>
        }
        description={
          <span className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1">
            <span className="inline-flex items-center gap-1.5 tabular-nums">
              <CalendarDays className="size-3.5" />
              {rango(c.fechaInicio, c.fechaFin)}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="size-3.5" />
              {lugarCampana(c)}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Smartphone className="size-3.5" />
              {c.visibleApp ? "Publicada en la app" : "No publicada en la app"}
            </span>
          </span>
        }
        actions={
          <>
            {opera && (
              <Button
                icon={Copy}
                className="max-md:hidden"
                onClick={() => navigate(`/campanas/nueva?copiar=${c.id}`)}
              >
                Duplicar
              </Button>
            )}
            {opera && estado !== "cerrada" && (
              <Button
                icon={Pencil}
                className="max-md:hidden"
                onClick={() => navigate(`/campanas/${c.id}/editar`)}
              >
                Editar
              </Button>
            )}
            {principal}
          </>
        }
      />

      <div className="mb-5">
        <RouteTabs
          value={tab as Tab}
          label="Secciones de la campaña"
          base={`/campanas/${c.id}`}
          options={tabs}
        />
      </div>

      {tab === "resumen" && (
        <Resumen
          c={c}
          d={data}
          idx={idx}
          caravana={caravana}
          gestiona={puedeOperar(yo.rol)}
        />
      )}
      {tab === "seguimiento" && <Seguimiento c={c} d={data} idx={idx} />}
      {tab === "participantes" && <ListaParticipantes campanaFija={c.id} />}
      {tab === "encuestas" && (
        <EncuestasCampana
          c={c}
          participantes={idx.porCampana.get(c.id) ?? []}
          opera={opera}
        />
      )}
      {tab === "dias" && <Dias c={c} d={data} opera={opera} />}
      {tab === "resultados" && <ListaResultados campanaFija={c.id} />}

      <Confirm
        open={cerrar}
        title={`Cerrar «${c.nombre}»`}
        description="La campaña deja de aparecer en la app de los promotores."
        confirm="Cerrar campaña"
        pending={cambio.isPending}
        onClose={() => setCerrar(false)}
        onConfirm={() =>
          cambio.mutate({ estado: "Cerrada", visibleApp: false })
        }
      >
        {sinResultado || porDerivar ? (
          <>
            <p>Queda abierto:</p>
            <ul className="list-disc space-y-1 pl-5">
              {sinResultado > 0 && (
                <li>
                  {plural(
                    sinResultado,
                    "resultado pendiente",
                    "resultados pendientes",
                  )}
                  : se podrán seguir registrando.
                </li>
              )}
              {porDerivar > 0 && (
                <li>
                  {plural(porDerivar, "caso por derivar", "casos por derivar")}{" "}
                  a SEPA: seguirán en Derivación SEPA.
                </li>
              )}
            </ul>
          </>
        ) : (
          <p>
            No queda nada abierto: todos los resultados y derivaciones están al
            día.
          </p>
        )}
      </Confirm>
    </div>
  )
}

function Resumen({
  c,
  d,
  idx,
  caravana,
  gestiona,
}: {
  c: Campana
  d: Bootstrap
  idx: Indices
  caravana: boolean
  gestiona: boolean
}) {
  const ceco = d.store.cecos.find((x) => x.codigo === c.cecoCodigo)
  const pruebas = Object.entries(c.screenings).filter(([, ex]) => ex.length)
  const encuestas = [
    c.encuestaIndividual && `Individual: ${c.encuestaIndividual.nombre}`,
    c.encuestaGrupal && `Test grupal: ${c.encuestaGrupal.nombre}`,
  ].filter((x): x is string => !!x)
  const participantes = idx.porCampana.get(c.id)?.length ?? 0
  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_320px]">
      <Card
        title="Configuración"
        description="Lo que ve el promotor en la app al registrar a cada persona."
      >
        <DataList
          labelWidth={170}
          items={[
            ["Tipo", c.tipo],
            [
              "Financiador",
              ceco
                ? `${ceco.proyecto} · ${ceco.codigo}`
                : c.cecoProyecto || "Sin registrar",
            ],
            [
              "Intervención",
              c.intervenciones.map((i) => INTERVENCION[i] ?? i).join(" y ") ||
                "Sin registrar",
            ],
            [
              "Pruebas de tamizaje",
              pruebas.length ? (
                <div className="space-y-1.5">
                  {pruebas.map(([tipo, ex]) => {
                    const t = d.store.cancerTypes.find((x) => x.id === tipo)
                    return (
                      <div
                        key={tipo}
                        className="flex flex-wrap items-center gap-1.5"
                      >
                        <span className="text-zinc-500">
                          {t?.name ?? tipo}:
                        </span>
                        {ex.map((e) => (
                          <MetaTag key={e}>
                            {idx.examen.get(e)?.name ?? e}
                          </MetaTag>
                        ))}
                      </div>
                    )
                  })}
                </div>
              ) : (
                "Ninguna"
              ),
            ],
            [
              "Encuestas",
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                {encuestas.length ? (
                  <span className="space-y-0.5">
                    {encuestas.map((e) => (
                      <span key={e} className="block">
                        {e}
                      </span>
                    ))}
                  </span>
                ) : (
                  <span>Ninguna</span>
                )}
                {gestiona && (
                  <Link
                    to={`/campanas/${c.id}/encuestas`}
                    className="text-[13px] font-medium text-zinc-900 underline-offset-2 hover:underline"
                  >
                    {encuestas.length ? "Ver encuestas" : "Agregar encuesta"}
                  </Link>
                )}
              </div>,
            ],
            ["Ficha de evaluación", FICHA[c.form]],
            ...(caravana
              ? ([["Días", plural(c.actividades.length, "día", "días")]] as [
                  string,
                  React.ReactNode,
                ][])
              : ([
                  ["Establecimiento", c.centroSalud?.nombre ?? "Sin registrar"],
                ] as [string, React.ReactNode][])),
            [
              "Consentimiento",
              c.consentimiento ? "Se pide constancia firmada" : "No se pide",
            ],
          ]}
        />
      </Card>
      <div className="space-y-4">
        <Card title="Participantes">
          <p className="text-xl font-semibold text-zinc-900 tabular-nums">
            {numero(participantes)}
          </p>
          <p className="text-[13px] text-zinc-500">
            registrados
            {c.participantesHistoricos
              ? ` · ${numero(c.participantesHistoricos)} antes de la app`
              : ""}
          </p>
          <Link
            to={`/campanas/${c.id}/participantes`}
            className="mt-3 inline-block text-[13px] font-medium text-zinc-700 underline-offset-4 hover:underline"
          >
            Ver participantes
          </Link>
        </Card>
        <AccesoApp c={c} usuarios={d.store.usuarios} gestiona={gestiona} />
        <Card title="Identificador">
          <p className="text-sm text-zinc-700 tabular-nums">{c.id}</p>
          <p className="mt-1 text-[13px] text-zinc-500">
            Así aparece en la app y en las plantillas de resultados.
          </p>
        </Card>
      </div>
    </div>
  )
}

function Seguimiento({
  c,
  d,
  idx,
}: {
  c: Campana
  d: Bootstrap
  idx: Indices
}) {
  const datos = d.byCampaign.find((b) => b.campaignId === c.id)
  const registros = useMemo(() => idx.porCampana.get(c.id) ?? [], [idx, c.id])
  const porDia = useMemo(() => {
    const m = new Map<string, number>()
    for (const r of registros)
      m.set(
        r.createdAt.slice(0, 10),
        (m.get(r.createdAt.slice(0, 10)) ?? 0) + 1,
      )
    return [...m.entries()].sort(([a], [b]) => a.localeCompare(b))
  }, [registros])
  const max = Math.max(1, ...porDia.map(([, n]) => n))
  const celInvalido = registros.filter(
    (r) => !/^(\+51)?9\d{8}$/.test(r.phone?.trim() ?? ""),
  )
  const sinConstancia = registros.filter(
    (r) => c.consentimiento && r.consentStatus === "PENDING",
  )
  const duplicados = Object.values(
    registros.reduce<Record<string, Participante[]>>((m, r) => {
      if (r.dni) m[r.dni] = [...(m[r.dni] ?? []), r]
      return m
    }, {}),
  ).filter((g) => g.length > 1)
  const pendientesRes = resultadosPendientes(d).filter(
    (g) => g.campana.id === c.id,
  )
  const navigate = useNavigate()

  return (
    <div className="space-y-4">
      <Card
        title="Embudo de la campaña"
        description="De las personas abordadas a los casos derivados a SEPA."
      >
        {datos ? (
          <Embudo
            datos={datos}
            filtro={`campana=${c.id}`}
            actualizado={d.sync.last ? haceCuanto(d.sync.last) : undefined}
          />
        ) : (
          <EmptyState
            title="Sin datos todavía"
            body="El embudo aparece cuando llegan los primeros registros."
          />
        )}
      </Card>
      <div className="grid gap-4 lg:grid-cols-2">
        <Card
          title="Registros por día"
          description="Lo que llegó de la app de campo y de las importaciones."
        >
          {porDia.length ? (
            <ol className="space-y-2">
              {porDia.map(([dia, n]) => (
                <li
                  key={dia}
                  className="grid grid-cols-[72px_1fr_32px] items-center gap-3 text-[13px]"
                >
                  <span className="text-zinc-500 tabular-nums">
                    {fechaCorta(dia)}
                  </span>
                  <span className="h-1.5 overflow-hidden rounded-full bg-zinc-100">
                    <span
                      className="block h-full rounded-full bg-zinc-900"
                      style={{ width: `${(n / max) * 100}%` }}
                    />
                  </span>
                  <span className="text-right font-medium text-zinc-900 tabular-nums">
                    {n}
                  </span>
                </li>
              ))}
            </ol>
          ) : (
            <EmptyState
              title="Aún no hay registros"
              body="Cuando los promotores sincronicen sus tabletas, verás aquí cuántos llegaron cada día."
            />
          )}
        </Card>
        <Card
          title="Alertas de calidad"
          description="Datos que conviene corregir antes de derivar."
        >
          <div className="space-y-2">
            <Item
              leading={<PhoneOff className="mt-0.5 size-4 text-zinc-500" />}
              title={plural(
                celInvalido.length,
                "celular inválido",
                "celulares inválidos",
              )}
              meta="SEPA necesita un celular de 9 dígitos que empiece con 9."
              onOpen={
                celInvalido.length
                  ? () =>
                      navigate(
                        `/participantes/${encodeURIComponent(celInvalido[0].clientId)}`,
                      )
                  : undefined
              }
            />
            {c.consentimiento && (
              <Item
                leading={
                  <UserRoundCheck className="mt-0.5 size-4 text-zinc-500" />
                }
                title={plural(
                  sinConstancia.length,
                  "consentimiento sin constancia",
                  "consentimientos sin constancia",
                )}
                meta="Sin la constancia firmada no se puede derivar."
                onOpen={
                  sinConstancia.length
                    ? () =>
                        navigate(
                          `/campanas/${c.id}/participantes?consentimiento=PENDING`,
                        )
                    : undefined
                }
              />
            )}
            <Item
              leading={<Users className="mt-0.5 size-4 text-zinc-500" />}
              title={plural(
                duplicados.length,
                "posible duplicado",
                "posibles duplicados",
              )}
              meta="Mismo documento registrado más de una vez en esta campaña."
              onOpen={
                duplicados.length
                  ? () =>
                      navigate(
                        `/campanas/${c.id}/participantes?q=${duplicados[0][0].dni}`,
                      )
                  : undefined
              }
            />
          </div>
        </Card>
      </div>
      {c.intervenciones.includes("SCREENING") && (
        <Card title="Resultados pendientes por establecimiento">
          {pendientesRes.length ? (
            <div className="space-y-2">
              {pendientesRes.map((g) => (
                <Item
                  key={g.clave}
                  leading={
                    g.atrasado ? (
                      <AlertTriangle className="mt-0.5 size-4 text-red-600" />
                    ) : (
                      <Send className="mt-0.5 size-4 text-zinc-400" />
                    )
                  }
                  title={g.establecimiento}
                  tags={
                    g.atrasado ? <Chip tone="red">Atrasado</Chip> : undefined
                  }
                  meta={`${plural(g.pendientes.length, "resultado pendiente", "resultados pendientes")} · ${plural(g.antiguedad, "día", "días")}`}
                  highlight={g.atrasado}
                  onOpen={() => navigate(`/resultados/captura?campana=${c.id}`)}
                />
              ))}
            </div>
          ) : (
            <p className="text-[13px] text-zinc-500">
              No hay resultados pendientes.
            </p>
          )}
        </Card>
      )}
    </div>
  )
}

function Dias({ c, d, opera }: { c: Campana; d: Bootstrap; opera: boolean }) {
  const navigate = useNavigate()
  const examen = new Map(
    d.store.cancerTypes.flatMap((t) =>
      t.exams.map((e) => [e.id, e.name] as const),
    ),
  )
  const dias = [...c.actividades].sort(
    (a, b) => a.fechaInicio.localeCompare(b.fechaInicio) || a.dia - b.dia,
  )
  return (
    <Card
      title="Días de la caravana"
      description="Qué se hace cada día y dónde."
      action={
        opera ? (
          <Button
            icon={Pencil}
            onClick={() => navigate(`/campanas/${c.id}/editar#dias`)}
          >
            Editar días
          </Button>
        ) : undefined
      }
    >
      {dias.length === 0 ? (
        <EmptyState
          title="Sin días"
          body="Agrega los días de la caravana desde Editar."
        />
      ) : (
        <ol className="space-y-2">
          {dias.map((a, i) => {
            const pruebas = Object.values(a.screenings).flat()
            return (
              <li
                key={a.id}
                className="flex gap-3 rounded-[14px] bg-zinc-50 p-3 ring-1 ring-zinc-200/60"
              >
                <div className="flex size-11 shrink-0 flex-col items-center justify-center rounded-[12px] bg-white ring-1 ring-zinc-200">
                  <span className="text-[15px] leading-none font-semibold tabular-nums">
                    {a.fechaInicio.slice(8, 10)}
                  </span>
                  <span className="text-[11px] text-zinc-500">
                    {fechaCorta(a.fechaInicio).split(" ")[1]}
                  </span>
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-zinc-900">
                    Día {i + 1}
                    {a.nombre && !/^Jornada Día \d+$/.test(a.nombre)
                      ? ` · ${a.nombre}`
                      : ""}
                  </p>
                  <p className="text-[13px] text-zinc-500">
                    {[a.distrito, a.centroSalud?.nombre]
                      .filter(Boolean)
                      .join(" · ") || "Sin lugar"}
                  </p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {pruebas.map((e) => (
                      <MetaTag key={e}>{examen.get(e) ?? e}</MetaTag>
                    ))}
                    {c.encuestaIndividual &&
                      a.surveyIds.includes(c.encuestaIndividual.id) && (
                        <MetaTag>{c.encuestaIndividual.nombre}</MetaTag>
                      )}
                  </div>
                </div>
              </li>
            )
          })}
        </ol>
      )}
    </Card>
  )
}
