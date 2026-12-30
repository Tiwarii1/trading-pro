/* ============================================================================
   Trading Pro — Modular Real-Time Order Information Engine (order-info-engine.js)
   Direct live quote sync • Zero-overlap auto-fit footer • Editable actual fees
   ============================================================================ */
(() => {
  const PREFS_KEY = "tp_order_info_prefs_v1";

  const CURRENCY_META = {
    USD:  { code: "USD",  rate: 1,    decimals: 2 },
    USDT: { code: "USDT", rate: 1,    decimals: 2 },
    EUR:  { code: "EUR",  rate: 0.92, decimals: 2 },
    GBP:  { code: "GBP",  rate: 0.79, decimals: 2 },
    INR:  { code: "INR",  rate: 84.5, decimals: 2 }
  };

  // Instrument contract/pip/swap specs (spread & fees come live from exchange + prefs)
  const INSTRUMENT_SPECS = {
    XAU:    { contractSize: 100,    unit: "Troy oz.", pipSize: 0.01,    spreadDefault: 0.02,    swapPerLot: -18.90, defaultFeeMode: "per_lot", defaultPerLot: 11.0, defaultPct: 0.05 },
    PAXG:   { contractSize: 100,    unit: "Troy oz.", pipSize: 0.01,    spreadDefault: 0.02,    swapPerLot: -18.90, defaultFeeMode: "pct",     defaultPerLot: 11.0, defaultPct: 0.10 },
    GOLD:   { contractSize: 100,    unit: "Troy oz.", pipSize: 0.01,    spreadDefault: 0.02,    swapPerLot: -18.90, defaultFeeMode: "per_lot", defaultPerLot: 11.0, defaultPct: 0.05 },
    BTC:    { contractSize: 1,      unit: "BTC",      pipSize: 0.01,    spreadDefault: 0.01,    swapPerLot: -14.50, defaultFeeMode: "pct",     defaultPerLot: 4.0,  defaultPct: 0.10 },
    ETH:    { contractSize: 1,      unit: "ETH",      pipSize: 0.01,    spreadDefault: 0.01,    swapPerLot: -3.20,  defaultFeeMode: "pct",     defaultPerLot: 1.5,  defaultPct: 0.10 },
    SOL:    { contractSize: 10,     unit: "SOL",      pipSize: 0.01,    spreadDefault: 0.01,    swapPerLot: -1.10,  defaultFeeMode: "pct",     defaultPerLot: 0.8,  defaultPct: 0.10 },
    EURUSD: { contractSize: 100000, unit: "EUR",      pipSize: 0.0001,  spreadDefault: 0.0001,  swapPerLot: -6.40,  defaultFeeMode: "per_lot", defaultPerLot: 7.0,  defaultPct: 0.01 },
    GBPUSD: { contractSize: 100000, unit: "GBP",      pipSize: 0.0001,  spreadDefault: 0.00012, swapPerLot: -5.80,  defaultFeeMode: "per_lot", defaultPerLot: 7.0,  defaultPct: 0.01 },
    USDJPY: { contractSize: 100000, unit: "USD",      pipSize: 0.01,    spreadDefault: 0.012,   swapPerLot: -4.20,  defaultFeeMode: "per_lot", defaultPerLot: 7.0,  defaultPct: 0.01 },
    USTEC:  { contractSize: 1,      unit: "Contracts",pipSize: 0.1,     spreadDefault: 0.80,    swapPerLot: -5.10,  defaultFeeMode: "spread",  defaultPerLot: 0.0,  defaultPct: 0.00 },
    US100:  { contractSize: 1,      unit: "Contracts",pipSize: 0.1,     spreadDefault: 0.80,    swapPerLot: -5.10,  defaultFeeMode: "spread",  defaultPerLot: 0.0,  defaultPct: 0.00 },
    US30:   { contractSize: 1,      unit: "Contracts",pipSize: 0.1,     spreadDefault: 1.20,    swapPerLot: -6.20,  defaultFeeMode: "spread",  defaultPerLot: 0.0,  defaultPct: 0.00 },
    US500:  { contractSize: 1,      unit: "Contracts",pipSize: 0.1,     spreadDefault: 0.30,    swapPerLot: -2.40,  defaultFeeMode: "spread",  defaultPerLot: 0.0,  defaultPct: 0.00 }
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
  let lastAvailW = 0;
  let openTip = null; // null | "fees" | "leverage" | "swap"
  const listeners = new Set();

  function loadPrefs() {
    try {
      const p = JSON.parse(localStorage.getItem(PREFS_KEY) || "{}");
      return {
        swapFree: Boolean(p.swapFree),
        feeMode: ["spread", "pct", "per_lot", "auto"].includes(p.feeMode) ? p.feeMode : "auto",
        feePct: Number.isFinite(Number(p.feePct)) ? Math.max(0, Number(p.feePct)) : 0.10,
        perLotFee: Number.isFinite(Number(p.perLotFee)) ? Math.max(0, Number(p.perLotFee)) : 0
      };
    } catch {
      return { swapFree: false, feeMode: "auto", feePct: 0.10, perLotFee: 0 };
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
      defaultFeeMode: "pct",
      defaultPerLot: 0,
      defaultPct: 0.10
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
      feedSource: (q && q.mismatch) ? "Chart / Exchange Mismatch" : (window.__TP_LOCKED_EXCHANGE === "cryptocompare" ? "Backup Feed (Est.)" : "Chart Quote"),
      liveBook: false
    };
  }

  function readLots(st) {
    if (st && Number.isFinite(st.lots) && st.lots > 0) return st.lots;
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

    // Effective fee mode (auto uses instrument default)
    const effMode = prefs.feeMode === "auto" ? spec.defaultFeeMode : prefs.feeMode;
    let commissionUsd = 0;
    let feeLabel = "0% spread-only";
    if (effMode === "pct") {
      const pct = prefs.feeMode === "auto" ? spec.defaultPct : prefs.feePct;
      commissionUsd = volumeUsd * (pct / 100);
      feeLabel = `${pct.toFixed(pct < 0.01 ? 3 : 2)}%`;
    } else if (effMode === "per_lot") {
      const perLot = prefs.feeMode === "auto" ? spec.defaultPerLot : prefs.perLotFee;
      commissionUsd = lots * perLot;
      feeLabel = `$${fmtPlain(perLot, 2)}/lot`;
    }

    const totalFeesUsd = spreadCostUsd + commissionUsd;
    const marginUsd = leverage > 0 ? volumeUsd / leverage : volumeUsd;
    const pipValueUsd = volumeUnits * spec.pipSize * quoteToUsd;
    const swapUsd = prefs.swapFree ? 0 : (lots * spec.swapPerLot);
    const spreadDecimals = spread > 0 && spread < 0.01 ? 4 : 2;

    return {
      symbol,
      spec,
      lots,
      bid,
      ask,
      midPrice,
      spread,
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
    const availW = Math.floor(footerTextEl.getBoundingClientRect().width) - 4;
    if (!availW || availW < 40) return;
    if (!force && availW === lastAvailW && footerFitEl.dataset.fitted === "1") return;
    lastAvailW = availW;

    footerFitEl.style.setProperty("transform", "none", "important");
    footerFitEl.style.setProperty("font-size", "12.2px", "important");
    const natW = footerFitEl.getBoundingClientRect().width;

    if (natW > availW) {
      const scale = Math.max(0.58, Math.min(1, availW / natW));
      footerFitEl.style.setProperty("transform", `scale(${scale.toFixed(4)})`, "important");
    } else {
      footerFitEl.style.setProperty("transform", "none", "important");
    }
    footerFitEl.dataset.fitted = "1";
  }

  function updateFooterLive(snap) {
    if (!ensureFitSpan()) return;
    const line = `Spread: ${fmtPlain(snap.spread, snap.spreadDecimals)} | Fees: ~ ${fmtPlain(snap.totalFeesAcc, 2)} ${snap.currency} | Margin: ${fmtPlain(snap.marginAcc, 2)} ${snap.currency} (1:${snap.leverage})`;
    if (line !== lastFooterLine || footerFitEl.textContent !== line) {
      isWritingFooter = true;
      try {
        footerFitEl.textContent = line;
        lastFooterLine = line;
      } finally {
        isWritingFooter = false;
      }
      autoFitFooterText(true);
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
    setTxt("oi-val-fees-sub", `${fmtPlain(snap.spreadCostAcc, 2)} ${snap.currency} spread + ${commNote} ${snap.currency} fee (${snap.feeLabel})`);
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
          <div id="oi-val-fees-sub" class="oi-subline">${fmtPlain(snap.spreadCostAcc, 2)} ${snap.currency} spread + ${commNote} ${snap.currency} fee (${snap.feeLabel})</div>
        </div>
        <div id="oi-tip-fees" class="oi-tip-card ${openTip === "fees" ? "open" : ""}">
          <div class="oi-tip-text">
            Spread cost live exchange order book se calculate hota hai. Apna actual exchange/account fee rate choose karein:
          </div>
          <div class="oi-preset-grid">
            <button class="oi-preset ${prefs.feeMode === "spread" ? "on" : ""}" data-fee-preset="spread">0% Spread</button>
            <button class="oi-preset ${prefs.feeMode === "pct" && prefs.feePct === 0.02 ? "on" : ""}" data-fee-preset="pct:0.02">0.02%</button>
            <button class="oi-preset ${prefs.feeMode === "pct" && prefs.feePct === 0.05 ? "on" : ""}" data-fee-preset="pct:0.05">0.05%</button>
            <button class="oi-preset ${prefs.feeMode === "pct" && prefs.feePct === 0.10 ? "on" : ""}" data-fee-preset="pct:0.10">0.10%</button>
          </div>
          <div class="oi-custom-fee-row">
            <input id="oi-fee-custom" type="number" step="0.01" min="0" value="${prefs.feeMode === "per_lot" ? prefs.perLotFee : prefs.feePct}" placeholder="Rate" />
            <button id="oi-save-pct" class="oi-tip-action" type="button">Set %</button>
            <button id="oi-save-lot" class="oi-tip-action" type="button">Set $/lot</button>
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
          if (val === "spread") {
            prefs.feeMode = "spread";
          } else {
            const pct = parseFloat(val.split(":")[1]);
            prefs.feeMode = "pct";
            prefs.feePct = Number.isFinite(pct) ? pct : 0.10;
          }
          savePrefs();
          syncNow();
          openOrderInfoSheet();
        };
      });

      const custInp = sh.querySelector("#oi-fee-custom");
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

    // Guarantee btn is a direct child of row for rock-solid CSS Grid placement
    if (btn.parentElement !== row) row.appendChild(btn);

    footerRowEl = row;
    footerRowEl.classList.add("oi-footer-bar");

    let txtHolder = [...row.children].find((ch) => ch !== btn && /Spread:/i.test(ch.textContent));
    if (!txtHolder) {
      txtHolder = document.createElement("div");
      row.insertBefore(txtHolder, btn);
    }
    // Remove loose stray text nodes inside footer row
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

    // Gentle safety heartbeat (primary real-time updates come via LiveSyncEngine rAF)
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
