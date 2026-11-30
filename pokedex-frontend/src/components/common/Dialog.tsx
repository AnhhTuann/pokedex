import { useLayoutEffect, useRef, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import styles from '../../styles/components/common/Dialog.module.scss';

interface DialogProps {
  id?: string;
  label: string;
  onClose: () => void;
  children: ReactNode;
  placement?: 'center' | 'left' | 'right' | 'viewport';
  className?: string;
}

export function Dialog({ id, label, onClose, children, placement = 'center', className }: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const pointerOnBackdrop = useRef(false);

  useLayoutEffect(() => {
    const element = ref.current!;
    const opener = document.activeElement;
    element.showModal();
    element.querySelector<HTMLElement>('[data-dialog-focus]')?.focus({ preventScroll: true });
    return () => {
      element.close();
      if (opener instanceof HTMLElement && opener.isConnected) opener.focus({ preventScroll: true });
    };
  }, []);

  return createPortal(
    <dialog
      id={id}
      ref={ref}
      aria-label={label}
      className={[styles.dialog, styles[placement], className].filter(Boolean).join(' ')}
      onCancel={(event) => { event.preventDefault(); onClose(); }}
      onPointerDown={(event) => { pointerOnBackdrop.current = event.target === event.currentTarget; }}
      onClick={(event) => {
        if (pointerOnBackdrop.current && event.target === event.currentTarget) onClose();
        pointerOnBackdrop.current = false;
      }}
    >
      <div className={styles.content}>{children}</div>
    </dialog>,
    document.body,
  );
}
