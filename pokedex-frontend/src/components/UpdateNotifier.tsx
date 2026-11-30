import { useState } from 'react';
import { useQuery, useMutation, gql } from '@apollo/client';
import { Database, DownloadCloud, X } from 'lucide-react';
import { Button } from './common/Button';
import styles from '../styles/components/UpdateNotifier.module.scss';
import { useIsAdmin } from '../hooks/useIsAdmin';

interface Update {
  type: string;
  localCount: number;
  apiCount: number;
  hasUpdate: boolean;
}

const CHECK_UPDATES = gql`
  query CheckUpdates {
    checkUpdates { type localCount apiCount hasUpdate }
  }
`;

const SYNC_NEW_DATA = gql`
  mutation SyncNewData { syncNewData }
`;

export default function UpdateNotifier() {
  const { isAdmin, loading: checkingAdmin } = useIsAdmin();
  const { data, refetch } = useQuery<{ checkUpdates: Update[] }>(CHECK_UPDATES, {
    skip: !isAdmin || checkingAdmin,
    fetchPolicy: 'network-only',
  });
  const [syncNewData, { loading: syncing, error }] = useMutation(SYNC_NEW_DATA, {
    onCompleted: () => {
      setSyncComplete(true);
      void refetch();
    },
  });
  const [isOpen, setIsOpen] = useState(true);
  const [syncComplete, setSyncComplete] = useState(false);
  const updates = data?.checkUpdates.filter((update) => update.hasUpdate) ?? [];

  if (!isAdmin || checkingAdmin || !isOpen || (!updates.length && !syncComplete && !syncing && !error)) return null;

  return (
    <aside className={styles.panel} aria-labelledby="database-notification-title">
      <header className={styles.heading}>
        <Database size={18} aria-hidden="true" />
        <h2 id="database-notification-title">Trạng thái dữ liệu</h2>
        <Button variant="ghost" size="icon" type="button" aria-label="Đóng thông báo" onClick={() => setIsOpen(false)}>
          <X size={18} />
        </Button>
      </header>
      <div className={styles.body}>
        {syncComplete ? (
          <>
            <p className={styles.success} role="status">Đã đồng bộ dữ liệu và ảnh WebP.</p>
            <Button type="button" variant="outline" onClick={() => window.location.reload()}>Tải lại trang</Button>
          </>
        ) : (
          <>
            {error && <p className={styles.error} role="alert">Đồng bộ thất bại. Vui lòng thử lại.</p>}
            {syncing ? <p role="status">Đang đồng bộ dữ liệu và tối ưu ảnh…</p> : (
              <ul className={styles.list}>
                {updates.map(({ type, localCount, apiCount }) => (
                  <li key={type}><span>{type}</span><span>{localCount} → {apiCount}</span></li>
                ))}
              </ul>
            )}
            <Button type="button" isLoading={syncing} onClick={() => { void syncNewData().catch(() => {}); }}>
              <DownloadCloud size={16} aria-hidden="true" /> Đồng bộ dữ liệu
            </Button>
          </>
        )}
      </div>
    </aside>
  );
}
