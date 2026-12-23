import { useState } from "react"
import { Link, useParams } from "react-router-dom"
import { useMutation } from "@tanstack/react-query"
import { toast } from "sonner"
import { Check, Pencil, Phone, RotateCw, Send, UserRound } from "lucide-react"
import type { Participante } from "@/api/types"
import { participantes as api } from "@/api/endpoints"
import { Button } from "@/components/ds/button"
import { Chip, Status } from "@/components/ds/badge"
import { Card, Item } from "@/components/ds/card"
import { DataList } from "@/components/ds/data"
import { Field, SelectField, TextInput } from "@/components/ds/form"
import { InlineAlert } from "@/components/ds/inline-alert"
import { Modal } from "@/components/ds/modal"
import { DialogoDerivar } from "@/components/derivar"
import { ErrorState, PageHeader, PageSkeleton } from "@/components/page"
import {
  useDatos,
  useIndices,
  useRefrescar,
  type Indices,
} from "@/hooks/use-datos"
import { useYo } from "@/hooks/use-sesion"
import {
  CONSENTIMIENTO,
  DATO_FALTANTE,
  FALTANTE_EDITABLE,
  ETAPA_SEPA,
  MOTIVO_CIERRE,
  ORIGEN,
  RESULTADO,
  SEGURO,
  etapaSepa,
  resultadoDe,
} from "@/lib/domain"
import { celular, fechaCorta, fechaHora, plural } from "@/lib/format"
import { cn } from "@/lib/utils"

/** P-10 · Ficha del participante: quién es, qué le pasó y en qué está. */
export default function FichaPage() {
  const { id = "" } = useParams()
  const yo = useYo()
  const { data, isLoading, isError, refetch } = useDatos()
  const idx = useIndices(data)
  const [derivar, setDerivar] = useState(false)
  const [editar, setEditar] = useState(false)

  if (isLoading) return <PageSkeleton rows={10} />
  if (isError || !data || !idx)
    return <ErrorState onRetry={() => void refetch()} />
  const p = data.store.records.find((r) => r.clientId === id)
  if (!p)
    return (
      <ErrorState
        title="No encontramos a esta persona"
        body="Puede que el enlace esté mal escrito o que el registro se haya reemplazado."
      />
    )

  const c = idx.campana.get(p.campaignId)
  const etapa = etapaSepa(p)
  const r = resultadoDe(p)
  const opera = yo.rol === "Coordinador"
  const otros = (idx.porDni.get(p.dni) ?? []).filter(
    (x) => x.clientId !== p.clientId,
  )

  const principal = !opera ? null : etapa === "por-derivar" ? (
    <Button variant="brand" icon={Send} onClick={() => setDerivar(true)}>
      Derivar a SEPA
    </Button>
  ) : etapa === "fallo" ? (
    <Button variant="brand" icon={RotateCw} onClick={() => setDerivar(true)}>
      Reintentar derivación
    </Button>
  ) : etapa === "faltan-datos" &&
    p.problems.some((m) => FALTANTE_EDITABLE.has(m)) ? (
    <Button variant="dark" icon={Pencil} onClick={() => setEditar(true)}>
      Completar datos
    </Button>
  ) : null

  return (
    <div>
      <PageHeader
        back={{ to: "/participantes", label: "Participantes" }}
        title={p.fullName || "Sin nombre"}
        tags={
          <>
            <Chip tone={r.tone}>{r.label}</Chip>
            {etapa !== "no-aplica" && (
              <Chip tone={ETAPA_SEPA[etapa].tone}>
                {ETAPA_SEPA[etapa].label}
              </Chip>
            )}
          </>
        }
        description={
          <span className="tabular-nums">
            {p.documentType ?? "DNI"} {p.dni || "sin registrar"}
            {p.age !== null ? ` · ${p.age} años` : ""} ·{" "}
            {c?.nombre ?? p.campaignId}
          </span>
        }
        actions={principal}
      />

      {etapa === "faltan-datos" && p.problems.length > 0 && (
        <div className="mb-4">
          <InlineAlert tone="warning">
            Para derivar a SEPA falta:{" "}
            {p.problems.map((m) => DATO_FALTANTE[m] ?? m).join(" · ")}.
          </InlineAlert>
        </div>
      )}
      {etapa === "fallo" && (
        <div className="mb-4">
          <InlineAlert>
            SEPA no aceptó la derivación:{" "}
            {p.deliveryError?.message ?? "sin detalle"}. Corrige los datos y
            reintenta.
          </InlineAlert>
        </div>
      )}

      {p.accessFlag && (
        <div className="mb-4">
          <InlineAlert tone="warning">
            {p.accessFlag === "CLOCK_AHEAD"
              ? "La fecha de registro es posterior a la llegada al servidor: el reloj del teléfono estaba adelantado. Revisa la fecha real con el promotor."
              : "Se registró fuera de las fechas de acceso del promotor a esta campaña. Confirma con el equipo que la atención fue real."}
          </InlineAlert>
        </div>
      )}
      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-4">
          <Card title="Línea de tiempo">
            <LineaTiempo p={p} idx={idx} />
          </Card>
          <Card title="Pruebas y resultados">
            {p.examsTaken.length || Object.keys(p.examResults).length ? (
              <ul className="divide-y divide-zinc-100">
                {[
                  ...new Set([...p.examsTaken, ...Object.keys(p.examResults)]),
                ].map((e) => {
                  const res = p.examResults[e]
                  const ex = idx.examen.get(e)
                  return (
                    <li
                      key={e}
                      className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0"
                    >
                      <div>
                        <p className="text-sm font-medium text-zinc-900">
                          {ex?.name ?? e}
                        </p>
                        <p className="text-[13px] text-zinc-500">
                          {ex?.cancer ?? "Prueba"}
                        </p>
                      </div>
                      {res ? (
                        <Chip tone={RESULTADO[res].tone}>
                          {RESULTADO[res].label}
                        </Chip>
                      ) : (
                        <span className="text-[13px] text-zinc-400">
                          Sin resultado
                        </span>
                      )}
                    </li>
                  )
                })}
              </ul>
            ) : (
              <p className="text-[13px] text-zinc-500">
                No se tomó ninguna prueba.
              </p>
            )}
            {p.medicalIndication && (
              <p className="mt-3 text-[13px] text-zinc-600">
                Indicación: {p.medicalIndication}
              </p>
            )}
          </Card>
          <Card title="Datos complementarios">
            <DataList
              items={[
                [
                  "Sexo",
                  p.sex === "FEMALE"
                    ? "Mujer"
                    : p.sex === "MALE"
                      ? "Hombre"
                      : "Sin registrar",
                ],
                [
                  "Peso y talla",
                  p.weightKg || p.heightCm
                    ? `${p.weightKg ?? "—"} kg · ${p.heightCm ?? "—"} cm`
                    : "Sin registrar",
                ],
                ["Seguro", p.insurance ? SEGURO[p.insurance] : "Sin registrar"],
                ["Síntomas previos", p.priorSymptoms || "Sin registrar"],
                ["Observaciones", p.observationText || "Sin registrar"],
                ["Origen", ORIGEN[p.origen]],
              ]}
            />
            {Object.keys(p.surveyAnswers).length > 0 && (
              <div className="mt-4">
                <p className="mb-2 text-[13px] font-medium text-zinc-500">
                  Respuestas de la encuesta
                </p>
                <ul className="space-y-1.5 text-[13px]">
                  {Object.entries(p.surveyAnswers).map(([q, a]) => {
                    const pregunta = data.store.surveys
                      .flatMap((s) => s.questions)
                      .find((x) => x.id === q)
                    return (
                      <li key={q}>
                        <span className="text-zinc-500">
                          {pregunta?.text ?? q}
                        </span>{" "}
                        <span className="font-medium text-zinc-900">
                          {a.join(", ")}
                        </span>
                      </li>
                    )
                  })}
                </ul>
              </div>
            )}
          </Card>
        </div>

        <div className="space-y-4">
          <Card
            title="Contacto"
            action={
              opera ? (
                <Button icon={Pencil} onClick={() => setEditar(true)}>
                  Corregir
                </Button>
              ) : undefined
            }
          >
            <DataList
              labelWidth={110}
              items={[
                [
                  "Celular",
                  <span className="inline-flex items-center gap-1.5 tabular-nums">
                    <Phone className="size-3.5 text-zinc-400" />
                    {celular(p.phone)}
                  </span>,
                ],
                ...(p.guardianName
                  ? ([["Acompañante", p.guardianName]] as [
                      string,
                      React.ReactNode,
                    ][])
                  : []),
                [
                  "Otro contacto",
                  p.extraContactName
                    ? `${p.extraContactName} · ${celular(p.extraPhone)}`
                    : "Sin registrar",
                ],
              ]}
            />
          </Card>
          <Card title="Consentimiento">
            <div className="flex items-center gap-2">
              <Status tone={CONSENTIMIENTO[p.consentStatus].tone}>
                {CONSENTIMIENTO[p.consentStatus].label}
              </Status>
            </div>
            <p className="mt-2 text-[13px] text-zinc-500">
              {!p.consentSignerName
                ? "Sin firma registrada."
                : `${p.consentStatus === "SIGNED" ? "" : "Firma tomada en la tableta: "}${p.consentSignerRole === "GUARDIAN" ? "firmó el acompañante" : "firmó"} ${p.consentSignerName}${p.consentDecidedAt ? ` el ${fechaCorta(p.consentDecidedAt)}` : ""} · plantilla ${p.consentTemplateVersion ?? "sin versión"}`.replace(
                    /^f/,
                    "F",
                  )}
            </p>
            {p.consentStatus !== "SIGNED" && p.consentStatus !== "REFUSED" && (
              <p className="mt-2 text-[13px] text-zinc-500">
                La constancia con la firma llega desde la tableta al
                sincronizar.
              </p>
            )}
          </Card>
          <Card
            title="Otros registros"
            description={
              otros.length ? undefined : "No participó en otras campañas."
            }
          >
            {otros.length > 0 && (
              <div className="space-y-2">
                {otros.map((o) => (
                  <Link
                    key={o.clientId}
                    to={`/participantes/${encodeURIComponent(o.clientId)}`}
                    className="block"
                  >
                    <Item
                      title={
                        idx.campana.get(o.campaignId)?.nombre ?? o.campaignId
                      }
                      meta={`${fechaCorta(o.createdAt)} · ${resultadoDe(o).label}`}
                    />
                  </Link>
                ))}
              </div>
            )}
          </Card>
        </div>
      </div>

      {derivar && (
        <DialogoDerivar
          personas={[p]}
          campana={(cid) => idx.campana.get(cid)?.nombre ?? cid}
          onClose={() => setDerivar(false)}
        />
      )}
      {editar && <EditarContacto p={p} onClose={() => setEditar(false)} />}
    </div>
  )
}

function LineaTiempo({ p, idx }: { p: Participante; idx: Indices }) {
  const etapa = etapaSepa(p)
  const c = idx.campana.get(p.campaignId)
  const sepa = p.sepa
  const hitos: { titulo: string; detalle: string; hecho: boolean }[] = [
    {
      titulo: "Registrado en campo",
      detalle: `${c?.nombre ?? p.campaignId} · ${ORIGEN[p.origen]} · ${fechaHora(p.createdAt)}`,
      hecho: true,
    },
    {
      titulo: "Consentimiento",
      detalle:
        p.consentStatus === "SIGNED"
          ? `Firmado ${p.consentDecidedAt ? fechaCorta(p.consentDecidedAt) : ""}`
          : CONSENTIMIENTO[p.consentStatus].label,
      hecho: p.consentStatus === "SIGNED",
    },
    {
      titulo: "Pruebas",
      detalle: p.examsTaken.length
        ? p.examsTaken.map((e) => idx.examen.get(e)?.name ?? e).join(", ")
        : "Sin pruebas",
      hecho: p.examsTaken.length > 0,
    },
    {
      titulo: "Resultado",
      detalle: resultadoDe(p).label,
      hecho: !!p.screeningResult,
    },
  ]
  if (etapa !== "no-aplica") {
    hitos.push({
      titulo: "Derivación a SEPA",
      detalle: p.requestedAt
        ? `${ETAPA_SEPA[etapa].label} · ${fechaHora(p.requestedAt)}`
        : ETAPA_SEPA[etapa].label,
      hecho: !!p.requestedAt,
    })
    if (sepa?.status)
      hitos.push({
        titulo: "Seguimiento según SEPA",
        detalle: [
          ETAPA_SEPA[etapa].label,
          sepa.contactAttempts
            ? plural(
                sepa.contactAttempts,
                "intento de contacto",
                "intentos de contacto",
              )
            : null,
          sepa.closureReason ? MOTIVO_CIERRE[sepa.closureReason] : null,
          sepa.updatedAt ? `actualizado ${fechaHora(sepa.updatedAt)}` : null,
        ]
          .filter(Boolean)
          .join(" · "),
        hecho: true,
      })
  }
  return (
    <ol className="relative space-y-4 pl-7 before:absolute before:top-1 before:bottom-1 before:left-[9px] before:w-px before:bg-zinc-200">
      {hitos.map((h) => (
        <li key={h.titulo} className="relative">
          <span
            className={cn(
              "absolute top-0.5 -left-7 flex size-[19px] items-center justify-center rounded-full ring-4 ring-white",
              h.hecho ? "bg-zinc-900 text-white" : "bg-zinc-100 ring-white",
            )}
          >
            {h.hecho && <Check className="size-3" />}
          </span>
          <p className="text-sm font-medium text-zinc-900">{h.titulo}</p>
          <p className="text-[13px] text-zinc-500">{h.detalle}</p>
        </li>
      ))}
    </ol>
  )
}

function EditarContacto({
  p,
  onClose,
}: {
  p: Participante
  onClose: () => void
}) {
  const refrescar = useRefrescar()
  const [f, setF] = useState({
    fullName: p.fullName,
    documentType: p.documentType ?? "DNI",
    dni: p.dni,
    phone: p.phone,
  })
  const [intento, setIntento] = useState(false)
  const err = {
    fullName: !f.fullName.trim() ? "Escribe el nombre completo" : undefined,
    dni: !(f.documentType === "DNI" ? /^\d{8}$/ : /^\d{9}$/).test(f.dni.trim())
      ? f.documentType === "DNI"
        ? "El DNI tiene 8 dígitos"
        : "Este documento tiene 9 dígitos"
      : undefined,
    phone: !/^(\+51)?9\d{8}$/.test(f.phone.replace(/\s/g, ""))
      ? "Escribe un celular de 9 dígitos que empiece con 9"
      : undefined,
  }
  const guardar = useMutation({
    mutationFn: () =>
      api.actualizar(p.clientId, {
        ...f,
        fullName: f.fullName.trim(),
        dni: f.dni.trim(),
        phone: f.phone.replace(/\s/g, ""),
      }),
    onSuccess: async () => {
      await refrescar()
      toast.success("Datos corregidos")
      onClose()
    },
    onError: (e) =>
      toast.error("No se pudo guardar", { description: e.message }),
  })
  const ver = (k: keyof typeof err) => (intento ? err[k] : undefined)
  return (
    <Modal
      open
      onClose={onClose}
      icon={UserRound}
      title="Corregir datos"
      description="Si cambias el nombre o el documento, la constancia firmada deja de valer y hay que volver a firmarla."
      footer={
        <>
          <Button onClick={onClose}>Cancelar</Button>
          <Button
            variant="dark"
            disabled={guardar.isPending}
            onClick={() => {
              setIntento(true)
              if (!Object.values(err).some(Boolean)) guardar.mutate()
            }}
          >
            {guardar.isPending ? "Guardando…" : "Guardar"}
          </Button>
        </>
      }
    >
      <div className="space-y-4 rounded-[18px] bg-white p-4 ring-1 ring-zinc-200/70">
        <Field label="Nombre completo" error={ver("fullName")}>
          {(id) => (
            <TextInput
              id={id}
              value={f.fullName}
              onChange={(e) => setF({ ...f, fullName: e.target.value })}
            />
          )}
        </Field>
        <div className="grid gap-4 sm:grid-cols-[140px_1fr]">
          <Field label="Documento">
            {(id) => (
              <SelectField
                id={id}
                value={f.documentType}
                onChange={(v) => setF({ ...f, documentType: v })}
                options={[
                  { value: "DNI", label: "DNI" },
                  { value: "CE", label: "Carné de extranjería" },
                  { value: "CPP", label: "CPP" },
                ]}
              />
            )}
          </Field>
          <Field label="Número" error={ver("dni")}>
            {(id) => (
              <TextInput
                id={id}
                inputMode="numeric"
                value={f.dni}
                onChange={(e) =>
                  setF({ ...f, dni: e.target.value.replace(/\D/g, "") })
                }
                className="tabular-nums"
              />
            )}
          </Field>
        </div>
        <Field
          label={p.guardianName ? "Celular del acompañante" : "Celular"}
          error={ver("phone")}
        >
          {(id) => (
            <TextInput
              id={id}
              inputMode="tel"
              value={f.phone}
              onChange={(e) => setF({ ...f, phone: e.target.value })}
              className="tabular-nums"
            />
          )}
        </Field>
      </div>
    </Modal>
  )
}
