import { lazy, Suspense, useEffect, useState, type ReactNode } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigationType } from 'react-router-dom';
import {
  BookOpen, Brain, ChevronDown, CircleDot, Flame, Gamepad2, Grid2X2, Heart, ListChecks,
  Map, Moon, PanelLeftClose, PanelLeftOpen, ShoppingBag, Sparkles, Sun, Swords, User,
} from 'lucide-react';
import { useColorMode } from '../main';
import { useAuthStore } from '../lib/authStore';
import { useTeamStore } from '../lib/teamStore';
import { getVersionColorStyle, getVersionDisplayName } from '../App';
import GameVersionSelector from './GameVersionSelector';
import UpdateNotifier from './UpdateNotifier';
import { Dialog } from './common/Dialog';
import styles from '../styles/components/MainLayout.module.scss';

const GameModal = lazy(() => import('./GameModal'));

const navGroups = [
  { label: 'Encyclopedia', items: [
    { label: 'Pokédex', path: '/', Icon: CircleDot },
    { label: 'Move Dex', path: '/moves', Icon: Flame },
    { label: 'Ability Dex', path: '/abilities', Icon: Brain },
    { label: 'Item Dex', path: '/items', Icon: ShoppingBag },
    { label: 'Location Dex', path: '/locations', Icon: Map },
    { label: 'Type Dex', path: '/types', Icon: Grid2X2 },
    { label: 'Nature Dex', path: '/natures', Icon: Heart },
  ] },
  { label: 'Trainer tools', items: [
    { label: 'Catch Tracker', path: '/tracker', Icon: ListChecks },
    { label: 'Team Builder', path: '/teambuilder', Icon: Gamepad2 },
    { label: 'Damage Calculator', path: '/calculator', Icon: Swords },
  ] },
  { label: 'Guides', items: [{ label: 'Walkthroughs', path: '/walkthrough', Icon: BookOpen }] },
];

const otherTitles: Record<string, string> = {
  '/admin/walkthrough': 'Walkthrough CMS',
  '/dashboard': 'Trainer Dashboard',
  '/login': 'Login',
  '/register': 'Register',
};

function Sidebar({ account, onNavigate, action }: {
  account: boolean;
  onNavigate?: () => void;
  action?: ReactNode;
}) {
  const groups = [...navGroups, { label: 'Account', items: [
    { label: account ? 'Dashboard' : 'Login', path: account ? '/dashboard' : '/login', Icon: User },
  ] }];
  return (
    <>
      <div className={styles.brandRow}>
        <Link to="/" className={styles.brand} onClick={onNavigate} aria-label="Elite Pokédex home">
          <span className={styles.brandMark} aria-hidden="true"><span /></span>
          <span className={styles.brandName}>Elite Pokédex</span>
        </Link>
        {action}
      </div>
      <nav className={styles.navigation} aria-label="Primary navigation">
        {groups.map(({ label, items }) => (
          <section key={label} aria-label={label} className={styles.navGroup}>
            <p className={styles.groupLabel} aria-hidden="true">{label}</p>
            {items.map(({ label: name, path, Icon }) => (
              <NavLink key={path} end to={path} onClick={onNavigate} aria-label={name} title={name} className={styles.navLink}>
                <Icon size={19} aria-hidden="true" />
                <span>{name}</span>
              </NavLink>
            ))}
          </section>
        ))}
      </nav>
    </>
  );
}

const sidebarKey = 'elite-pokedex-sidebar';
const desktopQuery = '(width > 768px)';

export default function MainLayout() {
  const { pathname } = useLocation();
  const navigationType = useNavigationType();
  const { mode, toggleColorMode } = useColorMode();
  const account = useAuthStore((state) => Boolean(state.user));
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem(sidebarKey) === 'collapsed');
  const [mobileOpen, setMobileOpen] = useState(false);
  const [versionOpen, setVersionOpen] = useState(false);
  const [gameOpen, setGameOpen] = useState(false);
  const version = useTeamStore((state) => state.selectedVersion);
  const setVersion = useTeamStore((state) => state.setSelectedVersion);
  const shiny = useTeamStore((state) => state.isShinyMode);
  const toggleShiny = useTeamStore((state) => state.toggleShinyMode);
  const title = navGroups.flatMap(({ items }) => items).find(({ path }) => path === pathname)?.label
    ?? otherTitles[pathname] ?? 'Pokédex';
  const versionName = version === 'ALL' ? 'All versions' : getVersionDisplayName(version);

  useEffect(() => {
    localStorage.setItem(sidebarKey, collapsed ? 'collapsed' : 'expanded');
  }, [collapsed]);

  useEffect(() => {
    setMobileOpen(false);
    setVersionOpen(false);
    setGameOpen(false);
    if (navigationType !== 'POP') window.scrollTo(0, 0);
  }, [navigationType, pathname]);

  useEffect(() => {
    const desktop = window.matchMedia(desktopQuery);
    const handleViewport = () => { if (desktop.matches) setMobileOpen(false); };
    desktop.addEventListener('change', handleViewport);
    return () => desktop.removeEventListener('change', handleViewport);
  }, []);

  return (
    <div className={styles.shell} data-collapsed={collapsed}>
      <a className={styles.skipLink} href="#main-content">Skip to content</a>
      <UpdateNotifier />
      <aside id="desktop-navigation" className={styles.sidebar}>
        <Sidebar account={account} />
      </aside>
      <div className={styles.workspace}>
        <header className={styles.topbar}>
          <div className={styles.heading}>
            <button type="button" className={`${styles.iconButton} ${styles.desktopToggle}`}
              aria-expanded={!collapsed} aria-controls="desktop-navigation"
              aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'} onClick={() => setCollapsed(!collapsed)}>
              {collapsed ? <PanelLeftOpen size={20} /> : <PanelLeftClose size={20} />}
            </button>
            <Hamburger open={mobileOpen} onClick={() => setMobileOpen(!mobileOpen)} />
            <span className={styles.currentPage}>{title}</span>
          </div>
          <div className={styles.actions}>
            {pathname === '/' && (
              <>
                <button type="button" className={styles.versionTrigger} aria-label={`Game version: ${versionName}`}
                  aria-haspopup="dialog" aria-expanded={versionOpen} onClick={() => setVersionOpen(true)}>
                  <span className={styles.versionDot} style={{ background: getVersionColorStyle(version).bg }} />
                  <span className={styles.versionName}>{versionName}</span>
                  <ChevronDown size={15} aria-hidden="true" />
                </button>
                <button type="button" className={styles.iconButton} aria-label="Shiny artwork" title="Shiny artwork"
                  aria-pressed={shiny} onClick={toggleShiny}>
                  <Sparkles size={19} />
                </button>
              </>
            )}
            <button type="button" id="open-game-btn" className={styles.iconButton}
              title="Who's That Pokémon?" aria-label="Who's That Pokémon?" onClick={() => setGameOpen(true)}>
              <Gamepad2 size={20} />
            </button>
            <button type="button" className={styles.iconButton} onClick={toggleColorMode}
              title={mode === 'dark' ? 'Light mode' : 'Dark mode'} aria-label={mode === 'dark' ? 'Light mode' : 'Dark mode'}>
              {mode === 'dark' ? <Sun size={20} /> : <Moon size={20} />}
            </button>
            <Link to={account ? '/dashboard' : '/login'} className={styles.iconButton}
              aria-label={account ? 'Trainer dashboard' : 'Login'} title={account ? 'Trainer dashboard' : 'Login'}>
              <User size={19} />
            </Link>
          </div>
        </header>
        <main id="main-content" tabIndex={-1} className={styles.main}>
          <Outlet />
        </main>
      </div>
      {mobileOpen && (
        <Dialog id="mobile-navigation" label="Navigation menu" placement="left" onClose={() => setMobileOpen(false)}>
          <div className={styles.mobileSidebar}>
            <Sidebar account={account} onNavigate={() => setMobileOpen(false)}
              action={<Hamburger open onClick={() => setMobileOpen(false)} inside />} />
          </div>
        </Dialog>
      )}
      {gameOpen && (
        <Suspense fallback={<p className={styles.skipStatus} role="status">Loading mini-game…</p>}>
          <GameModal onClose={() => setGameOpen(false)} />
        </Suspense>
      )}
      {versionOpen && <GameVersionSelector version={version} onClose={() => setVersionOpen(false)}
        onSelect={(next) => { setVersion(next); setVersionOpen(false); }} />}
    </div>
  );
}

function Hamburger({ open, onClick, inside = false }: { open: boolean; onClick: () => void; inside?: boolean }) {
  return (
    <button type="button" className={`${styles.iconButton} ${styles.mobileToggle}`}
      aria-label={inside ? 'Close navigation' : 'Open navigation'} aria-expanded={open}
      aria-controls="mobile-navigation" data-open={open} onClick={onClick} data-dialog-focus={inside || undefined}>
      <span className={styles.hamburger} aria-hidden="true"><i /><i /><i /></span>
    </button>
  );
}
