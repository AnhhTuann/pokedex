import { gql } from '@apollo/client';

export const GET_POKEMON_CATALOG_COUNTS = gql`
  query GetPokemonCatalogCounts {
    pokemonCatalogCounts {
      speciesCount
      formCount
    }
  }
`;

export const GET_FEATURED_POKEMON = gql`
  query GetFeaturedPokemon($game: String, $excludeId: Int) {
    randomPokemon(game: $game, excludeId: $excludeId) {
      id
      types
      image
      shinyImage
    }
  }
`;
