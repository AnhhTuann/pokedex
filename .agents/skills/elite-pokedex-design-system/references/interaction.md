# Interaction

- Keep visible keyboard focus using the shared focus token. Verify controls by tabbing and activating them with the keyboard as well as using a pointer.
- Make hover a moderate state change and preserve active, selected and disabled distinctions. Keep Favorite and Compare state visible, including the existing pressed semantics.
- Preserve loading, empty and error states. Maintain existing skeleton dimensions and accessible status announcements. Use shared status colors alongside meaningful labels.
- Use the approved card motion as a reference. `PokeCard.module.scss` applies a 3 px lift and 1.04 artwork scale with a 225 ms transition on fine pointers. Prefer transform and opacity for motion, avoid layout shifts and honor `prefers-reduced-motion`. Avoid continuous effects for decoration.
- Preserve work and state when switching theme or viewport. Check hover, focus and pressed states in both palettes before reporting.
