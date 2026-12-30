/* ============================================================================
   Trading Pro — Modular Dynamic Account & Auto-Sync Engine (account-engine.js)
   Zero hardcoded platform labels • Multi-account scalable • Real-time sync
   ============================================================================ */
(() => {
  const STORE_KEY = "tp_accounts_engine_v1";
  const CURRENCY_META = {
    USD:  { code: "USD",  rate: 1,     decimals: 2 },
    USDT: { code: "USDT", rate: 1,     decimals: 2 },
    EUR:  { code: "EUR",  rate: 0.92,  decimals: 2 },
    GBP:  { code: "GBP",  rate: 0.79,  decimals: 2 },
    INR:  { code: "INR",  rate: 84.5,  decimals: 2 }
  };

  let bridge = null;
  let pillEl = null;
  let eqEl = null;
  let badgeEl = null;
  let observer = null;
  let isWritingPill = false;
  let syncTimer = null;
  const listeners = new Set();

  const liveMetrics = {
    balanceUsd: 0,
    equityUsd: 0,
    floatingPnLUsd: 0,
    usedMarginUsd: 0,
    freeMarginUsd: 0,
    marginLevel: null
  };

  function uid() {
    return "acc_" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  }

  function findBalKey(st) {
    if (!st || typeof st !== "object") return "balance";
    for (const k of ["balance", "accountBalance", "walletBalance", "cash"]) {
      if (typeof st[k] === "number") return k;
    }
    return "balance";
  }

  function readAppBalance() {
    const st = bridge ? bridge.getState() : null;
    if (!st) return 1000;
    const k = findBalKey(st);
    return Number.isFinite(st[k]) ? st[k] : 1000;
  }

  function readAppLeverage() {
    const st = bridge ? bridge.getState() : null;
    if (st && Number.isFinite(st.leverage) && st.leverage > 0) return st.leverage;
    return 2000;
  }

  function defaultStore() {
    const initBal = readAppBalance();
    const initLev = readAppLeverage();
    return {
      version: 1,
      activeId: "acc_primary",
      displayMetric: "equity", // "equity" | "balance" | "freeMargin"
      showBadge: false,        // default OFF -> exact clean `0.00 USD ⋮` header
      accounts: [
        {
          id: "acc_primary",
          name: "Standard",
          tag: "",
          currency: "USD",
          leverage: initLev,
          balance: initBal,
          positions: null,
          createdAt: Date.now()
        }
      ]
    };
  }

  function loadStore() {
    try {
      const raw = localStorage.getItem(STORE_KEY);
      if (!raw) return defaultStore();
      const parsed = JSON.parse(raw);
      if (!parsed || !Array.isArray(parsed.accounts) || !parsed.accounts.length) {
        return defaultStore();
      }
      if (!parsed.accounts.some((a) => a.id === parsed.activeId)) {
        parsed.activeId = parsed.accounts[0].id;
      }
      return {
        version: 1,
        activeId: parsed.activeId,
        displayMetric: parsed.displayMetric || "equity",
        showBadge: Boolean(parsed.showBadge),
        accounts: parsed.accounts
      };
    } catch {
      return defaultStore();
    }
  }

  let store = loadStore();

  function saveStore() {
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify(store));
    } catch {}
  }

  function getActive() {
    return store.accounts.find((a) => a.id === store.activeId) || store.accounts[0];
  }

  function fmtAmount(usdVal, currencyCode) {
    const meta = CURRENCY_META[currencyCode] || CURRENCY_META.USD;
    const converted = (Number(usdVal) || 0) * meta.rate;
    return `${converted.toFixed(meta.decimals)} ${meta.code}`;
  }

  function fmtSignedUsd(usdVal, currencyCode) {
    const meta = CURRENCY_META[currencyCode] || CURRENCY_META.USD;
    const val = (Number(usdVal) || 0) * meta.rate;
    const sign = val > 0.0001 ? "+" : val < -0.0001 ? "-" : "";
    return `${sign}${Math.abs(val).toFixed(meta.decimals)} ${meta.code}`;
  }

  function emitChange(reason) {
    const payload = {
      reason,
      active: getActive(),
      metrics: { ...liveMetrics },
      displayMetric: store.displayMetric,
      showBadge: store.showBadge
    };
    listeners.forEach((fn) => { try { fn(payload); } catch {} });
    try {
      window.dispatchEvent(new CustomEvent("tp:account-change", { detail: payload }));
    } catch {}
  }

  function parseNumericText(txt) {
    const m = /(-?[0-9]+(?:\.[0-9]+)?)/.exec(String(txt || "").replace(/,/g, ""));
    return m ? parseFloat(m[1]) : null;
  }

  function computeMarginMetrics(balUsd, eqUsd) {
    const st = bridge ? bridge.getState() : null;
    const acc = getActive();
    let usedMargin = 0;
    if (st && Array.isArray(st.positions)) {
      for (const p of st.positions) {
        if (Number.isFinite(p.margin)) {
          usedMargin += p.margin;
        } else if (Number.isFinite(p.lots) && Number.isFinite(p.entry)) {
          const lev = acc.leverage || st.leverage || 2000;
          usedMargin += (p.lots * p.entry) / lev;
        }
      }
    }
    liveMetrics.balanceUsd = balUsd;
    liveMetrics.equityUsd = eqUsd;
    liveMetrics.floatingPnLUsd = eqUsd - balUsd;
    liveMetrics.usedMarginUsd = usedMargin;
    liveMetrics.freeMarginUsd = eqUsd - usedMargin;
    liveMetrics.marginLevel = usedMargin > 0 ? (eqUsd / usedMargin) * 100 : null;
  }

  function renderPill() {
    if (!eqEl) return;
    const acc = getActive();
    let valUsd = liveMetrics.equityUsd;
    if (store.displayMetric === "balance") valUsd = liveMetrics.balanceUsd;
    else if (store.displayMetric === "freeMargin") valUsd = liveMetrics.freeMarginUsd;

    const text = fmtAmount(valUsd, acc.currency);
    isWritingPill = true;
    try {
      if (eqEl.textContent !== text) eqEl.textContent = text;
      if (badgeEl) {
        const show = store.showBadge && Boolean(acc.tag && acc.tag.trim());
        badgeEl.hidden = !show;
        badgeEl.textContent = show ? acc.tag.trim() : "";
      }
      if (pillEl) {
        pillEl.classList.toggle("has-tag", Boolean(store.showBadge && acc.tag && acc.tag.trim()));
      }
    } finally {
      isWritingPill = false;
    }

    // Live-update open Account Sheet summary if visible
    const liveEqNode = document.getElementById("acc-live-eq");
    if (liveEqNode) {
      liveEqNode.textContent = fmtAmount(liveMetrics.equityUsd, acc.currency);
      const liveBal = document.getElementById("acc-live-bal");
      const livePnl = document.getElementById("acc-live-pnl");
      const liveFree = document.getElementById("acc-live-free");
      const liveLvl = document.getElementById("acc-live-lvl");
      if (liveBal) liveBal.textContent = fmtAmount(liveMetrics.balanceUsd, acc.currency);
      if (livePnl) {
        livePnl.textContent = fmtSignedUsd(liveMetrics.floatingPnLUsd, acc.currency);
        livePnl.className = "acc-stat-val " + (liveMetrics.floatingPnLUsd > 0.005 ? "pos" : liveMetrics.floatingPnLUsd < -0.005 ? "neg" : "");
      }
      if (liveFree) liveFree.textContent = fmtAmount(liveMetrics.freeMarginUsd, acc.currency);
      if (liveLvl) liveLvl.textContent = liveMetrics.marginLevel !== null ? `${liveMetrics.marginLevel.toFixed(0)}%` : "—";
    }
  }

  function syncFromApp(rawPillText) {
    const acc = getActive();
    const appBal = readAppBalance();
    let eqUsd = appBal;

    if (typeof rawPillText === "string") {
      const parsed = parseNumericText(rawPillText);
      if (parsed !== null) eqUsd = parsed;
    } else if (bridge && typeof bridge.getFloatingPnL === "function") {
      const pnl = bridge.getFloatingPnL();
      if (Number.isFinite(pnl)) eqUsd = appBal + pnl;
    } else if (liveMetrics.floatingPnLUsd) {
      eqUsd = appBal + liveMetrics.floatingPnLUsd;
    }

    if (Math.abs((acc.balance || 0) - appBal) > 0.0001) {
      acc.balance = Number(appBal.toFixed(2));
      saveStore();
    }

    computeMarginMetrics(appBal, eqUsd);
    renderPill();
    emitChange("tick");
  }

  function applyAccountToApp(acc, resetPositionsIfStored) {
    if (!bridge) return;
    const st = bridge.getState();
    if (!st) return;
    const k = findBalKey(st);
    st[k] = Number((acc.balance || 0).toFixed(2));
    if (typeof st.leverage === "number" && acc.leverage) {
      st.leverage = acc.leverage;
    }
    if (resetPositionsIfStored && Array.isArray(acc.positions) && Array.isArray(st.positions)) {
      st.positions = structuredClone(acc.positions);
    }
    bridge.saveState();
    bridge.refreshUI();
    computeMarginMetrics(st[k], st[k] + (resetPositionsIfStored ? 0 : liveMetrics.floatingPnLUsd));
    renderPill();
    emitChange("account-update");
  }

  function switchAccount(targetId) {
    const cur = getActive();
    const next = store.accounts.find((a) => a.id === targetId);
    if (!next || next.id === cur.id) return;

    const st = bridge ? bridge.getState() : null;
    if (st) {
      const k = findBalKey(st);
      cur.balance = Number((st[k] || 0).toFixed(2));
      if (Array.isArray(st.positions)) cur.positions = structuredClone(st.positions);
    }

    store.activeId = next.id;
    saveStore();
    liveMetrics.floatingPnLUsd = 0;
    applyAccountToApp(next, true);
    if (bridge) bridge.showToast(`Switched to ${next.name}`);
  }

  function mutateBalance(mode, amountInput) {
    const acc = getActive();
    const meta = CURRENCY_META[acc.currency] || CURRENCY_META.USD;
    const amt = Number(amountInput);
    if (!Number.isFinite(amt) || amt < 0) {
      if (bridge) bridge.showToast("Valid amount enter karein");
      return false;
    }
    const amtUsd = amt / meta.rate;
    const curBal = readAppBalance();
    let nextBal = curBal;
    if (mode === "deposit") nextBal = curBal + amtUsd;
    else if (mode === "withdraw") nextBal = Math.max(0, curBal - amtUsd);
    else if (mode === "set") nextBal = amtUsd;

    acc.balance = Number(nextBal.toFixed(2));
    saveStore();
    applyAccountToApp(acc, false);
    if (bridge) {
      const lbl = mode === "deposit" ? "Deposited" : mode === "withdraw" ? "Withdrawn" : "Balance synced";
      bridge.showToast(`${lbl}: ${fmtAmount(acc.balance, acc.currency)}`);
    }
    return true;
  }

  function openAccountSheet(view = "main") {
    if (!bridge || typeof bridge.openSheet !== "function") return;
    const acc = getActive();

    if (view === "create") {
      bridge.openSheet(`
        <div class="sheet-back-head">
          <button id="acc-back-main" class="sheet-back-btn" aria-label="Back">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 18 9 12 15 6"/></svg>
          </button>
          <h3 class="sheet-title">New Account</h3>
        </div>
        <div class="acc-form">
          <div class="acc-field">
            <label>Account Name</label>
            <input id="acc-new-name" type="text" placeholder="e.g. Raw Spread, Pro, Main" value="Pro Account" />
          </div>
          <div class="acc-row-2">
            <div class="acc-field">
              <label>Currency</label>
              <select id="acc-new-cur">
                <option value="USD" selected>USD</option>
                <option value="USDT">USDT</option>
                <option value="EUR">EUR</option>
                <option value="GBP">GBP</option>
                <option value="INR">INR</option>
              </select>
            </div>
            <div class="acc-field">
              <label>Leverage</label>
              <select id="acc-new-lev">
                <option value="100">1:100</option>
                <option value="500">1:500</option>
                <option value="1000">1:1000</option>
                <option value="2000" selected>1:2000</option>
              </select>
            </div>
          </div>
          <div class="acc-row-2">
            <div class="acc-field">
              <label>Starting Balance</label>
              <input id="acc-new-bal" type="number" step="0.01" min="0" value="1000" />
            </div>
            <div class="acc-field">
              <label>Optional Tag</label>
              <input id="acc-new-tag" type="text" placeholder="Empty = Clean" value="" />
            </div>
          </div>
          <button id="acc-create-submit" class="acc-primary-btn">Create & Switch Account</button>
        </div>
      `, (sh) => {
        sh.querySelector("#acc-back-main").onclick = () => openAccountSheet("main");
        sh.querySelector("#acc-create-submit").onclick = () => {
          const name = (sh.querySelector("#acc-new-name").value || "").trim() || "Account";
          const cur = sh.querySelector("#acc-new-cur").value || "USD";
          const lev = parseInt(sh.querySelector("#acc-new-lev").value, 10) || 2000;
          const balRaw = parseFloat(sh.querySelector("#acc-new-bal").value);
          const tag = (sh.querySelector("#acc-new-tag").value || "").trim();
          const meta = CURRENCY_META[cur] || CURRENCY_META.USD;
          const balUsd = Number.isFinite(balRaw) && balRaw >= 0 ? balRaw / meta.rate : 0;

          const newAcc = {
            id: uid(),
            name,
            tag,
            currency: cur,
            leverage: lev,
            balance: Number(balUsd.toFixed(2)),
            positions: [],
            createdAt: Date.now()
          };
          store.accounts.push(newAcc);
          saveStore();
          switchAccount(newAcc.id);
          openAccountSheet("main");
        };
      });
      return;
    }

    const chkSvg = `<svg class="tv-chk-svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><polyline points="4.5 12.6 9.6 17.6 19.6 6.8"/></svg>`;

    bridge.openSheet(`
      <div class="acc-sheet-wrap">
        <div class="acc-head-row">
          <div>
            <div class="acc-head-title">${acc.name}</div>
            <div class="acc-head-sub">Auto-Sync • 1:${acc.leverage} • ${acc.currency}</div>
          </div>
          <button id="acc-btn-add" class="acc-add-chip">+ Account</button>
        </div>

        <div class="acc-summary-card">
          <div class="acc-stat">
            <span class="acc-stat-lbl">Equity</span>
            <span id="acc-live-eq" class="acc-stat-val big">${fmtAmount(liveMetrics.equityUsd, acc.currency)}</span>
          </div>
          <div class="acc-stat">
            <span class="acc-stat-lbl">Balance</span>
            <span id="acc-live-bal" class="acc-stat-val">${fmtAmount(liveMetrics.balanceUsd, acc.currency)}</span>
          </div>
          <div class="acc-stat">
            <span class="acc-stat-lbl">Floating P&amp;L</span>
            <span id="acc-live-pnl" class="acc-stat-val ${liveMetrics.floatingPnLUsd > 0.005 ? "pos" : liveMetrics.floatingPnLUsd < -0.005 ? "neg" : ""}">${fmtSignedUsd(liveMetrics.floatingPnLUsd, acc.currency)}</span>
          </div>
          <div class="acc-stat">
            <span class="acc-stat-lbl">Free Margin</span>
            <span id="acc-live-free" class="acc-stat-val">${fmtAmount(liveMetrics.freeMarginUsd, acc.currency)}</span>
          </div>
          <div class="acc-stat">
            <span class="acc-stat-lbl">Margin Level</span>
            <span id="acc-live-lvl" class="acc-stat-val">${liveMetrics.marginLevel !== null ? liveMetrics.marginLevel.toFixed(0) + "%" : "—"}</span>
          </div>
        </div>

        <div class="acc-funds-box">
          <input id="acc-amt-inp" type="number" step="0.01" min="0" placeholder="Amount (${acc.currency})" value="100" />
          <div class="acc-funds-btns">
            <button data-fund="deposit" class="acc-fbtn dep">Deposit</button>
            <button data-fund="withdraw" class="acc-fbtn wd">Withdraw</button>
            <button data-fund="set" class="acc-fbtn set">Set Exact</button>
          </div>
        </div>

        <div class="acc-sec-lbl">HEADER AUTO-SYNC DISPLAY</div>
        <div class="acc-seg-row">
          <button class="acc-seg ${store.displayMetric === "equity" ? "on" : ""}" data-disp="equity">Equity</button>
          <button class="acc-seg ${store.displayMetric === "balance" ? "on" : ""}" data-disp="balance">Balance</button>
          <button class="acc-seg ${store.displayMetric === "freeMargin" ? "on" : ""}" data-disp="freeMargin">Free Margin</button>
        </div>

        <div class="acc-opt-row">
          <span>Show Account Tag in Header</span>
          <button id="acc-sw-tag" class="switch ${store.showBadge ? "on" : ""}"></button>
        </div>

        <div class="acc-sec-lbl">ACCOUNTS (${store.accounts.length})</div>
        <div class="acc-list">
          ${store.accounts.map((a) => `
            <div class="acc-item ${a.id === acc.id ? "active" : ""}" data-sw-acc="${a.id}">
              <div class="acc-item-l">
                <span class="check-slot">${a.id === acc.id ? chkSvg : ""}</span>
                <div>
                  <div class="acc-item-name">${a.name}${a.tag ? ` <span class="acc-mini-tag">${a.tag}</span>` : ""}</div>
                  <div class="acc-item-meta">${fmtAmount(a.id === acc.id ? liveMetrics.equityUsd : a.balance, a.currency)} • 1:${a.leverage}</div>
                </div>
              </div>
              ${store.accounts.length > 1 ? `<button class="acc-del-btn" data-del-acc="${a.id}" aria-label="Delete">&times;</button>` : ""}
            </div>
          `).join("")}
        </div>
      </div>
    `, (sh) => {
      sh.querySelector("#acc-btn-add").onclick = () => openAccountSheet("create");

      sh.querySelectorAll("[data-fund]").forEach((btn) => {
        btn.onclick = () => {
          const val = sh.querySelector("#acc-amt-inp").value;
          if (mutateBalance(btn.dataset.fund, val)) openAccountSheet("main");
        };
      });

      sh.querySelectorAll("[data-disp]").forEach((btn) => {
        btn.onclick = () => {
          store.displayMetric = btn.dataset.disp;
          saveStore();
          renderPill();
          emitChange("display");
          openAccountSheet("main");
        };
      });

      sh.querySelector("#acc-sw-tag").onclick = () => {
        store.showBadge = !store.showBadge;
        saveStore();
        renderPill();
        emitChange("badge");
        openAccountSheet("main");
      };

      sh.querySelectorAll("[data-sw-acc]").forEach((row) => {
        row.onclick = (e) => {
          if (e.target.closest("[data-del-acc]")) return;
          switchAccount(row.dataset.swAcc);
          openAccountSheet("main");
        };
      });

      sh.querySelectorAll("[data-del-acc]").forEach((btn) => {
        btn.onclick = (e) => {
          e.stopPropagation();
          if (store.accounts.length <= 1) return;
          const delId = btn.dataset.delAcc;
          store.accounts = store.accounts.filter((x) => x.id !== delId);
          if (store.activeId === delId) {
            store.activeId = store.accounts[0].id;
            applyAccountToApp(store.accounts[0], true);
          }
          saveStore();
          openAccountSheet("main");
        };
      });
    });
  }

  function bindHeaderDom() {
    eqEl = document.getElementById("header-equity");
    badgeEl = document.getElementById("acc-pill-badge");
    if (!eqEl) return;

    pillEl = eqEl.closest(".tp-acc-pill") || eqEl.closest("button") || eqEl.parentElement;
    if (pillEl && !pillEl.dataset.accBound) {
      pillEl.dataset.accBound = "1";
      pillEl.classList.add("tp-acc-pill");
      // Remove any leftover hardcoded Demo badge element if present
      pillEl.querySelectorAll("span").forEach((sp) => {
        if (sp.id !== "header-equity" && sp.id !== "acc-pill-badge" && /^demo$/i.test(sp.textContent.trim())) {
          sp.remove();
        }
      });
      // Capture-phase click so our modular Account Manager always opens cleanly
      pillEl.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopImmediatePropagation();
        openAccountSheet("main");
      }, true);
    }

    if (observer) observer.disconnect();
    observer = new MutationObserver(() => {
      if (isWritingPill) return;
      syncFromApp(eqEl.textContent);
    });
    observer.observe(eqEl, { childList: true, characterData: true, subtree: true });
  }

  function attach(appBridge) {
    bridge = appBridge;
    bindHeaderDom();

    // First-run alignment with current app state
    const active = getActive();
    const currentAppBal = readAppBalance();
    if (!localStorage.getItem(STORE_KEY)) {
      active.balance = currentAppBal;
      active.leverage = readAppLeverage();
      saveStore();
    } else if (Math.abs(active.balance - currentAppBal) > 0.01) {
      // Keep active stored account authoritative on reload
      applyAccountToApp(active, false);
    }

    syncFromApp(eqEl ? eqEl.textContent : undefined);

    if (syncTimer) clearInterval(syncTimer);
    syncTimer = setInterval(() => {
      if (!isWritingPill) syncFromApp();
    }, 500);
  }

  // Cross-tab auto-sync
  window.addEventListener("storage", (e) => {
    if (e.key !== STORE_KEY) return;
    store = loadStore();
    applyAccountToApp(getActive(), false);
  });

  window.AccountEngine = {
    syncBalanceFromApp: (newBal) => {
      const val = Math.round(Math.max(0, Number(newBal) || 0) * 100) / 100;
      const acc = getActive();
      if (acc) {
        acc.balance = val;
        try { saveStore(); } catch {}
        try { emitChange(); } catch {}
      }
      const hdr = document.getElementById("header-equity");
      if (hdr && acc) {
        // Keep AccountEngine drawer & storage synced with realized balance
        hdr.dataset.realizedBal = val.toFixed(2);
      }
    },
    attach,
    getActive,
    getAccounts: () => store.accounts.map((a) => ({ ...a })),
    getMetrics: () => ({ ...liveMetrics }),
    switchAccount,
    deposit: (amt) => mutateBalance("deposit", amt),
    withdraw: (amt) => mutateBalance("withdraw", amt),
    setBalance: (amt) => mutateBalance("set", amt),
    openManager: () => openAccountSheet("main"),
    subscribe: (fn) => { listeners.add(fn); return () => listeners.delete(fn); }
  };

  // Auto-attach if app.js already exposed bridge
  if (window.__TP_APP_BRIDGE) {
    attach(window.__TP_APP_BRIDGE);
  } else {
    document.addEventListener("DOMContentLoaded", () => {
      if (window.__TP_APP_BRIDGE) attach(window.__TP_APP_BRIDGE);
    });
  }
})();
