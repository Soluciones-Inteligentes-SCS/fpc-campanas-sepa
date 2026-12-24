import { useMemo, useState } from "react"
import {
  Link,
  NavLink,
  Outlet,
  useLocation,
  useNavigate,
} from "react-router-dom"
import { useQueryClient } from "@tanstack/react-query"
import {
  BarChart3,
  ChevronDown,
  ClipboardList,
  FlaskConical,
  Inbox,
  LogOut,
  Map as MapIcon,
  Menu as MenuIcon,
  Search,
  Send,
  Settings2,
  UserRound,
  Users,
} from "lucide-react"
import type { LucideIcon } from "lucide-react"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet"
import { auth } from "@/api/endpoints"
import type { Rol } from "@/api/types"
import { useYo } from "@/hooks/use-sesion"
import { useDatos } from "@/hooks/use-datos"
import { useContadores } from "@/hooks/use-contadores"
import { ROL_LABEL } from "@/lib/domain"
import { iniciales } from "@/lib/format"
import { cn } from "@/lib/utils"

type Entrada = {
  to: string
  label: string
  corto?: string
  icon: LucideIcon
  count?: number
}

/** Entradas de la barra según el rol (IA 03 · Navegación por rol). */
function entradasDe(
  rol: Rol,
  n: ReturnType<typeof useContadores>,
): { barra: Entrada[]; menu: Entrada[] } {
  const mapa: Entrada = {
    to: "/mapa",
    label: "Mapa de establecimientos",
    icon: MapIcon,
  }
  if (rol === "Administrador")
    return {
      barra: [
        { to: "/admin/usuarios", label: "Usuarios", icon: Users },
        { to: "/configuracion", label: "Configuración", icon: Settings2 },
        { to: "/campanas", label: "Campañas", icon: ClipboardList },
      ],
      menu: [mapa],
    }
  if (rol === "Jefatura")
    return {
      barra: [
        { to: "/indicadores", label: "Indicadores", icon: BarChart3 },
        { to: "/campanas", label: "Campañas", icon: ClipboardList },
        { to: "/participantes", label: "Participantes", icon: UserRound },
        {
          to: "/sepa/seguimiento",
          label: "Derivación SEPA",
          corto: "SEPA",
          icon: Send,
        },
      ],
      menu: [mapa],
    }
  return {
    barra: [
      {
        to: "/pendientes",
        label: "Pendientes",
        icon: Inbox,
        count: n.pendientes,
      },
      { to: "/campanas", label: "Campañas", icon: ClipboardList },
      { to: "/participantes", label: "Participantes", icon: UserRound },
      {
        to: "/resultados",
        label: "Resultados",
        icon: FlaskConical,
        count: n.resultados,
      },
      {
        to: "/sepa",
        label: "Derivación SEPA",
        corto: "SEPA",
        icon: Send,
        count: n.porDerivar,
      },
      { to: "/indicadores", label: "Indicadores", icon: BarChart3 },
    ],
    menu: [
      { to: "/admin/usuarios", label: "Usuarios y voluntarios", icon: Users },
      mapa,
      {
        to: "/configuracion",
        label: "Configuración (consulta)",
        icon: Settings2,
      },
    ],
  }
}

export function AppShell() {
  const yo = useYo()
  const n = useContadores()
  const { barra, menu } = useMemo(() => entradasDe(yo.rol, n), [yo.rol, n])
  const qc = useQueryClient()
  const navigate = useNavigate()
  const [mas, setMas] = useState(false)

  async function salir() {
    await auth.salir()
    qc.clear()
    qc.setQueryData(["sesion"], null)
    navigate("/ingresar", { replace: true })
  }

  // En celular la barra inferior lleva 4 entradas; el resto va en «Más».
  const abajo = barra.slice(0, 4)
  const enMas = [...barra.slice(4), ...menu]

  return (
    <div className="min-h-dvh">
      <a
        href="#contenido"
        className="sr-only z-50 rounded-[10px] bg-zinc-900 px-3 py-2 text-sm text-white focus:not-sr-only focus:fixed focus:top-2 focus:left-2"
      >
        Saltar al contenido
      </a>
      <header className="sticky top-0 z-30 border-b border-zinc-200 bg-white/95 backdrop-blur-sm print:hidden">
        <div className="mx-auto flex h-14 max-w-[1360px] items-center gap-3 px-4 md:px-6">
          <Link
            to="/"
            className="flex shrink-0 items-center gap-2.5 rounded-[10px] outline-offset-4"
            aria-label="Campañas FPC, inicio"
          >
            <img
              src="/logo-fpc.png"
              alt=""
              className="h-7 w-auto"
              width={92}
              height={28}
            />
            <span className="hidden border-l border-zinc-200 pl-2.5 text-[13px] font-medium text-zinc-500 2xl:inline">
              Campañas
            </span>
          </Link>
          <nav
            aria-label="Principal"
            className="ml-2 hidden min-w-0 flex-1 items-center gap-1.5 overflow-x-auto py-2 md:flex"
          >
            {barra.map((e) => (
              <NavLink
                key={e.to}
                to={e.to}
                className={({ isActive }) =>
                  cn(
                    "relative inline-flex h-8 shrink-0 items-center rounded-[10px] px-3 text-sm font-medium transition-[background-color,color] duration-200",
                    isActive
                      ? "bg-zinc-900 text-white"
                      : "text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900",
                  )
                }
              >
                <>
                  {e.label}
                  {/* El contador flota sobre la esquina: al llegar los datos no empuja las entradas vecinas. */}
                  {!!e.count && (
                    <span className="absolute -top-1.5 -right-1.5 min-w-[18px] rounded-full bg-red-700 px-1 text-center text-[10px] leading-[18px] font-semibold text-white tabular-nums ring-2 ring-white">
                      {e.count}
                    </span>
                  )}
                </>
              </NavLink>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-2">
            {yo.rol !== "Administrador" && <BusquedaRapida />}
            <DropdownMenu>
              <DropdownMenuTrigger
                className="flex h-9 items-center gap-2 rounded-[10px] pr-2 pl-1 text-sm text-zinc-700 transition-colors hover:bg-zinc-100 data-[popup-open]:bg-zinc-100"
                aria-label={`Menú de ${yo.nombre}`}
              >
                <span className="flex size-7 items-center justify-center rounded-full bg-zinc-900 text-[11px] font-semibold text-white">
                  {iniciales(yo.nombre)}
                </span>
                <span className="hidden max-w-36 truncate font-medium lg:inline">
                  {yo.nombre.split(" ")[0]}
                </span>
                <ChevronDown className="hidden size-4 text-zinc-400 md:block" />
              </DropdownMenuTrigger>
              <DropdownMenuContent
                align="end"
                sideOffset={6}
                className="min-w-60 rounded-[14px] bg-white p-1.5 text-zinc-900 shadow-[0_12px_40px_-12px_rgb(0_0_0/0.25)] ring-1 ring-zinc-200"
              >
                <div className="px-2.5 py-2">
                  <p className="text-sm font-medium text-zinc-900">
                    {yo.nombre}
                  </p>
                  <p className="text-[13px] text-zinc-500">
                    {ROL_LABEL[yo.rol] ?? yo.rol} · {yo.email}
                  </p>
                </div>
                <DropdownMenuSeparator className="my-1 bg-zinc-100" />
                {menu.map((e) => (
                  <DropdownMenuItem
                    key={e.to}
                    onClick={() => navigate(e.to)}
                    className="cursor-pointer rounded-[9px] px-2.5 py-2 text-[13px] font-medium"
                  >
                    <e.icon className="size-4 text-zinc-500" />
                    {e.label}
                  </DropdownMenuItem>
                ))}
                <DropdownMenuItem
                  onClick={() => void salir()}
                  className="cursor-pointer rounded-[9px] px-2.5 py-2 text-[13px] font-medium"
                >
                  <LogOut className="size-4 text-zinc-500" />
                  Cerrar sesión
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </header>

      <main
        id="contenido"
        tabIndex={-1}
        className="mx-auto max-w-[1360px] px-4 pt-6 pb-28 outline-none md:px-6 md:pb-12 print:max-w-none print:p-0"
      >
        <Outlet />
      </main>

      {/* Barra inferior en celular: 4 entradas y «Más». */}
      <nav
        aria-label="Principal"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-zinc-200 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-sm md:hidden print:hidden"
      >
        <div className="grid grid-cols-5">
          {abajo.map((e) => (
            <NavLink
              key={e.to}
              to={e.to}
              className={({ isActive }) =>
                cn(
                  "flex h-16 flex-col items-center justify-center gap-1 text-[11px] font-medium",
                  isActive ? "text-zinc-900" : "text-zinc-500",
                )
              }
            >
              {({ isActive }) => (
                <>
                  <span
                    className={cn(
                      "relative flex h-7 w-12 items-center justify-center rounded-full transition-colors",
                      isActive && "bg-zinc-900 text-white",
                    )}
                  >
                    <e.icon className="size-[18px]" />
                    {!!e.count && (
                      <span className="absolute -top-1 -right-1 min-w-4 rounded-full bg-red-700 px-1 text-[10px] leading-4 text-white tabular-nums">
                        {e.count}
                      </span>
                    )}
                  </span>
                  {e.corto ?? e.label}
                </>
              )}
            </NavLink>
          ))}
          <button
            type="button"
            onClick={() => setMas(true)}
            className="flex h-16 flex-col items-center justify-center gap-1 text-[11px] font-medium text-zinc-500"
          >
            <span className="flex h-7 w-12 items-center justify-center">
              <MenuIcon className="size-[18px]" />
            </span>
            Más
          </button>
        </div>
      </nav>
      <Sheet open={mas} onOpenChange={setMas}>
        <SheetContent
          side="bottom"
          className="rounded-t-[24px] bg-white p-4 pb-[max(1rem,env(safe-area-inset-bottom))]"
        >
          <SheetTitle className="px-1 pb-2 text-[15px] font-semibold">
            Más
          </SheetTitle>
          <ul className="space-y-1">
            {enMas.map((e) => (
              <li key={e.to}>
                <Link
                  to={e.to}
                  onClick={() => setMas(false)}
                  className="flex h-12 items-center gap-3 rounded-[14px] px-3 text-sm font-medium text-zinc-800 hover:bg-zinc-50"
                >
                  <e.icon className="size-4 text-zinc-500" />
                  {e.label}
                  {!!e.count && (
                    <span className="ml-auto text-xs text-zinc-400 tabular-nums">
                      {e.count}
                    </span>
                  )}
                </Link>
              </li>
            ))}
            <li>
              <button
                type="button"
                onClick={() => void salir()}
                className="flex h-12 w-full items-center gap-3 rounded-[14px] px-3 text-sm font-medium text-zinc-800 hover:bg-zinc-50"
              >
                <LogOut className="size-4 text-zinc-500" />
                Cerrar sesión
              </button>
            </li>
          </ul>
        </SheetContent>
      </Sheet>
    </div>
  )
}

/** Búsqueda de participante por DNI o nombre desde cualquier pantalla (IA 03). */
function BusquedaRapida() {
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const [q, setQ] = useState("")
  useDatos()
  if (pathname === "/participantes") return null
  return (
    <form
      role="search"
      className="relative hidden min-[1360px]:block"
      onSubmit={(e) => {
        e.preventDefault()
        if (q.trim())
          navigate(`/participantes?q=${encodeURIComponent(q.trim())}`)
        setQ("")
      }}
    >
      <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-zinc-400" />
      <input
        value={q}
        onChange={(e) => setQ(e.target.value)}
        aria-label="Buscar participante por DNI o nombre"
        placeholder="Buscar por DNI o nombre"
        className="h-9 w-56 rounded-[10px] bg-zinc-100 pr-3 pl-8 text-sm text-zinc-900 outline-none placeholder:text-zinc-500 focus-visible:bg-white focus-visible:ring-2 focus-visible:ring-zinc-900/20"
      />
    </form>
  )
}
