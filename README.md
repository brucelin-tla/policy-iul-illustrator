# Policy (IUL) Illustrator

An **educational illustration** tool for Team Life Academy (TLA). It shows, with
simplified round numbers, how a cash-value life insurance policy (IUL) can be
borrowed against for passive income, and how funding it monthly compounds the
cash value over time.

> ⚠️ **Educational illustration only.** A real cash-value / IUL policy depends
> on your age, health, the product, and market performance — these are
> simplified round numbers, **not a quote or advice**. Your Epic Life Strategist
> designs the real thing.
>
> **Educational illustration only — not financial, tax, or investment advice.**
> Figures are simplified. Talk to your Epic Life Strategist about your actual plan.

## What it computes

Ported faithfully from the Entrepreneur Paradise game's de-gated `rmPolicy()`
calculator (`beta/js/game.js`). Given a policy's cash value, surrender charge,
and any outstanding loan:

- **Borrowable amount** ≈ 90% of effective cash value, less surrender charge and
  existing loan.
- **Illustrative passive income** — a draw at the illustrative crediting rate
  (**6%/yr**, see `CRD_ILLUSTRATIVE_RATE` in `js/app.js`), capped by an 85%
  headroom test so the draw can't outrun the policy's value.
- **Loan type**: a **Wash loan** (~3% APR) nets to roughly 0% and can't lapse the
  policy — the safe default. An **Index loan** (~6% APR, current market) lets the
  full value keep earning the index for more upside, but a downturn can compound
  the loan past the value and lapse the policy.
- **Line-of-credit boost** (optional) — fund extra cash value from an external
  LOC and see the net: the *extra* passive income it unlocks minus the LOC's own
  monthly interest cost. Flagged red when borrowing costs more than the ~6%
  illustrative return.
- **Fund-it-monthly growth projection** — compounds the effective cash value
  plus a monthly contribution at the illustrative rate for 5–40 years
  (annuity-due style), then shows the resulting monthly passive draw.

All dollar figures are rounded to whole dollars.

## Run it locally

No build step, no Node, no npm, no Python.

```powershell
./serve.ps1            # serves on http://localhost:3600
# or choose a port:
$env:PORT=4000; ./serve.ps1
```

Then open <http://localhost:3600/>. It also works directly from `file://`.

## Privacy

Everything runs **in your browser**. There are no accounts, no analytics, and no
data is ever sent to a server. Slider values persist only to this browser's
`localStorage` (key `policy_data`) so a reload doesn't reset your inputs — clear
it any time via your browser's site data settings.

## Project layout

```
index.html        page shell only, no logic
css/styles.css    all styles (dark card UI, shared TLA tool palette)
js/app.js         all logic — App namespace, App.init() entry point
serve.ps1         static dev server (port 3600)
README.md / CLAUDE.md / .gitignore
```

## Compliance note

This tool touches insurance-illustration territory. The disclaimer text and the
`CRD_ILLUSTRATIVE_RATE` (currently 6%) and loan-type APR assumptions (wash ~3%,
index ~6%) should get a **human compliance check** before this is shown to a
real prospect — see `CLAUDE.md`.
