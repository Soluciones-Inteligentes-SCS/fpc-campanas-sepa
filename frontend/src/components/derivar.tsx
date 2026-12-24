import { useState } from "react"
import { useMutation } from "@tanstack/react-query"
import { CheckCircle2, CircleAlert, Clock } from "lucide-react"
import type { Participante } from "@/api/types"
import { sepa, type ResultadoDerivacion } from "@/api/endpoints"
import { Modal } from "@/components/ds/modal"
import { Button } from "@/components/ds/button"
import { InlineAlert } from "@/components/ds/inline-alert"
import { Panel } from "@/components/ds/card"
import { useRefrescar } from "@/hooks/use-datos"
import { DATO_FALTANTE, elegible } from "@/lib/domain"
import { celular, fechaCorta, plural } from "@/lib/format"
import { Chip } from "@/components/ds/badge"
import { useDatos, useIndices } from "@/hooks/use-datos"

/**
 * D-01 (confirmar qué se envía) y D-02 (qué pasó con cada persona). Los datos
 * salen de la ficha; SEPA contacta a la persona con el celular registrado.
 */
export function DialogoDerivar({
  personas,
  campana,
  onClose,
}: {
  personas: Participante[]
  campana: (id: string) => string
  onClose: (enviado: boolean) => void
}) {
  const refrescar = useRefrescar()
  const { data } = useDatos()
  const idx = useIndices(data)
  const examen = idx?.examen ?? new Map<string, { name: string }>()
  // Lo mismo que arma el backend en sepa/referrals.ts: campaña y establecimiento.
  const establecimiento = (id: string) =>
    idx?.campana.get(id)?.centroSalud?.nombre
  const [resultado, setResultado] = useState<ResultadoDerivacion[] | null>(null)
  const derivar = useMutation({
    mutationFn: () => sepa.derivar(personas.map((p) => p.clientId)),
    onSuccess: async (r) => {
      setResultado(r.results ?? [])
      await refrescar()
    },
  })
  const nombre = (id: string) =>
    personas.find((p) => p.clientId === id)?.fullName ?? id

  if (resultado) {
    const porPersona = new Map<string, ResultadoDerivacion[]>()
    for (const r of resultado)
      porPersona.set(r.clientId, [...(porPersona.get(r.clientId) ?? []), r])
    const enviados = [...porPersona.values()].filter((rs) =>
      rs.every((r) => r.state !== "INCOMPLETE"),
    ).length
    return (
      <Modal
        open
        onClose={() => onClose(true)}
        title={
          enviados === porPersona.size
            ? "Derivación enviada"
            : "Derivación con observaciones"
        }
        description={`${plural(enviados, "persona enviada", "personas enviadas")} de ${porPersona.size}`}
        footer={
          <Button variant="dark" onClick={() => onClose(true)}>
            Listo
          </Button>
        }
      >
        <Panel>
          <ul className="divide-y divide-zinc-100">
            {[...porPersona.entries()].map(([id, rs]) => {
              const falta = rs.find((r) => r.state === "INCOMPLETE")
              return (
                <li
                  key={id}
                  className="flex items-start gap-3 py-2.5 first:pt-0 last:pb-0"
                >
                  {falta ? (
                    <CircleAlert className="mt-0.5 size-4 text-red-600" />
                  ) : rs.some((r) => r.state === "QUEUED") ? (
                    <Clock className="mt-0.5 size-4 text-sky-600" />
                  ) : (
                    <CheckCircle2 className="mt-0.5 size-4 text-emerald-600" />
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-zinc-900">
                      {nombre(id)}
                    </p>
                    <p className="text-[13px] text-zinc-500">
                      {falta
                        ? (falta.reasons ?? [])
                            .map((m) => DATO_FALTANTE[m] ?? m)
                            .join(" · ")
                        : rs.some((r) => r.state === "QUEUED")
                          ? "En cola: se envía a SEPA en unos segundos. Si SEPA no responde, se reintenta solo."
                          : "SEPA ya tenía esta derivación."}
                    </p>
                  </div>
                </li>
              )
            })}
          </ul>
        </Panel>
      </Modal>
    )
  }

  return (
    <Modal
      open
      onClose={() => !derivar.isPending && onClose(false)}
      title={
        personas.length === 1
          ? `Aprobar y derivar a ${personas[0].fullName}`
          : `Aprobar y derivar ${personas.length} personas`
      }
      description="Revisa lo que se envía. SEPA recibe cada caso como prospecto y se encarga del contacto."
      footer={
        <>
          <Button onClick={() => onClose(false)} disabled={derivar.isPending}>
            Cancelar
          </Button>
          <Button
            variant="brand"
            onClick={() => derivar.mutate()}
            disabled={derivar.isPending}
          >
            {derivar.isPending
              ? "Enviando…"
              : `Aprobar y enviar ${personas.length === 1 ? "" : `(${personas.length})`}`.trim()}
          </Button>
        </>
      }
    >
      {derivar.isError && <InlineAlert>{derivar.error.message}</InlineAlert>}
      <Panel title="Lo que recibe SEPA">
        <ul className="divide-y divide-zinc-100">
          {personas.map((p) => {
            const hallazgos = Object.entries(p.examResults).filter(([, v]) =>
              elegible(v),
            )
            const usaSecundario = !p.phone && !!p.extraPhone
            const filas: [string, string][] = [
              [
                "Documento",
                p.dni
                  ? `${p.documentType ?? "DNI"} ${p.dni}`
                  : "Sin documento",
              ],
              [
                p.guardianName
                  ? "Celular del acompañante"
                  : usaSecundario
                    ? `Contacto secundario${p.extraContactRelation ? ` (${p.extraContactRelation})` : ""}`
                    : "Celular",
                usaSecundario
                  ? [celular(p.extraPhone), p.extraContactName]
                      .filter(Boolean)
                      .join(" · ")
                  : celular(p.phone),
              ],
              ["Origen", `Campañas FPC · ${campana(p.campaignId)}`],
              ...(establecimiento(p.campaignId)
                ? ([["Establecimiento", establecimiento(p.campaignId)!]] as [
                    string,
                    string,
                  ][])
                : []),
              [
                "Consentimiento",
                `Firmado${p.consentDecidedAt ? ` el ${fechaCorta(p.consentDecidedAt)}` : ""}${p.consentTemplateVersion ? ` · versión ${p.consentTemplateVersion}` : ""}`,
              ],
            ]
            return (
              <li key={p.clientId} className="py-3 first:pt-0 last:pb-0">
                <p className="text-sm font-medium text-zinc-900">
                  {p.fullName}
                </p>
                <dl className="mt-1.5 grid grid-cols-[150px_1fr] gap-x-3 gap-y-0.5 text-[13px]">
                  {filas.map(([k, v]) => (
                    <div key={k} className="contents">
                      <dt className="text-zinc-500">{k}</dt>
                      <dd className="text-zinc-800 tabular-nums">{v}</dd>
                    </div>
                  ))}
                  <dt className="text-zinc-500">
                    {hallazgos.length > 1 ? "Prospectos" : "Prospecto"}
                  </dt>
                  <dd className="space-y-0.5">
                    {(hallazgos.length
                      ? hallazgos
                      : [["", p.screeningResult] as const]
                    ).map(([e, v]) => (
                      <span
                        key={e}
                        className="flex flex-wrap items-center gap-1.5"
                      >
                        <span className="text-zinc-800">
                          {e ? (examen.get(e)?.name ?? e) : "Tamizaje"}
                        </span>
                        <Chip tone={v === "POSITIVE" ? "red" : "amber"}>
                          {v === "POSITIVE" ? "Positivo" : "Sospechoso"}
                        </Chip>
                      </span>
                    ))}
                  </dd>
                </dl>
              </li>
            )
          })}
        </ul>
      </Panel>
      <p className="px-1 text-[13px] text-zinc-500">
        Cada hallazgo llega a SEPA como un prospecto aparte, marcado con la
        campaña de origen. Al aprobar, el envío no se puede deshacer desde el
        portal.
      </p>
    </Modal>
  )
}
