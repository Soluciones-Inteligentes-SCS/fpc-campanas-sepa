import { useMemo, useState } from "react"
import type { ColumnDef } from "@tanstack/react-table"
import { useMutation } from "@tanstack/react-query"
import { toast } from "sonner"
import { KeyRound, Power, UserPlus } from "lucide-react"
import type { Usuario } from "@/api/types"
import { catalogos } from "@/api/endpoints"
import { AddButton, Button } from "@/components/ds/button"
import { Status } from "@/components/ds/badge"
import { DataTable } from "@/components/ds/data-table"
import { Field, SelectField, TextInput } from "@/components/ds/form"
import { InlineAlert } from "@/components/ds/inline-alert"
import { Modal } from "@/components/ds/modal"
import { RowMenu } from "@/components/ds/row-menu"
import { CopyValue } from "@/components/ds/copy-value"
import { Confirm } from "@/components/confirm"
import { Buscador, FiltroSelect, useFiltros } from "@/components/filtros"
import { ErrorState, PageHeader, PageSkeleton } from "@/components/page"
import { useDatos, useRefrescar } from "@/hooks/use-datos"
import { useYo } from "@/hooks/use-sesion"
import { fechaHora, normalizar, plural } from "@/lib/format"
import type { Tone } from "@/components/ds/tone"

type Estado = "activo" | "pendiente" | "desactivado"
const ESTADO: Record<Estado, { label: string; tone: Tone }> = {
  activo: { label: "Activo", tone: "green" },
  pendiente: { label: "Sin primer ingreso", tone: "amber" },
  desactivado: { label: "Desactivado", tone: "gray" },
}
const estadoDe = (u: Usuario): Estado =>
  !u.activo
    ? "desactivado"
    : u.estadoCuenta === "PENDIENTE_ACTIVACION"
      ? "pendiente"
      : "activo"
const ROLES = ["Promotor", "Coordinador", "Administrador"] as const

/** El backend devuelve el token; el enlace es el mismo que envía por correo. */
const enlace = (setupToken: string) =>
  `${location.origin}/?setup=${encodeURIComponent(setupToken)}`

/** P-18 · Usuarios. */
export default function UsuariosPage() {
  const yo = useYo()
  const { data, isLoading, isError, refetch } = useDatos()
  const refrescar = useRefrescar()
  const { valores: f, set } = useFiltros(["q", "rol", "estado"] as const)
  const [nuevo, setNuevo] = useState(false)
  const [desactivar, setDesactivar] = useState<Usuario | null>(null)
  const [invitacion, setInvitacion] = useState<{
    nombre: string
    email: string
    link: string
    enviado: boolean
  } | null>(null)

  const activar = useMutation({
    mutationFn: (u: Usuario) => catalogos.activarUsuario(u.id, !u.activo),
    onSuccess: async (u) => {
      await refrescar()
      toast.success(u.activo ? "Usuario reactivado" : "Usuario desactivado", {
        description: u.email,
      })
      setDesactivar(null)
    },
    onError: (e) =>
      toast.error("No se pudo cambiar", { description: e.message }),
  })
  const reenviar = useMutation({
    mutationFn: (u: Usuario) => catalogos.invitar(u.id),
    onSuccess: async (r) => {
      await refrescar()
      setInvitacion({
        nombre: r.nombre,
        email: r.email,
        link: enlace(r.setupToken),
        enviado: r.emailSent,
      })
    },
    onError: (e) =>
      toast.error("No se pudo generar el enlace", { description: e.message }),
  })

  const columnas = useMemo<ColumnDef<Usuario>[]>(
    () => [
      {
        id: "n",
        header: "Nombre",
        accessorKey: "nombre",
        enableSorting: true,
        cell: ({ row: { original: u } }) => (
          <div>
            <p className="font-medium">{u.nombre}</p>
            <p className="text-[13px] text-zinc-500">{u.email}</p>
          </div>
        ),
      },
      {
        id: "r",
        header: "Rol",
        accessorKey: "rol",
        enableSorting: true,
        cell: ({ row: { original: u } }) => (
          <span className="text-zinc-700">{u.rol}</span>
        ),
      },
      {
        id: "e",
        header: "Estado",
        cell: ({ row: { original: u } }) => (
          <Status tone={ESTADO[estadoDe(u)].tone}>
            {ESTADO[estadoDe(u)].label}
          </Status>
        ),
      },
      {
        id: "a",
        header: "Último acceso",
        cell: ({ row: { original: u } }) => (
          <span className="text-zinc-600 tabular-nums">
            {u.ultimoAcceso ? fechaHora(u.ultimoAcceso) : "Nunca"}
          </span>
        ),
      },
      {
        id: "x",
        header: () => <span className="sr-only">Acciones</span>,
        meta: { align: "right" },
        cell: ({ row: { original: u } }) =>
          u.id === yo.id ? null : (
            <RowMenu
              items={[
                {
                  label:
                    estadoDe(u) === "pendiente"
                      ? "Enviar invitación otra vez"
                      : "Restablecer acceso",
                  icon: KeyRound,
                  onSelect: () => reenviar.mutate(u),
                },
                u.activo
                  ? {
                      label: "Desactivar",
                      icon: Power,
                      destructive: true,
                      onSelect: () => setDesactivar(u),
                    }
                  : {
                      label: "Reactivar",
                      icon: Power,
                      onSelect: () => activar.mutate(u),
                    },
              ]}
            />
          ),
      },
    ],
    [yo.id, reenviar, activar],
  )

  if (isLoading) return <PageSkeleton />
  if (isError || !data) return <ErrorState onRetry={() => void refetch()} />
  const usuarios = data.store.usuarios
  const visibles = usuarios.filter(
    (u) =>
      (!f.rol || u.rol === f.rol) &&
      (!f.estado || estadoDe(u) === f.estado) &&
      (!f.q ||
        normalizar(`${u.nombre} ${u.email} ${u.username}`).includes(
          normalizar(f.q),
        )),
  )

  return (
    <div>
      <PageHeader
        title="Usuarios"
        description={`${visibles.length === usuarios.length ? plural(usuarios.length, "persona", "personas") : `${visibles.length} de ${usuarios.length}`} con acceso al portal y a la app`}
        actions={
          <AddButton onClick={() => setNuevo(true)}>Nuevo usuario</AddButton>
        }
      />
      <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:flex-wrap">
        <Buscador
          value={f.q}
          onChange={(v) => set("q", v)}
          label="Buscar por nombre o correo"
          className="sm:w-72"
        />
        <FiltroSelect
          label="Rol"
          value={f.rol}
          onChange={(v) => set("rol", v)}
          options={ROLES.map((r) => ({ value: r, label: r }))}
        />
        <FiltroSelect
          label="Estado"
          value={f.estado}
          onChange={(v) => set("estado", v)}
          options={(Object.keys(ESTADO) as Estado[]).map((e) => ({
            value: e,
            label: ESTADO[e].label,
          }))}
        />
      </div>
      <DataTable
        data={visibles}
        columns={columnas}
        emptyTitle="Nadie coincide"
        emptyBody="Prueba con otro nombre, rol o estado."
      />

      {nuevo && (
        <NuevoUsuario
          onClose={() => setNuevo(false)}
          onCreado={(r) => {
            setNuevo(false)
            setInvitacion(r)
          }}
        />
      )}
      {invitacion && (
        <Modal
          open
          onClose={() => setInvitacion(null)}
          icon={UserPlus}
          title={
            invitacion.enviado
              ? "Invitación enviada"
              : "Comparte el enlace de activación"
          }
          description={
            invitacion.enviado
              ? `Le llegó un correo a ${invitacion.email} para crear su contraseña.`
              : `No se pudo enviar el correo. Envíale este enlace a ${invitacion.nombre} por un canal de la fundación.`
          }
          footer={
            <Button variant="dark" onClick={() => setInvitacion(null)}>
              Listo
            </Button>
          }
        >
          <div className="rounded-[18px] bg-white p-4 ring-1 ring-zinc-200/70">
            <p className="mb-1 text-[13px] text-zinc-500">
              Enlace de activación
            </p>
            <div className="text-sm break-all">
              <CopyValue value={invitacion.link} label="Copiar enlace" />
            </div>
            <p className="mt-2 text-xs text-zinc-500">
              Sirve una sola vez. Aparecerá como activo cuando entre por primera
              vez.
            </p>
          </div>
        </Modal>
      )}
      <Confirm
        open={!!desactivar}
        title={`Desactivar a ${desactivar?.nombre ?? ""}`}
        description={desactivar?.email}
        confirm="Desactivar"
        pending={activar.isPending}
        onClose={() => setDesactivar(null)}
        onConfirm={() => desactivar && activar.mutate(desactivar)}
      >
        <p>
          Deja de poder entrar al portal y a la app. Los registros que hizo se
          conservan.
        </p>
      </Confirm>
    </div>
  )
}

function NuevoUsuario({
  onClose,
  onCreado,
}: {
  onClose: () => void
  onCreado: (r: {
    nombre: string
    email: string
    link: string
    enviado: boolean
  }) => void
}) {
  const refrescar = useRefrescar()
  const [f, setF] = useState({ nombre: "", email: "", rol: "" })
  const [intento, setIntento] = useState(false)
  const err = {
    nombre: !f.nombre.trim() ? "Escribe el nombre completo" : undefined,
    email: !/^\S+@\S+\.\S+$/.test(f.email.trim())
      ? "Escribe un correo válido, por ejemplo nombre@fpc.pe"
      : undefined,
    rol: !f.rol ? "Elige el rol" : undefined,
  }
  const crear = useMutation({
    mutationFn: () =>
      catalogos.crearUsuario({
        nombre: f.nombre.trim(),
        email: f.email.trim().toLowerCase(),
        username: f.email.trim().toLowerCase(),
        rol: f.rol,
      }),
    onSuccess: async (r) => {
      await refrescar()
      onCreado({
        nombre: r.nombre,
        email: r.email,
        link: enlace(r.setupToken),
        enviado: r.emailSent,
      })
    },
  })
  const ver = (k: keyof typeof err) => (intento ? err[k] : undefined)
  return (
    <Modal
      open
      onClose={onClose}
      icon={UserPlus}
      title="Nuevo usuario"
      description="Recibirá un correo para crear su contraseña."
      footer={
        <>
          <Button onClick={onClose}>Cancelar</Button>
          <Button
            variant="dark"
            disabled={crear.isPending}
            onClick={() => {
              setIntento(true)
              if (!Object.values(err).some(Boolean)) crear.mutate()
            }}
          >
            {crear.isPending ? "Creando…" : "Crear usuario"}
          </Button>
        </>
      }
    >
      {crear.isError && <InlineAlert>{crear.error.message}</InlineAlert>}
      <div className="space-y-4 rounded-[18px] bg-white p-4 ring-1 ring-zinc-200/70">
        <Field label="Nombre completo" error={ver("nombre")}>
          {(id) => (
            <TextInput
              id={id}
              value={f.nombre}
              onChange={(e) => setF({ ...f, nombre: e.target.value })}
            />
          )}
        </Field>
        <Field label="Correo" error={ver("email")}>
          {(id) => (
            <TextInput
              id={id}
              type="email"
              value={f.email}
              onChange={(e) => setF({ ...f, email: e.target.value })}
            />
          )}
        </Field>
        <Field
          label="Rol"
          hint="Los promotores usan la app de campo; coordinación y administración, el portal."
          error={ver("rol")}
        >
          {(id) => (
            <SelectField
              id={id}
              value={f.rol || null}
              placeholder="Elige un rol"
              onChange={(v) => setF({ ...f, rol: v })}
              options={ROLES.map((r) => ({ value: r, label: r }))}
            />
          )}
        </Field>
      </div>
    </Modal>
  )
}
