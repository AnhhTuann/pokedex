import { useEffect, useId, useRef, useState } from 'react';
import type { KeyboardEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { LayoutDashboard, LogIn, LogOut, Shield, User, UserPlus } from 'lucide-react';
import { useIsAdmin } from '../hooks/useIsAdmin';
import { useAuthStore } from '../lib/authStore';
import type { User as AccountUser } from '../lib/authStore';
import styles from '../styles/components/MainLayout.module.scss';

function AdminMenuItem({ close }: { close: () => void }) {
  const { isAdmin } = useIsAdmin();
  return isAdmin ? (
    <Link to="/admin/walkthrough" role="menuitem" tabIndex={-1} onClick={close} className={styles.accountItem}>
      <Shield size={17} aria-hidden="true" /> Admin CMS
    </Link>
  ) : null;
}

function AccountMenuPanel({ id, triggerId, user, token, open, close, logout, onKeyDown }: {
  id: string;
  triggerId: string;
  user: AccountUser | null;
  token: string | null;
  open: boolean;
  close: () => void;
  logout: () => void;
  onKeyDown: (event: KeyboardEvent<HTMLDivElement>) => void;
}) {
  const initials = user?.username.trim().split(/\s+/).slice(0, 2).map(word => Array.from(word)[0]).join('').toUpperCase() || '?';

  return (
    <div className={styles.accountPanel} id={id} role="menu" aria-labelledby={triggerId}
      hidden={!open} inert={!open} onKeyDown={onKeyDown}>
      {user && token ? <>
        <div className={styles.accountIdentity} role="presentation">
          <span className={styles.accountAvatar} aria-hidden="true">{initials}</span>
          <strong id={`${id}-username`}>{user.username}</strong>
        </div>
        <Link to="/dashboard" role="menuitem" tabIndex={-1} aria-describedby={`${id}-username`}
          onClick={close} className={styles.accountItem}>
          <LayoutDashboard size={17} aria-hidden="true" /> Dashboard
        </Link>
        {open && <AdminMenuItem key={`${token}:${user.id}`} close={close} />}
        <button type="button" role="menuitem" tabIndex={-1} onClick={logout}
          className={`${styles.accountItem} ${styles.accountLogout}`}>
          <LogOut size={17} aria-hidden="true" /> Logout
        </button>
      </> : <>
        <Link to="/login" role="menuitem" tabIndex={-1} onClick={close} className={styles.accountItem}>
          <LogIn size={17} aria-hidden="true" /> Login
        </Link>
        <Link to="/register" role="menuitem" tabIndex={-1} onClick={close} className={styles.accountItem}>
          <UserPlus size={17} aria-hidden="true" /> Register
        </Link>
      </>}
    </div>
  );
}

export default function AccountMenu() {
  const user = useAuthStore(state => state.user);
  const token = useAuthStore(state => state.token);
  const logout = useAuthStore(state => state.logout);
  const { key } = useLocation();
  const navigate = useNavigate();
  const menuId = useId();
  const triggerId = `${menuId}-trigger`;
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const focusEnd = useRef(false);
  const [open, setOpen] = useState(false);

  function focusItems(end: boolean) {
    const items = root.current?.querySelectorAll<HTMLElement>('[role="menuitem"]');
    if (items?.length) items[end ? items.length - 1 : 0].focus();
  }

  function closeAndFocus() {
    trigger.current?.focus();
    setOpen(false);
  }

  useEffect(() => { setOpen(false); }, [key, token]);

  useEffect(() => {
    if (!open) return;
    focusItems(focusEnd.current);

    function onOutside(event: PointerEvent) {
      if (event.target instanceof Node && !root.current?.contains(event.target)) setOpen(false);
    }

    document.addEventListener('pointerdown', onOutside);
    return () => document.removeEventListener('pointerdown', onOutside);
  }, [open]);

  function onMenuKey(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === 'Escape' || (event.key === 'Tab' && event.shiftKey)) {
      event.preventDefault();
      closeAndFocus();
      return;
    }
    const items = Array.from(root.current?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? []);
    const index = items.indexOf(document.activeElement as HTMLElement);
    if (!items.length) return;
    const target = event.key === 'Home' ? 0 : event.key === 'End' ? items.length - 1
      : event.key === 'ArrowDown' ? (index + 1) % items.length
      : event.key === 'ArrowUp' ? (index - 1 + items.length) % items.length : null;
    if (target !== null) {
      event.preventDefault();
      items[target].focus();
    }
  }

  return (
    <div className={styles.accountMenu} ref={root} onBlur={event => {
      if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
    }}>
      <button ref={trigger} id={triggerId} type="button" className={styles.iconButton}
        aria-label="Account menu" title="Account menu" aria-haspopup="menu" aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        onClick={() => { focusEnd.current = false; setOpen(value => !value); }}
        onKeyDown={event => {
          if (event.key === 'Escape' && open) {
            event.preventDefault();
            closeAndFocus();
          }
          if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
            event.preventDefault();
            focusEnd.current = event.key === 'ArrowUp';
            if (open) focusItems(focusEnd.current);
            else setOpen(true);
          }
        }}>
        <User size={19} aria-hidden="true" />
      </button>
      <AccountMenuPanel id={menuId} triggerId={triggerId} user={user} token={token} open={open}
        close={closeAndFocus} onKeyDown={onMenuKey} logout={() => {
          closeAndFocus();
          logout();
          navigate('/', { replace: true });
        }} />
    </div>
  );
}
