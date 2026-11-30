import React, { createContext, useContext, useEffect, useRef, useState } from "react";
import { gql, useQuery, useMutation } from "@apollo/client";
import { useAuthStore } from "./authStore";

interface MyPokedexContextType {
  favorites: number[];
  toggleFavorite: (id: number) => void;
  isFavorite: (id: number) => boolean;
  loading: boolean;
}

const GET_MY_FAVORITES = gql`
  query GetMyFavorites {
    myFavorites
  }
`;

const TOGGLE_FAVORITE = gql`
  mutation ToggleFavorite($pokemonId: Int!) {
    toggleFavorite(pokemonId: $pokemonId)
  }
`;

const ANON_FAVORITES_KEY = 'pokedex:anonymous-favorites';

const readAnonymousFavorites = (): number[] => {
  try {
    const raw = localStorage.getItem(ANON_FAVORITES_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed)
      ? parsed.filter((id): id is number => Number.isInteger(id))
      : [];
  } catch {
    return [];
  }
};

const saveAnonymousFavorites = (ids: number[]): void => {
  try {
    localStorage.setItem(ANON_FAVORITES_KEY, JSON.stringify(ids));
  } catch {
    // Storage may be unavailable (private mode); favourites stay in memory.
  }
};

const MyPokedexContext = createContext<MyPokedexContextType | undefined>(undefined);

export function MyPokedexProvider({ children }: { children: React.ReactNode }) {
  const token = useAuthStore((state) => state.token);
  const [anonymous, setAnonymous] = useState(readAnonymousFavorites);
  const [session, setSession] = useState<{ token: string; ids: number[] }>();
  const pending = useRef(new Map<string, Set<number>>());
  const favorites = token ? (session?.token === token ? session.ids : []) : anonymous;

  const { data, loading } = useQuery(GET_MY_FAVORITES, {
    skip: !token,
    fetchPolicy: 'no-cache',
    context: { queryDeduplication: false },
  });
  const [toggleFavoriteMutation] = useMutation(TOGGLE_FAVORITE);

  useEffect(() => {
    if (token && !loading && Array.isArray(data?.myFavorites)) {
      setSession({ token, ids: data.myFavorites });
    }
  }, [token, loading, data]);

  const toggleFavorite = async (id: number) => {
    if (!token) {
      const next = anonymous.includes(id) ? anonymous.filter((value) => value !== id) : [...anonymous, id];
      setAnonymous(next);
      saveAnonymousFavorites(next);
      return;
    }

    const sessionPending = pending.current.get(token) ?? new Set<number>();
    if (sessionPending.has(id) || session?.token !== token) return;
    sessionPending.add(id);
    pending.current.set(token, sessionPending);
    const wasFavorite = favorites.includes(id);
    const apply = (favorite: boolean) => {
      setSession((current) => {
        if (current?.token !== token || useAuthStore.getState().token !== token) return current;
        const rest = current.ids.filter((value) => value !== id);
        return { token, ids: favorite ? [...rest, id] : rest };
      });
    };
    apply(!wasFavorite);
    try {
      const { data: result } = await toggleFavoriteMutation({ variables: { pokemonId: id } });
      apply(result?.toggleFavorite === true);
    } catch {
      apply(wasFavorite);
    } finally {
      sessionPending.delete(id);
      if (!sessionPending.size) pending.current.delete(token);
    }
  };

  const isFavorite = (id: number) => favorites.includes(id);

  return (
    <MyPokedexContext.Provider value={{ favorites, toggleFavorite, isFavorite, loading }}>
      {children}
    </MyPokedexContext.Provider>
  );
}

export function useMyPokedex() {
  const context = useContext(MyPokedexContext);
  if (!context) throw new Error("useMyPokedex must be used within MyPokedexProvider");
  return context;
}
