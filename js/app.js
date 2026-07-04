/* =============================================================================
 * Policy (IUL) Illustrator — logic
 * -----------------------------------------------------------------------------
 * Ported FAITHFULLY from the Entrepreneur Paradise game's de-gated `rmPolicy()`
 * calculator (beta/js/game.js, lines ~899-936). Do not change the math without
 * a compliance check — see CLAUDE.md.
 *
 * Everything runs client-side. Nothing is transmitted anywhere. State persists
 * only to this browser's localStorage (key: policy_data) so a reload doesn't
 * lose the sliders.
 * ============================================================================= */
const App = (() => {
  'use strict';

  // Illustrative index crediting rate used throughout this tool. This is the
  // SAME assumption the game used (6%/yr). It is a simplified, editable-only-
  // by-a-human constant — NOT a real product's declared or current rate.
  // >>> CONFIRM against TLA's actual current product assumptions before this
  // >>> tool is shown to a real prospect. See CLAUDE.md compliance note.
  const CRD_ILLUSTRATIVE_RATE = 0.06;

  const STORAGE_KEY = 'policy_data';
  const CALENDLY_URL = 'https://calendly.com/brucelife';

  const DEFAULTS = {
    cv: 50000,      // policy cash value
    surr: 2000,      // surrender charge (early-years fee)
    loan: 0,         // outstanding policy loan
    type: 'wash',    // 'wash' | 'index'
    loc: 0,          // fund-from-LOC amount
    locRate: 8.5,    // LOC APR %
    fund: 500,       // monthly funding amount
    years: 20        // years to project (5-40)
  };

  let st = loadState();

  /* ---------------------------- persistence ------------------------------ */
  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) return Object.assign({}, DEFAULTS, JSON.parse(raw));
    } catch (e) { /* ignore corrupt storage */ }
    return Object.assign({}, DEFAULTS);
  }
  function saveState() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(st)); } catch (e) { /* ignore quota errors */ }
  }

  /* ------------------------------ helpers --------------------------------- */
  const $ = (id) => document.getElementById(id);
  function fm(v) { return '$' + Math.round(Number(v) || 0).toLocaleString('en-US'); }

  /* Clamp state exactly the way rmPolicy() does on every recompute. */
  function clamp() {
    st.cv = Math.max(0, Math.round(st.cv || 0));
    st.surr = Math.max(0, Math.min(Math.round(st.surr || 0), st.cv));
    st.loan = Math.max(0, Math.min(Math.round(st.loan || 0), st.cv));
    if (st.type !== 'index') st.type = 'wash';
    st.loc = Math.max(0, Math.round(st.loc || 0));
    st.locRate = Math.max(0, +st.locRate || 0);
    st.fund = Math.max(0, Math.round(st.fund || 0));
    st.years = Math.max(5, Math.min(40, Math.round(st.years || 20)));
  }

  /* -------------------------------- math ----------------------------------
   * Ported 1:1 from rmPolicy() in game.js. Variable names kept close to the
   * source so this can be diffed against it later.
   * ------------------------------------------------------------------------ */
  function compute() {
    clamp();
    const CRD = CRD_ILLUSTRATIVE_RATE;
    const cv = st.cv, loan = st.loan, surr = st.surr;
    const isIdx = st.type === 'index';
    const effCV = cv + st.loc;

    const headroom = Math.max(0, Math.round(effCV * 0.85) - surr - loan);
    const borrowable = Math.max(0, Math.round(effCV * 0.9) - surr - loan);
    const passiveMo = Math.max(0, Math.min(Math.round(effCV * CRD / 12), headroom));
    const passiveYr = passiveMo * 12;

    // Baseline without the LOC boost, to isolate the LOC's marginal effect.
    const hr0 = Math.max(0, Math.round(cv * 0.85) - surr - loan);
    const p0 = Math.max(0, Math.min(Math.round(cv * CRD / 12), hr0));
    const extra = Math.max(0, passiveMo - p0);
    const locCost = Math.round(st.loc * st.locRate / 100 / 12);
    const netMo = extra - locCost;

    // Fund-it-monthly compounding growth projection (annuity-due style).
    const rr = CRD / 12;
    const nn = st.years * 12;
    const grow = Math.pow(1 + rr, nn);
    const projCV = Math.round(effCV * grow + (st.fund > 0 ? st.fund * ((grow - 1) / rr) : 0));
    const projPass = Math.round(projCV * CRD / 12);

    return { CRD, cv, loan, surr, isIdx, effCV, headroom, borrowable, passiveMo, passiveYr, extra, locCost, netMo, projCV, projPass };
  }

  /* ------------------------------- render ---------------------------------- */
  function syncInputs() {
    $('cv').value = st.cv;
    $('surr').value = st.surr;
    $('loan').value = st.loan;
    $('loan').max = Math.max(1000, st.cv); // outstanding loan can't sensibly exceed cash value
    $('loc').value = st.loc;
    $('locRate').value = st.locRate;
    $('fund').value = st.fund;
    $('years').value = st.years;
    $('type-wash').classList.toggle('active', st.type === 'wash');
    $('type-index').classList.toggle('active', st.type === 'index');
  }

  function render() {
    const r = compute();

    $('v-cv').textContent = fm(st.cv);
    $('v-surr').textContent = fm(st.surr);
    $('v-loan').textContent = fm(st.loan);
    $('v-loc').textContent = fm(st.loc);
    $('v-fund').textContent = fm(st.fund) + '/mo';
    $('v-years').textContent = st.years + ' yrs';

    $('type-explain').className = 'type-explain' + (r.isIdx ? ' warn' : '');
    $('type-explain').innerHTML = r.isIdx
      ? '⚠️ An index loan (~6%, current market) lets the full value keep earning the index — more upside, but a downturn can compound the loan past your value and lapse the policy.'
      : 'A wash loan (~3%) is offset by the value still earning ~3%, so it nets ~0% and can\'t lapse on you — the safe default.';

    // LOC boost result
    const locHost = $('loc-result');
    if (st.loc > 0) {
      const netClass = r.netMo >= 0 ? 'positive' : 'negative';
      locHost.innerHTML =
        '<div class="result-box ' + netClass + '">' +
          '<div class="breakdown-row"><span>Extra passive income</span><span style="color:var(--accent);font-weight:700;">+' + fm(r.extra) + '/mo</span></div>' +
          '<div class="breakdown-row"><span>LOC interest (new debt service)</span><span style="color:var(--red);font-weight:700;">−' + fm(r.locCost) + '/mo</span></div>' +
          '<div class="breakdown-row"><span>Net</span><span style="color:' + (r.netMo >= 0 ? 'var(--accent)' : 'var(--red)') + ';font-weight:800;">' + (r.netMo >= 0 ? '+' : '') + fm(r.netMo) + '/mo</span></div>' +
        '</div>' +
        '<div class="result-note' + (r.netMo >= 0 ? '' : ' warn') + '">' +
          (r.netMo >= 0
            ? '✅ The policy throws off more than the line costs — the leverage works. Watch the added debt service.'
            : '⚠️ The line costs more than the boost earns — borrowing at ' + st.locRate + '% to earn ~6% loses money. Only works with cheaper credit.') +
        '</div>';
    } else {
      locHost.innerHTML = '<div class="result-note">Add a line-of-credit amount above to see the boost math.</div>';
    }

    // Growth projection
    $('growth-result').innerHTML =
      '<div class="result-box gold">' +
        '<div class="breakdown-row"><span>Cash value in ' + st.years + ' yrs</span><span style="color:var(--gold);font-weight:800;">' + fm(r.projCV) + '</span></div>' +
        '<div class="breakdown-row"><span>Passive it would throw off</span><span style="color:var(--accent);font-weight:800;">' + fm(r.projPass) + '/mo</span></div>' +
      '</div>' +
      '<div class="result-note">Tax-free, compounding at ~6%/yr — funding it is what builds the passive engine.</div>';

    // Summary / headline results
    $('summary').innerHTML =
      '<div class="result-box">' +
        '<div class="breakdown-row"><span>Borrowable (≈90% − surrender − loan)</span><span style="color:var(--accent);font-weight:700;">' + fm(r.borrowable) + '</span></div>' +
        '<div class="breakdown-row"><span>Illustrative passive — monthly</span><span style="color:var(--accent);font-weight:700;">' + fm(r.passiveMo) + '/mo</span></div>' +
        '<div class="breakdown-row"><span>Illustrative passive — annual</span><span style="color:var(--accent);font-weight:800;">' + fm(r.passiveYr) + '/yr</span></div>' +
      '</div>';

    saveState();
  }

  /* ------------------------------- events ---------------------------------- */
  function bindRange(id, key, parseFn) {
    $(id).addEventListener('input', function () {
      st[key] = parseFn ? parseFn(this.value) : Math.round(+this.value || 0);
      render();
    });
  }

  function setType(t) {
    st.type = (t === 'index' ? 'index' : 'wash');
    render();
  }

  function reset() {
    st = Object.assign({}, DEFAULTS);
    syncInputs();
    render();
  }

  function bookCall() {
    window.open(CALENDLY_URL, '_blank', 'noopener');
  }

  /* -------------------------------- init ------------------------------------ */
  function init() {
    syncInputs();

    bindRange('cv', 'cv');
    bindRange('surr', 'surr');
    bindRange('loan', 'loan');
    bindRange('loc', 'loc');
    bindRange('fund', 'fund');
    bindRange('years', 'years');
    $('locRate').addEventListener('input', function () {
      st.locRate = Math.max(0, +this.value || 0);
      render();
    });

    $('type-wash').addEventListener('click', function () { setType('wash'); });
    $('type-index').addEventListener('click', function () { setType('index'); });

    $('reset-btn').addEventListener('click', reset);
    $('cta-btn').addEventListener('click', bookCall);

    render();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  return { init, setType, reset, bookCall };
})();
