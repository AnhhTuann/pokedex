import { Check, X } from 'lucide-react';
import type { CSSProperties } from 'react';
import { GENERATION_VERSIONS, VERSION_COLORS } from '../App';
import { catalogDisplayName } from '../lib/displayName';
import { Dialog } from './common/Dialog';
import styles from '../styles/components/MainLayout.module.scss';

interface Props {
  version: string;
  allowAll?: boolean;
  label?: string;
  extraVersions?: string[];
  onSelect: (version: string) => void;
  onClose: () => void;
}

export default function GameVersionSelector({ version, onSelect, onClose, allowAll = true, label = 'Select game version', extraVersions = [] }: Props) {
  return (
    <Dialog id="game-version-selector" label={label} onClose={onClose}>
      <header className={styles.dialogHeader}>
        <h2>{label}</h2>
        <button className={styles.iconButton} type="button" aria-label="Close game version selector" onClick={onClose}>
          <X size={20} />
        </button>
      </header>
      <div className={styles.versionList}>
        {allowAll && <VersionOption name="ALL" label="All versions" version={version} onSelect={onSelect} />}
        {GENERATION_VERSIONS.map(({ gen, rows }) => (
          <section key={gen}>
            <h3>{gen}</h3>
            <div className={styles.versionGrid}>
              {rows.flatMap(({ games }) => games).map(({ name, label }) => (
                <VersionOption key={name} name={name} label={label} version={version} onSelect={onSelect} />
              ))}
            </div>
          </section>
        ))}
        {extraVersions.length > 0 && <section>
          <h3>Other games and expansions</h3>
          <div className={styles.versionGrid}>
            {extraVersions.map(name => <VersionOption key={name} name={name} label={catalogDisplayName(name, 'game')} version={version} onSelect={onSelect} />)}
          </div>
        </section>}
      </div>
    </Dialog>
  );
}

function VersionOption({ name, label, version, onSelect }: Pick<Props, 'version' | 'onSelect'> & { name: string; label: string }) {
  const selected = version.toLowerCase() === name.toLowerCase();
  return (
    <button className={styles.versionOption} type="button" aria-pressed={selected} onClick={() => onSelect(name)}>
      <span className={styles.versionDot} style={{ '--game-color': VERSION_COLORS[name] } as CSSProperties} />
      <span>{label}</span>
      {selected && <Check size={16} aria-hidden="true" />}
    </button>
  );
}
