import { Modal } from "@/components/ds/modal"
import { Button } from "@/components/ds/button"

/** Diálogo de confirmación con el sistema de diseño (D-03, D-06, D-08…). */
export function Confirm({
  open,
  title,
  description,
  children,
  confirm,
  cancel = "Cancelar",
  tone = "dark",
  pending,
  onConfirm,
  onClose,
}: {
  open: boolean
  title: string
  description?: string
  children?: React.ReactNode
  confirm: string
  cancel?: string
  tone?: "dark" | "brand"
  pending?: boolean
  onConfirm: () => void
  onClose: () => void
}) {
  return (
    <Modal
      open={open}
      onClose={() => !pending && onClose()}
      title={title}
      description={description}
      footer={
        <>
          <Button onClick={onClose} disabled={pending}>
            {cancel}
          </Button>
          <Button variant={tone} onClick={onConfirm} disabled={pending}>
            {pending ? "Guardando…" : confirm}
          </Button>
        </>
      }
    >
      {children && (
        <div className="space-y-2 px-1 text-sm leading-relaxed text-zinc-700">
          {children}
        </div>
      )}
    </Modal>
  )
}
