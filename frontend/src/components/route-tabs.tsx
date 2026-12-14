import { useNavigate } from "react-router-dom"
import { SlidingTabs } from "@/components/ds/sliding-tabs"

/** Pestañas con URL propia (IA 03): cada pestaña es una ruta. */
export function RouteTabs<T extends string>({
  value,
  options,
  label,
  base,
}: {
  value: T
  options: { id: T; label: string; count?: number | null; to: string }[]
  label: string
  base?: string
}) {
  const navigate = useNavigate()
  return (
    <SlidingTabs
      value={value}
      label={label}
      options={options}
      onChange={(id) => {
        const o = options.find((x) => x.id === id)
        if (o) navigate((base ?? "") + o.to, { preventScrollReset: true })
      }}
    />
  )
}
