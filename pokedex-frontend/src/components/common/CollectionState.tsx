import { AlertCircle, SearchX } from 'lucide-react';
import type { ReactNode } from 'react';
import styles from '../../styles/components/Placeholders.module.scss';

export function CollectionState({ kind, children }: { kind: 'empty' | 'error'; children: ReactNode }) {
  const Icon = kind === 'error' ? AlertCircle : SearchX;
  return (
    <div className={styles.collectionState} role={kind === 'error' ? 'alert' : 'status'}>
      <Icon size={22} aria-hidden="true" />
      <p>{children}</p>
    </div>
  );
}

export function CollectionSkeleton({ count = 8 }: { count?: number }) {
  return (
    <>
      <span className={styles.visuallyHidden} role="status">Loading results…</span>
      {Array.from({ length: count }, (_, index) => <div key={index} className={styles.collectionSkeleton} aria-hidden="true" />)}
    </>
  );
}
