import { Trash2, UserPlus, Users } from "lucide-react"
import type { AccesoCampana, ModoAcceso, Usuario } from "@/api/types"
import { Button, IconButton } from "@/components/ds/button"
import { Card } from "@/components/ds/card"
import { SelectField, TextInput } from "@/components/ds/form"
import { InlineAlert } from "@/components/ds/inline-alert"
import { SearchSelect } from "@/components/ds/search-select"
import {
  MODO_ACCESO,
  errorAcceso,
  estadoUsuario,
  ventanaTexto,
} from "@/lib/domain"

const MODOS = (Object.keys(MODO_ACCESO) as ModoAcceso[]).map((m) => ({
  value: m,
  label: MODO_ACCESO[m],
}))

/**
 * P-08 · Equipo de campo: quién entra a la campaña en la app y en qué fechas. El código
 * de la campaña lo ingresan una vez, con señal, antes de viajar; luego abren con su PIN.
 */
export function EquipoCampo({
  equipo,
  usuarios,
  fechas,
  onChange,
  error,
}: {
  equipo: AccesoCampana[]
  usuarios: Usuario[]
  fechas: { fechaInicio: string; fechaFin: string }
  onChange: (equipo: AccesoCampana[]) => void
  /** Muestra los errores de cada integrante (al intentar publicar). */
  error: boolean
}) {
  const porId = new Map(usuarios.map((u) => [u.id, u]))
  const promotores = usuarios.filter(
    (u) =>
      (u.rol === "Promotor" || u.usaAppCampo) &&
      !["desactivado", "vencido"].includes(estadoUsuario(u)),
  )
  const disponibles = promotores.filter(
    (u) => !equipo.some((a) => a.usuarioId === u.id),
  )
  const conFechas = !!fechas.fechaInicio && !!fechas.fechaFin
  const set = (i: number, p: Partial<AccesoCampana>) =>
    onChange(equipo.map((a, j) => (j === i ? { ...a, ...p } : a)))

  return (
    <Card
      title="Equipo de campo"
      description="Quién entra a esta campaña en la app y en qué fechas. Entran una vez con el código de la campaña y después abren la app con su PIN, aunque no tengan señal."
      icon={Users}
      tone="rose"
    >
      <div data-campo="equipo" className="space-y-3">
        {equipo.length > 0 && (
          <ul className="divide-y divide-zinc-100 rounded-[14px] ring-1 ring-zinc-200">
            {equipo.map((a, i) => {
              const u = porId.get(a.usuarioId)
              const problema = error ? errorAcceso(a) : undefined
              return (
                <li
                  key={a.usuarioId}
                  data-campo={`eq${i}`}
                  className="grid gap-3 p-3 sm:grid-cols-[minmax(0,1fr)_220px_auto] sm:items-start"
                >
                  <div className="min-w-0 pt-1">
                    <p className="truncate text-sm font-medium text-zinc-900">
                      {u?.nombre ?? "Usuario eliminado"}
                    </p>
                    <p className="truncate text-[13px] text-zinc-500">
                      {u?.accesoPermanente
                        ? "Tiene acceso permanente: entra sin código"
                        : conFechas ||
                            a.modo === "RANGO" ||
                            a.modo === "SIN_LIMITE"
                          ? `Entra: ${ventanaTexto(fechas, a)}`
                          : "Entra según las fechas que pongas arriba"}
                    </p>
                  </div>
                  <div className="space-y-2">
                    <SelectField<ModoAcceso>
                      value={a.modo}
                      onChange={(modo) =>
                        set(i, {
                          modo,
                          margenDias:
                            modo === "MARGEN" ? (a.margenDias ?? 7) : undefined,
                          desde:
                            modo === "RANGO"
                              ? (a.desde ?? fechas.fechaInicio ?? "")
                              : undefined,
                          hasta:
                            modo === "RANGO"
                              ? (a.hasta ?? fechas.fechaFin ?? "")
                              : undefined,
                        })
                      }
                      options={MODOS}
                    />
                    {a.modo === "MARGEN" && (
                      <label className="flex items-center gap-2 text-[13px] text-zinc-600">
                        ±
                        <TextInput
                          type="number"
                          inputMode="numeric"
                          min={1}
                          max={365}
                          className="w-20"
                          aria-label="Días de margen"
                          value={a.margenDias ?? ""}
                          onChange={(e) =>
                            set(i, {
                              margenDias:
                                e.target.value === ""
                                  ? undefined
                                  : Number(e.target.value),
                            })
                          }
                        />
                        días
                      </label>
                    )}
                    {a.modo === "RANGO" && (
                      <div className="grid grid-cols-2 gap-2">
                        <TextInput
                          type="date"
                          aria-label="Desde"
                          value={a.desde ?? ""}
                          onChange={(e) => set(i, { desde: e.target.value })}
                        />
                        <TextInput
                          type="date"
                          aria-label="Hasta"
                          min={a.desde || undefined}
                          value={a.hasta ?? ""}
                          onChange={(e) => set(i, { hasta: e.target.value })}
                        />
                      </div>
                    )}
                    {problema && (
                      <p className="text-xs text-red-700">{problema}</p>
                    )}
                  </div>
                  <IconButton
                    icon={Trash2}
                    label={`Quitar a ${u?.nombre ?? "este usuario"} del equipo`}
                    onClick={() => onChange(equipo.filter((_, j) => j !== i))}
                  />
                </li>
              )
            })}
          </ul>
        )}

        {equipo.length === 0 && (
          <InlineAlert tone="neutral">
            Sin equipo, solo entran los promotores con acceso permanente.
          </InlineAlert>
        )}

        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <div className="sm:w-80">
            <SearchSelect
              value={null}
              placeholder={
                disponibles.length
                  ? "Agregar promotor"
                  : "Ya están todos los promotores"
              }
              searchPlaceholder="Buscar por nombre o correo"
              disabled={!disponibles.length}
              onChange={(id) =>
                onChange([...equipo, { usuarioId: id, modo: "CAMPANA" }])
              }
              options={disponibles.map((u) => ({
                value: u.id,
                label: u.nombre,
                sublabel: u.rol === "Promotor" ? u.email : `${u.rol} (doble rol) · ${u.email}`,
              }))}
            />
          </div>
          {disponibles.length > 1 && (
            <Button
              icon={UserPlus}
              onClick={() =>
                onChange([
                  ...equipo,
                  ...disponibles.map((u) => ({
                    usuarioId: u.id,
                    modo: "CAMPANA" as const,
                  })),
                ])
              }
            >
              Agregar a los {disponibles.length} promotores
            </Button>
          )}
        </div>
      </div>
    </Card>
  )
}
