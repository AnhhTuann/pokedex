# Components

Paths are relative to `pokedex-frontend/src/`.

| Surface | Implementation and approved baseline |
|---|---|
| Sidebar and header | `components/MainLayout.tsx` and its SCSS Module. Keep navigation order, game scope, Shiny, account and theme controls. Use crimson for brand and the selection indicator. |
| Hero and search | `pages/PokemonDex.tsx`, `styles/pages/PokemonDex.module.scss`, `components/SearchBar.tsx`. Keep the compact horizontal title, live statistics, random button and Charizard arrangement. Preserve search directly beneath the hero. |
| Pokémon cards | `components/PokeCard.tsx` and its SCSS Module. Keep the circular artwork stage, top-right heart, number, name, species and type badges. Use pastel form pills and clear compare selection. |
| Type badges | Use the shared fill/ink pairs in `lib/utils.ts`. Keep the type name visible and preserve type identity in charts and filters. |
| Form controls and buttons | Reuse `components/common/InputField.tsx` and `Button.tsx` when appropriate. Preserve labels, focus, validation and keyboard access. |
| Panels and modals | Reuse `components/common/Card.tsx`, `features/pokemon-detail/PokemonDetailDialog.tsx` and existing modal/drawer implementations. Keep layering, close actions and interaction behavior. |
| Tables and charts | Follow the existing markup in Type Dex, Walkthrough and CMS, and chart implementations in `components/CompareModal.tsx` and `features/pokemon-detail/StatsSection.tsx`. Use shared chart/semantic colors and preserve data, axes and readable labels. |
