import { gql, useQuery } from '@apollo/client';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { BookOpen, Compass } from 'lucide-react';
import { memo, useState } from 'react';
import type { CSSProperties, ReactNode } from 'react';
import { GENERATION_VERSIONS, getGameGeneration, getRegionAndGame, VERSION_COLORS } from '../../App';
import { assetUrl } from '../../lib/apiConfig';
import { guideArt, guideText, safeGuideUrl, type GuideLanguage } from './guideData';
import styles from '../../styles/features/Guide.module.scss';

export const guideColor = (game: string) => VERSION_COLORS[game] || 'var(--secondary)';
export const guideGames = GENERATION_VERSIONS.flatMap(group => group.rows.flatMap(row => row.games));

const GUIDE_ART_QUERY = gql`
  query GuideHeroArt($ids: [Int!]) {
    pokemonList(ids: $ids, limit: 1) { results { id image } }
  }
`;

export function GuideScope({ game, language, onGame, onLanguage, editor = false }: {
  game: string; language: GuideLanguage; onGame: (value: string) => void; onLanguage: (value: GuideLanguage) => void; editor?: boolean;
}) {
  const labels = guideText[editor ? 'en' : language];
  return <div className={styles.scope}>
    <label>{labels.game}<select value={game} onChange={event => onGame(event.target.value)}>
      {guideGames.map(version => <option key={version.name} value={version.name}>{version.label}</option>)}
    </select></label>
    <label>{labels.language}<select value={language} onChange={event => onLanguage(event.target.value as GuideLanguage)}>
      <option value="vi">Tiếng Việt</option><option value="en">English</option>
    </select></label>
  </div>;
}

function GuideArt({ local, fallback }: { local: string; fallback?: string }) {
  const [failed, setFailed] = useState<string[]>([]);
  const src = [local, fallback].find(url => url && !failed.includes(url));
  return src
    ? <img width={174} height={174} src={src} alt="" decoding="async" onError={() => setFailed(previous => [...previous, src])} />
    : <Compass size={94} strokeWidth={1.1} />;
}

export function GuideHero({ game, language, chapterCount, controls, editor }: {
  game: string; language: GuideLanguage; chapterCount?: number; controls: ReactNode; editor?: boolean;
}) {
  const reduced = useReducedMotion();
  const labels = guideText[editor ? 'en' : language];
  const metadata = guideGames.find(option => option.name === game);
  const regionSlug = getRegionAndGame(game).region.replace(/^(original|extended|updated|letsgo)-/, '').split('-')[0];
  const region = regionSlug.charAt(0).toUpperCase() + regionSlug.slice(1);
  const color = guideColor(game);
  const [id, slug] = guideArt[game] ?? [];
  const { data } = useQuery<{ pokemonList: { results: { id: number; image: string }[] } }>(GUIDE_ART_QUERY, {
    variables: { ids: id ? [id] : [] }, skip: !id,
  });
  const asset = data?.pokemonList.results.find(row => row.id === id);

  return <header className={styles.hero} style={{ '--guide-color': color } as CSSProperties}>
    <div className={styles.heroCopy}>
      <p className={styles.eyebrow}><BookOpen size={15} aria-hidden="true" />{editor ? 'Guide editor' : labels.guide}</p>
      <h1>{editor ? 'Walkthrough CMS' : `Pokémon ${metadata?.label ?? game}`}</h1>
      <p>{editor ? 'Manage chapters, stage edits and preview the published reading layout.' : `${labels.intro} ${region}.`}</p>
      <div className={styles.gameMeta}>
        {metadata && <>{editor && <span>{metadata.label}</span>}<span>{labels.generation} {getGameGeneration(game)}</span><span>{region}</span></>}
        {chapterCount != null && <span>{labels.chapter}{(editor || language === 'en') && chapterCount !== 1 ? 's' : ''} · {chapterCount}</span>}
      </div>
      {controls}
    </div>
    <AnimatePresence initial={false}>
      <motion.div className={styles.heroArtwork} key={game} style={{ '--guide-color': color } as CSSProperties}
        aria-hidden="true" initial={{ opacity: 0, x: reduced ? 0 : 8 }} animate={{ opacity: 1, x: 0 }}
        exit={{ opacity: 0 }} transition={{ duration: reduced ? 0 : .24 }}>
        <span className={styles.heroSeal} />
        {asset && slug ? <GuideArt key={asset.id} local={assetUrl(`/images/pokemon/normal/${slug}.webp`)}
          fallback={assetUrl(safeGuideUrl(asset.image, 'image'))} /> : <Compass size={94} strokeWidth={1.1} />}
      </motion.div>
    </AnimatePresence>
  </header>;
}

export function GuideCover({ src, alt }: { src?: string | null; alt: string }) {
  const [failed, setFailed] = useState('');
  const url = assetUrl(safeGuideUrl(src, 'image'));
  return url && failed !== url ? <img className={styles.cover} src={url} alt={alt} loading="lazy" decoding="async"
    onError={() => setFailed(url)} /> : null;
}

export const GuideContent = memo(function GuideContent({ html, font = 'standard' }: { html: string; font?: 'small' | 'standard' | 'large' }) {
  return <div className={styles.prose} data-font={font} dangerouslySetInnerHTML={{ __html: html }} />;
});
