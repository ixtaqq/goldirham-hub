# Goldirham hub

The landing page for Goldirham's four tools (Insight, Stack, Lens, Filings). The page has two sides: white holds the figures, silver holds the files and reports they came from. Flipping the coin turns the page over.

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # static output in dist/
```

Deploy `dist/` on Vercel as a static site (framework preset: Vite).

## Files

| File | What it holds |
| --- | --- |
| `index.html` | Page structure and fixed copy, with `<!--@slot-->` marks where figures go |
| `src/data.js` | Every figure on the page, with the repo file it comes from |
| `src/render.js` | Turns the data into HTML for each slot |
| `vite.config.js` | Fills the slots at build time, so the figures are in the page source |
| `src/styles.css` | Tokens and layout |
| `src/main.js` | Page side, navigation, which number the coin wears |
| `src/turn.js` | Turning a section over |
| `src/insight.js`, `src/rank.js` | The weights and the ranking |
| `src/stack.js`, `src/lens.js` | The Stack list and the Lens walk-through |
| `src/coin.js` | The coin itself: struck in WebGL from a line of text |
| `src/roller.js` | How the coin lands, rolls and flips |

## Updating a figure

Change it in `src/data.js` and keep the `source` text pointing at the file it was read from. Insight scores are copied from `lib/assets.ts` in ixtaqq/Goldirham-Insight in file order, because ties keep that order.

If the dev server shows an error after you edit `data.js`, `render.js` or `rank.js`, restart it: those files are part of the Vite config.

## Links and fallbacks

`?side=sources` opens the page on its silver side.

Under `prefers-reduced-motion` nothing spins, rolls or swings; sections fade from one side to the other. Without WebGL a flat coin takes the real one's place. Without JavaScript both sides are shown one after the other.
