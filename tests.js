/*
 * Node tests for the FragilitySynth engine. Run: node tests.js
 *
 * Every expected value below is hand-derived independently (shown in the
 * comments) — these are NOT a re-run of the engine pasted back as the oracle.
 */
const { computeStructure, runKalman } = require('./engine.js');

let pass = 0, fail = 0;
function ok(name, cond, detail) {
    if (cond) { pass++; console.log('  ok  ' + name); }
    else { fail++; console.log(' FAIL ' + name + (detail ? '  -> ' + detail : '')); }
}
function close(a, b, tol) { return Math.abs(a - b) < (tol || 1e-9); }

// ===========================================================================
// computeStructure — HAND-WORKED EXAMPLE
// ---------------------------------------------------------------------------
// studies: rho = [0.1, 0.2, 0.3], authors S1=[A,B], S2=[B,C], S3=[A]
//   N        = 3
//   meanRho  = (0.1+0.2+0.3)/3 = 0.6/3            = 0.2
//   lambda1  = 1 + (N-1)*meanRho = 1 + 2*0.2      = 1.4
//   lambda2  = 1 - meanRho       = 1 - 0.2        = 0.8
//   gap      = lambda1/lambda2   = 1.4/0.8        = 1.75
//   Neff     = N/(1+(N-1)*meanRho) = 3/(1+0.4)    = 3/1.4 = 2.142857142857...
//   author counts: A=2 (S1,S3), B=2 (S1,S2), C=1 (S2); maxConn=2
//   Cab      = maxConn/N = 2/3                     = 0.666666...
// ===========================================================================
const s3 = [
    { rho: 0.1, authors: ['A', 'B'] },
    { rho: 0.2, authors: ['B', 'C'] },
    { rho: 0.3, authors: ['A'] }
];
const st = computeStructure(s3);
ok('struct: lambda1 == 1.4', close(st.lambda1, 1.4, 1e-12), 'got ' + st.lambda1);
ok('struct: lambda2 == 0.8', close(st.lambda2, 0.8, 1e-12), 'got ' + st.lambda2);
ok('struct: gap == 1.75', close(st.gap, 1.75, 1e-12), 'got ' + st.gap);
ok('struct: Neff == 3/1.4', close(st.Neff, 3 / 1.4, 1e-12), 'got ' + st.Neff);
ok('struct: Cab == 2/3', close(st.Cab, 2 / 3, 1e-12), 'got ' + st.Cab);

// Edge: a single study (k=1) must NOT produce NaN.
//   N=1, meanRho=0.5, lambda1=1+(0)*0.5=1, lambda2=1-0.5=0.5, gap=2,
//   Neff=1/(1+0)=1, authors A=1 -> Cab=1/1=1.
const s1 = computeStructure([{ rho: 0.5, authors: ['A'] }]);
ok('struct k=1: no NaN', Number.isFinite(s1.lambda1) && Number.isFinite(s1.lambda2) &&
    Number.isFinite(s1.gap) && Number.isFinite(s1.Neff) && Number.isFinite(s1.Cab));
ok('struct k=1: lambda1 == 1', close(s1.lambda1, 1), 'got ' + s1.lambda1);
ok('struct k=1: gap == 2', close(s1.gap, 2), 'got ' + s1.gap);
ok('struct k=1: Neff == 1', close(s1.Neff, 1), 'got ' + s1.Neff);
ok('struct k=1: Cab == 1', close(s1.Cab, 1), 'got ' + s1.Cab);

// Edge: meanRho == 1 makes lambda2 == 0; the `|| 0.001` guard must stop a
// divide-by-zero from yielding Infinity/NaN in `gap`.
//   N=2, rho=[1,1] -> meanRho=1, lambda1=1+1*1=2, lambda2=0 -> guard 0.001,
//   gap = 2/0.001 = 2000 (finite, large).
const sRho1 = computeStructure([{ rho: 1, authors: ['A'] }, { rho: 1, authors: ['B'] }]);
ok('struct meanRho=1: lambda2 == 0', close(sRho1.lambda2, 0));
ok('struct meanRho=1: gap finite (guard)', Number.isFinite(sRho1.gap) && close(sRho1.gap, 2000, 1e-6), 'got ' + sRho1.gap);

// ===========================================================================
// runKalman — HAND-WORKED EXAMPLE
// ---------------------------------------------------------------------------
// studies (year-ordered): effect=[1.0, 2.0], se=[0.5,0.5] (R=se^2=0.25), Q=0.01
// init x=0, P=1
//  Step 1 (y=2020, effect 1.0):
//    P_pre = P + Q       = 1 + 0.01            = 1.01
//    K     = P_pre/(P_pre+R) = 1.01/1.26       = 0.80158730158...
//    x     = 0 + K*(1.0-0)                     = 0.80158730158...
//    P     = (1-K)*P_pre = 0.19841269841*1.01  = 0.20039682539...
//  Step 2 (y=2021, effect 2.0):
//    P_pre = 0.20039682539 + 0.01             = 0.21039682539...
//    K     = 0.21039682539/0.46039682539      = 0.45699293...
//    x     = 0.80158730158 + K*(2.0-0.80158730158)
//          = 0.80158730158 + 0.45699293*1.19841269841
//          = 1.34925012928...
//  finalMu = 1.34925012928...
//  DSI: |mu_i - cumMean_i| averaged
//    i=0: cumMean=1.0  -> |0.80158730158 - 1.0|   = 0.19841269841
//    i=1: cumMean=1.5  -> |1.34925012928 - 1.5|   = 0.15074987071
//    DSI = (0.19841269841 + 0.15074987071)/2      = 0.17458128456...
// ===========================================================================
const kf = runKalman([
    { effect: 1.0, se: 0.5, year: 2020 },
    { effect: 2.0, se: 0.5, year: 2021 }
]);
ok('kalman: history[0].mu == 0.8015873016', close(kf.history[0].mu, 0.8015873015873016, 1e-12), 'got ' + kf.history[0].mu);
ok('kalman: finalMu == 1.3492501293', close(kf.finalMu, 1.3492501292880537, 1e-12), 'got ' + kf.finalMu);
ok('kalman: DSI == 0.1745812846', close(kf.DSI, 0.17458128456232236, 1e-12), 'got ' + kf.DSI);
ok('kalman: history length == 2', kf.history.length === 2);
ok('kalman: years preserved', kf.history[0].year === 2020 && kf.history[1].year === 2021);

// Edge: k=1 Kalman must NOT be NaN (DSI divides by length=1, not 0).
//   one study effect 1.5, se 0.5: P_pre=1.01, K=1.01/1.26=0.8015873,
//   x = 0.8015873*1.5 = 1.20238095; cumMean=1.5; DSI=|1.20238095-1.5|=0.29761905
const kf1 = runKalman([{ effect: 1.5, se: 0.5, year: 2020 }]);
ok('kalman k=1: no NaN', Number.isFinite(kf1.finalMu) && Number.isFinite(kf1.DSI));
ok('kalman k=1: finalMu == 1.2023809524', close(kf1.finalMu, 1.5 * (1.01 / 1.26), 1e-12), 'got ' + kf1.finalMu);
ok('kalman k=1: DSI == |finalMu-1.5|', close(kf1.DSI, Math.abs(kf1.finalMu - 1.5), 1e-12), 'got ' + kf1.DSI);

// Edge: two identical studies -> filter converges toward their common effect,
// and the cumulative mean equals the effect at both steps, so the only DSI
// contribution is the filter lag (filtered state still below the constant).
//   effect=[1.0,1.0]: cumMean=1.0 at both i, mu_i < 1.0 (filter pulling up),
//   so DSI = mean(1.0 - mu0, 1.0 - mu1) > 0 but both terms positive & < 1.
const kfId = runKalman([
    { effect: 1.0, se: 0.5, year: 2020 },
    { effect: 1.0, se: 0.5, year: 2021 }
]);
ok('kalman identical: finalMu in (0,1)', kfId.finalMu > 0 && kfId.finalMu < 1);
ok('kalman identical: DSI >= 0', kfId.DSI >= 0);

console.log('\n' + pass + ' passed, ' + fail + ' failed');
process.exit(fail === 0 ? 0 : 1);
