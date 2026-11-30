import type { ReactNode } from 'react';
import { Button } from './Button';
import { Dialog } from './Dialog';
import styles from '../../styles/components/common/Dialog.module.scss';

interface Props {
  title: string;
  children: ReactNode;
  confirmLabel: string;
  onClose: () => void;
  onConfirm: () => void;
  busy?: boolean;
  danger?: boolean;
}

export function ConfirmDialog({ title, children, confirmLabel, onClose, onConfirm, busy, danger }: Props) {
  const dismiss = () => { if (!busy) onClose(); };

  return (
    <Dialog label={title} onClose={dismiss}>
      <div className={styles.confirmation}>
        <h2>{title}</h2>
        <div className={styles.confirmationBody}>{children}</div>
        <footer className={styles.confirmationActions}>
          <Button type="button" variant="outline" onClick={dismiss} disabled={busy} data-dialog-focus>Cancel</Button>
          <Button type="button" variant={danger ? 'danger' : 'primary'} onClick={onConfirm} isLoading={busy}>
            {confirmLabel}
          </Button>
        </footer>
      </div>
    </Dialog>
  );
}
