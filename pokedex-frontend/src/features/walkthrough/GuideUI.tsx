import { gql, useQuery } from '@apollo/client';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { BookOpen, Compass } from 'lucide-react';
import { memo, useState } from 'react';
import type { CSSProperties, ReactNode } from 'react';
import { GENERATION_VERSIONS, getGameGeneration, getRegionAndGame, VERSION_COLORS } from '../../App';
import { assetUrl } from '../../lib/apiConfig';
import { GET_WALKTHROUGH_DLC_SCOPES, guideArt, guideText, safeGuideUrl, type GuideDlcScope, type GuideLanguage } from './guideData';
import styles from '../../styles/features/Guide.module.scss';

const japaneseGuideGames = [
  { name: 'green', label: 'Green (Japan)', colorVersion: 'leafgreen' },
  { name: 'blue-japan', label: 'Blue (Japan)', colorVersion: 'blue' },
];

const japaneseGuide = (game: string) => japaneseGuideGames.find(option => option.name === game);
export const guideColor = (game: string) => VERSION_COLORS[japaneseGuide(game)?.colorVersion ?? game] || 'var(--secondary)';
export const guideGames = GENERATION_VERSIONS.flatMap((group, index) => [
  ...group.rows.flatMap(row => row.games),
  ...(index === 0 ? japaneseGuideGames : []),
]);

const noDlcScopes: GuideDlcScope[] = [];
const gameLabel = (game: string) => guideGames.find(option => option.name === game)?.label ?? game;
const parentLabel = (dlc: GuideDlcScope) => dlc.parentGames.map(gameLabel).join(' / ');

export function useGuideDlcScopes() {
  const query = useQuery<{ walkthroughDlcScopes: GuideDlcScope[] }>(GET_WALKTHROUGH_DLC_SCOPES);
  return { ...query, dlcScopes: query.data?.walkthroughDlcScopes ?? noDlcScopes };
}

const GUIDE_ART_QUERY = gql`
  query GuideHeroArt($ids: [Int!]) {
    pokemonList(ids: $ids, limit: 1) { results { id image } }
  }
`;

export function GuideScope({ game, language, dlcScopes, retryScopes, onGame, onLanguage, editor = false }: {
  game: string; language: GuideLanguage; dlcScopes: GuideDlcScope[]; retryScopes?: () => void;
  onGame: (value: string) => void; onLanguage: (value: GuideLanguage) => void; editor?: boolean;
}) {
  const labels = guideText[editor ? 'en' : language];
  const dlcGroups = new Map<string, GuideDlcScope[]>();
  for (const dlc of dlcScopes) {
    const parents = parentLabel(dlc);
    dlcGroups.set(parents, [...(dlcGroups.get(parents) ?? []), dlc]);
  }
  return <div className={styles.scope}>
    <label>{labels.game}<select aria-label={labels.game} value={game} onChange={event => onGame(event.target.value)}>
      {guideGames.map(version => <option key={version.name} value={version.name}>{version.label}</option>)}
      {[...dlcGroups].map(([parents, scopes]) => <optgroup key={parents} label={`${labels.dlc} · ${parents}`}>
        {scopes.map(dlc => <option key={dlc.name} value={dlc.name}>{dlc.label}</option>)}
      </optgroup>)}
    </select></label>
    <label>{labels.language}<select aria-label={labels.language} value={language} onChange={event => onLanguage(event.target.value as GuideLanguage)}>
      <option value="vi">Tiếng Việt</option><option value="en">English</option>
    </select></label>
    {retryScopes && <p role="alert">{labels.scopeFailed} <button type="button" onClick={retryScopes}>{labels.retry}</button></p>}
  </div>;
}

function GuideArt({ local, fallback }: { local: string; fallback?: string }) {
  const [failed, setFailed] = useState<string[]>([]);
  const src = [local, fallback].find(url => url && !failed.includes(url));
  return src
    ? <img width={174} height={174} src={src} alt="" decoding="async" onError={() => setFailed(previous => [...previous, src])} />
    : <Compass size={94} strokeWidth={1.1} />;
}

export function GuideHero({ game, dlc, language, chapterCount, controls, editor }: {
  game: string; dlc?: GuideDlcScope; language: GuideLanguage; chapterCount?: number; controls: ReactNode; editor?: boolean;
}) {
  const reduced = useReducedMotion();
  const labels = guideText[editor ? 'en' : language];
  const metadata = guideGames.find(option => option.name === game);
  const baseGame = dlc?.parentGames[0] ?? game;
  const regionVersion = japaneseGuide(baseGame) ? 'red' : baseGame;
  const regionSlug = getRegionAndGame(regionVersion).region.replace(/^(original|extended|updated|letsgo)-/, '').split('-')[0];
  const region = dlc?.area ?? regionSlug.charAt(0).toUpperCase() + regionSlug.slice(1);
  const color = guideColor(baseGame);
  const [id, slug] = guideArt[game] ?? [];
  const { data } = useQuery<{ pokemonList: { results: { id: number; image: string }[] } }>(GUIDE_ART_QUERY, {
    variables: { ids: id ? [id] : [] }, skip: !id,
  });
  const asset = data?.pokemonList.results.find(row => row.id === id);

  return <header className={`${styles.hero} ${!editor ? styles.readerHero : ''}`} style={{ '--guide-color': color } as CSSProperties}>
    <div className={styles.heroCopy}>
      <p className={styles.eyebrow}><BookOpen size={15} aria-hidden="true" />{editor ? 'Guide editor' : labels.guide}</p>
      <h1>{editor ? 'Walkthrough CMS' : dlc?.label ?? `Pokémon ${metadata?.label ?? game}`}</h1>
      <p>{editor ? 'Manage chapters, stage edits and preview the published reading layout.' : `${labels.intro} ${region}.`}</p>
      <div className={styles.gameMeta}>
        {dlc && <span>{editor ? `${dlc.label} · ` : ''}{parentLabel(dlc)}</span>}
        {metadata && editor && <span>{metadata.label}</span>}
        {(metadata || dlc) && <><span>{labels.generation} {getGameGeneration(regionVersion)}</span><span>{region}</span></>}
        {chapterCount != null && <span>{labels.chapter}{(editor || language === 'en') && chapterCount !== 1 ? 's' : ''} · {chapterCount}</span>}
      </div>
      {controls}
    </div>
    <AnimatePresence initial={false}>
      <motion.div className={styles.heroArtwork} key={game} style={{ '--guide-color': color } as CSSProperties}
        aria-hidden="true" initial={{ opacity: 0, x: reduced ? 0 : 8 }} animate={{ opacity: 1, x: 0 }}
        exit={{ opacity: 0 }} transition={{ duration: reduced ? 0 : .24 }}>
        <span className={styles.heroSeal} />
        {slug ? <GuideArt key={asset?.id ?? slug} local={assetUrl(`/images/pokemon/normal/${slug}.webp`)}
          fallback={asset ? assetUrl(safeGuideUrl(asset.image, 'image')) : undefined} /> : <Compass size={94} strokeWidth={1.1} />}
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
