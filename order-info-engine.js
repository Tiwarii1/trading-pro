/* ============================================================================
   Trading Pro — Modular Order Information Engine (order-info-engine.js)
   Powered by InstrumentRegistry • Exact Exness Footer & Order Information Sheet
   Zero-Jitter Locked Auto-Fit • 0ms Live Quote Sync
   ============================================================================ */
(() => {
  let bridge = null;
  let footerRowEl = null;
  let footerTextEl = null;
  let footerFitEl = null;
  let infoBtnEl = null;
  let drawerOpen = false;
  let lastFooterLine = "";
  let lastAvailW = 0;
  let lastFitKey = "";
  let settleTimer = null;
  let pendingSnap = null;
  const listeners = new Set();

  function fmtNum(n, dec = 2) {
    return Number(n || 0).toFixed(dec);
  }

  function fmtComma(n, dec = 2) {
    return Number(n || 0).toLocaleString("en-US", {
      minimumFractionDigits: dec,
      maximumFractionDigits: dec
    });
  }

  function readLiveLot(st) {
    const inlineInp = document.getElementById("tp-lots-inline");
    if (inlineInp) {
      const raw = inlineInp.value ?? inlineInp.textContent;
      const n = parseFloat(String(raw || "").replace(/,/g, "."));
      if (Number.isFinite(n) && n >= 0.01) return n;
    }
    return st && Number.isFinite(st.lots) && st.lots >= 0.01 ? st.lots : 0.10;
  }

  function getSnapshot(quoteOverride) {
    const st = bridge && typeof bridge.getState === "function" ? bridge.getState() : {};
    const c = bridge && typeof bridge.getCfg === "function" ? bridge.getCfg() : null;
    const sym = st.symbol || "BTCUSDT";
    const lots = readLiveLot(st);
    const leverage = Number(st.leverage) || 2000;
    const currency = st.currency || "USD";

    const liveQ = quoteOverride || (window.__TP_LIVE_QUOTE && !window.__TP_LIVE_QUOTE.mismatch ? window.__TP_LIVE_QUOTE : null);
    const fallbackBid = bridge && typeof bridge.getLastPrice === "function" ? Number(bridge.getLastPrice()) || 0 : 0;
    const bid = liveQ && liveQ.bid > 0 ? Number(liveQ.bid) : fallbackBid;
    const ask = liveQ && liveQ.ask > 0 ? Number(liveQ.ask) : 0;

    let equity = Number(st.balance) || 0;
    if (Array.isArray(st.positions) && st.positions.length) {
      const floating = st.positions.reduce((acc, p) => acc + (Number(p.lastPnL) || 0), 0);
      equity = Math.max(0, equity + floating);
    }

    if (window.InstrumentRegistry && typeof window.InstrumentRegistry.calcOrderMetrics === "function") {
      return window.InstrumentRegistry.calcOrderMetrics({
        symbol: sym,
        lots,
        bid,
        ask,
        leverage,
        equity,
        currency,
        fallbackCfg: c
      });
    }

    // Minimal safety fallback if registry ever loads late
    const spread = bid > 0 && ask > 0 ? Math.max(0, ask - bid) : (c ? c.spread : 0.95);
    const spreadCost = Math.round(spread * lots * 100) / 100;
    const commission = Math.round(4.00 * lots * 100) / 100;
    return {
      spec: { short: sym, decimals: 2, unitLabel: "Units", pipSize: 0.10 },
      symbol: sym,
      currency,
      lots,
      leverage,
      bid,
      ask: ask || bid + spread,
      spread,
      spreadDecimals: 2,
      spreadCost,
      commission,
      totalFees: Math.round((spreadCost + commission) * 100) / 100,
      margin: Math.round(((bid * lots) / leverage) * 100) / 100,
      pipValue: Math.round(0.10 * lots * 100) / 100,
      swapPerDay: Math.round(-11.15 * lots * 100) / 100,
      volumeUnits: lots,
      volumeUsd: Math.round(bid * lots * 100) / 100,
      stopOutBid: Math.max(0, bid - equity / Math.max(0.01, lots))
    };
  }

  function autoFitFooterText(force) {
    if (!footerTextEl || !footerFitEl) return;
    if (footerRowEl && footerRowEl.classList.contains("oi-footer-error")) {
      footerFitEl.style.setProperty("transform", "none", "important");
      lastFitKey = "";
      return;
    }
    const availW = Math.floor(footerTextEl.getBoundingClientRect().width) - 10;
    if (!availW || availW < 40) return;
    const len = (footerFitEl.textContent || "").length;
    const fitKey = availW + ":" + len;
    if (!force && fitKey === lastFitKey) return;
    lastAvailW = availW;
    lastFitKey = fitKey;

    footerFitEl.style.setProperty("transform", "none", "important");
    footerFitEl.style.setProperty("font-size", "11.8px", "important");
    const natW = Math.ceil(footerFitEl.getBoundingClientRect().width) + 4;

    if (natW > availW) {
      const scale = Math.max(0.62, Math.min(1, availW / natW));
      footerFitEl.style.setProperty("transform", `scale(${scale.toFixed(3)})`, "important");
    } else {
      footerFitEl.style.setProperty("transform", "none", "important");
    }
    footerFitEl.dataset.fitted = "1";
  }

  function updateFooterLive(snap) {
    if (!footerRowEl || !footerFitEl) return;
    if (window.__TP_LOT_ERROR) {
      footerRowEl.classList.add("oi-footer-error");
      const errTxt = `Volume must be between ${window.__TP_LOT_ERROR} lots`;
      if (lastFooterLine !== errTxt) {
        lastFooterLine = errTxt;
        footerFitEl.textContent = errTxt;
        autoFitFooterText(true);
      }
      return;
    }

    footerRowEl.classList.remove("oi-footer-error");
    const line = `Spread: ${fmtNum(snap.spread, snap.spreadDecimals)} | Fees: ~ ${fmtNum(snap.totalFees)} ${snap.currency} | Margin: ${fmtNum(snap.margin)} ${snap.currency} (1:${snap.leverage})`;
    if (line !== lastFooterLine) {
      lastFooterLine = line;
      footerFitEl.textContent = line;
      autoFitFooterText(false);
    }
  }

  function updateDrawerLive(snap) {
    if (!drawerOpen) return;
    const sh = document.getElementById("sheet");
    const bd = document.getElementById("sheet-backdrop");
    if (!sh || !bd || !bd.classList.contains("open")) {
      drawerOpen = false;
      return;
    }
    const set = (sel, txt) => {
      const el = sh.querySelector(sel);
      if (el && el.textContent !== txt) el.textContent = txt;
    };
    const dec = snap.spec ? snap.spec.decimals : 2;
    const unitLbl = snap.spec ? snap.spec.unitLabel : "Units";
    set("[data-oi-fees]", `~ ${fmtNum(snap.totalFees)} ${snap.currency}`);
    set("[data-oi-fees-sub]", `${fmtNum(snap.spreadCost)} ${snap.currency} spread + ${fmtNum(snap.commission)} ${snap.currency} commission`);
    set("[data-oi-lev]", `1:${snap.leverage}`);
    set("[data-oi-swap]", `${fmtNum(snap.swapPerDay)} ${snap.currency}`);
    set("[data-oi-pip]", `${fmtNum(snap.pipValue)} ${snap.currency}`);
    set("[data-oi-vol-units]", `${fmtNum(snap.volumeUnits)} ${unitLbl}`);
    set("[data-oi-vol-usd]", `${fmtComma(snap.volumeUsd)} ${snap.currency}`);
    set("[data-oi-stopout]", snap.bid > 0 ? `Bid at ${fmtNum(snap.stopOutBid, dec)}` : "--");
  }

  function openDrawer() {
    if (!bridge || typeof bridge.openSheet !== "function") return;
    const snap = getSnapshot();
    const dec = snap.spec ? snap.spec.decimals : 2;
    const unitLbl = snap.spec ? snap.spec.unitLabel : "Units";

    const yellowInfoIcon = (tipKey) => `
      <button type="button" class="oi-tip-btn" data-oi-tip="${tipKey}" aria-label="Info">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <circle cx="12" cy="12" r="9.5"/>
          <line x1="12" y1="10.8" x2="12" y2="16.2"/>
          <circle cx="12" cy="7.4" r="0.8" fill="currentColor" stroke="none"/>
        </svg>
      </button>`;

    const html = `
      <div class="oi-drawer">
        <div class="oi-drawer-title">Order information</div>
        <div class="oi-row oi-row-fees">
          <div class="oi-row-main">
            <span class="oi-lbl">Fees:</span>
            <span class="oi-val" data-oi-fees>~ ${fmtNum(snap.totalFees)} ${snap.currency}</span>
          </div>
          <div class="oi-sub" data-oi-fees-sub>${fmtNum(snap.spreadCost)} ${snap.currency} spread + ${fmtNum(snap.commission)} ${snap.currency} commission</div>
        </div>
        <div class="oi-row">
          <span class="oi-lbl">Leverage:</span>
          <span class="oi-val-wrap"><span class="oi-val" data-oi-lev>1:${snap.leverage}</span>${yellowInfoIcon("leverage")}</span>
        </div>
        <div class="oi-row">
          <span class="oi-lbl">Swap (per day):</span>
          <span class="oi-val-wrap"><span class="oi-val" data-oi-swap>${fmtNum(snap.swapPerDay)} ${snap.currency}</span>${yellowInfoIcon("swap")}</span>
        </div>
        <div class="oi-row">
          <span class="oi-lbl">Pip value:</span>
          <span class="oi-val" data-oi-pip>${fmtNum(snap.pipValue)} ${snap.currency}</span>
        </div>
        <div class="oi-row">
          <span class="oi-lbl">Volume in units:</span>
          <span class="oi-val" data-oi-vol-units>${fmtNum(snap.volumeUnits)} ${unitLbl}</span>
        </div>
        <div class="oi-row">
          <span class="oi-lbl">Volume in USD:</span>
          <span class="oi-val" data-oi-vol-usd>${fmtComma(snap.volumeUsd)} ${snap.currency}</span>
        </div>
        <div class="oi-row">
          <span class="oi-lbl">Potential Stop Out:</span>
          <span class="oi-val-wrap"><span class="oi-val" data-oi-stopout>${snap.bid > 0 ? `Bid at ${fmtNum(snap.stopOutBid, dec)}` : "--"}</span>${yellowInfoIcon("stopout")}</span>
        </div>
        <div class="oi-tip-box" id="oi-tip-box"></div>
      </div>
    `;

    const TIPS = {
      leverage: "Leverage lets you open larger trade volumes with smaller margin. Higher leverage reduces required margin.",
      swap: "Overnight rollover fee charged daily for positions held past 22:00 UTC (triple swap on Wednesdays for applicable pairs).",
      stopout: "Estimated price level where your account equity reaches 0% margin level and open orders are automatically closed."
    };

    drawerOpen = true;
    bridge.openSheet(html, (sh) => {
      const tipBox = sh.querySelector("#oi-tip-box");
      sh.querySelectorAll("[data-oi-tip]").forEach((btn) => {
        btn.onclick = (e) => {
          e.stopPropagation();
          const k = btn.dataset.oiTip;
          if (!tipBox) return;
          if (tipBox.dataset.open === k) {
            tipBox.dataset.open = "";
            tipBox.classList.remove("show");
          } else {
            tipBox.dataset.open = k;
            tipBox.textContent = TIPS[k] || "";
            tipBox.classList.add("show");
          }
        };
      });
    });
  }

  function closeDrawer() {
    drawerOpen = false;
    if (bridge && typeof bridge.closeSheet === "function") bridge.closeSheet();
  }

  function syncNow(quoteOverride) {
    const snap = getSnapshot(quoteOverride);
    pendingSnap = snap;
    if (!window.__TP_LIVE_QUOTE && !quoteOverride) {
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

  function mountFooter() {
    footerRowEl = document.querySelector(".info-strip") || document.querySelector(".oi-footer-bar");
    if (!footerRowEl) return false;
    footerRowEl.classList.add("oi-footer-bar");

    footerRowEl.innerHTML = `
      <div class="oi-footer-text">
        <span id="info-text" class="oi-footer-fit">Spread: -- | Fees: ~ -- | Margin: --</span>
      </div>
      <button type="button" class="oi-footer-btn" aria-label="Order information">
        <svg class="oi-footer-svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <circle cx="12" cy="12" r="9.5"/>
          <line x1="12" y1="10.8" x2="12" y2="16.2"/>
          <circle cx="12" cy="7.4" r="0.9" fill="currentColor" stroke="none"/>
        </svg>
      </button>
    `;

    footerTextEl = footerRowEl.querySelector(".oi-footer-text");
    footerFitEl = footerRowEl.querySelector(".oi-footer-fit");
    infoBtnEl = footerRowEl.querySelector(".oi-footer-btn");

    infoBtnEl.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      openDrawer();
    });

    window.addEventListener("resize", () => autoFitFooterText(true));
    if (typeof ResizeObserver !== "undefined" && footerTextEl) {
      new ResizeObserver(() => autoFitFooterText(true)).observe(footerTextEl);
    }

    return true;
  }

  function attach(appBridge) {
    bridge = appBridge;
    mountFooter();
    syncNow();
    setInterval(() => syncNow(), 700);
  }

  window.OrderInfoEngine = {
    attach,
    syncFromQuote: (q) => syncNow(q),
    getSnapshot,
    openDrawer,
    closeDrawer,
    subscribe: (fn) => { if (typeof fn === "function") listeners.add(fn); }
  };

  if (window.__TP_APP_BRIDGE) {
    attach(window.__TP_APP_BRIDGE);
  } else {
    document.addEventListener("DOMContentLoaded", () => {
      if (window.__TP_APP_BRIDGE) attach(window.__TP_APP_BRIDGE);
    });
  }
})();
