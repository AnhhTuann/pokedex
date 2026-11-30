# Color palette

The theme declarations in `pokedex-frontend/src/styles/_variables.scss` are the source of truth. `src/index.scss` emits the tokens and `src/main.tsx` controls `html.dark`. Use CSS variables through SCSS Modules so both modes remain supported. Consult the declarations for the complete token set and any approved changes since this reference was written.

| Role | Token | Dark | Light |
|---|---|---|---|
| Page | `--bg-default` | #0D101B | #F7F6FA |
| Sidebar | `--bg-sidebar` | #111523 | #F0EEF6 |
| Secondary background | `--bg-secondary` | #141A29 | #F0EEF6 |
| Surface | `--bg-paper` | #171C2B | #FFFFFF |
| Elevated | `--bg-paper-glow` | #1D2435 | #F4F1F8 |
| Hover | `--bg-hover` | #252D40 | #ECE8F3 |
| Active | `--bg-active` | #2B3045 | #E5DFEF |
| Border | `--border-main` | #30394D | #E4DFEC |
| Focus | `--focus-color` | #C9B8F5 | #76569C |
| Primary text | `--text-primary` | #F5F3FA | #252338 |
| Secondary text | `--text-secondary` | #BEC4D5 | #5D6075 |
| Muted text | `--text-muted` | #8992A9 | #6A6D82 |
| Disabled text | `--text-disabled` | #626B80 | #85899D |

Accent tokens `--pastel-pink` #F2B8C6, `--pastel-lavender` #C9B8F5, `--pastel-mint` #AEE3D0, `--pastel-blue` #AFCFF5, `--pastel-yellow` #F3D99A and `--pastel-peach` #F4C2A1 define the palette. `--brand` #FF4058 and `--brand-soft` #F28B9B identify the brand. Prefer theme-aware foregrounds to pale accents on light backgrounds.

Use `--status-{role}`, `--status-{role}-bg` and `--status-{role}-border` for success, warning, error, info, selected, pending, disabled and active. Use `--chart-*` for stat and comparison series. Keep semantic states distinct from type and game-version colors.

Use the shared palette in `pokedex-frontend/src/lib/utils.ts` via `getTypeBadgeStyle`, `getTypeBadgeColor` and `getTypeForeground`. The palette covers all 18 types. The current fill and ink pairs are listed below. Keep every consumer on the source in `lib/utils.ts`.

| Type | Fill | Ink |
|---|---|---|
| Normal | #D8D5CF | #41414A |
| Fire | #FFC2A9 | #783B2B |
| Water | #B5DDF7 | #244D72 |
| Electric | #F7E19D | #665016 |
| Grass | #B8E8C9 | #194A35 |
| Ice | #C6E9F5 | #24576B |
| Fighting | #F0B6A8 | #71352C |
| Poison | #D7BDF5 | #49336D |
| Ground | #E9CBA7 | #65482C |
| Flying | #BEDAF5 | #31557A |
| Psychic | #F4BED5 | #74344F |
| Bug | #D1E6A7 | #435A24 |
| Rock | #C9C5BB | #4F4B43 |
| Ghost | #C9B8E8 | #4B3B68 |
| Dragon | #C5B9F5 | #43346F |
| Dark | #B8B3C9 | #39364C |
| Steel | #C6D0DE | #394B60 |
| Fairy | #F6C8E2 | #713B58 |

Check contrast on the rendered backgrounds. Use at least 4.5:1 for normal text and 3:1 for large text and meaningful control or focus boundaries. Pair semantic color with a label, symbol, or state where needed. Preserve the approved `--hero-*` and `--collectible-*` colors on the homepage.
