# Policy (IUL) Illustrator — Project Guide

Standalone client-side tool: sliders for a policy's cash value, surrender
charge, and outstanding loan produce an **educational illustration** of
borrowable amount, passive draw, a wash-vs-index loan-type comparison, an
optional line-of-credit boost, and a fund-it-monthly growth projection.

Extracted and ported from the Entrepreneur Paradise game's de-gated `rmPolicy()`
calculator (`C:\Users\xiaol\OneDrive\Desktop\Entrepenur Paradise Game\beta\js\game.js`,
lines ~899-936). The math in `js/app.js` mirrors that source function 1:1 —
variable names were kept close on purpose so the two can be diffed later.

## ⚠️ COMPLIANCE — read this before touching disclaimers or the crediting rate

This tool illustrates life-insurance/IUL mechanics for TLA, whose positioning is
**education, not individualized financial or investment advice**. This is a hard
compliance line for the business.

- **Never remove or soften** the two mandatory disclaimers (top-of-page and
  footer, currently in `index.html`). They must stay visible, not collapsed or
  buried in a tooltip.
- **Any change to disclaimer text, or to `CRD_ILLUSTRATIVE_RATE` (currently
  0.06 / 6%) or the wash/index loan APR assumptions (currently ~3% / ~6%) in
  `js/app.js`, needs a human compliance check before shipping** — these numbers
  came from the game's existing calculator, not from a re-derivation of TLA's
  actual current product assumptions. Flag any such change explicitly; don't
  just edit and ship.
- The CTA always links to the **verified live Calendly link**
  `https://calendly.com/brucelife` — do not swap in a different booking URL
  without confirming it's current.

## Architecture (modular — keep it this way)

- `index.html` — page shell only: input sliders/toggles + results containers.
  No math, no financial logic.
- `css/styles.css` — all styles. Dark card aesthetic; CSS variables at `:root`
  match the shared palette used by sibling TLA tools (see
  `velocity-banking-optimizer/css/styles.css`).
- `js/app.js` — **all logic**, under the `App` namespace. Entry: `App.init()`
  on `DOMContentLoaded`. Persists slider state to `localStorage` under the key
  `policy_data`. Contains the ported `compute()` function — this is the part
  that must match `rmPolicy()` in the source game.
- `serve.ps1` — static dev server, port 3600.

## HARD CONSTRAINT: no runtime on this machine

There is **no Node, npm, or Python**. Do not add a build step, bundler, or test
runner that needs them. The app is authored as static files and shipped as-is.

## Code map (`js/app.js`)

- `CRD_ILLUSTRATIVE_RATE` — the illustrative index crediting rate (6%). Named
  constant on purpose so it's easy to find and update — see compliance note above.
- `DEFAULTS` / `loadState` / `saveState` — seed values + `localStorage` round-trip
  (key `policy_data`).
- `clamp()` — mirrors the source's input clamping exactly (surrender ≤ cash
  value, loan ≤ cash value, loan-type restricted to wash/index, years 5-40, etc).
- `compute()` — the ported math: `effCV`, `headroom`, `borrowable`, `passiveMo`/
  `passiveYr`, the LOC-boost net (`extra`, `locCost`, `netMo`), and the
  fund-it-monthly compounding projection (`projCV`, `projPass`).
- `render()` — writes all the above into the DOM; also drives the wash/index
  risk-explanation copy and the red/green flagging on the LOC net and disclaimer
  boxes.
- `bookCall()` — opens the Calendly CTA link in a new tab.

## Working preferences

- Keep math in `compute()`/`clamp()`; keep `render()` presentation-only.
- After edits, reload the preview (`serve.ps1`) and manually move every slider
  through its full range to confirm no `NaN`/negative values render.
- Don't invent new financial assumptions (rates, caps, percentages) — anything
  not already in the ported source is a question for Bruce/Anu, not a guess.

## Next steps (not built yet)

1. Confirm `CRD_ILLUSTRATIVE_RATE` and the wash/index APRs against TLA's actual
   current product assumptions (flagged as open in the build report).
2. Consider a print/PDF export of a given illustration for use in a strategist
   meeting (would reuse the `pdf-generator` pattern from the alice-tla repo).
3. Consider adding a visual chart of the fund-it-monthly growth curve, similar
   to the SVG chart in `velocity-banking-optimizer/js/app.js`.
