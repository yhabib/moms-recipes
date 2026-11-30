# Design rules

Read this before a frontend change. Pages live in `frontend/src/pages/`, each with its own CSS file; `App.tsx` keeps only the layout, the data load, the search state and the route switch.

- Colors, font sizes, radii, shadows and durations come only from tokens in `src/styles/tokens.css` and `src/index.css`. No hex value in a component CSS file.
- No `box-shadow` on cards, panels or buttons. Shadows only on overlays.
- No gradient, no `text-shadow`, no `border-left` color stripe, no card inside a card.
- One primary button on a screen.
- Serif (`--font-display`) only for titles, numerals and ledes. Sans for all other text.
- Animate only `transform` and `opacity`. Each animation has a `prefers-reduced-motion` rule.
- Each control is 44px minimum and has a `:focus-visible` style.
- Text contrast is 4.5:1 minimum in the two themes.
