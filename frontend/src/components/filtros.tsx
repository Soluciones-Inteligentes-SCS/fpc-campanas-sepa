import { Search, X } from "lucide-react"
import { useSearchParams } from "react-router-dom"
import { SelectField } from "@/components/ds/form"
import { cn } from "@/lib/utils"

/** Lee y escribe filtros en la URL: las listas se pueden compartir y recargar. */
export function useFiltros<K extends string>(claves: readonly K[]) {
  const [params, setParams] = useSearchParams()
  const valores = Object.fromEntries(
    claves.map((k) => [k, params.get(k) ?? ""]),
  ) as Record<K, string>
  const set = (k: K, v: string) =>
    setParams(
      (prev) => {
        const n = new URLSearchParams(prev)
        if (v) n.set(k, v)
        else n.delete(k)
        return n
      },
      { replace: true, preventScrollReset: true },
    )
  const limpiar = (mantener: K[] = []) =>
    setParams(
      (prev) => {
        const n = new URLSearchParams()
        for (const k of mantener) if (prev.get(k)) n.set(k, prev.get(k)!)
        return n
      },
      { replace: true, preventScrollReset: true },
    )
  return { valores, set, limpiar }
}

export function Buscador({
  value,
  onChange,
  label,
  className,
}: {
  value: string
  onChange: (v: string) => void
  label: string
  className?: string
}) {
  return (
    <div className={cn("relative min-w-0", className)}>
      <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-zinc-400" />
      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-label={label}
        placeholder={label}
        className="h-9 w-full rounded-[10px] bg-white pr-3 pl-9 text-sm text-zinc-900 ring-1 ring-zinc-200 outline-none placeholder:text-zinc-400 focus-visible:ring-2 focus-visible:ring-zinc-900/20 max-sm:text-base"
      />
    </div>
  )
}

export type OpcionFiltro = { value: string; label: string }

/** Select de filtro con «Todos» como primera opción. */
export function FiltroSelect({
  label,
  value,
  options,
  onChange,
  todos = "Todos",
}: {
  label: string
  value: string
  options: OpcionFiltro[]
  onChange: (v: string) => void
  todos?: string
}) {
  return (
    <div className="w-full min-w-0 sm:w-44">
      <span className="sr-only">{label}</span>
      <SelectField
        value={value || "__todos"}
        onChange={(v) => onChange(v === "__todos" ? "" : v)}
        options={[
          { value: "__todos", label: `${label}: ${todos.toLowerCase()}` },
          ...options.map((o) => ({ ...o, label: `${label}: ${o.label}` })),
        ]}
      />
    </div>
  )
}

/** Etiquetas de filtros activos y «Limpiar todo». */
export function FiltrosActivos({
  activos,
  onQuitar,
  onLimpiar,
}: {
  activos: { clave: string; label: string }[]
  onQuitar: (clave: string) => void
  onLimpiar: () => void
}) {
  if (!activos.length) return null
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {activos.map((a) => (
        <button
          key={a.clave}
          type="button"
          onClick={() => onQuitar(a.clave)}
          className="inline-flex h-7 items-center gap-1 rounded-full bg-zinc-900 pr-2 pl-2.5 text-xs font-medium text-white transition-transform active:scale-[0.97]"
          aria-label={`Quitar filtro ${a.label}`}
        >
          {a.label}
          <X className="size-3.5 text-zinc-400" />
        </button>
      ))}
      <button
        type="button"
        onClick={onLimpiar}
        className="h-7 px-2 text-xs font-medium text-zinc-600 underline-offset-4 hover:text-zinc-900 hover:underline"
      >
        Limpiar todo
      </button>
    </div>
  )
}
