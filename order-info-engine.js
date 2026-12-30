/* ============================================================================
   Trading Pro — Modular Real-Time Order Information Engine (order-info-engine.js)
   Live tick auto-sync • Exact Exness/TV drawer • Extensible instrument specs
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

  // Extensible per-instrument contract, pip, commission & swap registry
  const INSTRUMENT_SPECS = {
    XAU:    { contractSize: 100,    unit: "Troy oz.", pipSize: 0.01,   spreadDefault: 0.02, commissionPerLot: 11.0, swapPerLot: -18.90 },
    PAXG:   { contractSize: 100,    unit: "Troy oz.", pipSize: 0.01,   spreadDefault: 0.02, commissionPerLot: 11.0, swapPerLot: -18.90 },
    GOLD:   { contractSize: 100,    unit: "Troy oz.", pipSize: 0.01,   spreadDefault: 0.02, commissionPerLot: 11.0, swapPerLot: -18.90 },
    BTC:    { contractSize: 1,      unit: "BTC",      pipSize: 0.01,   spreadDefault: 0.95, commissionPerLot: 4.0,  swapPerLot: -14.50 },
    ETH:    { contractSize: 1,      unit: "ETH",      pipSize: 0.01,   spreadDefault: 0.25, commissionPerLot: 1.5,  swapPerLot: -3.20  },
    SOL:    { contractSize: 10,     unit: "SOL",      pipSize: 0.01,   spreadDefault: 0.05, commissionPerLot: 0.8,  swapPerLot: -1.10  },
    EURUSD: { contractSize: 100000, unit: "EUR",      pipSize: 0.0001, spreadDefault: 0.0001, commissionPerLot: 7.0, swapPerLot: -6.40 },
    GBPUSD: { contractSize: 100000, unit: "GBP",      pipSize: 0.0001, spreadDefault: 0.00012, commissionPerLot: 7.0, swapPerLot: -5.80 },
    USDJPY: { contractSize: 100000, unit: "USD",      pipSize: 0.01,   spreadDefault: 0.012, commissionPerLot: 7.0,  swapPerLot: -4.20 },
    USTEC:  { contractSize: 1,      unit: "Contracts",pipSize: 0.1,    spreadDefault: 0.80, commissionPerLot: 2.0,  swapPerLot: -5.10 },
    US100:  { contractSize: 1,      unit: "Contracts",pipSize: 0.1,    spreadDefault: 0.80, commissionPerLot: 2.0,  swapPerLot: -5.10 },
    US30:   { contractSize: 1,      unit: "Contracts",pipSize: 0.1,    spreadDefault: 1.20, commissionPerLot: 2.5,  swapPerLot: -6.20 },
    US500:  { contractSize: 1,      unit: "Contracts",pipSize: 0.1,    spreadDefault: 0.30, commissionPerLot: 1.5,  swapPerLot: -2.40 }
  };

  let bridge = null;
  let footerRowEl = null;
  let footerTextEl = null;
  let infoBtnEl = null;
  let syncTimer = null;
  let domObserver = null;
  let isWritingFooter = false;
  let openTip = null; // null | "leverage" | "swap"
  const listeners = new Set();

  function loadPrefs() {
    try {
      const p = JSON.parse(localStorage.getItem(PREFS_KEY) || "{}");
      return { swapFree: Boolean(p.swapFree) };
    } catch {
      return { swapFree: false };
    }
  }

  let prefs = loadPrefs();
  function savePrefs() {
    try { localStorage.setItem(PREFS_KEY, JSON.stringify(prefs)); } catch {}
  }

  // Exact crisp bottom footer (i) SVG matching reference screenshot
  const FOOTER_INFO_SVG = `<svg class="oi-footer-svg" width="23" height="23" viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <circle cx="12" cy="12" r="9.7" stroke="currentColor" stroke-width="1.85"/>
    <circle cx="12" cy="7.55" r="1.35" fill="currentColor"/>
    <path d="M9.9 10.6H13.12V15.95H14.3V17.25H9.7V15.95H10.88V11.85H9.9V10.6Z" fill="currentColor"/>
  </svg>`;

  // Exact crisp yellow (i) SVG inside Order information drawer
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
    const baseUnit = raw.replace(/(USDT|USD|PERP)$/i, "") || "Units";
    const dec = appCfg && Number.isFinite(appCfg.decimals) ? appCfg.decimals : 2;
    return {
      key: raw || "GENERIC",
      contractSize: (appCfg && Number.isFinite(appCfg.contractSize)) ? appCfg.contractSize : 1,
      unit: baseUnit,
      pipSize: dec >= 4 ? 0.0001 : 0.01,
      spreadDefault: (appCfg && Number.isFinite(appCfg.spread)) ? appCfg.spread : 0.1,
      commissionPerLot: 3.5,
      swapPerLot: -2.0
    };
  }

  function readLivePrices(appCfg, spec) {
    const sellEl = document.getElementById("btn-sell");
    const buyEl = document.getElementById("btn-buy");
    const domSell = sellEl ? parseNum(sellEl.textContent) : null;
    const domBuy = buyEl ? parseNum(buyEl.textContent) : null;

    let bid = bridge && typeof bridge.getLastPrice === "function" ? Number(bridge.getLastPrice()) : 0;
    if (!Number.isFinite(bid) || bid <= 0) bid = domSell || 0;

    let spread = (appCfg && Number.isFinite(appCfg.spread) && appCfg.spread > 0) ? appCfg.spread : spec.spreadDefault;
    if (domSell && domBuy && domBuy > domSell) {
      spread = Number((domBuy - domSell).toFixed(6));
      if (bid <= 0) bid = domSell;
    }
    const ask = bid > 0 ? bid + spread : 0;
    return { bid, ask, spread };
  }

  function readLots(st) {
    if (st && Number.isFinite(st.lots) && st.lots > 0) return st.lots;
    const lotInp = document.getElementById("lots-input") || document.getElementById("lot-value") || document.querySelector(".lots-value, .lot-val");
    const parsed = lotInp ? parseNum(lotInp.value ?? lotInp.textContent) : null;
    return parsed && parsed > 0 ? parsed : 0.01;
  }

  function getSnapshot() {
    const st = bridge && typeof bridge.getState === "function" ? bridge.getState() : null;
    const appCfg = bridge && typeof bridge.getCfg === "function" ? bridge.getCfg() : null;
    const activeAcc = window.AccountEngine && typeof window.AccountEngine.getActive === "function"
      ? window.AccountEngine.getActive()
      : null;

    const symbol = (st && st.symbol) || (appCfg && appCfg.symbol) || "BTC";
    const spec = resolveSpec(symbol, appCfg);
    const lots = readLots(st);
    const { bid, ask, spread } = readLivePrices(appCfg, spec);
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

    // Exact spread cost + commission breakdown
    const isJpy = spec.key === "USDJPY";
    const quoteToUsd = isJpy && midPrice > 0 ? (1 / midPrice) : 1;
    const spreadCostUsd = spread * volumeUnits * quoteToUsd;
    const commissionUsd = lots * spec.commissionPerLot;
    const totalFeesUsd = spreadCostUsd + commissionUsd;

    const marginUsd = leverage > 0 ? volumeUsd / leverage : volumeUsd;
    const pipValueUsd = volumeUnits * spec.pipSize * quoteToUsd;
    const swapUsd = prefs.swapFree ? 0 : (lots * spec.swapPerLot);

    const spreadDecimals = spread < 0.01 ? 4 : 2;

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
      swapFree: prefs.swapFree
    };
  }

  function autoFitFooterText() {
    if (!footerTextEl) return;
    let sz = 12.2;
    footerTextEl.style.fontSize = sz + "px";
    while (sz > 9.4 && footerTextEl.scrollWidth > footerTextEl.clientWidth + 1) {
      sz = Number((sz - 0.25).toFixed(2));
      footerTextEl.style.fontSize = sz + "px";
    }
  }

  function updateFooterLive(snap) {
    if (!footerTextEl) return;
    const line = `Spread: ${fmtPlain(snap.spread, snap.spreadDecimals)} | Fees: ~ ${fmtPlain(snap.totalFeesAcc, 2)} ${snap.currency} | Margin: ${fmtPlain(snap.marginAcc, 2)} ${snap.currency} (1:${snap.leverage})`;
    if (footerTextEl.textContent !== line) {
      isWritingFooter = true;
      try {
        footerTextEl.textContent = line;
      } finally {
        isWritingFooter = false;
      }
      autoFitFooterText();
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

    setTxt("oi-val-fees", `~ ${fmtPlain(snap.totalFeesAcc, 2)} ${snap.currency}`);
    setTxt("oi-val-fees-sub", `${fmtPlain(snap.spreadCostAcc, 2)} ${snap.currency} spread + ${fmtPlain(snap.commissionAcc, 2)} ${snap.currency} commission`);
    setTxt("oi-val-lev", `1:${snap.leverage}`);
    setTxt("oi-val-swap", swapFormatted);
    setTxt("oi-val-pip", `${fmtPlain(snap.pipValueAcc, 2)} ${snap.currency}`);
    setTxt("oi-val-units", `${fmtComma(snap.volumeUnits, 2)} ${snap.unitLabel}`);
    setTxt("oi-val-vol-usd", `${fmtComma(snap.volumeUsd, 2)} USD`);
    setTxt("oi-tip-margin", `${fmtPlain(snap.marginAcc, 2)} ${snap.currency}`);
  }

  function syncNow() {
    const snap = getSnapshot();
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

    bridge.openSheet(`
      <div id="oi-sheet-root" class="oi-sheet">
        <h2 class="oi-title">Order information</h2>

        <div class="oi-row oi-row-fees">
          <div class="oi-row-top">
            <span class="oi-label">Fees:</span>
            <span id="oi-val-fees" class="oi-value">~ ${fmtPlain(snap.totalFeesAcc, 2)} ${snap.currency}</span>
          </div>
          <div id="oi-val-fees-sub" class="oi-subline">${fmtPlain(snap.spreadCostAcc, 2)} ${snap.currency} spread + ${fmtPlain(snap.commissionAcc, 2)} ${snap.currency} commission</div>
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
            Required margin at <strong>1:${snap.leverage}</strong> leverage is <strong id="oi-tip-margin">${fmtPlain(snap.marginAcc, 2)} ${snap.currency}</strong> (calculated dynamically from live volume).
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
            Overnight rollover fee charged at 21:00 UTC on open positions. Enable Swap-Free to set daily swap to 0.00.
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
      </div>
    `, (sh) => {
      const levBtn = sh.querySelector("#oi-tip-lev-btn");
      const swapBtn = sh.querySelector("#oi-tip-swap-btn");
      const levCard = sh.querySelector("#oi-tip-lev");
      const swapCard = sh.querySelector("#oi-tip-swap");

      levBtn.onclick = () => {
        openTip = openTip === "leverage" ? null : "leverage";
        levCard.classList.toggle("open", openTip === "leverage");
        swapCard.classList.remove("open");
      };

      swapBtn.onclick = () => {
        openTip = openTip === "swap" ? null : "swap";
        swapCard.classList.toggle("open", openTip === "swap");
        levCard.classList.remove("open");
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
    // Walk all elements containing both Spread: and Margin: and pick the deepest one with a button
    const all = [...document.querySelectorAll("div, footer, section")];
    const matching = all.filter((el) => /Spread:/i.test(el.textContent) && /Margin:/i.test(el.textContent) && el.querySelector("button"));
    if (!matching.length) return;
    // Deepest matching container is the exact bottom footer bar
    matching.sort((a, b) => a.querySelectorAll("*").length - b.querySelectorAll("*").length);
    const row = matching[0];
    const btn = row.querySelector("button");
    if (!btn) return;

    footerRowEl = row;
    footerRowEl.classList.add("oi-footer-bar");

    // Pick or reuse the exact text node holder inside the footer row (excluding the button)
    let txtHolder = [...row.children].find((ch) => ch !== btn && !ch.contains(btn) && /Spread:/i.test(ch.textContent));
    if (!txtHolder) {
      txtHolder = [...row.querySelectorAll("span, div, p")].find((n) => n !== btn && !n.contains(btn) && /Spread:/i.test(n.textContent));
    }
    if (!txtHolder) {
      txtHolder = document.createElement("span");
      row.insertBefore(txtHolder, btn);
    }
    footerTextEl = txtHolder;
    footerTextEl.classList.add("oi-footer-text");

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
      syncNow();
    });
    domObserver.observe(footerTextEl, { childList: true, characterData: true, subtree: true });
    window.addEventListener("resize", autoFitFooterText);
  }

  function attach(appBridge) {
    bridge = appBridge;
    locateFooterDom();
    syncNow();

    if (window.AccountEngine && typeof window.AccountEngine.subscribe === "function") {
      window.AccountEngine.subscribe(() => syncNow());
    }

    // Real-time 250ms sync for live ticks, Bar Replay, and lot/symbol changes
    if (syncTimer) clearInterval(syncTimer);
    syncTimer = setInterval(syncNow, 250);
  }

  window.OrderInfoEngine = {
    attach,
    open: openOrderInfoSheet,
    getSnapshot,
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
