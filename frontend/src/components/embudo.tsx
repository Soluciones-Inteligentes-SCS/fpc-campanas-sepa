import { Link } from "react-router-dom"
import type { Embudo as Datos } from "@/api/types"
import { numero, porcentaje } from "@/lib/format"
import { cn } from "@/lib/utils"

type Etapa = {
  id: string
  label: string
  valor: number
  sepa?: boolean
  to?: string
  ayuda: string
}

export function etapasDe(e: Datos, filtro = ""): Etapa[] {
  const q = (extra: string) =>
    `/participantes?${[filtro, extra].filter(Boolean).join("&")}`
  return [
    {
      id: "abordados",
      label: "Abordados",
      valor: e.participantes,
      to: q(""),
      ayuda: "Personas registradas en la campaña.",
    },
    {
      id: "evaluados",
      label: "Con prueba",
      valor: e.evaluados,
      to: q("prueba=1"),
      ayuda: "Se tomaron al menos una prueba de tamizaje.",
    },
    {
      id: "sospecha",
      label: "Sospechoso o positivo",
      valor: e.diagnosticoSospecha,
      to: q("resultado=alerta"),
      ayuda: "Resultado que requiere derivación a SEPA.",
    },
    {
      id: "derivados",
      label: "Derivados",
      valor: e.enColaSepa,
      sepa: true,
      to: q("sepa=en-sepa"),
      ayuda: "SEPA recibió la derivación.",
    },
    {
      id: "contactados",
      label: "Contactados",
      valor: e.contactados,
      sepa: true,
      ayuda: "SEPA logró hablar con la persona.",
    },
    {
      id: "activos",
      label: "Pacientes activos",
      valor: e.activos,
      sepa: true,
      to: q("sepa=enrolado"),
      ayuda: "Enrolados y en seguimiento en SEPA.",
    },
  ]
}

/**
 * Embudo de participantes. Los dos extremos van destacados; entre etapas, la
 * tasa de paso. En celular pasa a lista vertical.
 */
export function Embudo({
  datos,
  filtro,
  actualizado,
}: {
  datos: Datos
  filtro?: string
  actualizado?: string
}) {
  const etapas = etapasDe(datos, filtro)
  const max = Math.max(1, etapas[0].valor)
  return (
    <div>
      <ol className="grid gap-2 md:grid-cols-6 md:gap-0">
        {etapas.map((et, i) => {
          const extremo = i === 0 || i === etapas.length - 1
          const previa = etapas[i - 1]
          const cuerpo = (
            <>
              <span
                className={cn(
                  "block text-[13px] text-zinc-500",
                  et.sepa && "md:pt-0",
                )}
              >
                {et.label}
              </span>
              <span
                className={cn(
                  "block font-semibold text-zinc-900 tabular-nums",
                  extremo ? "text-[28px] leading-9" : "text-xl leading-9",
                )}
              >
                {numero(et.valor)}
              </span>
              <span
                className="mt-2 block h-1.5 overflow-hidden rounded-full bg-zinc-100"
                aria-hidden
              >
                <span
                  className="block h-full rounded-full bg-zinc-900 transition-[width] duration-300"
                  style={{ width: `${(et.valor / max) * 100}%` }}
                />
              </span>
              <span className="mt-1.5 block text-xs text-zinc-400 tabular-nums">
                {previa
                  ? `${porcentaje(et.valor, previa.valor)} de la etapa anterior`
                  : "100 %"}
              </span>
            </>
          )
          return (
            <li
              key={et.id}
              className={cn(
                "relative rounded-[14px] p-3 md:rounded-none md:px-4 md:py-1",
                i > 0 && "md:border-l md:border-zinc-100",
                "max-md:bg-zinc-50 max-md:ring-1 max-md:ring-zinc-200/60",
              )}
              title={et.ayuda}
            >
              {et.to ? (
                <Link
                  to={et.to}
                  className="block rounded-[10px] outline-offset-4 hover:[&_span:nth-child(2)]:underline"
                >
                  {cuerpo}
                </Link>
              ) : (
                cuerpo
              )}
            </li>
          )
        })}
      </ol>
      <p className="mt-4 text-xs text-zinc-500">
        Las tres últimas etapas son{" "}
        <span className="font-medium text-zinc-700">según SEPA</span>
        {actualizado ? `, actualizado ${actualizado}` : ""}. Cada derivación
        cuenta por separado; los pacientes activos se cuentan una vez por
        persona.
      </p>
    </div>
  )
}
