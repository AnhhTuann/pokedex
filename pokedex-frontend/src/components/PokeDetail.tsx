import { useState } from 'react';
import { PokemonDetailDialog } from '../features/pokemon-detail/PokemonDetailDialog';

export { GET_POKEMON_DETAIL } from '../services/graphql/pokemon.queries';

interface PokeDetailProps {
  pokemonId: number;
  onClose: () => void;
  onSelectPokemonId?: (id: number) => void;
}

export default function PokeDetail({ pokemonId, onClose, onSelectPokemonId }: PokeDetailProps) {
  const [closing, setClosing] = useState(false);
  return (
    <PokemonDetailDialog id={closing ? null : pokemonId} onClose={() => setClosing(true)}
      onSelect={onSelectPokemonId} onExitComplete={onClose} />
  );
}
