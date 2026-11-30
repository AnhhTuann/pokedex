import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { gql, useQuery } from '@apollo/client';
import { useAuthStore } from '../lib/authStore';
import { LogOut, UserRound } from 'lucide-react';
import { Button } from '../components/common/Button';
import PokeCard from '../components/PokeCard';
import { PokemonDetailDialog } from '../features/pokemon-detail/PokemonDetailDialog';
import type { PokemonListItem } from '../types';
import styles from '../styles/pages/Account.module.scss';
import dexStyles from '../styles/pages/PokemonDex.module.scss';

const GET_DASHBOARD_DATA = gql`
  query GetDashboardData {
    myTeam {
      id
      name
      types
      image
    }
    myFavorites
  }
`;

export default function UserDashboard() {
  const { user, logout } = useAuthStore();
  const navigate = useNavigate();
  const signingOut = useRef(false);
  const [selectedId, setSelectedId] = useState<number | null>(null);

  useEffect(() => {
    if (!user && !signingOut.current) {
      navigate('/login', { replace: true });
    }
  }, [user, navigate]);

  const { data, loading, error } = useQuery<{ myTeam: PokemonListItem[]; myFavorites: number[] }>(GET_DASHBOARD_DATA, {
    skip: !user,
    fetchPolicy: 'no-cache',
    context: { queryDeduplication: false }
  });

  if (!user) return null;

  return (
    <div className={styles.dashboard}>
      <header className={styles.profile}>
        <div className={styles.accountIcon}><UserRound size={24} aria-hidden="true" /></div>
        <div className={styles.profileText}>
          <p className={styles.description}>Trainer profile</p>
          <h1>{user.username}</h1>
        </div>
        <Button type="button" variant="outline" onClick={() => {
          signingOut.current = true;
          logout();
          navigate('/', { replace: true });
        }}>
          <LogOut size={16} aria-hidden="true" /> Sign out
        </Button>
      </header>
      {loading && !data ? (
        <p role="status" className={styles.panel}>Loading trainer profile…</p>
      ) : error ? (
        <p className={styles.error} role="alert">Could not load trainer profile: {error.message}</p>
      ) : data && (
        <>
          <div className={styles.summary}>
            <Link className={styles.metric} to="/teambuilder">
              <span>Account team Pokémon</span><strong>{data.myTeam.length}</strong>
            </Link>
            <div className={styles.metric}>
              <span>Favorite Pokémon</span><strong>{data.myFavorites.length}</strong>
            </div>
            <Link className={styles.metric} to="/tracker">Open Catch Tracker</Link>
          </div>
          <section className={styles.panel} aria-labelledby="dashboard-team">
            <h2 id="dashboard-team">Account team</h2>
            <p className={styles.description}>Team Builder saves a separate draft on this device.</p>
            {data.myTeam.length ? (
              <div className={dexStyles.pokemonGrid}>
                {data.myTeam.map((pokemon) => (
                  <PokeCard key={pokemon.id} pokemon={pokemon} onClick={() => setSelectedId(pokemon.id)} />
                ))}
              </div>
            ) : (
              <p className={styles.description}>No team has been saved to this account. <Link to="/teambuilder">Open your local draft</Link>.</p>
            )}
          </section>
        </>
      )}
      <PokemonDetailDialog id={selectedId} onClose={() => setSelectedId(null)} onSelect={setSelectedId} />
    </div>
  );
}
