/* ============================================================================
   Trading Pro — Modular Infinite Candle History Engine (history-engine.js)
   Seamless Left-Scroll Lazy Loading (+1000 bars/batch) • Zero Viewport Jump
   ============================================================================ */
(() => {
  const TRIGGER_BARS_FROM_LEFT = 85;
  const BATCH_LIMIT = 1000;
  const MIN_COOLDOWN_MS = 450;

  let B = null;
  let loading = false;
  let reachedStart = false;
  let lastFetchMs = 0;
  let activeKey = "";

  function currentKey() {
    if (!B || !B.state) return "";
    return `${B.state.symbol}|${B.state.tf}`;
  }

  function reset() {
    loading = false;
    reachedStart = false;
    lastFetchMs = 0;
    activeKey = currentKey();
  }

  async function maybeLoadOlder() {
    if (!B || loading || reachedStart) return;
    if (typeof B.isReplayActive === "function" && B.isReplayActive()) return;

    const chart = B.chart();
    const curBars = B.getBars();
    if (!chart || !Array.isArray(curBars) || curBars.length < 10) return;

    const key = currentKey();
    if (key !== activeKey) {
      activeKey = key;
      reachedStart = false;
    }

    const lr = chart.timeScale().getVisibleLogicalRange();
    if (!lr || lr.from > TRIGGER_BARS_FROM_LEFT) return;

    const now = Date.now();
    if (now - lastFetchMs < MIN_COOLDOWN_MS) return;

    const reqSeq = B.getLoadSeq();
    const reqSym = B.state.symbol;
    const reqTf = B.state.tf;
    const oldestSec = curBars[0].time;
    if (!Number.isFinite(oldestSec) || oldestSec <= 0) return;

    loading = true;
    lastFetchMs = now;

    try {
      const olderRaw = await B.fetchKlines(reqSym, reqTf, BATCH_LIMIT, oldestSec * 1000 - 1);

      // Abort safely if user switched symbol/TF or started replay mid-fetch
      if (!B || B.getLoadSeq() !== reqSeq || B.state.symbol !== reqSym || B.state.tf !== reqTf || B.isReplayActive()) {
        return;
      }

      const validOlder = (Array.isArray(olderRaw) ? olderRaw : []).filter(
        (b) => b && Number.isFinite(b.time) && b.time < oldestSec && Number.isFinite(b.close) && b.close > 0
      );

      if (!validOlder.length) {
        reachedStart = true;
        return;
      }

      // Re-read latest bars so zero live ticks are lost during async fetch
      const latestBars = B.getBars();
      const firstLatestTime = latestBars.length ? latestBars[0].time : Infinity;
      const cleanOlder = validOlder.filter((b) => b.time < firstLatestTime);
      if (!cleanOlder.length) {
        reachedStart = true;
        return;
      }

      const beforeRange = chart.timeScale().getVisibleLogicalRange();
      const merged = [...cleanOlder, ...latestBars];
      const addedCount = cleanOlder.length;

      B.setBars(merged);
      B.setSeriesData(merged);

      // Shift logical range right by addedCount so screen stays 100% locked (zero jump)
      if (beforeRange && Number.isFinite(beforeRange.from) && Number.isFinite(beforeRange.to)) {
        chart.timeScale().setVisibleLogicalRange({
          from: beforeRange.from + addedCount,
          to: beforeRange.to + addedCount
        });
      }

      if (typeof B.markDirty === "function") B.markDirty();
    } catch {
      // Allow retry on next scroll if transient network hiccup
    } finally {
      loading = false;
    }
  }

  function attach(historyBridge) {
    B = historyBridge;
    reset();
  }

  window.HistoryEngine = {
    attach,
    reset,
    onLogicalRangeChange: () => { maybeLoadOlder(); },
    loadMoreNow: () => maybeLoadOlder()
  };

  if (window.__TP_HISTORY_BRIDGE) {
    attach(window.__TP_HISTORY_BRIDGE);
  } else {
    document.addEventListener("DOMContentLoaded", () => {
      if (window.__TP_HISTORY_BRIDGE) attach(window.__TP_HISTORY_BRIDGE);
    });
  }
})();
