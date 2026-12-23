import { useState } from "react"
import { useMutation } from "@tanstack/react-query"
import { toast } from "sonner"
import { ClipboardList, Pencil } from "lucide-react"
import type { Campana, Participante } from "@/api/types"
import { participantes as api } from "@/api/endpoints"
import { Button } from "@/components/ds/button"
import { Card } from "@/components/ds/card"
import { Field } from "@/components/ds/form"
import { Modal } from "@/components/ds/modal"
import { useRefrescar } from "@/hooks/use-datos"
import { MAX_GRUPAL, puntosRespuesta, textoRespuesta } from "@/lib/encuestas"
import { cn } from "@/lib/utils"

/** Encuesta individual (con su puntaje) y test grupal de un participante. */
export function EncuestasParticipante({
  p,
  c,
  opera,
}: {
  p: Participante
  c?: Campana
  opera: boolean
}) {
  const [editar, setEditar] = useState(false)
  const ind = c?.encuestaIndividual
  const respuestas = Object.entries(p.surveyAnswers ?? {}).filter(
    ([, a]) => a.length,
  )
  const g = p.groupTest
  if (!ind && !c?.encuestaGrupal && !respuestas.length && !g) return null
  const cambio = g?.pre != null && g?.post != null ? g.post - g.pre : null

  return (
    <Card title="Encuestas" icon={ClipboardList} tone="indigo">
      <div className="space-y-5">
        {(ind || respuestas.length > 0) && (
          <div>
            <div className="mb-2 flex items-baseline justify-between gap-3">
              <p className="text-[13px] font-medium text-zinc-700">
                Encuesta individual
              </p>
              <p className="text-sm text-zinc-500 tabular-nums">
                {p.surveyScore != null ? (
                  <>
                    <span className="text-base font-semibold text-zinc-900">
                      {p.surveyScore}
                    </span>{" "}
                    de {p.surveyMaxScore} puntos
                  </>
                ) : (
                  "Sin responder"
                )}
              </p>
            </div>
            {respuestas.length > 0 && (
              <ul className="divide-y divide-zinc-100 rounded-[14px] bg-zinc-50 px-3 ring-1 ring-zinc-200/60">
                {respuestas.map(([qid, marcas]) => {
                  const q = ind?.preguntas.find((x) => x.id === qid)
                  return (
                    <li
                      key={qid}
                      className="flex items-start justify-between gap-3 py-2 text-[13px]"
                    >
                      <span className="min-w-0">
                        <span className="block text-zinc-500">
                          {q?.texto ?? "Pregunta que ya no está en la encuesta"}
                        </span>
                        <span className="block font-medium text-zinc-900">
                          {marcas.map((m) => textoRespuesta(q, m)).join(", ")}
                        </span>
                      </span>
                      <span className="shrink-0 font-medium text-zinc-700 tabular-nums">
                        {q ? `+${puntosRespuesta(q, marcas)}` : "—"}
                      </span>
                    </li>
                  )
                })}
              </ul>
            )}
          </div>
        )}

        {(c?.encuestaGrupal || g) && (
          <div>
            <div className="mb-2 flex items-center justify-between gap-3">
              <p className="text-[13px] font-medium text-zinc-700">
                Test grupal
              </p>
              {opera && c?.encuestaGrupal && (
                <Button icon={Pencil} onClick={() => setEditar(true)}>
                  {g ? "Corregir" : "Registrar"}
                </Button>
              )}
            </div>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  ["Pre", g?.pre],
                  ["Post", g?.post],
                ] as const
              ).map(([l, v]) => (
                <div
                  key={l}
                  className="rounded-[14px] bg-zinc-50 px-3 py-2 ring-1 ring-zinc-200/60"
                >
                  <p className="text-xs text-zinc-500">{l}</p>
                  <p className="text-sm text-zinc-500 tabular-nums">
                    <span className="text-lg font-semibold text-zinc-900">
                      {v ?? "—"}
                    </span>{" "}
                    / {MAX_GRUPAL}
                  </p>
                </div>
              ))}
              <div className="rounded-[14px] bg-zinc-50 px-3 py-2 ring-1 ring-zinc-200/60">
                <p className="text-xs text-zinc-500">Cambio</p>
                <p
                  className={cn(
                    "text-lg font-semibold tabular-nums",
                    cambio == null
                      ? "text-zinc-300"
                      : cambio > 0
                        ? "text-emerald-700"
                        : cambio < 0
                          ? "text-red-700"
                          : "text-zinc-900",
                  )}
                >
                  {cambio == null ? "—" : `${cambio > 0 ? "+" : ""}${cambio}`}
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
      {editar && <EditarTest p={p} onClose={() => setEditar(false)} />}
    </Card>
  )
}

function EditarTest({ p, onClose }: { p: Participante; onClose: () => void }) {
  const refrescar = useRefrescar()
  const [pre, setPre] = useState(p.groupTest?.pre?.toString() ?? "")
  const [post, setPost] = useState(p.groupTest?.post?.toString() ?? "")
  const [intento, setIntento] = useState(false)
  const valido = (t: string) =>
    t === "" || (/^\d{1,2}$/.test(t) && Number(t) <= MAX_GRUPAL)
  const guardar = useMutation({
    mutationFn: () =>
      api.testGrupal(p.clientId, {
        pre: pre === "" ? null : Number(pre),
        post: post === "" ? null : Number(post),
      }),
    onSuccess: async () => {
      await refrescar()
      toast.success("Puntaje guardado")
      onClose()
    },
    onError: (e) =>
      toast.error("No se pudo guardar", { description: e.message }),
  })
  const campo = (label: string, v: string, set: (x: string) => void) => (
    <Field
      label={label}
      error={intento && !valido(v) ? `De 0 a ${MAX_GRUPAL}` : undefined}
    >
      {(id) => (
        <div className="flex items-center gap-2">
          <input
            id={id}
            inputMode="numeric"
            maxLength={2}
            value={v}
            placeholder="—"
            onChange={(e) => set(e.target.value.replace(/\D/g, ""))}
            className="h-9 w-20 rounded-[10px] bg-white text-center text-sm font-semibold tabular-nums ring-1 ring-zinc-200 outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20"
          />
          <span className="text-sm text-zinc-500">/ {MAX_GRUPAL}</span>
        </div>
      )}
    </Field>
  )
  return (
    <Modal
      open
      onClose={onClose}
      icon={ClipboardList}
      title="Puntaje del test grupal"
      description={`${p.fullName}. Déjalo vacío si aún no rindió esa parte.`}
      footer={
        <>
          <Button onClick={onClose} disabled={guardar.isPending}>
            Cancelar
          </Button>
          <Button
            variant="dark"
            disabled={guardar.isPending}
            onClick={() => {
              setIntento(true)
              if (valido(pre) && valido(post)) guardar.mutate()
            }}
          >
            {guardar.isPending ? "Guardando…" : "Guardar"}
          </Button>
        </>
      }
    >
      <div className="grid grid-cols-2 gap-4 rounded-[14px] bg-white p-4 ring-1 ring-zinc-200">
        {campo("Pre (antes de la charla)", pre, setPre)}
        {campo("Post (después de la charla)", post, setPost)}
      </div>
    </Modal>
  )
}
