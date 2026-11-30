import { useId, useState, type FormEventHandler, type ReactNode } from 'react';
import { Eye, EyeOff, UserRound } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button } from './Button';
import { InputField } from './InputField';
import styles from '../../styles/pages/Account.module.scss';

interface Props {
  register?: boolean;
  username: string;
  password: string;
  onUsername: (value: string) => void;
  onPassword: (value: string) => void;
  onSubmit: FormEventHandler<HTMLFormElement>;
  loading: boolean;
  error: string;
  children?: ReactNode;
}

export function AuthForm({ register, username, password, onUsername, onPassword, onSubmit, loading, error, children }: Props) {
  const [visible, setVisible] = useState(false);
  const passwordId = useId();
  const errorId = useId();
  const action = register ? 'Create account' : 'Sign in';

  return (
    <div className={styles.authLayout}>
      <section className={styles.authPanel} aria-labelledby="account-title">
        <div className={styles.accountIcon}><UserRound size={24} aria-hidden="true" /></div>
        <header className={styles.authHeader}>
          <h1 id="account-title">{action}</h1>
          <p>{register ? 'Save your favorites and build your Pokémon team.' : 'Access your favorites and Pokémon teams.'}</p>
        </header>
        {error && <p id={errorId} className={styles.error} role="alert">{error}</p>}
        <form className={styles.form} onSubmit={onSubmit} aria-busy={loading} aria-describedby={error ? errorId : undefined}>
          <InputField label="Username" autoComplete="username" autoCapitalize="none" value={username}
            onChange={(event) => onUsername(event.target.value)} required />
          {children}
          <div className={styles.password}>
            <InputField id={passwordId} label="Password" type={visible ? 'text' : 'password'}
              autoComplete={register ? 'new-password' : 'current-password'} value={password}
              onChange={(event) => onPassword(event.target.value)} required />
            <Button className={styles.passwordToggle} variant="ghost" size="icon" type="button"
              aria-label="Show password" aria-pressed={visible} aria-controls={passwordId}
              onClick={() => setVisible(!visible)}>
              {visible ? <EyeOff size={18} /> : <Eye size={18} />}
            </Button>
          </div>
          <Button type="submit" isLoading={loading}>
            {loading ? (register ? 'Creating account…' : 'Signing in…') : action}
          </Button>
        </form>
        <p className={styles.authFooter}>
          {register ? 'Already have an account? ' : 'New to Elite Pokédex? '}
          <Link to={register ? '/login' : '/register'}>{register ? 'Sign in' : 'Create an account'}</Link>
        </p>
      </section>
    </div>
  );
}
