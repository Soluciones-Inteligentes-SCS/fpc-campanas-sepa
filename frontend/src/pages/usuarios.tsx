import { useMemo, useState } from "react"
import type { ColumnDef } from "@tanstack/react-table"
import { useMutation } from "@tanstack/react-query"
import { toast } from "sonner"
import { KeyRound, Pencil, Power, UserPlus } from "lucide-react"
import type { Usuario } from "@/api/types"
import { catalogos } from "@/api/endpoints"
import { AddButton, Button } from "@/components/ds/button"
import { Status } from "@/components/ds/badge"
import { DataTable } from "@/components/ds/data-table"
import {
  ChoiceGroup,
  Field,
  SelectField,
  TextInput,
} from "@/components/ds/form"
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
import {
  ESTADO_USUARIO as ESTADO,
  estadoUsuario as estadoDe,
  periodoTexto,
  type EstadoUsuario as Estado,
} from "@/lib/domain"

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
  const [editar, setEditar] = useState<Usuario | null>(null)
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

  /** Campañas en las que cada promotor está en el equipo de campo. */
  const asignadas = useMemo(() => {
    const m = new Map<string, number>()
    for (const c of data?.store.campanas ?? [])
      for (const a of c.equipo ?? [])
        m.set(a.usuarioId, (m.get(a.usuarioId) ?? 0) + 1)
    return m
  }, [data])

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
          <div className="space-y-1">
            <Status tone={ESTADO[estadoDe(u)].tone}>
              {ESTADO[estadoDe(u)].label}
            </Status>
            {(u.vigenciaDesde || u.vigenciaHasta) && (
              <p className="text-[13px] text-zinc-500">
                {periodoTexto(u.vigenciaDesde, u.vigenciaHasta)}
              </p>
            )}
          </div>
        ),
      },
      {
        id: "app",
        header: "App de campo",
        cell: ({ row: { original: u } }) =>
          u.rol !== "Promotor" && !u.usaAppCampo ? (
            <span className="text-zinc-400">No usa</span>
          ) : u.accesoPermanente ? (
            <span className="text-zinc-700">
              {u.rol !== "Promotor" ? "Doble rol · " : ""}Permanente, sin código
            </span>
          ) : (
            <span className="text-zinc-700">
              {u.rol !== "Promotor" ? "Doble rol · " : ""}
              {plural(asignadas.get(u.id) ?? 0, "campaña", "campañas")}
            </span>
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
          u.id === yo.id || (yo.rol === "Coordinador" && u.rol === "Administrador") ? null : (
            <RowMenu
              items={[
                {
                  label: "Editar",
                  icon: Pencil,
                  onSelect: () => setEditar(u),
                },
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
    [yo.id, yo.rol, reenviar, activar, asignadas],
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
        <UsuarioForm
          yo={yo.rol}
          onClose={() => setNuevo(false)}
          onCreado={(r) => {
            setNuevo(false)
            setInvitacion(r)
          }}
        />
      )}
      {editar && (
        <UsuarioForm
          yo={yo.rol}
          usuario={editar}
          onClose={() => setEditar(null)}
          onCreado={() => setEditar(null)}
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

type Acceso = "campana" | "permanente"

/** Crear o editar: datos, rol, periodo de activación y, para promotores, cómo entran a la app. */
function UsuarioForm({
  yo,
  usuario,
  onClose,
  onCreado,
}: {
  yo: string
  usuario?: Usuario
  onClose: () => void
  onCreado: (r: {
    nombre: string
    email: string
    link: string
    enviado: boolean
  }) => void
}) {
  const refrescar = useRefrescar()
  const [f, setF] = useState({
    nombre: usuario?.nombre ?? "",
    email: usuario?.email ?? "",
    rol: usuario?.rol ?? "",
    desde: usuario?.vigenciaDesde ?? "",
    hasta: usuario?.vigenciaHasta ?? "",
    usaAppCampo: Boolean(usuario?.usaAppCampo || usuario?.rol === "Promotor"),
    acceso: (usuario?.accesoPermanente ? "permanente" : "campana") as Acceso,
  })
  const [intento, setIntento] = useState(false)
  const err = {
    nombre: !f.nombre.trim() ? "Escribe el nombre completo" : undefined,
    email: !/^\S+@\S+\.\S+$/.test(f.email.trim())
      ? "Escribe un correo válido, por ejemplo nombre@fpc.pe"
      : undefined,
    rol: !f.rol ? "Elige el rol" : undefined,
    hasta:
      f.desde && f.hasta && f.hasta < f.desde
        ? "El fin no puede ser antes del inicio"
        : undefined,
  }
  const habilitaApp = f.rol === "Promotor" || f.usaAppCampo
  const datos = () => ({
    nombre: f.nombre.trim(),
    email: f.email.trim().toLowerCase(),
    rol: f.rol as Usuario["rol"],
    vigenciaDesde: f.desde || null,
    vigenciaHasta: f.hasta || null,
    usaAppCampo: habilitaApp,
    accesoPermanente: habilitaApp && f.acceso === "permanente",
  })
  const guardar = useMutation({
    mutationFn: async () => {
      if (usuario) {
        const r = await catalogos.editarUsuario(usuario.id, datos())
        return { ...r, setupToken: "", emailSent: false }
      }
      return catalogos.crearUsuario({ ...datos(), username: datos().email })
    },
    onSuccess: async (r) => {
      await refrescar()
      if (usuario) toast.success("Cambios guardados", { description: r.email })
      onCreado({
        nombre: r.nombre,
        email: r.email,
        link: enlace(r.setupToken),
        enviado: r.emailSent,
      })
    },
  })
  const ver = (k: keyof typeof err) => (intento ? err[k] : undefined)
  const roles = ROLES.filter(
    (r) => yo !== "Coordinador" || r !== "Administrador",
  )
  return (
    <Modal
      open
      onClose={onClose}
      icon={usuario ? Pencil : UserPlus}
      title={usuario ? `Editar a ${usuario.nombre}` : "Nuevo usuario"}
      description={
        usuario ? usuario.email : "Recibirá un correo para crear su contraseña."
      }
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
            {guardar.isPending
              ? "Guardando…"
              : usuario
                ? "Guardar cambios"
                : "Crear usuario"}
          </Button>
        </>
      }
    >
      {guardar.isError && <InlineAlert>{guardar.error.message}</InlineAlert>}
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
              options={roles.map((r) => ({ value: r, label: r }))}
            />
          )}
        </Field>
      </div>

      <div className="mt-3 space-y-4 rounded-[18px] bg-white p-4 ring-1 ring-zinc-200/70">
        <div>
          <p className="text-[13px] font-medium text-zinc-700">
            Periodo de activación
          </p>
          <p className="text-xs text-zinc-500">
            Opcional. Fuera de estas fechas la cuenta no entra, aunque esté
            activa. Déjalo vacío para que no venza.
          </p>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Desde">
            {(id) => (
              <TextInput
                id={id}
                type="date"
                value={f.desde}
                onChange={(e) => setF({ ...f, desde: e.target.value })}
              />
            )}
          </Field>
          <Field label="Hasta" error={ver("hasta")}>
            {(id) => (
              <TextInput
                id={id}
                type="date"
                value={f.hasta}
                min={f.desde || undefined}
                onChange={(e) => setF({ ...f, hasta: e.target.value })}
              />
            )}
          </Field>
        </div>
        {f.rol && f.rol !== "Promotor" && (
          <div className="space-y-1 border-t border-zinc-100 pt-4">
            <label className="flex cursor-pointer items-start gap-2.5 text-sm text-zinc-800">
              <input
                type="checkbox"
                className="mt-0.5 size-4 accent-zinc-900"
                checked={f.usaAppCampo}
                onChange={(e) => setF({ ...f, usaAppCampo: e.target.checked })}
              />
              <span>
                <span className="block font-medium">
                  También usa la app de campo (doble rol)
                </span>
                <span className="block text-xs text-zinc-500">
                  Permite entrar a la app Android como promotor y ver el código de
                  acceso de cada campaña.
                </span>
              </span>
            </label>
          </div>
        )}
        {habilitaApp && (
          <div className="space-y-1.5 border-t border-zinc-100 pt-4">
            <p className="text-[13px] font-medium text-zinc-700">
              Entrada a la app
            </p>
            <ChoiceGroup<Acceso>
              label="Entrada a la app"
              value={f.acceso}
              onChange={(v) => setF({ ...f, acceso: v })}
              options={[
                { value: "campana", label: "Con código de campaña" },
                { value: "permanente", label: "Permanente" },
              ]}
            />
            <p className="text-xs text-zinc-500">
              {f.acceso === "campana"
                ? "Entra con el código de una campaña de su equipo y solo en las fechas que le des en esa campaña."
                : "Entra sin código y ve todas las campañas publicadas en la app, sin límite de fechas."}
            </p>
          </div>
        )}
      </div>
    </Modal>
  )
}
