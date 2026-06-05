# FragilitySynth — Coronary Sinus Reducer Evidence Visualizer

A single-file, **fully offline** dashboard that explores the *structure* of the
evidence base for the Coronary Sinus Reducer (CSR) in refractory angina. It does
not just pool effects — it visualises evidence connectivity (a Random-Matrix-
Theory spectral gap and effective-study count), sociological clustering (author
centrality), temporal stability (a Kalman-denoised effect trajectory with a
Dynamic Instability Index), and a two-stage Bayesian decision-theory "Adaptive
Minimum Risk" policy estimate under a catastrophic-cost penalty.

**Live app:** open `index.html` (or the GitHub Pages link). No build step, no
network, no external CDN — system fonts fall back.

## Layout

```
index.html   single-file UI (loads engine.js, then the inline script)
engine.js    pure deterministic core — runs in Node and the browser
tests.js     Node test harness, 22 assertions
LICENSE      Apache-2.0
```

## Computational core (`engine.js`)

| Function | What it does |
|---|---|
| `computeStructure(studies)` | Random-Matrix-Theory / network proxies from the study set: consensus eigenvalue `λ1 = 1+(N−1)·ρ̄`, noise eigenvalue `λ2 = 1−ρ̄`, spectral gap `λ1/λ2`, effective-N `N/(1+(N−1)·ρ̄)`, and author centrality `maxAuthorCount/N` |
| `runKalman(studies)` | Sequential scalar Kalman filter over the year-ordered effect series (process noise `Q=0.01`, measurement noise `R=se²`), returning the filtered history, final mean, and a Dynamic Instability Index (mean \|filtered − running-mean\|) |

The Bayesian decision-theory routine (`runBayesian`) is intentionally **not**
extracted: it is stochastic (`Math.random` Monte-Carlo) and reads the page's
mutable `state` / `MCID` globals, so it stays inline in `index.html`.

## Fixes applied during revival (2026-06-05)

- **Offline:** removed the Google Fonts CDN `<link>`; the app now loads no
  external resource of any kind (`grep -nE 'https?://'` on the HTML returns
  nothing).
- **Single source of truth:** extracted the two deterministic statistical
  routines (`computeStructure`, `runKalman`) **verbatim** into `engine.js`,
  wired `<script src="engine.js">` before the inline script, and deleted the
  inline duplicates so the math has one definition.
- **Tests:** added `tests.js` (22 hand-derived assertions, all passing).
- **Pages scaffold:** added `.nojekyll`, `.gitignore`, this README, and an
  E156 protocol; renamed `csr.html` → `index.html`.
- Dropped the "Ultimate" marketing label from the README/protocol copy.

No methodology was changed. The extracted math is faithful to the shipped app;
the verification confirmed both routines are well-behaved (no NaN at `k=1`, the
`λ2=0` divide-by-zero guard works) and left them unchanged.

## Tests

```
node tests.js
# 22 passed, 0 failed
```

Checks include a hand-worked `computeStructure` case (ρ̄=0.2 → λ1=1.4, λ2=0.8,
gap=1.75, Neff=3/1.4, Cab=2/3), a hand-worked two-step Kalman trajectory
(finalMu≈1.34925, DSI≈0.174581), the `k=1` no-NaN edge for both routines, and
the `λ2=0` guard.

## Caveats

This is an exploratory **structure** visualizer, not a clinical pooling tool.
The RMT eigenvalues are correlation-*proxies* (`λ1=1+(N−1)·ρ̄`), not a true
diagonalisation of a correlation matrix; the Kalman filter and the catastrophic-
cost decision rule are illustrative. The bundled study set is a synthetic CSR
evidence base for demonstration. Treat all outputs as hypothesis-generating.
Apache-2.0 licensed.
