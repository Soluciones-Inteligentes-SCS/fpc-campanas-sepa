import { ExternalLink } from "lucide-react"
import { PageHeader } from "@/components/page"

/** Visor territorial de establecimientos de salud (aplicación aparte, incrustada como en el portal anterior). */
const VISOR_URL =
  "https://saludmapdemo-app-afgfow-c79cb2-178-156-230-233.sslip.io/"

/** P-17 · Mapa de establecimientos. */
export default function MapaPage() {
  return (
    <div>
      <PageHeader
        title="Mapa de establecimientos"
        description="Cobertura territorial de campañas y establecimientos de salud a nivel nacional (16,623 establecimientos sincronizados con el módulo de campañas)."
        actions={
          <a
            href={VISOR_URL}
            target="_blank"
            rel="noreferrer"
            className="inline-flex h-8 items-center gap-1.5 rounded-[10px] bg-white px-3 text-sm font-medium text-zinc-700 ring-1 ring-zinc-200 transition-colors hover:bg-zinc-50"
          >
            <ExternalLink className="size-4" />
            Abrir en otra pestaña
          </a>
        }
      />
      <div className="h-[74vh] min-h-[480px] overflow-hidden rounded-[20px] border border-zinc-200 bg-zinc-50">
        <iframe
          src={VISOR_URL}
          title="Visor territorial de establecimientos de salud"
          className="size-full border-0"
          loading="lazy"
        />
      </div>
    </div>
  )
}
