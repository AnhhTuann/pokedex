import { ImageOff } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { useState } from 'react';
import { assetUrl } from '../../lib/apiConfig';
import styles from '../../styles/features/TrainerTools.module.scss';

export function TrainerArt({ image, shinyImage }: { image?: string | null; shinyImage?: string | null }) {
  const [failed, setFailed] = useState<string[]>([]);
  const src = [assetUrl(shinyImage), assetUrl(image)].find(value => value && !failed.includes(value));
  return <span className={styles.art} aria-hidden="true">
    {src ? <img src={src} alt="" loading="lazy" decoding="async" onError={() => setFailed(values => [...values, src])} /> : <ImageOff size={22} />}
  </span>;
}

export function CollectionMeter({ label, value, total, shiny = false }: {
  label: string; value: number; total: number; shiny?: boolean;
}) {
  const reduced = useReducedMotion();
  const percent = total ? (value / total) * 100 : null;
  return <div className={styles.meter} data-shiny={shiny}>
    <div><strong>{label}</strong><span>{value.toLocaleString()} / {total.toLocaleString()}{percent !== null && ` · ${formatPercent(percent)}`}</span></div>
    <div className={styles.track} role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={total || undefined}
      aria-valuenow={total ? value : undefined} aria-valuetext={percent === null ? 'Catalog unavailable' : formatPercent(percent)}>
      <motion.span initial={false} animate={{ scaleX: (percent ?? 0) / 100 }} transition={{ duration: reduced ? 0 : .28 }} />
    </div>
  </div>;
}

export const formatPercent = (value: number) => `${value.toLocaleString(undefined, { maximumFractionDigits: 2 })}%`;

export function formLabel(name: string, id: number, speciesId?: number) {
  if (/(^mega\b|-mega(?:-|$))/i.test(name)) return 'Mega';
  if (/gigantamax|-gmax$/i.test(name)) return 'Gigantamax';
  if (/^(alolan|galarian|hisuian|paldean)\b|-(alola|galar|hisui|paldea)(-|$)/i.test(name)) return 'Regional';
  if (speciesId && id !== speciesId) return 'Alternate form';
}
