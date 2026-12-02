import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { ArrowUpRight, ChevronRight, Search, X } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { useState } from 'react';
import type { CSSProperties, ReactNode } from 'react';
import { Button } from '../../components/common/Button';
import { CollectionSkeleton, CollectionState } from '../../components/common/CollectionState';
import { Dialog } from '../../components/common/Dialog';
import { InputField } from '../../components/common/InputField';
import { assetUrl } from '../../lib/apiConfig';
import { capitalizeSlug, getTypeBadgeColor, getTypeBadgeStyle } from '../../lib/utils';
import { typeIcons } from './typeIcons';
import styles from '../../styles/features/Encyclopedia.module.scss';

export { styles as encyclopediaStyles };
export type DexAccent = 'move' | 'ability' | 'item' | 'location' | 'type' | 'nature' | 'tracker' | 'team' | 'battle';

export function EncyclopediaPage({ accent, children }: { accent: DexAccent; children: ReactNode }) {
  const reduced = useReducedMotion();
  return <motion.div className={styles.page} data-dex={accent} initial={reduced ? false : { opacity: 0, y: 5 }}
    animate={{ opacity: 1, y: 0 }} transition={{ duration: reduced ? 0 : .2 }}>{children}</motion.div>;
}

export function EncyclopediaHero({ eyebrow, title, description, count, unit, icon: Icon }: {
  eyebrow: string; title: string; description: string; count?: number; unit: string; icon: LucideIcon;
}) {
  return <header className={styles.hero}>
    <div className={styles.heroCopy}>
      <p className={styles.eyebrow}>{eyebrow}</p>
      <h1>{title}</h1>
      <p className={styles.lede}>{description}</p>
      {count !== undefined && <span className={styles.dataset}><strong>{count.toLocaleString()}</strong> {unit}</span>}
    </div>
    <div className={styles.heroMark} aria-hidden="true"><Icon strokeWidth={1.35} /></div>
  </header>;
}

export function SearchInput({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  return <div className={styles.search}><InputField type="search" aria-label={label} placeholder={label}
    icon={<Search size={17} aria-hidden="true" />} value={value} onChange={event => onChange(event.target.value)} className={styles.searchInput} /></div>;
}

export function FilterSelect({ label, value, onChange, children }: { label: string; value: string; onChange: (value: string) => void; children: ReactNode }) {
  return <label className={styles.filter}><span>{label}</span>
    <select aria-label={label} value={value} onChange={event => onChange(event.target.value)}>{children}</select>
  </label>;
}

export function ViewToggle<T extends string>({ label = 'View mode', value, onChange, options }: {
  label?: string; value: T; onChange: (value: NoInfer<T>) => void; options: ReadonlyArray<{ value: T; label: string; icon?: LucideIcon }>;
}) {
  return <div className={styles.toggle} role="group" aria-label={label}>
    {options.map(({ value: option, label: text, icon: Icon }) => <button type="button" key={option}
      onClick={() => onChange(option)} aria-pressed={option === value}>{Icon && <Icon size={16} aria-hidden="true" />}{text}</button>)}
  </div>;
}

export function Results({ total, visible, unit }: { total: number; visible?: number; unit: string }) {
  return <p className={styles.results} role="status"><strong>{total.toLocaleString()}</strong> {unit}{visible !== undefined && visible < total && <span> · Showing {visible.toLocaleString()}</span>}</p>;
}

export function CatalogState({ loading, error, empty, noun, children }: {
  loading?: boolean; error?: boolean; empty?: boolean; noun: string; children: ReactNode;
}) {
  if (error) return <CollectionState kind="error">Could not load {noun}. Please try again.</CollectionState>;
  if (loading) return <div className={styles.grid}><CollectionSkeleton count={6} /></div>;
  if (empty) return <CollectionState kind="empty">No {noun} match this selection.</CollectionState>;
  return <>{children}</>;
}

export function ResultTransition({ identity, children }: { identity: string; children: ReactNode }) {
  const reduced = useReducedMotion();
  return <motion.div key={identity} initial={reduced ? false : { opacity: 0.88, y: 3 }}
    animate={{ opacity: 1, y: 0 }} transition={{ duration: reduced ? 0 : 0.18 }}>{children}</motion.div>;
}

export function LoadMore({ loading, onClick }: { loading?: boolean; onClick: () => void }) {
  return <div className={styles.loadMore}><Button type="button" variant="outline" isLoading={loading} onClick={onClick}>Load more</Button></div>;
}

export function Label({ children }: { children: ReactNode }) {
  return <span className={styles.label}>{children}</span>;
}

export function TypeBadge({ type, children }: { type: string; children?: ReactNode }) {
  const Icon = typeIcons[type.toLowerCase()];
  return <span className={styles.badge} style={getTypeBadgeStyle(type)}>{Icon && <Icon size={12} aria-hidden="true" />}{capitalizeSlug(type)}{children}</span>;
}

export function EntryIcon({ icon: Icon, type }: { icon: LucideIcon; type?: string }) {
  return <span className={styles.entryIcon} style={type ? { '--entry-color': getTypeBadgeColor(type) } as CSSProperties : undefined}>
    <Icon size={21} strokeWidth={1.75} aria-hidden="true" />
  </span>;
}

export function Sprite({ src, fallback: Icon, pixel = false }: { src?: string | null; fallback?: LucideIcon; pixel?: boolean }) {
  const url = assetUrl(src);
  const [failed, setFailed] = useState('');
  return <span className={styles.sprite} data-pixel={pixel}>
    {url && failed !== url ? <img src={url} alt="" loading="lazy" decoding="async" onError={() => setFailed(url)} />
      : Icon ? <Icon size={23} aria-hidden="true" /> : null}
  </span>;
}

export function EntryHeading({ children, artwork }: { children: ReactNode; artwork?: ReactNode }) {
  return <span className={styles.entryHead}>{artwork}<strong>{children}</strong><ArrowUpRight className={styles.entryArrow} size={16} aria-hidden="true" /></span>;
}

export function StatDisplay({ entries, inline = false }: { entries: { label: string; value: ReactNode }[]; inline?: boolean }) {
  const Group = inline ? 'span' : 'dl';
  const Entry = inline ? 'span' : 'div';
  const Term = inline ? 'span' : 'dt';
  const Value = inline ? 'span' : 'dd';
  return <Group className={styles.stats}>{entries.map(({ label, value }) => <Entry className={styles.stat} key={label}>
    <Term className={styles.statLabel}>{label}</Term><Value className={styles.statValue}>{value ?? '—'}</Value>
  </Entry>)}</Group>;
}

export function DetailSection({ title, children }: { title: string; children: ReactNode }) {
  return <section className={styles.detailSection}><h3>{title}</h3>{children}</section>;
}

export function DetailDrawer({ accent, label, title, artwork, metadata, onClose, children }: {
  accent: DexAccent; label: string; title?: string; artwork?: ReactNode; metadata?: ReactNode; onClose: () => void; children: ReactNode;
}) {
  const reduced = useReducedMotion();
  const duration = reduced ? 0 : .24;
  return <AnimatePresence>
    {title !== undefined && <Dialog key="drawer" placement="viewport" label={label} onClose={onClose}>
      <motion.div className={styles.drawerBackdrop} onClick={onClose} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration }} />
      <motion.div className={styles.drawer} data-dex={accent}
        initial={reduced ? false : { x: '100%' }} animate={{ x: 0 }} exit={reduced ? undefined : { x: '100%' }}
        transition={{ duration, ease: 'easeOut' }}>
        <header className={styles.drawerHeader}>
          {artwork}
          <div><h2>{title}</h2>{metadata && <div className={styles.badges}>{metadata}</div>}</div>
          <Button className={styles.drawerClose} type="button" size="icon" variant="outline" aria-label="Close details" data-dialog-focus onClick={onClose}>
            <X size={21} aria-hidden="true" />
          </Button>
        </header>
        <div className={styles.drawerBody} role="region" aria-label={`${label} content`} tabIndex={0}>{children}</div>
      </motion.div>
    </Dialog>}
  </AnimatePresence>;
}

export function RowArrow() {
  return <ChevronRight size={17} className={styles.entryArrow} aria-hidden="true" />;
}
