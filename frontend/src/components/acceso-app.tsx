import { useState } from "react"
import { useNavigate } from "react-router-dom"
import { useMutation } from "@tanstack/react-query"
import { toast } from "sonner"
import { Copy, Pencil, RefreshCw } from "lucide-react"
import type { Campana, Usuario } from "@/api/types"
import { campanas as api } from "@/api/endpoints"
import { Button } from "@/components/ds/button"
import { Card } from "@/components/ds/card"
import { Confirm } from "@/components/confirm"
import { useRefrescar } from "@/hooks/use-datos"
import { ventanaTexto } from "@/lib/domain"
import { plural } from "@/lib/format"

/** P-03 · Acceso a la app: el código de la campaña y quién entra con él, en qué fechas. */
export function AccesoApp({
  c,
  usuarios,
  gestiona,
}: {
  c: Campana
  usuarios: Usuario[]
  gestiona: boolean
}) {
  const refrescar = useRefrescar()
  const navigate = useNavigate()
  const [confirmar, setConfirmar] = useState(false)
  const nuevo = useMutation({
    mutationFn: () => api.regenerarCodigo(c.id),
    onSuccess: async (r) => {
      await refrescar()
      setConfirmar(false)
      toast.success("Código nuevo generado", { description: r.codigoAcceso })
    },
    onError: (e) =>
      toast.error("No se pudo generar el código", { description: e.message }),
  })
  async function copiar(codigo: string) {
    try {
      await navigator.clipboard.writeText(codigo)
      toast.success("Código copiado", { description: codigo, duration: 1800 })
    } catch {
      toast.error("No se pudo copiar el código", {
        description: "Selecciónalo y cópialo manualmente.",
      })
    }
  }
  const porId = new Map(usuarios.map((u) => [u.id, u]))
  const equipo = c.equipo ?? []

  return (
    <Card
      title="Acceso a la app"
      description="El equipo ingresa este código una vez, con señal, antes de viajar. Después abre la app con su PIN."
    >
      {c.codigoAcceso ? (
        <div className="flex items-center justify-between gap-3 rounded-[14px] bg-zinc-50 py-2.5 pr-2.5 pl-4">
          <span className="font-mono text-2xl font-semibold tracking-[0.25em] text-zinc-900 select-all">
            {c.codigoAcceso}
          </span>
          <Button icon={Copy} onClick={() => copiar(c.codigoAcceso!)}>
            Copiar
          </Button>
        </div>
      ) : (
        <p className="text-sm text-zinc-500">
          El código aparece al guardar la campaña.
        </p>
      )}

      <p className="mt-4 mb-2 text-[13px] font-medium text-zinc-700">
        {equipo.length
          ? plural(
              equipo.length,
              "persona en el equipo",
              "personas en el equipo",
            )
          : "Nadie en el equipo"}
      </p>
      {equipo.length > 0 ? (
        <ul className="space-y-1.5 text-sm">
          {equipo.map((a) => (
            <li key={a.usuarioId} className="flex justify-between gap-3">
              <span className="truncate text-zinc-900">
                {porId.get(a.usuarioId)?.nombre ?? "Usuario eliminado"}
              </span>
              <span className="shrink-0 text-[13px] text-zinc-500 tabular-nums">
                {ventanaTexto(c, a)}
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-[13px] text-zinc-500">
          Solo entran los promotores con acceso permanente.
        </p>
      )}

      {gestiona && (
        <div className="mt-4 flex flex-wrap gap-2">
          <Button
            icon={Pencil}
            onClick={() => navigate(`/campanas/${c.id}/editar`)}
          >
            Editar equipo
          </Button>
          {c.codigoAcceso && (
            <Button icon={RefreshCw} onClick={() => setConfirmar(true)}>
              Generar código nuevo
            </Button>
          )}
        </div>
      )}

      <Confirm
        open={confirmar}
        title="Generar un código nuevo"
        description={`Código actual: ${c.codigoAcceso ?? ""}`}
        confirm="Generar código nuevo"
        pending={nuevo.isPending}
        onClose={() => setConfirmar(false)}
        onConfirm={() => nuevo.mutate()}
      >
        <p>
          Úsalo si el código circuló fuera del equipo. El actual deja de servir
          para entrar. Quienes ya entraron siguen con su PIN y no tienen que
          hacer nada.
        </p>
      </Confirm>
    </Card>
  )
}
