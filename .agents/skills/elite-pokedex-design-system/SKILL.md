---
name: elite-pokedex-design-system
description: "Project-specific design system and UX/UI rules for Elite Pokédex. Use whenever designing, reviewing, implementing, styling, refactoring or auditing any frontend page, component, interaction, responsive layout, color system or visual behavior in Elite Pokédex."
---

# Elite Pokédex design system

Use **Premium Dark + Pastel Fantasy + Crimson Identity** as mandatory context for work on the Elite Pokédex UI. For a new surface, derive its visual language from the approved homepage. Project decisions take precedence over generic advice from frontend-design and ui-ux-pro-max.

The approved homepage uses dominant dark surfaces, a compact horizontal hero, the existing sidebar navigation, dark Pokémon cards with pastel artwork stages, solid readable type badges, and understated Mega and Gigantamax pills. Use pastel for general accents and reserve crimson for branding and important actions. Keep type identities consistent across every route. Treat these choices as the baseline for refinement.

## Work in the existing frontend

- Inspect Git status, the affected component and SCSS Module, and existing designs before editing. The frontend uses React, Vite, TypeScript and SCSS Modules. Read package imports before making framework assumptions.
- Preserve approved layout, hierarchy, spacing, behavior and responsive rules unless the task explicitly changes them. Reuse components, theme tokens and artwork. Keep visual work out of business logic, API contracts and Pokémon data.
- Use purposeful, readable hierarchy and consistent navigation, hover, focus, active and disabled states. Support keyboard access and reduced motion. Avoid gratuitous decoration, strong gradients, neon, glow and heavy glass effects. Keep large collections inexpensive to render.

## Read the references relevant to the task

- [Color palette](references/color-palette.md) for theme tokens, semantic states and Pokémon types.
- [Typography](references/typography.md) for current font roles, sizes and hierarchy.
- [Components](references/components.md) for approved UI baselines and implementation files.
- [Interaction](references/interaction.md) for feedback, keyboard use and motion.
- [Responsive](references/responsive.md) for breakpoint, grid and overflow behavior.

## Visual QA

Run the application with an authorized local backend or an explicitly identified fixture. Inspect the rendered UI at desktop and mobile widths, in Dark and Light Mode. Check contrast, keyboard traversal, focus, hover, active, disabled and reduced-motion behavior where applicable. Compare with the approved reference or capture the current implementation before making changes. Capture screenshots when browser tooling is available, fix regressions, run the relevant repository checks and report observed results and remaining gaps. Claim visual verification only when the interface was inspected in a browser or screenshot.
