import * as Dialog from '@radix-ui/react-dialog';
import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { Button } from './Button';

interface ConfirmDialogProps {
  open: boolean;
  icon: LucideIcon;
  title: string;
  children: ReactNode;
  confirmLabel: string;
  cancelLabel?: string;
  onConfirm: () => void;
  onCancel: () => void;
}

/** Asks before something that can't be undone. The safe answer has the focus. */
export function ConfirmDialog({
  open,
  icon: Icon,
  title,
  children,
  confirmLabel,
  cancelLabel = 'Cancel',
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  return (
    <Dialog.Root open={open} onOpenChange={(next) => !next && onCancel()}>
      <Dialog.Portal>
        <Dialog.Overlay className="sheet-overlay fixed inset-0 z-50 bg-neutral-950/55 backdrop-blur-[2px]" />
        <Dialog.Content
          role="alertdialog"
          className="confirm-content fixed top-1/2 left-1/2 z-50 max-h-[90dvh] w-[calc(100%-2rem)] max-w-[25rem] -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-2xl bg-white p-6 text-center text-neutral-950 shadow-2xl outline-none"
        >
          <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-[#FEF4F3] text-[#B60411]">
            <Icon size={26} aria-hidden="true" />
          </span>
          <Dialog.Title className="mt-4 font-display text-xl font-bold [overflow-wrap:anywhere]">
            {title}
          </Dialog.Title>
          <Dialog.Description className="mt-2 text-[0.95rem] text-muted">
            {children}
          </Dialog.Description>
          <div className="mt-6 grid grid-cols-2 gap-3">
            <Button variant="secondary" className="px-3" onClick={onCancel}>
              {cancelLabel}
            </Button>
            <Button variant="danger" className="px-3" onClick={onConfirm}>
              {confirmLabel}
            </Button>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
