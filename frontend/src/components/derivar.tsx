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
import { DATO_FALTANTE, resultadoDe } from "@/lib/domain"
import { celular, plural } from "@/lib/format"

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
          ? `Derivar a ${personas[0].fullName}`
          : `Derivar ${personas.length} personas a SEPA`
      }
      description="SEPA las llamará para ofrecer el acompañamiento. Revisa los datos antes de enviar."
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
              : `Derivar ${personas.length === 1 ? "" : `(${personas.length})`}`.trim()}
          </Button>
        </>
      }
    >
      {derivar.isError && <InlineAlert>{derivar.error.message}</InlineAlert>}
      <Panel title="Se envía a SEPA">
        <ul className="divide-y divide-zinc-100">
          {personas.map((p) => {
            const r = resultadoDe(p)
            return (
              <li
                key={p.clientId}
                className="grid gap-x-4 gap-y-0.5 py-2.5 first:pt-0 last:pb-0 sm:grid-cols-[1fr_auto]"
              >
                <p className="text-sm font-medium text-zinc-900">
                  {p.fullName}
                </p>
                <p
                  className={`text-[13px] font-medium ${r.tone === "red" ? "text-red-700" : "text-amber-700"}`}
                >
                  {r.label}
                </p>
                <p className="text-[13px] text-zinc-500 tabular-nums">
                  {p.documentType ?? "DNI"} {p.dni} · {celular(p.phone)}
                </p>
                <p className="text-[13px] text-zinc-500">
                  {campana(p.campaignId)}
                </p>
              </li>
            )
          })}
        </ul>
      </Panel>
      <p className="px-1 text-[13px] text-zinc-500">
        También se envían la campaña, el establecimiento y la constancia de
        consentimiento firmada.
      </p>
    </Modal>
  )
}
