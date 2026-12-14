import { Link } from "react-router-dom"
import { ChevronLeft, RotateCw } from "lucide-react"
import { Skeleton } from "@/components/ui/skeleton"
import { Button } from "@/components/ds/button"
import { cn } from "@/lib/utils"

/** Encabezado de pantalla: título 20px, descripción 13px y acciones a la derecha. */
export function PageHeader({
  title,
  description,
  actions,
  back,
  tags,
}: {
  title: React.ReactNode
  description?: React.ReactNode
  actions?: React.ReactNode
  back?: { to: string; label: string }
  tags?: React.ReactNode
}) {
  return (
    <header className="mb-5">
      {back && (
        <Link
          to={back.to}
          className="mb-2 inline-flex items-center gap-1 rounded-md text-[13px] font-medium text-zinc-500 transition-colors hover:text-zinc-900"
        >
          <ChevronLeft className="size-4" />
          {back.label}
        </Link>
      )}
      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h1
              tabIndex={-1}
              className="text-xl font-semibold tracking-tight text-zinc-900 outline-none"
            >
              {title}
            </h1>
            {tags}
          </div>
          {description && (
            <p className="mt-0.5 text-[13px] text-zinc-500">{description}</p>
          )}
        </div>
        {actions && (
          <div className="flex flex-wrap items-center gap-2">{actions}</div>
        )}
      </div>
    </header>
  )
}

/** Carga con esqueleto que ocupa lo mismo que la pantalla: sin saltos al llegar los datos. */
export function PageSkeleton({
  rows = 6,
  className,
}: {
  rows?: number
  className?: string
}) {
  return (
    <div
      className={cn("space-y-5", className)}
      aria-busy="true"
      aria-label="Cargando"
    >
      <div className="space-y-2">
        <Skeleton className="h-7 w-48 rounded-md bg-zinc-200/70" />
        <Skeleton className="h-4 w-72 rounded-md bg-zinc-200/70" />
      </div>
      <div className="rounded-[20px] border border-zinc-200 bg-white p-5">
        <div className="space-y-4">
          {Array.from({ length: rows }).map((_, i) => (
            <Skeleton
              key={i}
              className="h-4 rounded-md bg-zinc-100"
              style={{ width: `${90 - ((i * 13) % 40)}%` }}
            />
          ))}
        </div>
      </div>
    </div>
  )
}

export function ErrorState({
  title = "No se pudieron cargar los datos",
  body,
  onRetry,
}: {
  title?: string
  body?: string
  onRetry?: () => void
}) {
  return (
    <div
      role="alert"
      className="rounded-[20px] border border-zinc-200 bg-white px-6 py-12 text-center"
    >
      <p className="text-sm font-semibold text-zinc-900">{title}</p>
      <p className="mx-auto mt-1 max-w-sm text-[13px] text-zinc-500">
        {body ?? "Revisa tu conexión. Lo que ya guardaste no se perdió."}
      </p>
      {onRetry && (
        <Button className="mt-4" icon={RotateCw} onClick={onRetry}>
          Reintentar
        </Button>
      )}
    </div>
  )
}

/** Aviso para tareas largas en celular (IA 03: «mejor en computadora»). */
export function AvisoComputadora({
  children = "Esta tarea es más cómoda en una computadora.",
}: {
  children?: React.ReactNode
}) {
  return (
    <p className="mb-4 rounded-xl bg-zinc-100 px-3 py-2 text-[13px] text-zinc-700 md:hidden">
      {children}
    </p>
  )
}
