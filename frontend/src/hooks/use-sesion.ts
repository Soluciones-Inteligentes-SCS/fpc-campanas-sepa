import { useQuery, useQueryClient } from "@tanstack/react-query"
import { useEffect } from "react"
import { auth } from "@/api/endpoints"
import { ApiError, onUnauthorized, token } from "@/api/client"
import type { Sesion } from "@/api/types"

/** Sesión actual. `null` si no hay sesión; `undefined` mientras se consulta. */
export function useSesion() {
  const qc = useQueryClient()
  const q = useQuery({
    queryKey: ["sesion"],
    queryFn: async (): Promise<Sesion | null> => {
      try {
        return await auth.sesion()
      } catch (e) {
        if (e instanceof ApiError && e.status === 401) {
          token.set(null)
          return null
        }
        throw e
      }
    },
    staleTime: 5 * 60_000,
    retry: (n, e) => !(e instanceof ApiError && e.status === 401) && n < 2,
  })
  useEffect(() => {
    const fuera = () => qc.setQueryData(["sesion"], null)
    onUnauthorized.addEventListener("401", fuera)
    return () => onUnauthorized.removeEventListener("401", fuera)
  }, [qc])
  return q
}

/** Para pantallas dentro del área con sesión: ahí la sesión siempre existe. */
export function useYo(): Sesion {
  const { data } = useSesion()
  return data as Sesion
}
