# E156-PROTOCOL — FragilitySynth (Coronary Sinus Reducer Evidence Visualizer)

- **Project:** CSR (GitHub repo `CSR`, user `mahmood726-cyber`)
- **Revived:** 2026-06-05 (from a single-file `csr.html` dump titled "FragilitySynth vInf2: Ultimate Visualizer")
- **Type:** single-file offline browser tool + Node-testable engine
- **Dashboard:** GitHub Pages (`index.html`)

## What changed in the revival

- Made **fully offline**: removed the Google Fonts CDN `<link>`; the app now
  loads no external resource (`grep -nE 'https?://'` on the HTML returns
  nothing; system fonts fall back).
- Extracted the two deterministic statistical routines (`computeStructure`,
  `runKalman`) **verbatim** into a pure `engine.js` (single source of truth);
  wired `<script src="engine.js">` before the inline script and deleted the
  inline duplicates. The stochastic `runBayesian` stays inline by design.
- Added `tests.js` (22 hand-derived assertions, all passing).
- Added Pages scaffold (`.nojekyll`, README, `.gitignore`); renamed
  `csr.html` → `index.html`; dropped the "Ultimate" marketing label.
- No methodology changed: both extracted routines were verified well-behaved
  (no NaN at k=1; the λ2=0 divide-by-zero guard holds) and left unchanged.

## Body (E156 draft — CURRENT BODY)

How connected, stable, and decision-robust is the evidence base for the
Coronary Sinus Reducer in refractory angina, beyond a single pooled effect?
This dashboard loads a set of Reducer trials and registries, each with an
effect estimate, standard error, year, correlation proxy, and authors.
It computes a Random-Matrix-Theory spectral gap and effective-study count, an
author-centrality term, a Kalman-denoised effect trajectory with a Dynamic
Instability Index, and a two-stage Bayesian catastrophic-cost decision policy.
The visualizer shows that connectivity and author clustering shrink the
effective evidence below the nominal study count, while the cost-shifted
decision point can pull the optimal policy below the minimum clinically
important difference. A revival audit confirmed the deterministic core is
correct at the k=1 and zero-correlation edges and locked it behind a
twenty-two-assertion test suite. The honest read is that apparent benefit is
fragile to evidence structure and asymmetric cost. The tool is a transparent
exploration aid, not a decision rule.

SUBMITTED: [ ]
