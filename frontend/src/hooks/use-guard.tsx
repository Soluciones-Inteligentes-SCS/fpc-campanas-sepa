import { useEffect } from "react"
import { useBlocker } from "react-router-dom"
import { Confirm } from "@/components/confirm"

/** D-03: avisa antes de salir con cambios sin guardar (navegación interna y cierre de pestaña). */
export function useCambiosSinGuardar(dirty: boolean) {
  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) =>
      dirty && currentLocation.pathname !== nextLocation.pathname,
  )
  useEffect(() => {
    if (!dirty) return
    const h = (e: BeforeUnloadEvent) => e.preventDefault()
    window.addEventListener("beforeunload", h)
    return () => window.removeEventListener("beforeunload", h)
  }, [dirty])
  return (
    <Confirm
      open={blocker.state === "blocked"}
      title="Tienes cambios sin guardar"
      description="Si sales ahora, se pierden."
      confirm="Salir sin guardar"
      cancel="Seguir editando"
      onConfirm={() => blocker.proceed?.()}
      onClose={() => blocker.reset?.()}
    />
  )
}
