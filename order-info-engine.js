/* ============================================================================
   Trading Pro — Modular Real-Time Order Information Engine (order-info-engine.js)
   Exness-accurate fees • Zero-overlap auto-fit footer • Inline validation state
   ============================================================================ */
(() => {
  const PREFS_KEY = "tp_order_info_prefs_v2";

  const CURRENCY_META = {
    USD:  { code: "USD",  rate: 1,    decimals: 2 },
    USDT: { code: "USDT", rate: 1,    decimals: 2 },
    EUR:  { code: "EUR",  rate: 0.92, decimals: 2 },
    GBP:  { code: "GBP",  rate: 0.79, decimals: 2 },
    INR:  { code: "INR",  rate: 84.5, decimals: 2 }
  };

  // Exness-accurate per-instrument fee, contract, pip & swap specs
  const INSTRUMENT_SPECS = {
    XAU:    { contractSize: 100,    unit: "Troy oz.", pipSize: 0.01,    spreadDefault: 0.02,    swapPerLot: -18.90, defaultFeeMode: "per_lot", defaultPerLot: 11.00, defaultPct: 0.03 },
    PAXG:   { contractSize: 100,    unit: "Troy oz.", pipSize: 0.01,    spreadDefault: 0.02,    swapPerLot: -18.90, defaultFeeMode: "per_lot", defaultPerLot: 11.00, defaultPct: 0.03 },
    GOLD:   { contractSize: 100,    unit: "Troy oz.", pipSize: 0.01,    spreadDefault: 0.02,    swapPerLot: -18.90, defaultFeeMode: "per_lot", defaultPerLot: 11.00, defaultPct: 0.03 },
    BTC:    { contractSize: 1,      unit: "BTC",      pipSize: 0.01,    spreadDefault: 0.01,    swapPerLot: -14.50, defaultFeeMode: "per_lot", defaultPerLot: 6.40,  defaultPct: 0.013 },
    ETH:    { contractSize: 1,      unit: "ETH",      pipSize: 0.01,    spreadDefault: 0.01,    swapPerLot: -3.20,  defaultFeeMode: "per_lot", defaultPerLot: 1.40,  defaultPct: 0.04 },
    SOL:    { contractSize: 10,     unit: "SOL",      pipSize: 0.01,    spreadDefault: 0.01,    swapPerLot: -1.10,  defaultFeeMode: "per_lot", defaultPerLot: 0.30,  defaultPct: 0.02 },
    EURUSD: { contractSize: 100000, unit: "EUR",      pipSize: 0.0001,  spreadDefault: 0.0001,  swapPerLot: -6.40,  defaultFeeMode: "per_lot", defaultPerLot: 7.00,  defaultPct: 0.007 },
    GBPUSD: { contractSize: 100000, unit: "GBP",      pipSize: 0.0001,  spreadDefault: 0.00012, swapPerLot: -5.80,  defaultFeeMode: "per_lot", defaultPerLot: 7.00,  defaultPct: 0.007 },
    USDJPY: { contractSize: 100000, unit: "USD",      pipSize: 0.01,    spreadDefault: 0.012,   swapPerLot: -4.20,  defaultFeeMode: "per_lot", defaultPerLot: 7.00,  defaultPct: 0.007 },
    USTEC:  { contractSize: 1,      unit: "Contracts",pipSize: 0.1,     spreadDefault: 0.80,    swapPerLot: -5.10,  defaultFeeMode: "spread",  defaultPerLot: 0.00,  defaultPct: 0.00 },
    US100:  { contractSize: 1,      unit: "Contracts",pipSize: 0.1,     spreadDefault: 0.80,    swapPerLot: -5.10,  defaultFeeMode: "spread",  defaultPerLot: 0.00,  defaultPct: 0.00 },
    US30:   { contractSize: 1,      unit: "Contracts",pipSize: 0.1,     spreadDefault: 1.20,    swapPerLot: -6.20,  defaultFeeMode: "spread",  defaultPerLot: 0.00,  defaultPct: 0.00 },
    US500:  { contractSize: 1,      unit: "Contracts",pipSize: 0.1,     spreadDefault: 0.30,    swapPerLot: -2.40,  defaultFeeMode: "spread",  defaultPerLot: 0.00,  defaultPct: 0.00 }
  };

  let bridge = null;
  let footerRowEl = null;
  let footerTextEl = null;
  let footerFitEl = null;
  let infoBtnEl = null;
  let syncTimer = null;
  let domObserver = null;
  let isWritingFooter = false;
  let lastFooterLine = "";
  let settleTimer = null;
  let pendingSnap = null;
  let lastAvailW = 0;
  let lastFitKey = "";
  let openTip = null;
  const listeners = new Set();

  function loadPrefs() {
    try {
      const p = JSON.parse(localStorage.getItem(PREFS_KEY) || "{}");
      return {
        swapFree: Boolean(p.swapFree),
        feeMode: ["auto", "spread", "per_lot", "pct"].includes(p.feeMode) ? p.feeMode : "auto",
        perLotFee: Number.isFinite(Number(p.perLotFee)) ? Math.max(0, Number(p.perLotFee)) : 7.00,
        feePct: Number.isFinite(Number(p.feePct)) ? Math.max(0, Number(p.feePct)) : 0.02
      };
    } catch {
      return { swapFree: false, feeMode: "auto", perLotFee: 7.00, feePct: 0.02 };
    }
  }

  let prefs = loadPrefs();
  function savePrefs() {
    try { localStorage.setItem(PREFS_KEY, JSON.stringify(prefs)); } catch {}
  }

  const FOOTER_INFO_SVG = `<svg class="oi-footer-svg" width="23" height="23" viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <circle cx="12" cy="12" r="9.7" stroke="currentColor" stroke-width="1.85"/>
    <circle cx="12" cy="7.55" r="1.35" fill="currentColor"/>
    <path d="M9.9 10.6H13.12V15.95H14.3V17.25H9.7V15.95H10.88V11.85H9.9V10.6Z" fill="currentColor"/>
  </svg>`;

  const YELLOW_INFO_SVG = `<svg class="oi-yellow-svg" width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <circle cx="12" cy="12" r="9.6" stroke="currentColor" stroke-width="1.85"/>
    <circle cx="12" cy="7.55" r="1.35" fill="currentColor"/>
    <path d="M9.9 10.6H13.12V15.95H14.3V17.25H9.7V15.95H10.88V11.85H9.9V10.6Z" fill="currentColor"/>
  </svg>`;

  function parseNum(txt) {
    const m = /(-?[0-9]+(?:\.[0-9]+)?)/.exec(String(txt || "").replace(/,/g, ""));
    return m ? parseFloat(m[1]) : null;
  }

  function fmtComma(val, decimals = 2) {
    const n = Number(val);
    if (!Number.isFinite(n)) return (0).toFixed(decimals);
    return n.toLocaleString("en-US", {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals
    });
  }

  function fmtPlain(val, decimals = 2) {
    const n = Number(val);
    if (!Number.isFinite(n)) return (0).toFixed(decimals);
    return n.toFixed(decimals);
  }

  function resolveSpec(symbolKey, appCfg) {
    const raw = String(symbolKey || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
    for (const k of Object.keys(INSTRUMENT_SPECS)) {
      if (raw === k || raw.startsWith(k)) return { key: k, ...INSTRUMENT_SPECS[k] };
    }
    const baseUnit = raw.replace(/(USDT|USDC|USD|PERP)$/i, "") || "Units";
    const dec = appCfg && Number.isFinite(appCfg.decimals) ? appCfg.decimals : 2;
    return {
      key: raw || "GENERIC",
      contractSize: (appCfg && Number.isFinite(appCfg.contractSize)) ? appCfg.contractSize : 1,
      unit: baseUnit,
      pipSize: dec >= 4 ? 0.0001 : 0.01,
      spreadDefault: (appCfg && Number.isFinite(appCfg.spread)) ? appCfg.spread : 0.05,
      swapPerLot: -2.0,
      defaultFeeMode: "per_lot",
      defaultPerLot: 3.50,
      defaultPct: 0.02
    };
  }

  function readLivePrices(appCfg, spec, quoteOverride) {
    const q = quoteOverride || window.__TP_LIVE_QUOTE;
    if (q && Number.isFinite(q.bid) && q.bid > 0 && Number.isFinite(q.ask) && q.ask >= q.bid && !q.mismatch) {
      return {
        bid: q.bid,
        ask: q.ask,
        spread: Math.max(0, q.ask - q.bid),
        feedSource: q.source || "Live Exchange",
        liveBook: Boolean(q.liveBook)
      };
    }

    const sellEl = document.getElementById("btn-sell");
    const buyEl = document.getElementById("btn-buy");
    const domSell = sellEl ? parseNum(sellEl.textContent) : null;
    const domBuy = buyEl ? parseNum(buyEl.textContent) : null;

    let bid = bridge && typeof bridge.getLastPrice === "function" ? Number(bridge.getLastPrice()) : 0;
    if (!Number.isFinite(bid) || bid <= 0) bid = domSell || 0;

    let spread = (appCfg && Number.isFinite(appCfg.spread) && appCfg.spread >= 0) ? appCfg.spread : spec.spreadDefault;
    if (domSell && domBuy && domBuy >= domSell) {
      spread = Number((domBuy - domSell).toFixed(6));
      if (bid <= 0) bid = domSell;
    }
    return {
      bid,
      ask: bid > 0 ? bid + spread : 0,
      spread,
      feedSource: (q && q.mismatch) ? "Chart Quote" : (window.__TP_LOCKED_EXCHANGE === "cryptocompare" ? "Backup Feed" : "Chart Quote"),
      liveBook: false
    };
  }

  function readLots(st) {
    if (st && Number.isFinite(st.lots) && st.lots > 0) return st.lots;
    const inlineInp = document.getElementById("tp-lots-inline");
    if (inlineInp) {
      const n = parseFloat(inlineInp.value ?? inlineInp.textContent);
      if (Number.isFinite(n) && n > 0) return n;
    }
    const lotInp = document.getElementById("lots-input") || document.getElementById("lot-value") || document.querySelector(".lots-value, .lot-val");
    const parsed = lotInp ? parseNum(lotInp.value ?? lotInp.textContent) : null;
    return parsed && parsed > 0 ? parsed : 0.01;
  }

  function getSnapshot(quoteOverride) {
    const st = bridge && typeof bridge.getState === "function" ? bridge.getState() : null;
    const appCfg = bridge && typeof bridge.getCfg === "function" ? bridge.getCfg() : null;
    const activeAcc = window.AccountEngine && typeof window.AccountEngine.getActive === "function"
      ? window.AccountEngine.getActive()
      : null;

    const symbol = (st && st.symbol) || (appCfg && appCfg.symbol) || "BTC";
    const spec = resolveSpec(symbol, appCfg);
    const lots = readLots(st);
    const { bid, ask, spread, feedSource, liveBook } = readLivePrices(appCfg, spec, quoteOverride);
    const midPrice = bid > 0 ? (bid + ask) / 2 : 0;

    const leverage = (activeAcc && Number.isFinite(activeAcc.leverage) && activeAcc.leverage > 0)
      ? activeAcc.leverage
      : ((st && Number.isFinite(st.leverage) && st.leverage > 0) ? st.leverage : 2000);

    const curCode = (activeAcc && activeAcc.currency && CURRENCY_META[activeAcc.currency])
      ? activeAcc.currency
      : "USD";
    const cur = CURRENCY_META[curCode];

    const volumeUnits = lots * spec.contractSize;
    const volumeUsd = volumeUnits * midPrice;

    const isJpy = spec.key === "USDJPY";
    const quoteToUsd = isJpy && midPrice > 0 ? (1 / midPrice) : 1;
    const spreadCostUsd = spread * volumeUnits * quoteToUsd;

    // Exness-accurate fee model (per-lot fixed commission, NOT 0.10% spot markup)
    const effMode = prefs.feeMode === "auto" ? spec.defaultFeeMode : prefs.feeMode;
    let commissionUsd = 0;
    let feeLabel = "0% spread-only";
    if (effMode === "per_lot") {
      const perLot = prefs.feeMode === "auto" ? spec.defaultPerLot : prefs.perLotFee;
      commissionUsd = lots * perLot;
      feeLabel = `$${fmtPlain(perLot, 2)}/lot`;
    } else if (effMode === "pct") {
      const pct = prefs.feeMode === "auto" ? spec.defaultPct : prefs.feePct;
      commissionUsd = volumeUsd * (pct / 100);
      feeLabel = `${pct.toFixed(pct < 0.01 ? 3 : 2)}%`;
    }

    const totalFeesUsd = spreadCostUsd + commissionUsd;
    const marginUsd = leverage > 0 ? volumeUsd / leverage : volumeUsd;
    const pipValueUsd = volumeUnits * spec.pipSize * quoteToUsd;
    const swapUsd = prefs.swapFree ? 0 : (lots * spec.swapPerLot);
    const cleanSpread = Math.round(spread * 1e6) / 1e6;
    const spreadDecimals = spec.pipSize < 0.001 ? 4 : 2;

    return {
      symbol,
      spec,
      lots,
      bid,
      ask,
      midPrice,
      spread: cleanSpread,
      spreadDecimals,
      leverage,
      currency: cur.code,
      rate: cur.rate,
      volumeUnits,
      unitLabel: spec.unit,
      volumeUsd,
      spreadCostAcc: spreadCostUsd * cur.rate,
      commissionAcc: commissionUsd * cur.rate,
      totalFeesAcc: totalFeesUsd * cur.rate,
      marginAcc: marginUsd * cur.rate,
      pipValueAcc: pipValueUsd * cur.rate,
      swapAcc: swapUsd * cur.rate,
      swapFree: prefs.swapFree,
      feeMode: prefs.feeMode,
      effMode,
      feeLabel,
      feedSource,
      liveBook
    };
  }

  function ensureFitSpan() {
    if (!footerTextEl) return false;
    if (!footerFitEl || !footerTextEl.contains(footerFitEl)) {
      footerFitEl = document.createElement("span");
      footerFitEl.className = "oi-footer-fit";
      isWritingFooter = true;
      try {
        footerTextEl.textContent = "";
        footerTextEl.appendChild(footerFitEl);
      } finally {
        isWritingFooter = false;
      }
      lastFooterLine = "";
    }
    return true;
  }

  function autoFitFooterText(force) {
    if (!footerTextEl || !footerFitEl) return;
    if (footerRowEl && footerRowEl.classList.contains("oi-footer-error")) {
      footerFitEl.style.setProperty("transform", "none", "important");
      lastFitKey = "";
      return;
    }
    const availW = Math.floor(footerTextEl.getBoundingClientRect().width) - 20;
    if (!availW || availW < 40) return;
    const len = (footerFitEl.textContent || "").length;
    const fitKey = availW + ":" + len;
    if (!force && fitKey === lastFitKey) return;
    lastAvailW = availW;
    lastFitKey = fitKey;

    footerFitEl.style.setProperty("transform", "none", "important");
    footerFitEl.style.setProperty("font-size", "12.4px", "important");
    const natW = Math.ceil(footerFitEl.getBoundingClientRect().width) + 4;

    if (natW > availW) {
      const scale = Math.max(0.60, Math.min(1, availW / natW));
      footerFitEl.style.setProperty("transform", `scale(${scale.toFixed(3)})`, "important");
    } else {
      footerFitEl.style.setProperty("transform", "none", "important");
    }
    footerFitEl.dataset.fitted = "1";
  }

  function updateFooterLive(snap) {
    if (!ensureFitSpan()) return;

    // Exact Exness red inline lot validation alert (e.g. "0.01–200.00")
    const errMsg = window.__TP_LOT_ERROR;
    if (errMsg) {
      if (footerRowEl) footerRowEl.classList.add("oi-footer-error");
      if (lastFooterLine !== errMsg || footerFitEl.textContent !== errMsg) {
        isWritingFooter = true;
        try {
          footerFitEl.textContent = errMsg;
          footerFitEl.style.setProperty("transform", "none", "important");
          lastFooterLine = errMsg;
        } finally {
          isWritingFooter = false;
        }
      }
      return;
    }

    if (footerRowEl && footerRowEl.classList.contains("oi-footer-error")) {
      footerRowEl.classList.remove("oi-footer-error");
      lastFooterLine = "";
      lastAvailW = 0;
    }

    const line = `Spread: ${fmtPlain(snap.spread, snap.spreadDecimals)} | Fees: ~ ${fmtPlain(snap.totalFeesAcc, 2)} ${snap.currency} | Margin: ${fmtPlain(snap.marginAcc, 2)} ${snap.currency} (1:${snap.leverage})`;
    if (line !== lastFooterLine || footerFitEl.textContent !== line) {
      isWritingFooter = true;
      try {
        footerFitEl.textContent = line;
        lastFooterLine = line;
      } finally {
        isWritingFooter = false;
      }
      autoFitFooterText(false);
    } else {
      autoFitFooterText(false);
    }
  }

  function updateDrawerLive(snap) {
    const root = document.getElementById("oi-sheet-root");
    if (!root) return;
    const setTxt = (id, v) => {
      const el = document.getElementById(id);
      if (el && el.textContent !== v) el.textContent = v;
    };
    const swapSign = snap.swapAcc > 0.004 ? "+" : snap.swapAcc < -0.004 ? "-" : "";
    const swapFormatted = snap.swapFree
      ? `0.00 ${snap.currency}`
      : `${swapSign}${fmtPlain(Math.abs(snap.swapAcc), 2)} ${snap.currency}`;

    const commNote = snap.effMode === "spread" ? "0.00" : `${fmtPlain(snap.commissionAcc, 2)}`;
    setTxt("oi-val-fees", `~ ${fmtPlain(snap.totalFeesAcc, 2)} ${snap.currency}`);
    setTxt("oi-val-fees-sub", `${fmtPlain(snap.spreadCostAcc, 2)} ${snap.currency} spread + ${commNote} ${snap.currency} commission`);
    setTxt("oi-val-lev", `1:${snap.leverage}`);
    setTxt("oi-val-swap", swapFormatted);
    setTxt("oi-val-pip", `${fmtPlain(snap.pipValueAcc, 2)} ${snap.currency}`);
    setTxt("oi-val-units", `${fmtComma(snap.volumeUnits, 2)} ${snap.unitLabel}`);
    setTxt("oi-val-vol-usd", `${fmtComma(snap.volumeUsd, 2)} USD`);
    setTxt("oi-tip-margin", `${fmtPlain(snap.marginAcc, 2)} ${snap.currency}`);
    setTxt("oi-feed-status", snap.feedSource + (snap.liveBook ? " • Real-time Book" : ""));
    const dot = document.getElementById("oi-feed-dot");
    if (dot) dot.className = "oi-feed-dot " + (snap.liveBook ? "live" : "est");
  }

  function syncNow(quoteOverride) {
    const snap = getSnapshot(quoteOverride);
    pendingSnap = snap;
    if (!window.__TP_LIVE_QUOTE && !quoteOverride) {
      // Brief 300ms settle on initial load so app.js stale spread doesn't flash first
      if (!settleTimer) {
        settleTimer = setTimeout(() => {
          settleTimer = null;
          const s = pendingSnap || getSnapshot();
          updateFooterLive(s);
          updateDrawerLive(s);
          listeners.forEach((fn) => { try { fn(s); } catch {} });
        }, 300);
      }
      return;
    }
    if (settleTimer) { clearTimeout(settleTimer); settleTimer = null; }
    updateFooterLive(snap);
    updateDrawerLive(snap);
    listeners.forEach((fn) => { try { fn(snap); } catch {} });
  }

  function openOrderInfoSheet() {
    if (!bridge || typeof bridge.openSheet !== "function") return;
    const snap = getSnapshot();
    const swapSign = snap.swapAcc > 0.004 ? "+" : snap.swapAcc < -0.004 ? "-" : "";
    const swapFormatted = snap.swapFree
      ? `0.00 ${snap.currency}`
      : `${swapSign}${fmtPlain(Math.abs(snap.swapAcc), 2)} ${snap.currency}`;
    const commNote = snap.effMode === "spread" ? "0.00" : `${fmtPlain(snap.commissionAcc, 2)}`;

    bridge.openSheet(`
      <div id="oi-sheet-root" class="oi-sheet">
        <h2 class="oi-title">Order information</h2>

        <div id="oi-row-fees-tap" class="oi-row oi-row-fees oi-tappable">
          <div class="oi-row-top">
            <span class="oi-label">Fees:</span>
            <span class="oi-val-group">
              <span id="oi-val-fees" class="oi-value">~ ${fmtPlain(snap.totalFeesAcc, 2)} ${snap.currency}</span>
            </span>
          </div>
          <div id="oi-val-fees-sub" class="oi-subline">${fmtPlain(snap.spreadCostAcc, 2)} ${snap.currency} spread + ${commNote} ${snap.currency} commission</div>
        </div>
        <div id="oi-tip-fees" class="oi-tip-card ${openTip === "fees" ? "open" : ""}">
          <div class="oi-tip-text">
            Exness Auto mode har symbol ke hisaab se realistic per-lot fee apply karta hai (BTC $6.40/lot, XAU $11/lot, FX $7/lot). Aap apna account tier select kar sakte hain:
          </div>
          <div class="oi-preset-grid">
            <button class="oi-preset ${prefs.feeMode === "auto" ? "on" : ""}" data-fee-preset="auto">Exness Auto</button>
            <button class="oi-preset ${prefs.feeMode === "spread" ? "on" : ""}" data-fee-preset="spread">0% Spread</button>
            <button class="oi-preset ${prefs.feeMode === "per_lot" && prefs.perLotFee === 7 ? "on" : ""}" data-fee-preset="lot:7">Raw $7</button>
            <button class="oi-preset ${prefs.feeMode === "per_lot" && prefs.perLotFee === 11 ? "on" : ""}" data-fee-preset="lot:11">Zero $11</button>
          </div>
          <div class="oi-custom-fee-row">
            <input id="oi-fee-custom" type="number" step="0.1" min="0" value="${prefs.feeMode === "pct" ? prefs.feePct : prefs.perLotFee}" placeholder="Rate" />
            <button id="oi-save-lot" class="oi-tip-action" type="button">Set $/lot</button>
            <button id="oi-save-pct" class="oi-tip-action" type="button">Set %</button>
          </div>
        </div>

        <div class="oi-row">
          <span class="oi-label">Leverage:</span>
          <span class="oi-val-group">
            <span id="oi-val-lev" class="oi-value">1:${snap.leverage}</span>
            <button id="oi-tip-lev-btn" class="oi-yellow-btn" type="button" aria-label="Leverage info">${YELLOW_INFO_SVG}</button>
          </span>
        </div>
        <div id="oi-tip-lev" class="oi-tip-card ${openTip === "leverage" ? "open" : ""}">
          <div class="oi-tip-text">
            Required margin at <strong>1:${snap.leverage}</strong> leverage is <strong id="oi-tip-margin">${fmtPlain(snap.marginAcc, 2)} ${snap.currency}</strong> (calculated live from volume).
          </div>
          <button id="oi-open-acc-lev" class="oi-tip-action" type="button">Change Leverage</button>
        </div>

        <div class="oi-row">
          <span class="oi-label">Swap (per day):</span>
          <span class="oi-val-group">
            <span id="oi-val-swap" class="oi-value">${swapFormatted}</span>
            <button id="oi-tip-swap-btn" class="oi-yellow-btn" type="button" aria-label="Swap info">${YELLOW_INFO_SVG}</button>
          </span>
        </div>
        <div id="oi-tip-swap" class="oi-tip-card ${openTip === "swap" ? "open" : ""}">
          <div class="oi-tip-text">
            Estimated overnight rollover charge at 21:00 UTC. Swap-Free enable karne par daily swap 0.00 ho jata hai.
          </div>
          <div class="oi-tip-toggle-row">
            <span>Swap-Free Account</span>
            <button id="oi-sw-swapfree" class="switch ${snap.swapFree ? "on" : ""}" type="button"></button>
          </div>
        </div>

        <div class="oi-row">
          <span class="oi-label">Pip value:</span>
          <span id="oi-val-pip" class="oi-value">${fmtPlain(snap.pipValueAcc, 2)} ${snap.currency}</span>
        </div>

        <div class="oi-row">
          <span class="oi-label">Volume in units:</span>
          <span id="oi-val-units" class="oi-value">${fmtComma(snap.volumeUnits, 2)} ${snap.unitLabel}</span>
        </div>

        <div class="oi-row oi-row-last">
          <span class="oi-label">Volume in USD:</span>
          <span id="oi-val-vol-usd" class="oi-value">${fmtComma(snap.volumeUsd, 2)} USD</span>
        </div>

        <div class="oi-feed-line">
          <span id="oi-feed-dot" class="oi-feed-dot ${snap.liveBook ? "live" : "est"}"></span>
          <span id="oi-feed-status">${snap.feedSource}${snap.liveBook ? " • Real-time Book" : ""}</span>
        </div>
      </div>
    `, (sh) => {
      const feesRow = sh.querySelector("#oi-row-fees-tap");
      const feesCard = sh.querySelector("#oi-tip-fees");
      const levCard = sh.querySelector("#oi-tip-lev");
      const swapCard = sh.querySelector("#oi-tip-swap");

      const setOpen = (which) => {
        openTip = openTip === which ? null : which;
        feesCard.classList.toggle("open", openTip === "fees");
        levCard.classList.toggle("open", openTip === "leverage");
        swapCard.classList.toggle("open", openTip === "swap");
      };

      feesRow.onclick = () => setOpen("fees");
      sh.querySelector("#oi-tip-lev-btn").onclick = () => setOpen("leverage");
      sh.querySelector("#oi-tip-swap-btn").onclick = () => setOpen("swap");

      sh.querySelectorAll("[data-fee-preset]").forEach((btn) => {
        btn.onclick = () => {
          const val = btn.dataset.feePreset;
          if (val === "auto" || val === "spread") {
            prefs.feeMode = val;
          } else if (val.startsWith("lot:")) {
            prefs.feeMode = "per_lot";
            prefs.perLotFee = parseFloat(val.split(":")[1]) || 7;
          }
          savePrefs();
          syncNow();
          openOrderInfoSheet();
        };
      });

      const custInp = sh.querySelector("#oi-fee-custom");
      sh.querySelector("#oi-save-lot").onclick = () => {
        const v = parseFloat(custInp.value);
        if (!Number.isFinite(v) || v < 0) return;
        prefs.feeMode = "per_lot";
        prefs.perLotFee = v;
        savePrefs();
        syncNow();
        if (bridge) bridge.showToast(`Fee set: $${v.toFixed(2)}/lot`);
        openOrderInfoSheet();
      };
      sh.querySelector("#oi-save-pct").onclick = () => {
        const v = parseFloat(custInp.value);
        if (!Number.isFinite(v) || v < 0) return;
        prefs.feeMode = "pct";
        prefs.feePct = v;
        savePrefs();
        syncNow();
        if (bridge) bridge.showToast(`Fee set: ${v}%`);
        openOrderInfoSheet();
      };

      const chgLev = sh.querySelector("#oi-open-acc-lev");
      if (chgLev) {
        chgLev.onclick = () => {
          openTip = null;
          if (window.AccountEngine && typeof window.AccountEngine.openManager === "function") {
            window.AccountEngine.openManager();
          }
        };
      }

      const swSwap = sh.querySelector("#oi-sw-swapfree");
      if (swSwap) {
        swSwap.onclick = () => {
          prefs.swapFree = !prefs.swapFree;
          savePrefs();
          swSwap.classList.toggle("on", prefs.swapFree);
          syncNow();
          if (bridge) bridge.showToast(prefs.swapFree ? "Swap-Free ON" : "Swap-Free OFF");
        };
      }
    });
  }

  function locateFooterDom() {
    const all = [...document.querySelectorAll("div, footer, section")];
    const matching = all.filter((el) => /Spread:/i.test(el.textContent) && /Margin:/i.test(el.textContent) && el.querySelector("button"));
    if (!matching.length) return;
    matching.sort((a, b) => a.querySelectorAll("*").length - b.querySelectorAll("*").length);
    const row = matching[0];
    const btn = row.querySelector("button");
    if (!btn) return;

    if (btn.parentElement !== row) row.appendChild(btn);

    footerRowEl = row;
    footerRowEl.classList.add("oi-footer-bar");

    let txtHolder = [...row.children].find((ch) => ch !== btn && /Spread:/i.test(ch.textContent));
    if (!txtHolder) {
      txtHolder = document.createElement("div");
      row.insertBefore(txtHolder, btn);
    }
    [...row.childNodes].forEach((n) => {
      if (n.nodeType === 3 && n.textContent.trim()) n.remove();
    });

    footerTextEl = txtHolder;
    footerTextEl.classList.add("oi-footer-text");
    ensureFitSpan();

    infoBtnEl = btn;
    infoBtnEl.classList.add("oi-footer-btn");
    infoBtnEl.setAttribute("aria-label", "Order information");
    infoBtnEl.innerHTML = FOOTER_INFO_SVG;

    if (!infoBtnEl.dataset.oiBound) {
      infoBtnEl.dataset.oiBound = "1";
      infoBtnEl.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopImmediatePropagation();
        openTip = null;
        openOrderInfoSheet();
      }, true);
    }

    if (domObserver) domObserver.disconnect();
    domObserver = new MutationObserver(() => {
      if (isWritingFooter) return;
      ensureFitSpan();
      syncNow();
    });
    domObserver.observe(footerTextEl, { childList: true, characterData: true });

    if (typeof ResizeObserver === "function") {
      new ResizeObserver(() => autoFitFooterText(true)).observe(row);
    }
    window.addEventListener("resize", () => autoFitFooterText(true));
    requestAnimationFrame(() => autoFitFooterText(true));
  }

  function attach(appBridge) {
    bridge = appBridge;
    locateFooterDom();
    syncNow();

    if (window.AccountEngine && typeof window.AccountEngine.subscribe === "function") {
      window.AccountEngine.subscribe(() => syncNow());
    }

    if (syncTimer) clearInterval(syncTimer);
    syncTimer = setInterval(() => syncNow(), 700);
  }

  window.OrderInfoEngine = {
    attach,
    open: openOrderInfoSheet,
    getSnapshot,
    syncFromQuote: (q) => syncNow(q),
    setSwapFree: (on) => { prefs.swapFree = Boolean(on); savePrefs(); syncNow(); },
    registerInstrument: (key, spec) => { INSTRUMENT_SPECS[String(key).toUpperCase()] = spec; syncNow(); },
    subscribe: (fn) => { listeners.add(fn); return () => listeners.delete(fn); }
  };

  if (window.__TP_APP_BRIDGE) {
    attach(window.__TP_APP_BRIDGE);
  } else {
    document.addEventListener("DOMContentLoaded", () => {
      if (window.__TP_APP_BRIDGE) attach(window.__TP_APP_BRIDGE);
    });
  }
})();
