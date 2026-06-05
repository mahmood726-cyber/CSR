/*
 * FragilitySynth engine — pure computational core for the CSR (Coronary Sinus
 * Reducer) evidence-structure visualizer.
 *
 * These functions are copied VERBATIM from the dashboard's inline <script> so
 * the deterministic statistical core has a single, testable source of truth.
 * Browser: index.html loads this file via <script src="engine.js"> before its
 * inline script, so these are browser globals (their inline copies were
 * deleted). Node: module.exports for tests.
 *
 * Only the DETERMINISTIC, side-effect-free routines live here:
 *   - computeStructure : Random-Matrix-Theory / network proxies (spectral gap,
 *                        effective-N, author centrality).
 *   - runKalman        : sequential Kalman denoising of the effect series plus
 *                        a Dynamic Instability Index (DSI).
 * The Bayesian decision-theory routine (runBayesian) stays inline in the page
 * because it is stochastic (Math.random) and reads the page's mutable `state`
 * / MCID globals; it is not a pure function and is intentionally not exported.
 *
 * No methodology changes were made — the math is faithful to the shipped app.
 */

// === RANDOM MATRIX THEORY (RMT) & NETWORK ===
// Spectral gap, effective-N and author-centrality proxies from a study set.
// meanRho is the mean pairwise-correlation proxy; lambda1 is the consensus
// (bulk) eigenvalue 1+(N-1)*meanRho, lambda2 the noise eigenvalue 1-meanRho.
function computeStructure(studies) {
    const N = studies.length;
    // 1a. Spectral Gap (Simulated via Mean Correlation)
    // Ideally we diagonalize the correlation matrix. Here we simulate the eigenvalue spread based on connectivity.
    const meanRho = studies.reduce((a,b) => a+b.rho, 0) / N;
    const lambda1 = 1 + (N-1)*meanRho; // Consensus Mode
    const lambda2 = 1 - meanRho;       // Noise Mode
    const gap = lambda1 / (lambda2 || 0.001);

    // 1b. Effective N (N_eff)
    const Neff = N / (1 + (N-1)*meanRho); // Inverse participation ratio proxy

    // 1c. Author Centrality (C_AB)
    // Build adjacency
    const authors = {};
    studies.forEach(s => s.authors.forEach(a => authors[a] = (authors[a]||0)+1));
    const maxConn = Math.max(...Object.values(authors));
    const Cab = maxConn / N; // Normalized centrality of dominant clique

    return { lambda1, lambda2, gap, Neff, Cab };
}

// === DYNAMIC KALMAN FILTER ===
// Sequential scalar Kalman filter over the (year-ordered) effect series with a
// fixed process noise Q and per-study measurement noise R = se^2. Returns the
// filtered state history, the final mean, and a Dynamic Instability Index (DSI)
// = mean absolute gap between the filtered state and the running cumulative mean.
function runKalman(studies) {
    let x = 0; // State (Effect)
    let P = 1; // Covariance
    const Q = 0.01; // Process Noise (Drift)

    const history = [];
    studies.forEach(s => {
        // Predict
        let P_pre = P + Q;
        // Update
        const R = s.se**2; // Measurement Noise
        const K = P_pre / (P_pre + R);
        x = x + K * (s.effect - x);
        P = (1 - K) * P_pre;
        history.push({ year: s.year, mu: x, P });
    });

    // DSI: Dynamic Instability Index (Volatility of x relative to cumulative mean)
    let cumSum = 0;
    const volatility = history.map((h, i) => {
        cumSum += studies[i].effect;
        const cumMean = cumSum / (i+1);
        return Math.abs(h.mu - cumMean);
    });
    const DSI = volatility.reduce((a,b)=>a+b,0) / volatility.length;

    return { history, finalMu: x, DSI };
}

if (typeof module !== 'undefined' && module.exports) {
    module.exports = { computeStructure, runKalman };
}
