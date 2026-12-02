import type { CSSProperties } from 'react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useQuery } from '@apollo/client';
import { Link, useSearchParams } from 'react-router-dom';
import { motion, useReducedMotion } from 'motion/react';
import { ArrowDownRight, ArrowLeft, ArrowRight, ArrowUp, BookOpen, List, Maximize2, Settings, X } from 'lucide-react';
import { Dialog } from '../components/common/Dialog';
import { useIsAdmin } from '../hooks/useIsAdmin';
import { GuideContent, GuideCover, GuideHero, GuideScope, guideColor, guideGames, useGuideDlcScopes } from '../features/walkthrough/GuideUI';
import { guidePlainText, prepareGuide } from '../features/walkthrough/guideContent';
import { GET_WALKTHROUGHS, guideText, readPreference, sortChapters, writePreference, type Chapter, type GuideLanguage } from '../features/walkthrough/guideData';
import styles from '../styles/pages/Walkthrough.module.scss';

const storageKey = 'pokedex-guide-reader';
type Font = 'small' | 'standard' | 'large';
type Preferences = { game: string; language: GuideLanguage; font: Font; focus: boolean; recent: Record<string, number[]> };
const defaults: Preferences = {game: 'emerald', language: 'vi', font: 'standard', focus: false, recent: {}};

export default function Walkthrough() {
  const [prefs, setPrefs] = useState(() => {
    const saved = readPreference(storageKey, defaults);
    return { ...defaults, ...saved, language: saved.language === 'en' ? 'en' as const : 'vi' as const };
  });
  const [searchParams, setSearchParams] = useSearchParams();
  const { dlcScopes, loading: scopesLoading, error: scopesError, refetch: refetchScopes } = useGuideDlcScopes();
  const requestedGame = searchParams.get('game') ?? prefs.game;
  const baseGame = guideGames.find(option => option.name === requestedGame);
  const dlc = dlcScopes.find(option => option.name === requestedGame);
  const scopePending = scopesLoading && !baseGame && !dlc;
  const game = dlc?.name ?? baseGame?.name ?? defaults.game;
  const requestedLanguage = searchParams.get('language');
  const language = requestedLanguage === 'en' || requestedLanguage === 'vi' ? requestedLanguage : prefs.language;
  const { font, focus, recent } = prefs;
  const labels = guideText[language];
  const { isAdmin } = useIsAdmin();
  const reduced = useReducedMotion();
  const [search, setSearch] = useState('');
  const [drawer, setDrawer] = useState(false);
  const [progress, setProgress] = useState(0);
  const [activeHeading, setActiveHeading] = useState('');
  const article = useRef<HTMLElement>(null);
  const top = useRef<HTMLDivElement>(null);
  const scope = game + ':' + language;
  const { data, loading, error, refetch } = useQuery<{getWalkthroughs: Chapter[]}>(GET_WALKTHROUGHS, {
    variables: { gameVersion: game, language },
    skip: scopePending,
  });
  const chapters = useMemo(() => sortChapters((data?.getWalkthroughs ?? []).filter(chapter =>
    chapter.gameVersion.toLowerCase() === game && chapter.language.toLowerCase() === language)), [data, game, language]);
  const history = recent[scope] ?? [];
  const active = chapters.find(chapter => chapter.id === history[0]) ?? chapters[0];
  const index = active ? chapters.indexOf(active) : -1;
  const previous = index > 0 ? chapters[index - 1] : undefined;
  const next = index >= 0 ? chapters[index + 1] : undefined;
  const prepared = useMemo(() => active ? prepareGuide(active.content, 'guide-' + active.id, language, active.chapterTitle) : undefined, [active, language]);

  useEffect(() => { writePreference(storageKey, prefs); }, [prefs]);
  const remember = (chapter: Chapter) => {
    setPrefs(current => ({...current, recent: {...current.recent,
      [scope]: [chapter.id, ...(current.recent[scope] ?? []).filter(id => id !== chapter.id)].slice(0, 5)}}));
    setDrawer(false);
    requestAnimationFrame(() => {
      article.current?.focus({ preventScroll: true });
      article.current?.scrollIntoView({block: 'start', behavior: 'auto'});
    });
  };

  useEffect(() => {
    const current = article.current;
    if (!current) return;
    const headings = [...current.querySelectorAll<HTMLElement>('[id][tabindex="-1"]')].reverse();
    let frame = 0;
    const update = () => {
      frame = 0;
      const bounds = current.getBoundingClientRect();
      const scrollLine = Number.parseFloat(getComputedStyle(current).scrollMarginTop) || 80;
      const distance = Math.max(1, bounds.height - window.innerHeight + scrollLine);
      const read = bounds.bottom <= window.innerHeight ? 100 : Math.round(100 * Math.max(0, Math.min(1, (scrollLine - bounds.top) / distance)));
      setProgress(read);
      setActiveHeading(headings.find(heading => heading.getBoundingClientRect().top <= scrollLine + 10)?.id ?? headings.at(-1)?.id ?? '');
    };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(update); };
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    const observer = new ResizeObserver(schedule);
    observer.observe(current);
    update();
    return () => {
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [prepared]);

  const goTo = (target: HTMLElement | null) => {
    target?.focus({preventScroll: true});
    target?.scrollIntoView({behavior: reduced ? 'auto' : 'smooth', block: 'start'});
  };
  const changeScope = (key: 'game' | 'language', value: string) => {
    setSearchParams(current => {
      const params = new URLSearchParams(current);
      params.set(key, value);
      return params;
    }, { replace: true });
    setSearch('');
    setDrawer(false);
  };
  const changeGame = (value: string) => {
    setPrefs(current => ({...current, game: value}));
    changeScope('game', value);
  };
  const changeLanguage = (value: GuideLanguage) => {
    setPrefs(current => ({...current, language: value}));
    changeScope('language', value);
  };
  const chapterLinks = () => {
    const matches = chapters.filter(chapter => guidePlainText(chapter.chapterTitle).toLocaleLowerCase(language)
      .includes(search.trim().toLocaleLowerCase(language)));
    return <>
      <input className={styles.search} aria-label={labels.find} placeholder={labels.find} value={search} onChange={event => setSearch(event.target.value)} />
      {!matches.length && <p className={styles.muted}>{labels.noMatch}</p>}
      <ol>{matches.map(chapter => <li key={chapter.id}>
        <button type="button" aria-current={chapter.id === active?.id ? 'page' : undefined} onClick={() => remember(chapter)}>
          <span>{String(chapter.order).padStart(2, '0')}</span>{guidePlainText(chapter.chapterTitle)}
        </button>
      </li>)}</ol>
      {!search && history.length > 1 && <><h3>{labels.history}</h3><ol>{history.slice(1).map(id => {
        const chapter = chapters.find(item => item.id === id);
        return chapter ? <li key={id}><button onClick={() => remember(chapter)}>{guidePlainText(chapter.chapterTitle)}</button></li> : null;
      })}</ol></>}
    </>;
  };
  const toc = () => prepared?.headings.length ? <ol>{prepared.headings.map(heading => (
    <li key={heading.id} data-nested={heading.level > 2}>
      <a href={'#' + heading.id} aria-current={heading.id === activeHeading ? 'location' : undefined}
        onClick={event => {event.preventDefault(); goTo(document.getElementById(heading.id));}}>{heading.text}</a>
    </li>
  ))}</ol> : <p className={styles.muted}>{labels.noSections}</p>;

  return <div ref={top} tabIndex={-1} className={styles.page} style={{'--guide-color': guideColor(dlc?.parentGames[0] ?? game)} as CSSProperties} lang={language}>
    <GuideHero game={game} dlc={dlc} language={language} chapterCount={!scopePending && !loading && !error ? chapters.length : undefined}
      controls={<GuideScope game={game} language={language} dlcScopes={dlcScopes} onGame={changeGame} onLanguage={changeLanguage}
        retryScopes={scopesError ? () => void refetchScopes().catch(() => {}) : undefined} />} />
    <div className={styles.actions}>
      {chapters.length > 1 && <button className={styles.mobileChapters} aria-haspopup="dialog" onClick={() => setDrawer(true)}><List size={16} />{labels.chapters}</button>}
      <button type="button" aria-pressed={focus} onClick={() => setPrefs(current => ({...current, focus: !focus}))}><Maximize2 size={15} />{labels.focus}</button>
      <label>{labels.font}<select value={font} onChange={event => setPrefs(current => ({...current, font: event.target.value as Font}))}>
        {(['small','standard','large'] as const).map(size => <option value={size} key={size}>{labels[size]}</option>)}
      </select></label>
      {isAdmin && <Link to="/admin/walkthrough"><Settings size={15} />{labels.cms}</Link>}
    </div>
    {scopePending || loading ? <p role="status" className={styles.notice}>{labels.loading}</p> :
      error ? <div role="alert" className={styles.notice}>{labels.failed} <button onClick={() => void refetch()}>{labels.retry}</button></div> :
      !active || !prepared ? <div className={styles.notice}>{labels.empty} <button onClick={() => changeLanguage(language === 'vi' ? 'en' : 'vi')}>{labels.other}</button></div> :
      <div className={styles.workspace} data-focus={focus} data-chapters={chapters.length > 1} data-outline={prepared.headings.length > 0}>
        {chapters.length > 1 && <nav className={styles.chapters} aria-label={labels.chapters}><h2><BookOpen size={16} />{labels.chapters}</h2>{chapterLinks()}</nav>}
        <motion.article ref={article} key={active.id} tabIndex={-1} className={styles.article}
          initial={{opacity: reduced ? 1 : 0}} animate={{opacity: 1}} transition={{duration: reduced ? 0 : .22}}>
          <header>
            <div className={styles.readingProgress}>
              <span id="guide-progress-label">{labels.progress} <strong>{progress}%</strong></span>
              <progress aria-labelledby="guide-progress-label" max={100} value={progress} />
            </div>
            <p className={styles.chapterMeta}>{labels.chapter} {active.order} <span aria-hidden="true">/</span> {dlc?.label ?? guideGames.find(version => version.name === game)?.label}</p>
            <h2>{guidePlainText(active.chapterTitle)}</h2>
            {active.description && <p>{guidePlainText(active.description)}</p>}
            <GuideCover src={active.coverImage} alt={labels.cover} />
          </header>
          {prepared.headings.length > 0 && <details className={styles.inlineContents}><summary>{labels.contents}</summary>{toc()}</details>}
          <GuideContent html={prepared.html} font={font} />
          <footer className={styles.footer}>
            {previous && <button type="button" className={`${styles.chapterNav} ${styles.previous}`} onClick={() => remember(previous)}>
              <span className={styles.navArrow}><ArrowLeft size={17} aria-hidden="true" /></span>
              <span className={styles.navCopy}><span className={styles.navDirection}>{labels.previous}</span><strong>{guidePlainText(previous.chapterTitle)}</strong></span>
            </button>}
            {next && <button type="button" className={`${styles.chapterNav} ${styles.next}`} onClick={() => remember(next)}>
              <span className={styles.navCopy}><span className={styles.navDirection}>{labels.next}</span><strong>{guidePlainText(next.chapterTitle)}</strong></span>
              <span className={styles.navArrow}><ArrowRight size={17} aria-hidden="true" /></span>
            </button>}
            <button type="button" className={styles.top} onClick={() => goTo(top.current)}><ArrowUp size={15} aria-hidden="true" />{labels.top}</button>
          </footer>
        </motion.article>
        {prepared.headings.length > 0 && <aside className={styles.outline} aria-label={labels.contents}>
          <h2><ArrowDownRight size={15} />{labels.contents}</h2>{toc()}
        </aside>}
      </div>}
    {drawer && chapters.length > 1 && <Dialog label={labels.chapters} placement="left" onClose={() => setDrawer(false)} className={styles.drawer}>
      <motion.nav aria-label={labels.chapters} className={styles.drawerNav} initial={{opacity: 0, x: reduced ? 0 : -10}} animate={{opacity: 1, x: 0}} transition={{duration: reduced ? 0 : .18}}>
        <header><h2>{labels.chapters}</h2><button data-dialog-focus aria-label={labels.close} onClick={() => setDrawer(false)}><X size={20} /></button></header>
        {chapterLinks()}
      </motion.nav>
    </Dialog>}
  </div>;
}
