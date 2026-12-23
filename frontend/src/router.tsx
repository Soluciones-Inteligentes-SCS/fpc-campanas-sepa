/* eslint-disable react-refresh/only-export-components -- el router define sus envoltorios de ruta aquí */
import { lazy, Suspense, type ComponentType } from "react"
import {
  createBrowserRouter,
  Navigate,
  Outlet,
  useLocation,
} from "react-router-dom"
import { AppShell } from "@/components/app-shell"
import { PageSkeleton } from "@/components/page"
import { useSesion } from "@/hooks/use-sesion"
import { inicioDe } from "@/lib/domain"
import type { Rol } from "@/api/types"
import LoginPage from "@/pages/login"

/** Cada pantalla se descarga al abrirla por primera vez. */
function pagina(cargar: () => Promise<{ default: ComponentType }>) {
  const Lazy = lazy(cargar)
  return function Pagina() {
    return (
      <Suspense fallback={<PageSkeleton />}>
        <Lazy />
      </Suspense>
    )
  }
}

const PendientesPage = pagina(() => import("@/pages/pendientes"))
const CampanasPage = pagina(() => import("@/pages/campanas/lista"))
const CampanaPage = pagina(() => import("@/pages/campanas/detalle"))
const CampanaFormPage = pagina(() => import("@/pages/campanas/form"))
const ParticipantesPage = pagina(() => import("@/pages/participantes/lista"))
const FichaPage = pagina(() => import("@/pages/participantes/ficha"))
const ImportarParticipantesPage = pagina(
  () => import("@/pages/participantes/importar"),
)
const ResultadosPage = pagina(() => import("@/pages/resultados/lista"))
const ImportarResultadosPage = pagina(
  () => import("@/pages/resultados/importar"),
)
const CapturaPage = pagina(() => import("@/pages/resultados/captura"))
const SepaPage = pagina(() => import("@/pages/sepa"))
const IndicadoresPage = pagina(() => import("@/pages/indicadores"))
const MapaPage = pagina(() => import("@/pages/mapa"))
const UsuariosPage = pagina(() => import("@/pages/usuarios"))
const ConfiguracionPage = pagina(() => import("@/pages/configuracion"))
const EncuestaCampanaPage = pagina(
  () => import("@/pages/campanas/encuesta-editor"),
)
const FichasGrupalesPage = pagina(
  () => import("@/pages/campanas/fichas-grupales"),
)

function ConSesion() {
  const { data, isLoading } = useSesion()
  const { pathname, search } = useLocation()
  if (isLoading)
    return (
      <div className="mx-auto max-w-[1360px] px-6 pt-20">
        <PageSkeleton />
      </div>
    )
  if (!data)
    return (
      <Navigate
        to={`/ingresar?volver=${encodeURIComponent(pathname + search)}`}
        replace
      />
    )
  // La cuenta de campo no debe montar la navegación ni descargar el padrón web.
  if (data.rol === "Promotor")
    return <Navigate to={inicioDe(data.rol)} replace />
  return <AppShell />
}

function Inicio() {
  const { data } = useSesion()
  // El enlace de activación del backend llega como /?setup=…
  const setup = new URLSearchParams(location.search).get("setup")
  if (setup)
    return (
      <Navigate to={`/ingresar?setup=${encodeURIComponent(setup)}`} replace />
    )
  return <Navigate to={data ? inicioDe(data.rol) : "/ingresar"} replace />
}

/** Cada rol ve solo lo que puede usar; una ruta ajena lleva a su inicio. */
function Solo({ roles }: { roles: Rol[] }) {
  const { data } = useSesion()
  if (data && !roles.includes(data.rol))
    return <Navigate to={inicioDe(data.rol)} replace />
  return <Outlet />
}

const OPERA: Rol[] = ["Coordinador"]
const CONSULTA: Rol[] = ["Coordinador", "Jefatura", "Administrador"]

export const router = createBrowserRouter([
  { path: "/ingresar", element: <LoginPage /> },
  { path: "/", element: <Inicio /> },
  {
    element: <ConSesion />,
    children: [
      {
        element: <Solo roles={["Coordinador"]} />,
        children: [{ path: "/pendientes", element: <PendientesPage /> }],
      },
      {
        element: <Solo roles={CONSULTA} />,
        children: [
          { path: "/campanas", element: <CampanasPage /> },
          { path: "/campanas/:id/:tab?", element: <CampanaPage /> },
          { path: "/mapa", element: <MapaPage /> },
        ],
      },
      {
        element: <Solo roles={OPERA} />,
        children: [
          { path: "/campanas/nueva", element: <CampanaFormPage /> },
          { path: "/campanas/:id/editar", element: <CampanaFormPage /> },
          {
            path: "/campanas/:id/encuestas/:tipo",
            element: <EncuestaCampanaPage />,
          },
          {
            path: "/campanas/:id/encuestas/grupal/imprimir",
            element: <FichasGrupalesPage />,
          },
          {
            path: "/participantes/importar",
            element: <ImportarParticipantesPage />,
          },
          { path: "/resultados", element: <ResultadosPage /> },
          { path: "/resultados/importar", element: <ImportarResultadosPage /> },
          { path: "/resultados/captura", element: <CapturaPage /> },
        ],
      },
      {
        element: <Solo roles={["Coordinador", "Jefatura"]} />,
        children: [
          { path: "/participantes", element: <ParticipantesPage /> },
          { path: "/participantes/:id", element: <FichaPage /> },
          { path: "/sepa/:tab?", element: <SepaPage /> },
          { path: "/indicadores", element: <IndicadoresPage /> },
        ],
      },
      {
        element: <Solo roles={["Administrador"]} />,
        children: [{ path: "/admin/usuarios", element: <UsuariosPage /> }],
      },
      {
        element: <Solo roles={["Administrador", "Coordinador"]} />,
        children: [
          { path: "/configuracion/:catalogo?", element: <ConfiguracionPage /> },
        ],
      },
      { path: "*", element: <Navigate to="/" replace /> },
    ],
  },
])
