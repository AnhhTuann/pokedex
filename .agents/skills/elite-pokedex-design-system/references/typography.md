# Typography

Use the existing `--font-sans`, `--font-display` and `--font-mono` tokens in `pokedex-frontend/src/styles/_variables.scss`. Sans starts with Inter, display starts with Plus Jakarta Sans and mono starts with JetBrains Mono. Honor actual font loading and fallback stacks. Preserve Vietnamese diacritics.

Use `--text-primary` for headings and names, `--text-secondary` for supporting copy and `--text-muted` for secondary metadata. Verify the specific muted colors on their actual surfaces.

The homepage hero in `src/styles/pages/PokemonDex.module.scss` uses a Dark Mode title capped at 30 px, 700 weight, 1.15 line height, with 21 px on mobile and 13 px statistics. `src/styles/components/PokeCard.module.scss` uses a 16 px, 750 weight name with 1.22 line height, 11 px Pokédex numbers and 12 px species text. Let long form names wrap in their existing space. Follow the local hierarchy for other pages and preserve approved sizes in color-only tasks.
