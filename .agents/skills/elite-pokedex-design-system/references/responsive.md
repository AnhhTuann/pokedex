# Responsive layout

Read the actual component styles. `pokedex-frontend/src/styles/_variables.scss` defines 480, 640, 768, 1024 and 1280 px breakpoints, and `_mixins.scss` implements their media queries.

Pokédex uses an adaptive `auto-fill` grid with a 168 px minimum where space permits and two columns at 480 px and below. Past browser QA observed six columns at 1440 px and two at 390 px. Column count at intermediate widths depends on the content width and sidebar state. Preserve existing gaps and columns in visual-only tasks.

Keep the desktop hero horizontal and compact. The current stylesheet hides decorative hero artwork at the 640 px breakpoint and stacks search and filters as space narrows. MainLayout retains the existing sidebar toggle and mobile drawer. Check that game, theme, account and navigation controls remain reachable.

Review a desktop width such as 1440 px, tablet at 768 or 1024 px, and mobile at 390 px or narrower when appropriate. Check long names, dialogs, tables and charts for clipping. Verify that narrow layouts and zoom remain usable, keeping horizontal scrolling local to content that genuinely needs it.
