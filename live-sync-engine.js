/* ============================================================================
   Trading Pro — Modular Direct Exchange Live Sync Engine (live-sync-engine.js)
   Single-Exchange Lock • @bookTicker Bid/Ask/Spread • Atomic rAF UI Sync
   ============================================================================ */
(() => {
  let bridge = null;
  let ws = null;
  let wsSymbol = "";
  let wsMsgAt = 0;
  let reconnectTimer = null;
  let backoffMs = 1000;
  let rafPending = false;
  let latestQuote = null;
  let symWatcher = null;
  let restTimer = null;
  let sellNode = null;
  let buyNode = null;

  function resolveBinanceSymbol() {
    const st = bridge && typeof bridge.getState === "function" ? bridge.getState() : null;
    const c = bridge && typeof bridge.getCfg === "function" ? bridge.getCfg() : null;
    const raw = String((c && (c.binanceSymbol || c.wsSymbol || c.symbol)) || (st && st.symbol) || "BTCUSDT")
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, "");
    if (raw === "XAU" || raw === "XAUUSD" || raw === "GOLD" || raw === "GOLDUSD") return "PAXGUSDT";
    if (raw.endsWith("USDT") || raw.endsWith("USDC") || raw.endsWith("BUSD")) return raw;
    if (raw.endsWith("USD") && raw.length > 3) return raw.slice(0, -3) + "USDT";
    return raw + "USDT";
  }

  function resolveDecimals() {
    const c = bridge && typeof bridge.getCfg === "function" ? bridge.getCfg() : null;
    if (c && Number.isFinite(c.decimals) && c.decimals >= 0) return c.decimals;
    const px = latestQuote ? latestQuote.bid : 0;
    if (px >= 1000) return 2;
    if (px >= 1) return 3;
    return 5;
  }

  function locatePriceNode(btnId) {
    const btn = document.getElementById(btnId);
    if (!btn) return null;
    const explicit = btn.querySelector(`#${btnId.replace("btn-", "")}-price, .trade-price, .btn-price, .price`);
    if (explicit) return explicit;
    const leaves = [...btn.querySelectorAll("span, div, strong, b")].filter(
      (el) => el.children.length === 0 && !/^(sell|buy)$/i.test(el.textContent.trim())
    );
    return leaves[leaves.length - 1] || null;
  }

  function paintTradeButtons(bid, ask) {
    if (!sellNode || !document.contains(sellNode)) sellNode = locatePriceNode("btn-sell");
    if (!buyNode || !document.contains(buyNode)) buyNode = locatePriceNode("btn-buy");
    const dec = resolveDecimals();
    const sTxt = bid.toFixed(dec);
    const bTxt = ask.toFixed(dec);
    if (sellNode && sellNode.textContent !== sTxt) sellNode.textContent = sTxt;
    if (buyNode && buyNode.textContent !== bTxt) buyNode.textContent = bTxt;
  }

  function flushQuote() {
    rafPending = false;
    const q = latestQuote;
    if (!q) return;

    const st = bridge && typeof bridge.getState === "function" ? bridge.getState() : null;
    const barsArr = bridge && typeof bridge.getBars === "function" ? bridge.getBars() : null;
    const lastBar = Array.isArray(barsArr) && barsArr.length ? barsArr[barsArr.length - 1] : null;

    // Guard against huge cross-source mismatch (e.g. cached/mock candles vs live Binance book)
    if (lastBar && Number.isFinite(lastBar.close) && lastBar.close > 0) {
      const pctDiff = Math.abs(q.bid - lastBar.close) / lastBar.close;
      q.mismatch = pctDiff > 0.15;
    } else {
      q.mismatch = false;
    }

    window.__TP_LIVE_QUOTE = q;

    let applied = false;
    if (!q.mismatch) {
      if (bridge && typeof bridge.applyLiveQuote === "function") {
        applied = Boolean(bridge.applyLiveQuote(q.bid, q.ask, q.ts));
      }
      paintTradeButtons(q.bid, q.ask);
    }

    if (window.OrderInfoEngine && typeof window.OrderInfoEngine.syncFromQuote === "function") {
      window.OrderInfoEngine.syncFromQuote(q);
    }
    if (!applied && st && Array.isArray(st.positions) && st.positions.length && bridge && typeof bridge.refreshUI === "function") {
      bridge.refreshUI();
    }
  }

  function queueQuote(bid, ask, source, liveBook, ts) {
    if (!Number.isFinite(bid) || bid <= 0) return;
    const safeAsk = Number.isFinite(ask) && ask >= bid ? ask : bid;
    latestQuote = {
      symbol: wsSymbol,
      bid,
      ask: safeAsk,
      spread: Math.max(0, safeAsk - bid),
      mid: (bid + safeAsk) / 2,
      source,
      liveBook: Boolean(liveBook),
      mismatch: false,
      ts: ts || Date.now()
    };
    if (!rafPending) {
      rafPending = true;
      requestAnimationFrame(flushQuote);
    }
  }

  function closeWs() {
    if (reconnectTimer) { clearTimeout(reconnectTimer); reconnectTimer = null; }
    if (ws) {
      try { ws.onclose = null; ws.onerror = null; ws.onmessage = null; ws.close(); } catch {}
      ws = null;
    }
  }

  function connectBookWs(sym) {
    closeWs();
    wsSymbol = sym;
    const locked = window.__TP_LOCKED_EXCHANGE || "binance";
    if (locked !== "binance") return; // Strict single-exchange lock

    const url = `wss://data-stream.binance.vision/ws/${sym.toLowerCase()}@bookTicker`;
    try {
      ws = new WebSocket(url);
      ws.onopen = () => { backoffMs = 1000; };
      ws.onmessage = (ev) => {
        try {
          const d = JSON.parse(ev.data);
          const b = parseFloat(d.b);
          const a = parseFloat(d.a);
          if (Number.isFinite(b) && b > 0 && Number.isFinite(a) && a >= b) {
            wsMsgAt = Date.now();
            queueQuote(b, a, "Binance Book", true, Date.now());
          }
        } catch {}
      };
      ws.onerror = () => {};
      ws.onclose = () => {
        ws = null;
        if (wsSymbol === sym && (window.__TP_LOCKED_EXCHANGE || "binance") === "binance") {
          reconnectTimer = setTimeout(() => connectBookWs(sym), backoffMs);
          backoffMs = Math.min(8000, backoffMs * 1.6);
        }
      };
    } catch {
      reconnectTimer = setTimeout(() => connectBookWs(sym), backoffMs);
    }
  }

  async function pollRestFallback() {
    const locked = window.__TP_LOCKED_EXCHANGE || "binance";
    const sym = resolveBinanceSymbol();

    // Skip REST if WebSocket delivered a fresh bookTicker quote within 2.2s
    if (locked === "binance" && ws && Date.now() - wsMsgAt < 2200) return;

    try {
      if (locked === "binance") {
        const res = await fetch(`https://data-api.binance.vision/api/v3/ticker/bookTicker?symbol=${encodeURIComponent(sym)}`, {
          cache: "no-store",
          signal: AbortSignal.timeout(3500)
        });
        if (!res.ok) return;
        const j = await res.json();
        const b = parseFloat(j && j.bidPrice);
        const a = parseFloat(j && j.askPrice);
        if (Number.isFinite(b) && b > 0 && Number.isFinite(a) && a >= b) {
          queueQuote(b, a, "Binance Book (REST)", true, Date.now());
        }
      } else {
        // Strictly backup single exchange (only when Binance is completely blocked)
        const base = sym.replace(/(USDT|USDC|USD)$/, "") || "BTC";
        const fsym = base === "XAU" || base === "GOLD" ? "PAXG" : base;
        const res = await fetch(`https://min-api.cryptocompare.com/data/price?fsym=${encodeURIComponent(fsym)}&tsyms=USD`, {
          cache: "no-store",
          signal: AbortSignal.timeout(3500)
        });
        if (!res.ok) return;
        const j = await res.json();
        const px = Number(j && j.USD);
        if (Number.isFinite(px) && px > 0) {
          queueQuote(px, px, "Backup Quote (CC)", false, Date.now());
        }
      }
    } catch {}
  }

  function attach(appBridge) {
    bridge = appBridge;
    sellNode = locatePriceNode("btn-sell");
    buyNode = locatePriceNode("btn-buy");

    const sym = resolveBinanceSymbol();
    connectBookWs(sym);

    if (symWatcher) clearInterval(symWatcher);
    symWatcher = setInterval(() => {
      const next = resolveBinanceSymbol();
      const locked = window.__TP_LOCKED_EXCHANGE || "binance";
      if (next !== wsSymbol || (locked === "binance" && !ws && !reconnectTimer)) {
        wsMsgAt = 0;
        connectBookWs(next);
      } else if (locked !== "binance" && ws) {
        closeWs();
      }
    }, 450);

    if (restTimer) clearInterval(restTimer);
    restTimer = setInterval(pollRestFallback, 1200);
    pollRestFallback();
  }

  window.LiveSyncEngine = {
    attach,
    getQuote: () => (latestQuote ? { ...latestQuote } : null),
    reconnect: () => connectBookWs(resolveBinanceSymbol())
  };

  if (window.__TP_APP_BRIDGE) {
    attach(window.__TP_APP_BRIDGE);
  } else {
    document.addEventListener("DOMContentLoaded", () => {
      if (window.__TP_APP_BRIDGE) attach(window.__TP_APP_BRIDGE);
    });
  }
})();
