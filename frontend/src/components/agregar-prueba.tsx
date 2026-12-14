import { useRef, useState } from "react"
import { Popover } from "@base-ui/react/popover"
import { Check, ChevronLeft, ChevronRight, Plus } from "lucide-react"
import type { TipoCancer } from "@/api/types"
import { cn } from "@/lib/utils"

/**
 * «+ Agregar prueba»: un desplegable de dos niveles que cambia su contenido en
 * el mismo lugar (tipo de cáncer → pruebas), como los menús con páginas de
 * shadcn (Popover + Command). No abre otra ventana al costado.
 *
 * Teclado: ↑ ↓ recorren, Inicio y Fin saltan, → o Enter entran a un tipo,
 * ← o Retroceso vuelven, Esc vuelve al primer nivel y luego cierra.
 */
export function AgregarPrueba({
  tipos,
  elegidas,
  onAgregar,
}: {
  tipos: TipoCancer[]
  /** Pruebas ya agregadas por tipo de cáncer. */
  elegidas: Record<string, string[]>
  onAgregar: (cancerId: string, examId: string, nombre: string) => void
}) {
  const [open, setOpen] = useState(false)
  const [tipo, setTipo] = useState<string | null>(null)
  const [dir, setDir] = useState<"in" | "out">("in")
  const lista = useRef<HTMLDivElement>(null)
  const volverA = useRef<string | null>(null)
  const actual = tipos.find((t) => t.id === tipo)

  // Al montar cada nivel (el popup va en un portal y cambia de `key`), el foco va
  // al primer elemento útil, o al tipo del que se volvió.
  const montar = (el: HTMLDivElement | null) => {
    // La ref en línea se vuelve a llamar en cada render: solo cuenta un nivel nuevo.
    if (el === lista.current) return
    lista.current = el
    if (!el) return
    // Se lee ahora: en modo estricto React monta la ref dos veces seguidas.
    const objetivo = volverA.current
    // Dos cuadros: el gestor de foco del popup reubica el foco cuando desaparece el nivel anterior.
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        const items = [...el.querySelectorAll<HTMLElement>("[role=menuitem]")]
        const destino =
          (objetivo && items.find((i) => i.dataset.id === objetivo)) ||
          items.find(
            (i) =>
              i.dataset.volver === undefined &&
              i.getAttribute("aria-disabled") !== "true",
          ) ||
          items[0]
        volverA.current = null
        destino?.focus()
      }),
    )
  }

  function entrar(id: string) {
    setDir("in")
    setTipo(id)
  }
  function volver() {
    if (!tipo) return
    volverA.current = tipo
    setDir("out")
    setTipo(null)
  }

  function onKeyDown(e: React.KeyboardEvent) {
    const items = [
      ...(lista.current?.querySelectorAll<HTMLElement>("[role=menuitem]") ??
        []),
    ]
    const i = items.indexOf(document.activeElement as HTMLElement)
    const mover = (n: number) => {
      e.preventDefault()
      items[(n + items.length) % items.length]?.focus()
    }
    if (e.key === "ArrowDown") mover(i + 1)
    else if (e.key === "ArrowUp") mover(i - 1)
    else if (e.key === "Home") mover(0)
    else if (e.key === "End") mover(items.length - 1)
    else if (e.key === "ArrowRight" && !tipo) {
      const id = (document.activeElement as HTMLElement)?.dataset.id
      if (id) {
        e.preventDefault()
        entrar(id)
      }
    } else if ((e.key === "ArrowLeft" || e.key === "Backspace") && tipo) {
      e.preventDefault()
      e.stopPropagation()
      volver()
    }
  }

  const disponibles = (t: TipoCancer) =>
    t.exams.filter((x) => !(elegidas[t.id] ?? []).includes(x.id)).length

  return (
    <Popover.Root
      open={open}
      onOpenChange={(o, det) => {
        // Dentro de un tipo, Esc vuelve al primer nivel en lugar de cerrar.
        if (!o && det.reason === "escape-key" && tipo) {
          det.cancel()
          volver()
          return
        }
        setOpen(o)
        if (!o) setTipo(null)
      }}
    >
      <Popover.Trigger
        className="inline-flex h-9 items-center gap-1.5 rounded-[10px] bg-white px-3.5 text-sm font-medium text-zinc-700 ring-1 ring-zinc-200 transition-[background-color,transform] hover:bg-zinc-50 active:scale-[0.97] data-[popup-open]:bg-zinc-50"
        aria-haspopup="menu"
      >
        <Plus className="size-4" />
        Agregar prueba
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Positioner
          sideOffset={6}
          align="start"
          collisionPadding={12}
          className="z-50"
        >
          <Popover.Popup
            className="font-ds w-[min(320px,calc(100vw-24px))] origin-[var(--transform-origin)] overflow-hidden rounded-[14px] bg-white text-zinc-900 shadow-[0_12px_40px_-12px_rgb(0_0_0/0.25)] ring-1 ring-zinc-200 transition-[transform,opacity] duration-150 data-[ending-style]:scale-95 data-[ending-style]:opacity-0 data-[starting-style]:scale-95 data-[starting-style]:opacity-0 motion-reduce:transition-none"
            initialFocus={false}
          >
            <div
              ref={montar}
              role="menu"
              aria-label={
                actual ? `Pruebas de ${actual.name}` : "Tipos de cáncer"
              }
              onKeyDown={onKeyDown}
              key={tipo ?? "raiz"}
              className={cn(
                "animate-in fade-in max-h-[min(360px,60vh)] overflow-y-auto p-1.5 duration-200 motion-reduce:animate-none",
                dir === "in" ? "slide-in-from-right-3" : "slide-in-from-left-3",
              )}
            >
              {!actual ? (
                <>
                  <p className="px-2.5 pt-1.5 pb-1 text-xs font-medium text-zinc-500">
                    Tipo de cáncer
                  </p>
                  {tipos.map((t) => {
                    const n = disponibles(t)
                    return (
                      <button
                        key={t.id}
                        type="button"
                        role="menuitem"
                        aria-haspopup="menu"
                        data-id={t.id}
                        onClick={() => entrar(t.id)}
                        className="flex w-full items-center gap-2.5 rounded-[9px] px-2.5 py-2 text-left text-sm outline-none hover:bg-zinc-100 focus-visible:bg-zinc-100"
                      >
                        <span
                          className="size-2 shrink-0 rounded-full"
                          style={{ background: t.color ?? "#a1a1aa" }}
                          aria-hidden
                        />
                        <span className="flex-1 font-medium">{t.name}</span>
                        <span className="text-xs text-zinc-500 tabular-nums">
                          {n
                            ? `${n} ${n === 1 ? "prueba" : "pruebas"}`
                            : "Todas agregadas"}
                        </span>
                        <ChevronRight className="size-4 text-zinc-400" />
                      </button>
                    )
                  })}
                </>
              ) : (
                <>
                  <button
                    type="button"
                    role="menuitem"
                    data-volver=""
                    onClick={volver}
                    className="flex w-full items-center gap-1.5 rounded-[9px] px-2 py-2 text-left text-sm font-semibold outline-none hover:bg-zinc-100 focus-visible:bg-zinc-100"
                  >
                    <ChevronLeft className="size-4 text-zinc-500" />
                    {actual.name}
                  </button>
                  <div className="my-1 h-px bg-zinc-100" />
                  {actual.exams.map((x) => {
                    const ya = (elegidas[actual.id] ?? []).includes(x.id)
                    return (
                      <button
                        key={x.id}
                        type="button"
                        role="menuitem"
                        aria-disabled={ya || undefined}
                        onClick={() => {
                          if (ya) return
                          onAgregar(actual.id, x.id, x.name)
                          setOpen(false)
                          setTipo(null)
                        }}
                        className={cn(
                          "flex w-full items-center gap-2 rounded-[9px] px-2.5 py-2 text-left text-sm outline-none",
                          ya
                            ? "cursor-default text-zinc-400"
                            : "hover:bg-zinc-100 focus-visible:bg-zinc-100",
                          ya && "focus-visible:bg-zinc-50",
                        )}
                      >
                        <span className="flex-1">{x.name}</span>
                        {ya && (
                          <span className="inline-flex items-center gap-1 text-xs">
                            <Check className="size-3.5" />
                            Agregada
                          </span>
                        )}
                      </button>
                    )
                  })}
                  {actual.exams.length === 0 && (
                    <p className="px-2.5 py-2 text-[13px] text-zinc-500">
                      Este tipo aún no tiene pruebas. Se agregan en
                      Configuración.
                    </p>
                  )}
                </>
              )}
            </div>
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  )
}
