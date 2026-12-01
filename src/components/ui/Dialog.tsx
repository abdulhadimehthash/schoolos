import React, { useEffect, useId, useRef } from 'react';
import { X } from 'lucide-react';

interface DialogWrapperProps {
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  variant: 'sheet' | 'modal';
}

const NativeDialog: React.FC<DialogWrapperProps> = ({ open, onClose, title, children, variant }) => {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const pressedOutsideRef = useRef(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const handleClose = () => {
      dialog.returnValue = '';
      onClose();
    };

    dialog.addEventListener('close', handleClose);
    return () => dialog.removeEventListener('close', handleClose);
  }, [onClose]);

  // Light-dismiss fallback for browsers without closedby="any"
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || 'closedBy' in HTMLDialogElement.prototype) return;

    const isOutside = (e: PointerEvent) => {
      const r = dialog.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };

    const onPointerDown = (e: PointerEvent) => {
      pressedOutsideRef.current = isOutside(e);
    };
    const onPointerUp = (e: PointerEvent) => {
      if (pressedOutsideRef.current && isOutside(e)) {
        dialog.close();
      }
      pressedOutsideRef.current = false;
    };

    dialog.addEventListener('pointerdown', onPointerDown);
    dialog.addEventListener('pointerup', onPointerUp);
    return () => {
      dialog.removeEventListener('pointerdown', onPointerDown);
      dialog.removeEventListener('pointerup', onPointerUp);
    };
  }, []);

  if (!open) return null;

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      {...({ closedby: 'any' } as Record<string, string>)}
      className={variant === 'sheet' ? 'sheet-dialog' : 'modal-dialog px-4 w-full max-w-[390px]'}
    >
      {variant === 'sheet' ? (
        <div className="flex max-h-[88dvh] flex-col rounded-t-3xl border border-b-0 border-border bg-card text-charcoal">
          <div className="flex shrink-0 items-center justify-between border-b border-border px-5 py-4">
            <h2 id={titleId} className="font-display text-lg font-bold tracking-tight">
              {title}
            </h2>
            <button
              type="button"
              onClick={() => dialogRef.current?.close()}
              aria-label="Close"
              className="flex h-10 w-10 items-center justify-center rounded-full text-muted transition-colors hover:bg-cream hover:text-charcoal"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
          <div className="overflow-y-auto px-5 py-4 pb-8">{children}</div>
        </div>
      ) : (
        <div className="rounded-2xl border border-border bg-card p-5 text-charcoal">
          <div className="mb-3 flex items-center justify-between gap-3">
            <h2 id={titleId} className="font-display text-lg font-bold tracking-tight">
              {title}
            </h2>
            <button
              type="button"
              onClick={() => dialogRef.current?.close()}
              aria-label="Close"
              className="flex h-9 w-9 items-center justify-center rounded-full text-muted transition-colors hover:bg-cream hover:text-charcoal"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          {children}
        </div>
      )}
    </dialog>
  );
};

export const Sheet: React.FC<Omit<DialogWrapperProps, 'variant'>> = (props) => (
  <NativeDialog {...props} variant="sheet" />
);

export const Modal: React.FC<Omit<DialogWrapperProps, 'variant'>> = (props) => (
  <NativeDialog {...props} variant="modal" />
);
