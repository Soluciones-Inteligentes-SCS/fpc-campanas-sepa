import { useState } from "react"
import { Link } from "react-router-dom"
import { numero, porcentaje } from "@/lib/format"
import { cn } from "@/lib/utils"

export type Porcion = {
  id: string
  label: string
  valor: number
  color: string
  ayuda?: string
  to?: string
}

const R = 70
const GROSOR = 26
const C = 2 * Math.PI * R

/**
 * Gráfico de pastel (anillo) para pocas partes de un total. La leyenda lleva nombre,
 * cantidad y porcentaje: el color nunca va solo. Al pasar el cursor por una porción
 * o por su fila, el centro muestra su cifra.
 */
export function Pastel({
  porciones,
  total: etiquetaTotal,
  vacio,
}: {
  porciones: Porcion[]
  /** Qué cuenta el centro, p. ej. «casos con hallazgo». */
  total: string
  vacio: string
}) {
  const [activa, setActiva] = useState<string | null>(null)
  const total = porciones.reduce((n, p) => n + p.valor, 0)
  const visibles = porciones.filter((p) => p.valor > 0)
  const sel = porciones.find((p) => p.id === activa)

  // Separación de 2px de superficie entre porciones; sin ella si hay una sola.
  const hueco = visibles.length > 1 ? 2 : 0
  const largos = visibles.map((p) => (p.valor / total) * C)
  const arcos = visibles.map((p, i) => ({
    ...p,
    dash: `${Math.max(0, largos[i] - hueco)} ${C}`,
    offset: -largos.slice(0, i).reduce((n, x) => n + x, 0),
  }))

  return (
    <div className="grid items-center gap-5 sm:grid-cols-[180px_minmax(0,1fr)]">
      <div className="relative mx-auto size-[180px]">
        <svg
          viewBox="0 0 180 180"
          className="size-full -rotate-90"
          role="img"
          aria-label={`${numero(total)} ${etiquetaTotal}: ${porciones
            .map((p) => `${p.label} ${p.valor}`)
            .join(", ")}`}
        >
          <circle
            cx="90"
            cy="90"
            r={R}
            fill="none"
            stroke="#f4f4f5"
            strokeWidth={GROSOR}
          />
          {arcos.map((a) => (
            <circle
              key={a.id}
              cx="90"
              cy="90"
              r={R}
              fill="none"
              stroke={a.color}
              strokeWidth={activa === a.id ? GROSOR + 6 : GROSOR}
              strokeDasharray={a.dash}
              strokeDashoffset={a.offset}
              className={cn(
                "cursor-pointer transition-[stroke-width,opacity] duration-150",
                activa && activa !== a.id && "opacity-40",
              )}
              onMouseEnter={() => setActiva(a.id)}
              onMouseLeave={() => setActiva(null)}
            />
          ))}
        </svg>
        {/* El centro reserva dos líneas fijas: no salta al cambiar de porción. */}
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="text-[26px] leading-8 font-semibold text-zinc-900 tabular-nums">
            {numero(sel ? sel.valor : total)}
          </span>
          <span className="line-clamp-2 h-8 w-[88px] text-xs leading-4 text-zinc-500">
            {sel ? sel.label : etiquetaTotal}
          </span>
        </div>
      </div>

      {total === 0 ? (
        <p className="text-[13px] text-zinc-500">{vacio}</p>
      ) : (
        <ul className="space-y-1">
          {porciones.map((p) => {
            const fila = (
              <>
                <span
                  className="mt-1.5 size-2.5 shrink-0 rounded-full"
                  style={{ background: p.color }}
                  aria-hidden
                />
                <span className="min-w-0 flex-1">
                  <span className="block text-sm text-zinc-900">{p.label}</span>
                  {p.ayuda && (
                    <span className="block text-xs text-zinc-500">
                      {p.ayuda}
                    </span>
                  )}
                </span>
                <span className="shrink-0 text-right text-sm font-medium text-zinc-900 tabular-nums">
                  {numero(p.valor)}
                  <span className="ml-1.5 font-normal text-zinc-400">
                    {porcentaje(p.valor, total)}
                  </span>
                </span>
              </>
            )
            const clase = cn(
              "flex items-start gap-2.5 rounded-[10px] px-2 py-1.5 transition-colors",
              activa === p.id && "bg-zinc-50",
            )
            return (
              <li
                key={p.id}
                onMouseEnter={() => setActiva(p.id)}
                onMouseLeave={() => setActiva(null)}
              >
                {p.to && p.valor > 0 ? (
                  <Link to={p.to} className={cn(clase, "hover:bg-zinc-50")}>
                    {fila}
                  </Link>
                ) : (
                  <div className={clase}>{fila}</div>
                )}
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
