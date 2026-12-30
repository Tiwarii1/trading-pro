(() => {
  const $ = (id) => document.getElementById(id);
  const TV_CHECK_SVG = `<svg class="tv-chk-svg" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><polyline points="4.5 12.6 9.6 17.6 19.6 6.8"/></svg>`;
  const tvChk = (on) => (on ? TV_CHECK_SVG : "");


  const SYMBOLS = {
    BTCUSDT: {
      short: "BTC", name: "Bitcoin / USD", decimals: 2, spread: 0.95, contractSize: 1, feePerLot: 4.95,
      coinBg: "#f7931a", coinColor: "#ffffff", coinHtml: "&#8383;"
    },
    ETHUSDT: {
      short: "ETH", name: "Ethereum / USD", decimals: 2, spread: 0.13, contractSize: 1, feePerLot: 0.60,
      coinBg: "#eef3f7", coinColor: "#0f151a",
      coinHtml: `<svg width="14" height="14" viewBox="0 0 24 24" fill="#0f151a"><path d="M12 2L5.5 12.2 12 16l6.5-3.8L12 2zm0 15.6L5.5 13.8 12 22l6.5-8.2-6.5 3.8z"/></svg>`
    },
    SOLUSDT: {
      short: "SOL", name: "Solana / USD", decimals: 2, spread: 0.05, contractSize: 10, feePerLot: 0.50,
      coinBg: "#1f2937", coinColor: "#14f195", coinHtml: "S"
    }
  };

  const TF_SEC = {
    "1s": 1, "5s": 5, "10s": 10, "30s": 30, "45s": 45,
    "1m": 60, "2m": 120, "3m": 180, "5m": 300, "15m": 900, "30m": 1800, "45m": 2700,
    "1h": 3600, "2h": 7200, "3h": 10800, "4h": 14400,
    "1d": 86400, "1w": 604800
  };
  const TF_SHORT = {
    "1s": "1s", "5s": "5s", "10s": "10s", "30s": "30s", "45s": "45s",
    "1m": "1", "2m": "2", "3m": "3", "5m": "5", "15m": "15", "30m": "30", "45m": "45",
    "1h": "1h", "2h": "2h", "3h": "3h", "4h": "4h",
    "1d": "D", "1w": "W"
  };
  const INTERVAL_SECTIONS = [
    {
      title: "SECONDS",
      items: [
        { id: "1s", label: "1 second" },
        { id: "5s", label: "5 seconds" },
        { id: "10s", label: "10 seconds" },
        { id: "30s", label: "30 seconds" },
        { id: "45s", label: "45 seconds" }
      ]
    },
    {
      title: "MINUTES",
      items: [
        { id: "1m", label: "1 minute" },
        { id: "2m", label: "2 minutes" },
        { id: "3m", label: "3 minutes" },
        { id: "5m", label: "5 minutes" },
        { id: "15m", label: "15 minutes" },
        { id: "30m", label: "30 minutes" },
        { id: "45m", label: "45 minutes" }
      ]
    },
    {
      title: "HOURS",
      items: [
        { id: "1h", label: "1 hour" },
        { id: "2h", label: "2 hours" },
        { id: "3h", label: "3 hours" },
        { id: "4h", label: "4 hours" }
      ]
    },
    {
      title: "DAYS",
      items: [
        { id: "1d", label: "1 day" },
        { id: "1w", label: "1 week" }
      ]
    }
  ];
  const BINANCE_NATIVE_TF = new Set(["1s", "1m", "3m", "5m", "15m", "30m", "1h", "2h", "4h", "6h", "8h", "12h", "1d", "3d", "1w"]);

  function registerIntervalId(id) {
    const m = /^([0-9]+)([smhdw])$/.exec(String(id || "").trim().toLowerCase());
    if (!m) return null;
    const n = parseInt(m[1], 10);
    const u = m[2];
    if (!n || n <= 0) return null;
    const mult = u === "s" ? 1 : u === "m" ? 60 : u === "h" ? 3600 : u === "d" ? 86400 : 604800;
    const norm = n + u;
    TF_SEC[norm] = n * mult;
    TF_SHORT[norm] = u === "m" ? String(n) : u === "d" ? (n === 1 ? "D" : n + "D") : u === "w" ? (n === 1 ? "W" : n + "W") : norm;
    return norm;
  }

  function intervalFullLabel(id) {
    for (const sec of INTERVAL_SECTIONS) {
      const f = sec.items.find((x) => x.id === id);
      if (f) return f.label;
    }
    const m = /^([0-9]+)([smhdw])$/.exec(String(id || "").trim().toLowerCase());
    if (!m) return id;
    const n = parseInt(m[1], 10);
    const names = { s: "second", m: "minute", h: "hour", d: "day", w: "week" };
    return n + " " + names[m[2]] + (n > 1 ? "s" : "");
  }
  const SPEEDS = [1, 2, 5, 10];
  const STORAGE_KEY = "trading_pro_prefs_v55";

  const DEFAULT_STATE = {
    symbol: "BTCUSDT",
    tf: "3m",
    favIntervals: ["1m", "3m", "5m", "15m", "30m", "1h"],
    customIntervals: [],
    lots: 1.00,
    balance: 157.12,
    currency: "USD",
    badgeMode: "demo",
    leverage: 2000,
    oneClick: true,
    chartStyle: "candles",
    candleTheme: "blue-red",
    showGrid: true,
    showBidAsk: true,
    timezone: "UTC",
    scale: {
      auto: true,
      lockRatio: false,
      scaleChartOnly: true,
      invert: false,
      mode: 0,
      moveLeft: false
    },
    labels: {
      symbolName: false,
      lastPrice: true,
      prevClose: false,
      highLow: false,
      bidAsk: false,
      indName: false,
      indValue: true,
      countdown: true,
      noOverlap: true
    },
    lines: {
      priceLine: true,
      prevClose: false,
      highLow: false,
      bidAsk: false
    },
    plusButton: false,
    showOnChart: {
      openPositions: true,
      tpslLines: true,
      closedPositions: false,
      pinStyle: "Full", // Full | Compact
      verticalGrid: true,
      hmrPeriods: true,
      marketClosed: true,
      tradingSignals: false,
      priceAlerts: true,
      stopOutLine: true
    },
    autoSLTP: {
      enabled: false,
      mode: "usd",
      sl: 10,
      tp: 20
    },
    nextOrderNum: 7293323,
    positions: [],
    history: []
  };

  function loadState() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
      if (!saved) return structuredClone(DEFAULT_STATE);
      return {
        ...structuredClone(DEFAULT_STATE),
        ...saved,
        scale: { ...DEFAULT_STATE.scale, ...(saved.scale || {}) },
        labels: { ...DEFAULT_STATE.labels, ...(saved.labels || {}) },
        lines: { ...DEFAULT_STATE.lines, ...(saved.lines || {}) },
        showOnChart: { ...DEFAULT_STATE.showOnChart, ...(saved.showOnChart || {}) },
        autoSLTP: { ...DEFAULT_STATE.autoSLTP, ...(saved.autoSLTP || {}) },
        favIntervals: Array.isArray(saved.favIntervals) && saved.favIntervals.length ? saved.favIntervals : [...DEFAULT_STATE.favIntervals],
        customIntervals: Array.isArray(saved.customIntervals) ? saved.customIntervals : [],
        positions: Array.isArray(saved.positions) ? saved.positions : [],
        history: Array.isArray(saved.history) ? saved.history : []
      };
    } catch {
      return structuredClone(DEFAULT_STATE);
    }
  }

  function saveState() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch {}
  }

  const state = loadState();
  (state.customIntervals || []).forEach(registerIntervalId);
  (state.favIntervals || []).forEach(registerIntervalId);
  registerIntervalId(state.tf);

  const replay = {
    active: false,
    playing: false,
    cutMode: false,
    speedIdx: 0,
    ticks: [],
    tickIdx: 0,
    simClockMs: 0,
    lastFrameMs: 0,
    fetchingMore: false,
    endOfData: false,
    seq: 0
  };

  let chart = null;
  let mainSeries = null;
  let bidLine = null;
  let askLine = null;
  let prevDayLine = null;
  let highLine = null;
  let lowLine = null;
  let bars = [];
  let lastPrice = 0;
  let prevClose = 0;
  let ws = null;
  let bgWs = null;
  let bgWsKey = "";
  let tradeSnap = null;
  let loadSeq = 0;

  // Interactive Exness Selection & TP/SL Draft Drag State
  let selectedPosId = null;
  let draftEdit = null; // { posId, sl, tp, dirty: bool, activeDragKind: "sl"|"tp"|null }
  let activeDrag = null; // { posId, kind, pointerId, startY, moved, origin: "chip"|"pin" }
  let activeDrawerTab = null;
  const symbolPrices = {};

  function cfg(sym = state.symbol) { return SYMBOLS[sym] || SYMBOLS.BTCUSDT; }
  function fmtRaw(p, sym = state.symbol) { return Number(p || 0).toFixed(cfg(sym).decimals); }
  function fmtComma(p, sym = state.symbol) {
    return Number(p || 0).toLocaleString("en-US", {
      minimumFractionDigits: cfg(sym).decimals,
      maximumFractionDigits: cfg(sym).decimals
    });
  }
  function fmtMoney(n) {
    return Number(n || 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }
  function fmtSignedUSD(n) {
    const abs = Math.abs(n || 0).toFixed(2);
    return `${n >= 0 ? "+" : "-"} ${abs} ${state.currency}`;
  }
  function fmtCompactPnL(n) {
    return `${n >= 0 ? "+" : "-"}${Math.abs(n || 0).toFixed(2)}`;
  }
  function currentClockMs() {
    return replay.active && replay.simClockMs ? replay.simClockMs : Date.now();
  }
  function currentBid(sym = state.symbol) {
    return sym === state.symbol ? lastPrice : (symbolPrices[sym] || 0);
  }
  function currentAsk(sym = state.symbol) {
    if (!replay.active && sym === state.symbol && window.__TP_LIVE_QUOTE && !window.__TP_LIVE_QUOTE.mismatch && window.__TP_LIVE_QUOTE.ask > 0) {
      return window.__TP_LIVE_QUOTE.ask;
    }
    const b = currentBid(sym);
    return b ? b + cfg(sym).spread : 0;
  }
  function getPriceScaleWidth() {
    const psId = state.scale.moveLeft ? "left" : "right";
    try {
      const w = chart.priceScale(psId).width();
      if (w && w > 40) return Math.round(w);
    } catch {}
    return 74;
  }

  function showToast(msg) {
    const t = $("toast");
    t.textContent = msg;
    t.classList.add("show");
    clearTimeout(t._tm);
    t._tm = setTimeout(() => t.classList.remove("show"), 2000);
  }

  function showPositionModifiedCard(pos) {
    const card = $("mod-card");
    const lines = [
      `${cfg(pos.symbol).short} ${pos.side === "BUY" ? "Buy" : "Sell"} ${pos.lots.toFixed(2)} lot at ${fmtComma(pos.entry, pos.symbol)}`
    ];
    if (pos.tp !== null) lines.push(`Take profit ${fmtComma(pos.tp, pos.symbol)}`);
    if (pos.sl !== null) lines.push(`Stop loss ${fmtComma(pos.sl, pos.symbol)}`);
    if (pos.tp === null && pos.sl === null) lines.push("SL / TP removed");

    card.innerHTML = `
      <div class="mod-card-head">
        <span>Position modified</span>
        <button class="mod-card-close">&times;</button>
      </div>
      ${lines.map((l) => `<div class="mod-card-line">${l}</div>`).join("")}
    `;
    card.querySelector(".mod-card-close").onclick = () => card.classList.remove("show");
    card.classList.add("show");
    clearTimeout(card._tm);
    card._tm = setTimeout(() => card.classList.remove("show"), 3500);
  }

  function showOrderOpenedCard(pos) {
    const card = $("mod-card");
    if (!card) return;
    card.innerHTML = `
      <div class="mod-card-head">
        <span>Order opened</span>
        <button class="mod-card-close" aria-label="Close">&times;</button>
      </div>
      <div class="mod-card-line">${cfg(pos.symbol).short} ${pos.side === "BUY" ? "Buy" : "Sell"} ${pos.lots.toFixed(2)} lot at ${fmtComma(pos.entry, pos.symbol)}</div>
    `;
    card.querySelector(".mod-card-close").onclick = () => card.classList.remove("show");
    card.classList.remove("show");
    void card.offsetWidth;
    card.classList.add("show");
    clearTimeout(card._tm);
    card._tm = setTimeout(() => card.classList.remove("show"), 3200);
  }

  function showClosePnLAnim(pnl) {
    const stage = document.querySelector(".chart-stage");
    if (!stage) return;

    const val = Math.round((Number(pnl) || 0) * 100) / 100;
    const isLoss = val < 0;
    const absStr = Math.abs(val).toFixed(2);
    const label = isLoss ? `-${absStr} ${state.currency}` : `${absStr} ${state.currency}`;

    const psW = getPriceScaleWidth();
    const stageW = stage.clientWidth || 320;
    const plotCenterX = state.scale.moveLeft
      ? (psW + (stageW - psW) / 2)
      : ((stageW - psW) / 2);

    const el = document.createElement("div");
    el.className = `close-pnl-anim ${isLoss ? "loss" : "profit"}`;
    el.textContent = label;
    el.style.left = `${Math.round(plotCenterX)}px`;

    stage.appendChild(el);
    const cleanup = () => { if (el.parentNode) el.remove(); };
    el.addEventListener("animationend", cleanup, { once: true });
    setTimeout(cleanup, 1100);
  }


  function openSheet(html, bindFn, drawerTab = null) {
    activeDrawerTab = drawerTab;
    const sh = $("sheet");
    sh.innerHTML = `<div class="sheet-handle-wrap"><div class="sheet-handle"></div></div>` + html;
    $("sheet-backdrop").classList.add("open");
    if (bindFn) bindFn(sh);
  }
  function closeSheet() {
    activeDrawerTab = null;
    $("sheet-backdrop").classList.remove("open");
    const chv = $("btn-tf-dropdown");
    if (chv) chv.classList.remove("open");
  }
  $("sheet-backdrop").addEventListener("click", (e) => {
    if (e.target === $("sheet-backdrop")) closeSheet();
  });

  // --- Lightweight Charts Setup ---
  function initChart() {
    const el = $("chart-container");
    chart = LightweightCharts.createChart(el, {
      layout: {
        attributionLogo: false,
        background: { type: "solid", color: "#0f151a" },
        textColor: "#c9d4de",
        fontSize: 12
      },
      localization: {
        priceFormatter: (price) => fmtComma(price)
      },
      grid: {
        vertLines: { color: (state.showGrid && state.showOnChart.verticalGrid) ? "#1b252e" : "transparent" },
        horzLines: { color: state.showGrid ? "#1b252e" : "transparent" }
      },
      crosshair: {
        mode: LightweightCharts.CrosshairMode.Normal,
        vertLine: { color: "#4d606f", style: LightweightCharts.LineStyle.Dashed },
        horzLine: { color: "#4d606f", style: LightweightCharts.LineStyle.Dashed }
      },
      rightPriceScale: {
        borderColor: "#1d2730",
        visible: !state.scale.moveLeft,
        autoScale: state.scale.auto,
        invertScale: state.scale.invert,
        mode: state.scale.mode,
        minimumWidth: 74
      },
      leftPriceScale: {
        borderColor: "#1d2730",
        visible: state.scale.moveLeft,
        autoScale: state.scale.auto,
        invertScale: state.scale.invert,
        mode: state.scale.mode,
        minimumWidth: 74
      },
      timeScale: {
        borderColor: "#1d2730",
        timeVisible: true,
        secondsVisible: false,
        rightOffset: 4,
        barSpacing: 9
      },
      handleScroll: { vertTouchDrag: true, horzTouchDrag: true },
      handleScale: { axisPressedMouseMove: true, pinch: true }
    });

    createMainSeries();

    chart.subscribeClick((param) => {
      if (replay.cutMode && param.time) {
        replay.cutMode = false;
        $("cut-banner").classList.remove("show");
        const clickedSec = Number(param.time);
        const tfSec = TF_SEC[state.tf];
        const nowSec = Math.floor(Date.now() / 1000);
        let startSec = clickedSec + tfSec;
        if (startSec >= nowSec - 15) startSec = Math.max(clickedSec, Math.floor((nowSec - tfSec * 2) / tfSec) * tfSec);
        startReplayAtMs(startSec * 1000);
        return;
      }
      // Tapping empty chart exits view-only position selection (not unsaved draft)
      if (selectedPosId && (!draftEdit || !draftEdit.dirty)) {
        clearPositionSelection();
      }
    });

    new ResizeObserver(() => {
      if (chart) chart.applyOptions({ width: el.clientWidth, height: el.clientHeight });
      updateCountdownBadge();
      renderPositionOverlays();
    }).observe(el);
  }

  function candleColors() {
    return state.candleTheme === "green-red"
      ? { up: "#22c55e", down: "#f23645" }
      : { up: "#2196f3", down: "#f23645" };
  }

  function clearOverlayLines() {
    if (!mainSeries) return;
    [bidLine, askLine, prevDayLine, highLine, lowLine].forEach((ln) => {
      if (ln) { try { mainSeries.removePriceLine(ln); } catch {} }
    });
    bidLine = askLine = prevDayLine = highLine = lowLine = null;
  }

  function createMainSeries() {
    if (mainSeries) {
      clearOverlayLines();
      try { chart.removeSeries(mainSeries); } catch {}
      mainSeries = null;
    }
    const { up, down } = candleColors();
    const scaleId = state.scale.moveLeft ? "left" : "right";
    const common = {
      priceScaleId: scaleId,
      lastValueVisible: false,
      priceLineVisible: state.lines.priceLine,
      title: state.labels.symbolName ? cfg().short : ""
    };

    if (state.chartStyle === "line") {
      mainSeries = chart.addLineSeries({ ...common, color: up, lineWidth: 2 });
    } else if (state.chartStyle === "area") {
      mainSeries = chart.addAreaSeries({
        ...common,
        lineColor: up,
        topColor: "rgba(33,150,243,0.32)",
        bottomColor: "rgba(33,150,243,0.02)",
        lineWidth: 2
      });
    } else {
      const hollow = state.chartStyle === "hollow";
      mainSeries = chart.addCandlestickSeries({
        ...common,
        upColor: hollow ? "transparent" : up,
        downColor: down,
        borderUpColor: up,
        borderDownColor: down,
        wickUpColor: up,
        wickDownColor: down
      });
    }

    if (bars.length) setSeriesData(bars);
    updatePriceLines();
    updateClosedMarkers();
    updateCountdownBadge();
    renderPositionOverlays();
  }

  function setSeriesData(list) {
    if (!mainSeries) return;
    if (state.chartStyle === "line" || state.chartStyle === "area") {
      mainSeries.setData(list.map((b) => ({ time: b.time, value: b.close })));
    } else {
      mainSeries.setData(list);
    }
    updateClosedMarkers();
  }

  function updateSeriesLastBar(bar) {
    if (!mainSeries) return;
    if (state.chartStyle === "line" || state.chartStyle === "area") {
      mainSeries.update({ time: bar.time, value: bar.close });
    } else {
      mainSeries.update(bar);
    }
  }

  function updateClosedMarkers() {
    if (!mainSeries || !mainSeries.setMarkers) return;
    if (!state.showOnChart.closedPositions || !bars.length) {
      mainSeries.setMarkers([]);
      return;
    }
    const tfSec = TF_SEC[state.tf];
    const minT = bars[0].time;
    const markers = [];
    for (const h of state.history) {
      if (h.symbol !== state.symbol) continue;
      const openT = Math.floor(h.openTime / 1000 / tfSec) * tfSec;
      const closeT = Math.floor(h.closeTime / 1000 / tfSec) * tfSec;
      if (openT >= minT) {
        markers.push({
          time: openT,
          position: h.side === "BUY" ? "belowBar" : "aboveBar",
          color: h.side === "BUY" ? "#1a9bf0" : "#ef4444",
          shape: h.side === "BUY" ? "arrowUp" : "arrowDown",
          text: `${h.side[0]} ${h.lots}`
        });
      }
      if (closeT >= minT) {
        markers.push({
          time: closeT,
          position: h.side === "BUY" ? "aboveBar" : "belowBar",
          color: h.pnl >= 0 ? "#22c55e" : "#ef4444",
          shape: "circle",
          text: `${h.pnl >= 0 ? "+" : ""}${h.pnl.toFixed(1)}`
        });
      }
    }
    markers.sort((a, b) => a.time - b.time);
    mainSeries.setMarkers(markers);
  }

  function updatePriceLines() {
    if (!mainSeries || !lastPrice) return;
    clearOverlayLines();

    const showBidAskLine = Boolean(state.lines.bidAsk);
    const showBidAskLabel = Boolean(state.labels.bidAsk);
    if (showBidAskLine || showBidAskLabel) {
      bidLine = mainSeries.createPriceLine({
        price: lastPrice,
        color: "#ef4444",
        lineWidth: 1,
        lineStyle: LightweightCharts.LineStyle.Dotted,
        lineVisible: showBidAskLine,
        axisLabelVisible: showBidAskLabel,
        title: showBidAskLabel ? "Bid" : ""
      });
      askLine = mainSeries.createPriceLine({
        price: lastPrice + cfg().spread,
        color: "#1a9bf0",
        lineWidth: 1,
        lineStyle: LightweightCharts.LineStyle.Dotted,
        lineVisible: showBidAskLine,
        axisLabelVisible: showBidAskLabel,
        title: showBidAskLabel ? "Ask" : ""
      });
    }

    const showPrevLine = Boolean(state.lines.prevClose);
    const showPrevLabel = Boolean(state.labels.prevClose);
    if ((showPrevLine || showPrevLabel) && bars.length) {
      prevDayLine = mainSeries.createPriceLine({
        price: bars[0].close,
        color: "#6b7f8e",
        lineWidth: 1,
        lineStyle: LightweightCharts.LineStyle.Dashed,
        lineVisible: showPrevLine,
        axisLabelVisible: showPrevLabel,
        title: showPrevLabel ? "Prev" : ""
      });
    }

    const showHLLine = Boolean(state.lines.highLow);
    const showHLLabel = Boolean(state.labels.highLow);
    if ((showHLLine || showHLLabel) && bars.length) {
      const slice = bars.slice(-80);
      let hi = -Infinity, lo = Infinity;
      for (const b of slice) {
        if (b.high > hi) hi = b.high;
        if (b.low < lo) lo = b.low;
      }
      highLine = mainSeries.createPriceLine({
        price: hi,
        color: "rgba(34, 197, 94, 0.7)",
        lineWidth: 1,
        lineStyle: LightweightCharts.LineStyle.Dotted,
        lineVisible: showHLLine,
        axisLabelVisible: showHLLabel,
        title: showHLLabel ? "H" : ""
      });
      lowLine = mainSeries.createPriceLine({
        price: lo,
        color: "rgba(240, 68, 56, 0.7)",
        lineWidth: 1,
        lineStyle: LightweightCharts.LineStyle.Dotted,
        lineVisible: showHLLine,
        axisLabelVisible: showHLLabel,
        title: showHLLabel ? "L" : ""
      });
    }
  }

  function applyChartOptions() {
    const s = state.scale;
    const scaleCfg = {
      borderColor: "#1d2730",
      autoScale: s.auto,
      invertScale: s.invert,
      mode: s.mode,
      minimumWidth: 74
    };
    chart.applyOptions({
      rightPriceScale: { ...scaleCfg, visible: !s.moveLeft },
      leftPriceScale: { ...scaleCfg, visible: s.moveLeft },
      grid: {
        vertLines: { color: (state.showGrid && state.showOnChart.verticalGrid) ? "#1b252e" : "transparent" },
        horzLines: { color: state.showGrid ? "#1b252e" : "transparent" }
      }
    });
    if (mainSeries) {
      mainSeries.applyOptions({
        priceScaleId: s.moveLeft ? "left" : "right",
        lastValueVisible: false,
        priceLineVisible: state.lines.priceLine,
        title: state.labels.symbolName ? cfg().short : ""
      });
    }

    $("btn-pct").classList.toggle("active", s.mode === 2);
    $("btn-log").classList.toggle("active", s.mode === 1);
    $("btn-auto").classList.toggle("active", s.auto);
    updatePriceLines();
    updateClosedMarkers();
    updateCountdownBadge();
    renderPositionOverlays();
    saveState();
  }

  // --- Unified Single-Box Price + Countdown Badge ---
  function updateCountdownBadge() {
    const el = $("live-price-badge");
    if (!el || !mainSeries || !lastPrice || !state.labels.lastPrice) {
      if (el) el.style.display = "none";
      return;
    }
    const y = mainSeries.priceToCoordinate(lastPrice);
    const h = $("chart-container").clientHeight;
    if (y === null || !Number.isFinite(y) || y < 8 || y > h - 38) {
      el.style.display = "none";
      return;
    }

    $("lpb-price").textContent = fmtComma(lastPrice);
    const timerEl = $("lpb-timer");
    if (state.labels.countdown) {
      const tfSec = TF_SEC[state.tf] || 60;
      const nowSec = Math.floor(currentClockMs() / 1000);
      const rem = Math.max(0, (tfSec - 1) - (nowSec % tfSec));
      if (rem >= 3600) {
        const hh = String(Math.floor(rem / 3600)).padStart(2, "0");
        const mm = String(Math.floor((rem % 3600) / 60)).padStart(2, "0");
        const ss = String(rem % 60).padStart(2, "0");
        timerEl.textContent = `${hh}:${mm}:${ss}`;
      } else {
        timerEl.textContent = `${String(Math.floor(rem / 60)).padStart(2, "0")}:${String(rem % 60).padStart(2, "0")}`;
      }
      timerEl.style.display = "block";
    } else {
      timerEl.style.display = "none";
    }

    const { up, down } = candleColors();
    const curBar = bars.length ? bars[bars.length - 1] : null;
    const isUp = curBar ? curBar.close >= curBar.open : lastPrice >= prevClose;
    el.style.background = isUp ? up : down;

    el.style.width = `${getPriceScaleWidth()}px`;
    el.classList.toggle("left-scale", state.scale.moveLeft);
    el.style.transform = `translate3d(0, ${Math.round(y - 10.5)}px, 0)`;
    el.style.display = "flex";
  }

  // --- Trade Engine (0ms Single-Pass Atomic Snapshot) ---
  function round2(n) {
    const v = Math.round((Number(n) || 0) * 100) / 100;
    return Object.is(v, -0) ? 0 : v;
  }

  function calcPosPnL(pos) {
    const c = cfg(pos.symbol);
    const bid = currentBid(pos.symbol);
    if (!bid) return round2(pos.lastPnL || 0);
    const exitPrice = pos.side === "BUY" ? bid : (bid + c.spread);
    const diff = pos.side === "BUY" ? (exitPrice - pos.entry) : (pos.entry - exitPrice);
    const pnl = round2(diff * pos.lots * c.contractSize);
    pos.lastPnL = pnl;
    return pnl;
  }

  function computeTradeSnapshot() {
    const byId = Object.create(null);
    let totalPnL = 0;
    let usedMargin = 0;
    let profCount = 0;
    const profIds = [];

    for (const p of state.positions) {
      const pnl = calcPosPnL(p);
      const isProfit = pnl > 0;
      byId[p.id] = { pnl, isProfit };
      totalPnL += pnl;
      usedMargin += (p.margin || 0);
      if (isProfit) {
        profCount++;
        profIds.push(p.id);
      }
    }

    totalPnL = round2(totalPnL);
    usedMargin = round2(usedMargin);
    const equity = round2(state.balance + totalPnL);
    const freeMargin = round2(Math.max(0, equity - usedMargin));

    tradeSnap = {
      byId,
      totalPnL,
      usedMargin,
      equity,
      freeMargin,
      openCount: state.positions.length,
      profCount,
      profIds
    };
    return tradeSnap;
  }

  function calcProjectedPnL(pos, targetPrice) {
    const c = cfg(pos.symbol);
    const diff = pos.side === "BUY" ? (targetPrice - pos.entry) : (pos.entry - targetPrice);
    return round2(diff * pos.lots * c.contractSize);
  }

  function calcMargin(lots, price, sym = state.symbol) {
    return (lots * cfg(sym).contractSize * price) / state.leverage;
  }

  function getTotalPnL() {
    return computeTradeSnapshot().totalPnL;
  }
  function getUsedMargin() {
    return computeTradeSnapshot().usedMargin;
  }
  function getEquity() {
    return computeTradeSnapshot().equity;
  }

  // Background multi-symbol WebSocket so open trades on other symbols stay 0ms live
  function syncBackgroundPositionFeeds() {
    if (replay.active) {
      if (bgWs) { try { bgWs.close(); } catch {} bgWs = null; bgWsKey = ""; }
      return;
    }
    const extraSyms = [...new Set(state.positions.map((p) => p.symbol).filter((s) => s !== state.symbol))].sort();
    const key = extraSyms.join(",");
    if (key === bgWsKey) return;
    if (bgWs) { try { bgWs.close(); } catch {} bgWs = null; }
    bgWsKey = key;
    if (!extraSyms.length) return;

    try {
      const streams = extraSyms.map((s) => `${s.toLowerCase()}@aggTrade`).join("/");
      const sock = new WebSocket(`wss://data-stream.binance.vision/stream?streams=${streams}`);
      bgWs = sock;
      sock.onmessage = (ev) => {
        if (replay.active || sock !== bgWs) return;
        const msg = JSON.parse(ev.data);
        const d = msg.data || msg;
        const sym = String(d.s || "").toUpperCase();
        const price = parseFloat(d.p);
        if (sym && sym !== state.symbol && Number.isFinite(price)) {
          symbolPrices[sym] = price;
          updateUI();
        }
      };
    } catch {}
  }

  function getEffectiveSL(pos) {
    if (draftEdit && draftEdit.posId === pos.id) return draftEdit.sl;
    return pos.sl;
  }
  function getEffectiveTP(pos) {
    if (draftEdit && draftEdit.posId === pos.id) return draftEdit.tp;
    return pos.tp;
  }

  function ensureDraft(pos) {
    if (!draftEdit || draftEdit.posId !== pos.id) {
      draftEdit = { posId: pos.id, sl: pos.sl, tp: pos.tp, dirty: false, activeDragKind: null };
    }
    selectedPosId = pos.id;
    return draftEdit;
  }

  function selectPosition(posId) {
    const pos = state.positions.find((p) => p.id === posId);
    if (!pos) return;
    selectedPosId = pos.id;
    if (draftEdit && draftEdit.posId !== pos.id) draftEdit = null;
    updateBottomMode();
    renderPositionOverlays();
  }

  function clearPositionSelection() {
    selectedPosId = null;
    draftEdit = null;
    activeDrag = null;
    updateBottomMode();
    renderPositionOverlays();
  }

  function commitDraft() {
    if (!draftEdit) return;
    const pos = state.positions.find((p) => p.id === draftEdit.posId);
    if (pos) {
      pos.sl = draftEdit.sl;
      pos.tp = draftEdit.tp;
      saveState();
      showPositionModifiedCard(pos);
    }
    clearPositionSelection();
  }

  function computeAutoSLTP(side, entry, lots) {
    const a = state.autoSLTP;
    if (!a.enabled) return { sl: null, tp: null };
    const c = cfg();
    const mult = lots * c.contractSize;
    let slDist = 0, tpDist = 0;
    if (a.mode === "usd") {
      slDist = a.sl > 0 && mult > 0 ? a.sl / mult : 0;
      tpDist = a.tp > 0 && mult > 0 ? a.tp / mult : 0;
    } else {
      slDist = a.sl > 0 ? a.sl : 0;
      tpDist = a.tp > 0 ? a.tp : 0;
    }
    const sl = slDist > 0 ? Number((side === "BUY" ? entry - slDist : entry + slDist).toFixed(c.decimals)) : null;
    const tp = tpDist > 0 ? Number((side === "BUY" ? entry + tpDist : entry - tpDist).toFixed(c.decimals)) : null;
    return { sl, tp };
  }

  function requestOrder(side) {
    if (!lastPrice) { showToast("Price load hone dein"); return; }
    if (!state.oneClick) { openOrderConfirmSheet(side); return; }
    const entry = side === "BUY" ? currentAsk() : currentBid();
    const auto = computeAutoSLTP(side, entry, state.lots);
    executeOrder(side, state.lots, auto.sl, auto.tp);
  }

  function executeOrder(side, lots, sl = null, tp = null) {
    const entry = side === "BUY" ? currentAsk() : currentBid();
    const margin = calcMargin(lots, entry);
    const freeMargin = getEquity() - getUsedMargin();
    if (margin > freeMargin) {
      showToast(`Insufficient Free Margin (${fmtMoney(freeMargin)} ${state.currency})`);
      return;
    }

    const orderNum = state.nextOrderNum++;
    const pos = {
      id: String(orderNum),
      symbol: state.symbol,
      side,
      lots: Number(lots.toFixed(2)),
      entry: Number(entry.toFixed(cfg().decimals)),
      sl: sl !== null && Number.isFinite(Number(sl)) ? Number(Number(sl).toFixed(cfg().decimals)) : null,
      tp: tp !== null && Number.isFinite(Number(tp)) ? Number(Number(tp).toFixed(cfg().decimals)) : null,
      margin,
      openTime: currentClockMs(),
      lastPnL: 0
    };

    state.positions.unshift(pos);
    saveState();
    syncBackgroundPositionFeeds();
    updateUI();
    renderPositionOverlays();
    showOrderOpenedCard(pos);
  }

  function closePosition(id, reason = "Manual", forcedPrice = null, opts = null) {
    const idx = state.positions.findIndex((p) => p.id === id);
    if (idx === -1) return;
    const pos = state.positions[idx];
    const c = cfg(pos.symbol);
    const bid = currentBid(pos.symbol) || pos.entry;
    const closePrice = forcedPrice !== null
      ? forcedPrice
      : (pos.side === "BUY" ? bid : bid + c.spread);
    const diff = pos.side === "BUY" ? (closePrice - pos.entry) : (pos.entry - closePrice);
    const pnl = diff * pos.lots * c.contractSize;

    state.balance = Math.max(0, state.balance + pnl);
    state.history.unshift({
      ...pos,
      closePrice: Number(closePrice.toFixed(c.decimals)),
      pnl,
      reason,
      closeTime: currentClockMs()
    });
    if (state.history.length > 100) state.history.length = 100;
    state.positions.splice(idx, 1);

    if (selectedPosId === id) clearPositionSelection();
    saveState();
    syncBackgroundPositionFeeds();
    updateClosedMarkers();
    updateUI();
    renderPositionOverlays();
    if (activeDrawerTab) openAccountDrawer(activeDrawerTab);

    const realized = Math.round((Number(pnl) || 0) * 100) / 100;
    if (!opts || !opts.silentAnim) showClosePnLAnim(realized);
    return realized;
  }

  function checkTPSLTriggers() {
    if (!state.positions.length || !lastPrice) return;
    const toClose = [];
    for (const pos of state.positions) {
      if (pos.symbol !== state.symbol) continue;
      if (activeDrag && activeDrag.posId === pos.id) continue;
      const p = pos.side === "BUY" ? currentBid() : currentAsk();
      if (pos.tp !== null) {
        if ((pos.side === "BUY" && p >= pos.tp) || (pos.side === "SELL" && p <= pos.tp)) {
          toClose.push({ id: pos.id, reason: "TP", price: pos.tp });
          continue;
        }
      }
      if (pos.sl !== null) {
        if ((pos.side === "BUY" && p <= pos.sl) || (pos.side === "SELL" && p >= pos.sl)) {
          toClose.push({ id: pos.id, reason: "SL", price: pos.sl });
        }
      }
    }
    toClose.forEach((c) => closePosition(c.id, c.reason, c.price));
  }

  // --- Bottom Selected Position / Confirm TP-SL Bar ---
  function updateBottomMode() {
    const pos = selectedPosId ? state.positions.find((p) => p.id === selectedPosId) : null;
    const tradeBar = document.querySelector(".trade-bar");
    const infoStrip = document.querySelector(".info-strip");
    const panel = $("pos-bottom-panel");
    const topStrip = $("open-top-strip");
    const actionBar = document.querySelector(".action-bar");

    if (!pos) {
      panel.classList.remove("show");
      tradeBar.style.display = "grid";
      infoStrip.style.display = "flex";
      actionBar.style.display = "flex";
      topStrip.classList.toggle("show", state.positions.length > 0);
      return;
    }

    tradeBar.style.display = "none";
    infoStrip.style.display = "none";
    topStrip.classList.remove("show");
    actionBar.style.display = "none";

    const c = cfg(pos.symbol);
    const pnl = calcPosPnL(pos);
    const curP = pos.side === "BUY" ? currentBid(pos.symbol) : currentAsk(pos.symbol);
    const isDirty = Boolean(draftEdit && draftEdit.posId === pos.id && draftEdit.dirty);

    panel.innerHTML = `
      <div class="pbp-order-id">
        <span>#${pos.id}</span>
        <button id="pbp-x" class="pbp-dismiss">&times;</button>
      </div>
      <div class="pbp-row">
        <div class="pbp-left">
          <span class="sym-coin" style="background:${c.coinBg};color:${c.coinColor};width:28px;height:28px;font-size:15px;">${c.coinHtml}</span>
          <div>
            <div class="pbp-sym">${c.short}</div>
            <div class="pbp-sub"><span style="color:${pos.side === "BUY" ? "#38bdf8" : "#f04438"};">${pos.side === "BUY" ? "Buy" : "Sell"} ${pos.lots.toFixed(2)} lot</span> at ${fmtComma(pos.entry, pos.symbol)}</div>
          </div>
        </div>
        <div class="pbp-right">
          <div id="pbp-live-pnl" class="pbp-pnl" style="color:${pnl >= 0 ? "#22c55e" : "#f04438"};">${pnl >= 0 ? "+" : "-"}${Math.abs(pnl).toFixed(2)} ${state.currency}</div>
          <div id="pbp-live-cur" class="pbp-cur">${curP ? fmtComma(curP, pos.symbol) : "--"}</div>
        </div>
      </div>
      <div class="pbp-actions">
        ${isDirty ? `
          <button id="pbp-cancel" class="pbp-btn dark">Cancel</button>
          <button id="pbp-confirm" class="pbp-btn yellow">
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6"><polyline points="20 6 9 17 4 12"/></svg>
            <span>Confirm</span>
          </button>
        ` : `
          <button id="pbp-edit" class="pbp-btn dark">Edit</button>
          <button id="pbp-close-ord" class="pbp-btn dark">
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>
            <span>Close order</span>
          </button>
        `}
      </div>
    `;
    panel.classList.add("show");

    panel.querySelector("#pbp-x").onclick = clearPositionSelection;
    if (isDirty) {
      panel.querySelector("#pbp-cancel").onclick = clearPositionSelection;
      panel.querySelector("#pbp-confirm").onclick = commitDraft;
    } else {
      panel.querySelector("#pbp-edit").onclick = () => openSetSLTPSheet("position", pos.id);
      panel.querySelector("#pbp-close-ord").onclick = () => closePosition(pos.id, "Manual");
    }
  }

  // --- Exact Exness On-Chart Position Pin + Direct Drag TP/SL + Shaded Risk/Reward Zone ---
  function beginDrag(e, pos, kind, origin, captureEl) {
    e.preventDefault();
    e.stopPropagation();
    const d = ensureDraft(pos);
    d.activeDragKind = kind;
    try { captureEl.setPointerCapture(e.pointerId); } catch {}
    activeDrag = { posId: pos.id, kind, pointerId: e.pointerId, startY: e.clientY, moved: false, origin };

    const onMove = (ev) => {
      if (!activeDrag || activeDrag.pointerId !== ev.pointerId) return;
      ev.preventDefault();
      if (Math.abs(ev.clientY - activeDrag.startY) > 5) activeDrag.moved = true;
      const rect = $("chart-container").getBoundingClientRect();
      const y = Math.max(12, Math.min(rect.height - 28, ev.clientY - rect.top));
      const p = mainSeries.coordinateToPrice(y);
      if (p !== null && Number.isFinite(p)) {
        d[kind] = Number(p.toFixed(cfg(pos.symbol).decimals));
        d.dirty = true;
        renderPositionOverlays();
      }
    };

    const onEnd = (ev) => {
      if (!activeDrag || activeDrag.pointerId !== ev.pointerId) return;
      captureEl.removeEventListener("pointermove", onMove);
      captureEl.removeEventListener("pointerup", onEnd);
      captureEl.removeEventListener("pointercancel", onEnd);

      const wasMoved = activeDrag.moved;
      const orig = activeDrag.origin;
      activeDrag = null;
      d.activeDragKind = null;

      if (!wasMoved && orig === "chip") {
        // Quick tap on [TP] or [SL] spawns a smart default level ready to drag or Confirm
        const step = Math.max(cfg(pos.symbol).spread * 12, lastPrice * 0.0022);
        if (kind === "tp") {
          d.tp = Number((pos.side === "BUY" ? pos.entry + step : pos.entry - step).toFixed(cfg(pos.symbol).decimals));
        } else {
          d.sl = Number((pos.side === "BUY" ? pos.entry - step : pos.entry + step).toFixed(cfg(pos.symbol).decimals));
        }
        d.dirty = true;
      }

      updateBottomMode();
      renderPositionOverlays();
    };

    captureEl.addEventListener("pointermove", onMove);
    captureEl.addEventListener("pointerup", onEnd);
    captureEl.addEventListener("pointercancel", onEnd);
  }


  function clampPinInPlot(el, psW, isLeft, desiredOffset, minRightGap) {
    const chartW = $("chart-container").clientWidth || 320;
    const plotStart = isLeft ? psW : 0;
    const plotEnd = isLeft ? chartW : Math.max(120, chartW - psW);
    const maxRight = plotEnd - minRightGap;
    const pinW = el.offsetWidth || 200;
    const targetLeft = plotStart + desiredOffset;

    if (targetLeft + pinW <= maxRight) {
      el.style.left = `${Math.round(targetLeft)}px`;
      el.style.transform = "";
    } else if (pinW <= (maxRight - (plotStart + 4))) {
      el.style.left = `${Math.round(Math.max(plotStart + 4, maxRight - pinW))}px`;
      el.style.transform = "";
    } else {
      const avail = Math.max(90, maxRight - (plotStart + 4));
      const sc = Math.max(0.72, avail / pinW);
      el.style.left = `${Math.round(plotStart + 4)}px`;
      el.style.transform = `scale(${sc.toFixed(3)})`;
    }
  }

  function renderPositionOverlays() {
    const root = $("pos-overlay");
    if (!root || !mainSeries) return;
    if (!state.showOnChart.openPositions) {
      root.innerHTML = "";
      return;
    }

    const fmtLotPin = (v) => String(Number((Number(v) || 0).toFixed(2)));
    const active = state.positions.filter((p) => p.symbol === state.symbol);
    const needed = new Set();
    const psW = getPriceScaleWidth();
    const chartH = $("chart-container").clientHeight;
    const chartW = $("chart-container").clientWidth || 320;
    const isLeft = state.scale.moveLeft;
    const isFull = state.showOnChart.pinStyle === "Full";
    const drawerOpen = !$("draw-bar").classList.contains("collapsed");

    const placedTagYs = [];
    if (lastPrice) {
      const yLive = mainSeries.priceToCoordinate(lastPrice);
      if (yLive !== null && Number.isFinite(yLive)) placedTagYs.push(yLive);
    }

    // 1. Optional Shaded Risk/Reward Zone while dragging TP or SL
    const zoneKey = "drag-zone";
    if (activeDrag && draftEdit) {
      const pos = active.find((p) => p.id === activeDrag.posId);
      const targetPrice = pos ? draftEdit[activeDrag.kind] : null;
      if (pos && targetPrice !== null) {
        const y1 = mainSeries.priceToCoordinate(pos.entry);
        const y2 = mainSeries.priceToCoordinate(targetPrice);
        if (y1 !== null && y2 !== null) {
          needed.add(zoneKey);
          let z = root.querySelector(`[data-key="${zoneKey}"]`);
          if (!z) {
            z = document.createElement("div");
            z.dataset.key = zoneKey;
            root.appendChild(z);
          }
          const top = Math.min(y1, y2);
          const height = Math.max(2, Math.abs(y2 - y1));
          z.className = `drag-zone ${activeDrag.kind}`;
          z.style.left = isLeft ? `${psW}px` : "0";
          z.style.right = isLeft ? "0" : `${psW}px`;
          z.style.transform = `translate3d(0, ${Math.round(top)}px, 0)`;
          z.style.height = `${Math.round(height)}px`;
        }
      }
    }

    // 2. Potential Stop Out line + centered Exness "Stop Out" mask label + solid red axis tag
    if (state.showOnChart.stopOutLine && active.length > 0 && active.length === state.positions.length) {
      const sameDir = active.every((p) => p.side === active[0].side);
      if (sameDir) {
        const totalLots = active.reduce((s, p) => s + p.lots, 0);
        const avgEntry = active.reduce((s, p) => s + p.entry * p.lots, 0) / totalLots;
        const mult = totalLots * cfg().contractSize;
        if (mult > 0) {
          const dist = state.balance / mult;
          const soPrice = active[0].side === "BUY" ? (avgEntry - dist) : (avgEntry + dist);
          const ySO = mainSeries.priceToCoordinate(soPrice);
          if (ySO !== null && Number.isFinite(ySO) && ySO > 14 && ySO < chartH - 28) {
            const soKey = "stopout-line";
            needed.add(soKey);
            let el = root.querySelector(`[data-key="${soKey}"]`);
            if (!el) {
              el = document.createElement("div");
              el.dataset.key = soKey;
              el.className = "ex-track ex-track-stopout";
              el.innerHTML = `<div class="ex-line stopout"></div><span class="ex-so-label">Stop Out</span><div class="ex-axis-tag stopout"></div>`;
              root.appendChild(el);
            }
            let soLbl = el.querySelector(".ex-so-label");
            if (!soLbl) {
              soLbl = document.createElement("span");
              soLbl.className = "ex-so-label";
              soLbl.textContent = "Stop Out";
              el.appendChild(soLbl);
            }
            const ln = el.querySelector(".ex-line");
            const tag = el.querySelector(".ex-axis-tag");
            ln.className = `ex-line stopout ${isLeft ? "left-scale" : ""}`;
            ln.style.left = isLeft ? `${psW}px` : "0";
            ln.style.right = isLeft ? "0" : `${psW}px`;

            soLbl.textContent = "Stop Out";
            if (isLeft) {
              soLbl.style.left = `${psW + 4}px`;
              soLbl.style.right = "auto";
            } else {
              soLbl.style.right = `${psW + 4}px`;
              soLbl.style.left = "auto";
            }

            tag.className = `ex-axis-tag stopout ${isLeft ? "left-scale" : ""}`;
            tag.style.width = `${psW}px`;
            tag.style.setProperty("--dy-tag", "0px");
            tag.textContent = fmtComma(soPrice);
            el.style.transform = `translate3d(0, ${Math.round(ySO)}px, 0)`;
            placedTagYs.push(ySO);
          }
        }
      }
    }

    // 3. Anti-overlap vertical slots for Pins (31px pitch) & Axis Tags (21px pitch)
    const visibleEntries = active
      .map((pos, idx) => ({ pos, idx, yEntry: mainSeries.priceToCoordinate(pos.entry) }))
      .filter((x) => x.yEntry !== null && Number.isFinite(x.yEntry) && x.yEntry > -12 && x.yEntry < chartH - 24);

    const prioritized = [...visibleEntries].sort((a, b) => {
      const aPri = (a.pos.id === selectedPosId || (activeDrag && activeDrag.posId === a.pos.id)) ? -1 : a.idx;
      const bPri = (b.pos.id === selectedPosId || (activeDrag && activeDrag.posId === b.pos.id)) ? -1 : b.idx;
      return aPri - bPri;
    });

    const PIN_H = 31;
    const MAX_PIN_DRIFT = 36;
    const TAG_H = 21;
    const MAX_TAG_DRIFT = 46;
    const placedPinYs = [];
    const layoutById = Object.create(null);

    for (const item of prioritized) {
      const y = item.yEntry;
      let dyPin = 0;
      let pinHidden = true;
      for (const off of [0, -PIN_H, PIN_H, -PIN_H * 2, PIN_H * 2]) {
        if (Math.abs(off) > MAX_PIN_DRIFT) continue;
        const cy = y + off;
        if (cy < 16 || cy > chartH - 36) continue;
        if (placedPinYs.every((py) => Math.abs(py - cy) >= PIN_H)) {
          dyPin = off;
          pinHidden = false;
          placedPinYs.push(cy);
          break;
        }
      }

      let dyTag = 0;
      let tagHidden = true;
      for (const off of [0, -TAG_H, TAG_H, -TAG_H * 2, TAG_H * 2]) {
        if (Math.abs(off) > MAX_TAG_DRIFT) continue;
        const cy = y + off;
        if (cy < 12 || cy > chartH - 30) continue;
        if (placedTagYs.every((ty) => Math.abs(ty - cy) >= TAG_H)) {
          dyTag = off;
          tagHidden = false;
          placedTagYs.push(cy);
          break;
        }
      }

      layoutById[item.pos.id] = { dyPin, pinHidden, dyTag, tagHidden };
    }

    // 4. Shared global geometry anchors (Entry + TP + SL all align on the same vertical columns)
    const plotStart = isLeft ? psW : 0;
    const plotEnd = isLeft ? chartW : Math.max(120, chartW - psW);
    const fixedLeft = Math.round(plotStart + (drawerOpen ? 5 : 14));
    const maxAvailW = Math.max(160, (plotEnd - 6) - fixedLeft);
    const renderedWraps = [];
    const renderedTpsl = [];

    // 5. Render Open Positions + Their TP / SL Lines
    active.forEach((pos) => {
      const effSL = getEffectiveSL(pos);
      const effTP = getEffectiveTP(pos);
      const yEntry = mainSeries.priceToCoordinate(pos.entry);

      if (yEntry !== null && Number.isFinite(yEntry) && yEntry > -12 && yEntry < chartH - 24) {
        const key = `entry-${pos.id}`;
        needed.add(key);
        let el = root.querySelector(`[data-key="${key}"]`);
        if (!el) {
          el = document.createElement("div");
          el.dataset.key = key;
          el.className = "ex-track";
          el.innerHTML = `
            <div class="ex-line"></div>
            <div class="ex-pos-wrap">
              <button class="ex-chip-btn tp"><svg class="ex-chip-svg" width="30" height="28" viewBox="0 0 30 28" aria-hidden="true"><rect x="0.75" y="0.75" width="28.5" height="26.5" rx="4" fill="none" stroke="currentColor" stroke-width="1.15" stroke-dasharray="0.6 2.3" stroke-linecap="round" stroke-opacity="0.9"/></svg><span>TP</span></button>
              <button class="ex-chip-btn sl"><svg class="ex-chip-svg" width="30" height="28" viewBox="0 0 30 28" aria-hidden="true"><rect x="0.75" y="0.75" width="28.5" height="26.5" rx="4" fill="none" stroke="currentColor" stroke-width="1.15" stroke-dasharray="0.6 2.3" stroke-linecap="round" stroke-opacity="0.9"/><line x1="7.5" y1="21.2" x2="22.5" y2="21.2" stroke="currentColor" stroke-width="1.15" stroke-dasharray="2.2 1.8" stroke-opacity="0.95"/></svg><span class="ex-sl-txt">SL</span></button>
              <div class="ex-main-pin">
                <span class="ex-lot-seg"></span>
                <span class="ex-pnl-seg"></span>
                <button class="ex-x-btn" aria-label="Close"><svg width="11" height="11" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.35" stroke-linecap="round"><path d="M2.2 2.2l7.6 7.6M9.8 2.2l-7.6 7.6"/></svg></button>
              </div>
            </div>
            <div class="ex-axis-tag"></div>
          `;

          const tpBtn = el.querySelector(".ex-chip-btn.tp");
          const slBtn = el.querySelector(".ex-chip-btn.sl");
          const mainPin = el.querySelector(".ex-main-pin");
          const closeBtn = el.querySelector(".ex-x-btn");

          tpBtn.addEventListener("pointerdown", (e) => {
            const cur = state.positions.find((x) => x.id === pos.id);
            if (cur) beginDrag(e, cur, "tp", "chip", tpBtn);
          });
          slBtn.addEventListener("pointerdown", (e) => {
            const cur = state.positions.find((x) => x.id === pos.id);
            if (cur) beginDrag(e, cur, "sl", "chip", slBtn);
          });
          mainPin.addEventListener("click", (e) => {
            if (e.target.closest(".ex-x-btn")) return;
            e.stopPropagation();
            if (selectedPosId === pos.id && (!draftEdit || !draftEdit.dirty)) {
              clearPositionSelection();
            } else {
              selectPosition(pos.id);
            }
          });
          closeBtn.addEventListener("click", (e) => {
            e.stopPropagation();
            closePosition(pos.id, "Manual");
          });

          root.appendChild(el);
        }

        const lay = layoutById[pos.id] || { dyPin: 0, pinHidden: false, dyTag: 0, tagHidden: false };
        const sideCls = pos.side === "BUY" ? "entry-buy" : "entry-sell";
        const ln = el.querySelector(".ex-line");
        ln.className = `ex-line ${sideCls} ${isLeft ? "left-scale" : ""}`;
        ln.style.left = isLeft ? `${psW}px` : "0";
        ln.style.right = isLeft ? "0" : `${psW}px`;

        const wrap = el.querySelector(".ex-pos-wrap");
        wrap.className = `ex-pos-wrap ${isLeft ? "left-scale" : ""} ${isFull ? "pin-full" : "pin-compact"} ${lay.pinHidden ? "is-buried" : ""}`;

        const tpChip = el.querySelector(".ex-chip-btn.tp");
        const slChip = el.querySelector(".ex-chip-btn.sl");
        tpChip.style.display = (state.showOnChart.tpslLines && effTP === null) ? "inline-flex" : "none";
        slChip.style.display = (state.showOnChart.tpslLines && effSL === null) ? "inline-flex" : "none";

        const mainPin = el.querySelector(".ex-main-pin");
        const hasChips = state.showOnChart.tpslLines && (effTP === null || effSL === null);
        mainPin.className = `ex-main-pin ${pos.side === "BUY" ? "buy" : "sell"} ${hasChips ? "has-chips" : ""}`;

        const pnl = (tradeSnap && tradeSnap.byId[pos.id]) ? tradeSnap.byId[pos.id].pnl : calcPosPnL(pos);
        el.querySelector(".ex-lot-seg").textContent = `${pos.side === "BUY" ? "" : "-"}${fmtLotPin(pos.lots)}`;
        const pnlEl = el.querySelector(".ex-pnl-seg");
        pnlEl.textContent = isFull ? fmtSignedUSD(pnl) : fmtCompactPnL(pnl);
        pnlEl.className = `ex-pnl-seg ${pnl >= 0 ? "profit" : "loss"}`;

        wrap.style.left = `${fixedLeft}px`;
        wrap.style.setProperty("--dy-pin", `${Math.round(lay.dyPin)}px`);
        if (!lay.pinHidden) renderedWraps.push(wrap);

        const tag = el.querySelector(".ex-axis-tag");
        tag.className = `ex-axis-tag ${sideCls} ${isLeft ? "left-scale" : ""} ${lay.tagHidden ? "is-buried" : ""}`;
        tag.style.width = `${psW}px`;
        tag.style.setProperty("--dy-tag", `${Math.round(lay.dyTag)}px`);
        tag.textContent = fmtComma(pos.entry, pos.symbol);

        el.style.zIndex = pos.id === selectedPosId ? "15" : (lay.pinHidden ? "2" : "8");
        el.style.transform = `translate3d(0, ${Math.round(yEntry)}px, 0)`;
      }

      if (state.showOnChart.tpslLines) {
        if (effSL !== null) {
          const ySL = mainSeries.priceToCoordinate(effSL);
          if (ySL !== null && Number.isFinite(ySL) && ySL > -12 && ySL < chartH - 24) {
            const pEl = renderTPSLTrack(root, needed, pos, "sl", effSL, ySL, psW, isLeft, isFull, fixedLeft);
            if (pEl) renderedTpsl.push(pEl);
          }
        }
        if (effTP !== null) {
          const yTP = mainSeries.priceToCoordinate(effTP);
          if (yTP !== null && Number.isFinite(yTP) && yTP > -12 && yTP < chartH - 24) {
            const pEl = renderTPSLTrack(root, needed, pos, "tp", effTP, yTP, psW, isLeft, isFull, fixedLeft);
            if (pEl) renderedTpsl.push(pEl);
          }
        }
      }
    });

    // 6. Measure natural content widths & unify columns cleanly at 100% crisp font size
    const allPins = [...renderedWraps, ...renderedTpsl];
    if (allPins.length) {
      root.style.setProperty("--col-lot-w", "auto");
      root.style.setProperty("--col-pnl-w", "auto");

      let maxLotW = 38;
      let maxPnlW = isFull ? 76 : 52;

      for (const w of renderedWraps) {
        const lEl = w.querySelector(".ex-lot-seg");
        const pEl = w.querySelector(".ex-pnl-seg");
        if (lEl) maxLotW = Math.max(maxLotW, Math.ceil(lEl.offsetWidth));
        if (pEl) maxPnlW = Math.max(maxPnlW, Math.ceil(pEl.offsetWidth));
      }
      for (const p of renderedTpsl) {
        const lEl = p.querySelector(".ex-tpsl-left");
        const mEl = p.querySelector(".ex-tpsl-mid");
        if (lEl) maxLotW = Math.max(maxLotW, Math.ceil(lEl.offsetWidth));
        if (mEl) maxPnlW = Math.max(maxPnlW, Math.ceil(mEl.offsetWidth));
      }

      root.style.setProperty("--col-lot-w", `${maxLotW}px`);
      root.style.setProperty("--col-pnl-w", `${maxPnlW}px`);

      let maxTotalW = 0;
      for (const w of renderedWraps) {
        maxTotalW = Math.max(maxTotalW, w.offsetWidth || 0);
      }
      // Keep 1.0 (100% crisp text) whenever it fits; only gently scale down if huge PnL overflows
      const sc = maxTotalW > maxAvailW ? Math.max(0.86, maxAvailW / maxTotalW) : 1;
      const scStr = sc.toFixed(3);
      for (const elPin of allPins) {
        elPin.style.setProperty("--pin-sc", scStr);
      }
    }

    Array.from(root.children).forEach((child) => {
      if (!needed.has(child.dataset.key)) child.remove();
    });
  }

  function renderTPSLTrack(root, needed, pos, kind, priceVal, yCoord, psW, isLeft, isFull, fixedLeft) {
    const fmtLotPin = (v) => String(Number((Number(v) || 0).toFixed(2)));
    const key = `${kind}-${pos.id}`;
    needed.add(key);
    let el = root.querySelector(`[data-key="${key}"]`);
    if (!el) {
      el = document.createElement("div");
      el.dataset.key = key;
      el.className = "ex-track";
      el.innerHTML = `
        <div class="ex-line ${kind}"></div>
        <div class="ex-tpsl-pin ${kind}">
          <span class="ex-tpsl-left"></span>
          <span class="ex-tpsl-mid"></span>
          <button class="ex-tpsl-x" aria-label="Remove"><svg width="11" height="11" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.35" stroke-linecap="round"><path d="M2.2 2.2l7.6 7.6M9.8 2.2l-7.6 7.6"/></svg></button>
        </div>
        <div class="ex-axis-tag ${kind}"></div>
      `;

      const pin = el.querySelector(".ex-tpsl-pin");
      pin.addEventListener("pointerdown", (e) => {
        if (e.target.closest(".ex-tpsl-x")) return;
        const cur = state.positions.find((x) => x.id === pos.id);
        if (cur) beginDrag(e, cur, kind, "pin", pin);
      });

      el.querySelector(".ex-tpsl-x").addEventListener("click", (e) => {
        e.stopPropagation();
        const cur = state.positions.find((x) => x.id === pos.id);
        if (!cur) return;
        if (draftEdit && draftEdit.posId === cur.id && draftEdit.dirty) {
          draftEdit[kind] = null;
          renderPositionOverlays();
          updateBottomMode();
        } else {
          cur[kind] = null;
          saveState();
          renderPositionOverlays();
          showPositionModifiedCard(cur);
        }
      });

      root.appendChild(el);
    }

    const ln = el.querySelector(".ex-line");
    ln.className = `ex-line ${kind} ${isLeft ? "left-scale" : ""}`;
    ln.style.left = isLeft ? `${psW}px` : "0";
    ln.style.right = isLeft ? "0" : `${psW}px`;

    const pin = el.querySelector(".ex-tpsl-pin");
    const isActivelyDraggingThis = Boolean(activeDrag && activeDrag.posId === pos.id && activeDrag.kind === kind);
    pin.className = `ex-tpsl-pin ${kind} ${isLeft ? "left-scale" : ""} ${isFull ? "pin-full" : "pin-compact"} ${isActivelyDraggingThis ? "dragging" : ""}`;

    const proj = calcProjectedPnL(pos, priceVal);
    el.querySelector(".ex-tpsl-left").textContent = (isActivelyDraggingThis || !isFull)
      ? kind.toUpperCase()
      : fmtLotPin(pos.lots);
    el.querySelector(".ex-tpsl-mid").textContent = isFull ? fmtSignedUSD(proj) : fmtCompactPnL(proj);
    el.querySelector(".ex-tpsl-x").style.display = isActivelyDraggingThis ? "none" : "inline-flex";

    // Align SL/TP pin right along the unified main-pin column
    const baseLeft = Number.isFinite(fixedLeft) ? fixedLeft : (isLeft ? psW + 10 : 10);
    pin.style.left = `${Math.round(baseLeft + 66)}px`;

    const tag = el.querySelector(".ex-axis-tag");
    tag.className = `ex-axis-tag ${kind} ${isLeft ? "left-scale" : ""}`;
    tag.style.width = `${psW}px`;
    tag.style.setProperty("--dy-tag", "0px");
    tag.textContent = fmtComma(priceVal, pos.symbol);

    el.style.zIndex = isActivelyDraggingThis ? "18" : "10";
    el.style.transform = `translate3d(0, ${Math.round(yCoord)}px, 0)`;
    return pin;
  }

  // --- Binance Vision Public Data Fetchers ---
  function aggregateBars(rawBars, bucketSec) {
    const out = [];
    for (const b of rawBars) {
      const t = Math.floor(b.time / bucketSec) * bucketSec;
      const last = out[out.length - 1];
      if (!last || last.time !== t) {
        out.push({ time: t, open: b.open, high: b.high, low: b.low, close: b.close });
      } else {
        if (b.high > last.high) last.high = b.high;
        if (b.low < last.low) last.low = b.low;
        last.close = b.close;
      }
    }
    return out;
  }

  async function fetchRawKlines(symbol, interval, limit = 300, endTime = null, startTime = null) {
    const fetchJson = async (url, timeoutMs = 4500) => {
      const ctrl = new AbortController();
      const tid = setTimeout(() => ctrl.abort(), timeoutMs);
      try {
        const res = await fetch(url, { signal: ctrl.signal, cache: "no-store" });
        if (!res.ok) return null;
        return await res.json();
      } catch {
        return null;
      } finally {
        clearTimeout(tid);
      }
    };

    const symUp = String(symbol || "BTCUSDT").toUpperCase().replace(/[^A-Z0-9]/g, "");
    const baseAsset = symUp.replace(/(USDT|USDC|USD)$/, "") || "BTC";

    const cleanBars = (arr) => {
      if (!Array.isArray(arr) || !arr.length) return null;
      const out = arr
        .filter((b) => Number.isFinite(b.time) && Number.isFinite(b.open) && Number.isFinite(b.high) && Number.isFinite(b.low) && Number.isFinite(b.close) && b.close > 0)
        .sort((a, b) => a.time - b.time);
      const dedup = [];
      for (const b of out) {
        if (!dedup.length || dedup[dedup.length - 1].time !== b.time) dedup.push(b);
        else dedup[dedup.length - 1] = b;
      }
      return dedup.length ? dedup : null;
    };

    // Exact same Binance exchange across official CDN/mirror endpoints (100% identical OHLCV)
    const fetchBinanceOnly = async () => {
      const mirrors = [
        "https://data-api.binance.vision/api/v3/klines",
        "https://api1.binance.com/api/v3/klines",
        "https://api3.binance.com/api/v3/klines",
        "https://api.binance.com/api/v3/klines"
      ];
      const reqs = mirrors.map(async (base) => {
        let url = base + "?symbol=" + encodeURIComponent(symUp) + "&interval=" + encodeURIComponent(interval) + "&limit=" + limit;
        if (startTime !== null) url += "&startTime=" + startTime;
        if (endTime !== null) url += "&endTime=" + endTime;
        const raw = await fetchJson(url, 4200);
        if (!Array.isArray(raw) || !raw.length) throw new Error("empty");
        const parsed = cleanBars(raw.map((k) => ({
          time: Math.floor(k[0] / 1000),
          open: parseFloat(k[1]),
          high: parseFloat(k[2]),
          low: parseFloat(k[3]),
          close: parseFloat(k[4])
        })));
        if (!parsed) throw new Error("invalid");
        return parsed;
      });
      return await Promise.any(reqs);
    };

    // Strict Single Backup Exchange (used ONLY if all Binance mirrors are blocked)
    const fetchBackupSingle = async () => {
      const m = /^([0-9]+)([mhdw])$/.exec(String(interval || "1m").toLowerCase());
      if (!m) throw new Error("unsupported-tf");
      const n = parseInt(m[1], 10), u = m[2];
      let ep = "histominute", agg = n;
      if (u === "h") { ep = "histohour"; agg = n; }
      else if (u === "d") { ep = "histoday"; agg = n; }
      else if (u === "w") { ep = "histoday"; agg = n * 7; }
      const fsym = baseAsset === "XAU" || baseAsset === "GOLD" ? "PAXG" : baseAsset;
      const reqLim = Math.min(2000, Math.max(limit, 120));
      let url = "https://min-api.cryptocompare.com/data/v2/" + ep + "?fsym=" + encodeURIComponent(fsym) + "&tsym=USD&limit=" + reqLim + "&aggregate=" + agg;
      if (endTime !== null) url += "&toTs=" + Math.floor(endTime / 1000);
      const data = await fetchJson(url, 5000);
      const rows = data && data.Data && Array.isArray(data.Data.Data) ? data.Data.Data : null;
      if (!rows || !rows.length) throw new Error("backup-empty");
      const parsed = cleanBars(rows.map((r) => ({
        time: Number(r.time),
        open: Number(r.open),
        high: Number(r.high),
        low: Number(r.low),
        close: Number(r.close)
      })));
      if (!parsed) throw new Error("backup-invalid");
      return parsed.slice(-limit);
    };

    const provider = window.__TP_LOCKED_EXCHANGE || null;

    // 1. Always prefer Binance (or stick strictly to Binance if locked)
    if (!provider || provider === "binance") {
      try {
        const bBars = await fetchBinanceOnly();
        window.__TP_LOCKED_EXCHANGE = "binance";
        if (endTime === null && startTime === null) {
          try { localStorage.setItem("tp_kline_binance_" + symUp + "_" + interval, JSON.stringify(bBars.slice(-260))); } catch {}
        }
        return bBars;
      } catch {
        if (provider === "binance") {
          // Never mix another exchange into an active Binance session
          try {
            const c = JSON.parse(localStorage.getItem("tp_kline_binance_" + symUp + "_" + interval) || "[]");
            if (Array.isArray(c) && c.length && endTime === null && startTime === null) return c;
          } catch {}
        }
      }
    }

    // 2. Fallback ONLY if Binance is completely unreachable -> lock entire session to single backup
    try {
      const fbBars = await fetchBackupSingle();
      if (window.__TP_LOCKED_EXCHANGE !== "cryptocompare") {
        window.__TP_LOCKED_EXCHANGE = "cryptocompare";
        try { if (typeof showToast === "function") showToast("Binance blocked • Locked to Backup Feed"); } catch {}
      }
      return fbBars;
    } catch {}

    return [];
  }

  async function fetchKlines(symbol, interval, limit = 300, endTime = null, startTime = null) {
    if (BINANCE_NATIVE_TF.has(interval)) {
      return fetchRawKlines(symbol, interval, limit, endTime, startTime);
    }
    const tfSec = TF_SEC[interval] || 60;
    let base = "1m", factor = Math.max(1, Math.round(tfSec / 60));
    if (tfSec < 60) { base = "1s"; factor = Math.max(1, tfSec); }
    else if (tfSec >= 86400 && tfSec % 86400 === 0) { base = "1d"; factor = Math.max(1, Math.round(tfSec / 86400)); }
    else if (tfSec >= 3600 && tfSec % 3600 === 0) { base = "1h"; factor = Math.max(1, Math.round(tfSec / 3600)); }
    else if (tfSec % 900 === 0) { base = "15m"; factor = Math.max(1, Math.round(tfSec / 900)); }
    else if (tfSec % 300 === 0) { base = "5m"; factor = Math.max(1, Math.round(tfSec / 300)); }

    const rawLimit = Math.min(1000, Math.max(limit * factor, 300));
    const raw = await fetchRawKlines(symbol, base, rawLimit, endTime, startTime);
    if (!raw.length) return [];
    const agg = aggregateBars(raw, tfSec);
    return agg.length > limit ? agg.slice(-limit) : agg;
  }

  async function fetchAggTrades(symbol, { startTime = null, fromId = null, limit = 1000 } = {}) {
    const bases = [
      "https://data-api.binance.vision/api/v3/aggTrades",
      "https://api.binance.com/api/v3/aggTrades"
    ];
    for (const base of bases) {
      try {
        let url = `${base}?symbol=${symbol}&limit=${limit}`;
        if (fromId !== null) url += `&fromId=${fromId}`;
        else if (startTime !== null) url += `&startTime=${startTime}`;
        const res = await fetch(url);
        if (!res.ok) continue;
        const raw = await res.json();
        if (Array.isArray(raw) && raw.length) {
          return raw.map((t) => ({ id: Number(t.a), p: parseFloat(t.p), T: Number(t.T) }));
        }
      } catch {}
    }
    return [];
  }

  function synthesizeTicksFrom1m(candles) {
    const out = [];
    for (const c of candles) {
      const baseMs = c.time * 1000;
      const pts = c.close >= c.open
        ? [c.open, c.low, c.high, c.close]
        : [c.open, c.high, c.low, c.close];
      const steps = 30;
      for (let i = 0; i < steps; i++) {
        const u = (i / (steps - 1)) * 3;
        const seg = Math.min(2, Math.floor(u));
        const frac = u - seg;
        const base = pts[seg] + (pts[seg + 1] - pts[seg]) * frac;
        const jitter = (Math.random() - 0.5) * (c.high - c.low) * 0.06;
        const p = Math.max(c.low, Math.min(c.high, base + jitter));
        out.push({ id: null, p, T: baseMs + i * 2000 });
      }
    }
    return out;
  }

  // --- Live WebSocket Feed ---
  function stopWS() {
    if (ws) { try { ws.close(); } catch {} ws = null; }
  }

  function startWS(symbol, seq) {
    stopWS();
    if (replay.active) return;
    syncBackgroundPositionFeeds();
    try {
      const sock = new WebSocket(`wss://data-stream.binance.vision/ws/${symbol.toLowerCase()}@aggTrade`);
      ws = sock;
      sock.onmessage = (ev) => {
        if (seq !== loadSeq || replay.active) return;
        const d = JSON.parse(ev.data);
        const price = parseFloat(d.p);
        const tsMs = Number(d.T) || Date.now();
        if (Number.isFinite(price)) {
          applyTickToBars(price, tsMs);
          flushTickVisuals();
        }
      };
    } catch {}
  }

  function applyTickToBars(price, tsMs) {
    lastPrice = price;
    symbolPrices[state.symbol] = price;
    const sec = TF_SEC[state.tf];
    const barTime = Math.floor(tsMs / 1000 / sec) * sec;

    if (!bars.length || barTime > bars[bars.length - 1].time) {
      prevClose = bars.length ? bars[bars.length - 1].close : price;
      bars.push({ time: barTime, open: price, high: price, low: price, close: price });
    } else {
      const last = bars[bars.length - 1];
      last.close = price;
      if (price > last.high) last.high = price;
      if (price < last.low) last.low = price;
    }
    checkTPSLTriggers();
  }

  function flushTickVisuals() {
    if (bars.length) updateSeriesLastBar(bars[bars.length - 1]);
    updatePriceLines();
    updateUI();
    updateCountdownBadge();
    renderPositionOverlays();
  }

  async function loadChart() {
    const seq = ++loadSeq;
    stopWS();
    replay.active = false;
    replay.playing = false;
    replay.cutMode = false;
    $("cut-banner").classList.remove("show");
    updateReplayUI();

    $("chart-loader").textContent = "Loading market data...";
    $("chart-loader").classList.add("show");
    updateUI();

    const data = await fetchKlines(state.symbol, state.tf, 300);
    if (seq !== loadSeq) return;
    $("chart-loader").classList.remove("show");

    if (!data.length) {
      showToast("Data load nahi hua, internet check karein");
      return;
    }

    bars = data;
    lastPrice = bars[bars.length - 1].close;
    symbolPrices[state.symbol] = lastPrice;
    prevClose = bars.length > 1 ? bars[bars.length - 2].close : lastPrice;
    chart.applyOptions({ timeScale: { secondsVisible: (TF_SEC[state.tf] || 60) < 60 } });
    setSeriesData(bars);
    chart.timeScale().scrollToRealTime();
    updatePriceLines();
    updateUI();
    updateCountdownBadge();
    renderPositionOverlays();
    startWS(state.symbol, seq);
  }

  // --- Zero-Gap Bar Replay Engine ---
  async function startReplayOffset(minutesAgo) {
    const tfMs = TF_SEC[state.tf] * 1000;
    const snappedMs = Math.floor((Date.now() - minutesAgo * 60 * 1000) / tfMs) * tfMs;
    await startReplayAtMs(snappedMs);
  }

  async function startReplayAtMs(startMs) {
    const rSeq = ++replay.seq;
    loadSeq++;
    stopWS();
    if (bgWs) { try { bgWs.close(); } catch {} bgWs = null; bgWsKey = ""; }

    replay.active = true;
    replay.playing = false;
    replay.cutMode = false;
    replay.endOfData = false;
    replay.fetchingMore = false;
    replay.ticks = [];
    replay.tickIdx = 0;

    $("cut-banner").classList.remove("show");
    $("replay-status").textContent = "Loading real historical ticks...";
    $("chart-loader").textContent = "Loading replay ticks...";
    $("chart-loader").classList.add("show");
    updateReplayUI();

    const tfSec = TF_SEC[state.tf];
    const startBarSec = Math.floor(startMs / 1000 / tfSec) * tfSec;
    const startBarMs = startBarSec * 1000;

    const histBars = await fetchKlines(state.symbol, state.tf, 260, startBarMs - 1);
    if (rSeq !== replay.seq) return;
    bars = histBars;

    const currentMinMs = Math.floor(startMs / 60000) * 60000;
    if (currentMinMs > startBarMs) {
      const part1m = await fetchKlines(state.symbol, "1m", 60, currentMinMs - 1, startBarMs);
      if (rSeq !== replay.seq) return;
      if (part1m.length) {
        const partial = {
          time: startBarSec,
          open: part1m[0].open,
          high: Math.max(...part1m.map((b) => b.high)),
          low: Math.min(...part1m.map((b) => b.low)),
          close: part1m[part1m.length - 1].close
        };
        bars.push(partial);
        lastPrice = partial.close;
        symbolPrices[state.symbol] = lastPrice;
      }
    }

    const tickStartMs = Math.max(startBarMs, currentMinMs);
    let ticks = await fetchAggTrades(state.symbol, { startTime: tickStartMs, limit: 1000 });
    if (rSeq !== replay.seq) return;

    if (!ticks.length) {
      const fallback1m = await fetchKlines(state.symbol, "1m", 180, null, tickStartMs);
      if (rSeq !== replay.seq) return;
      ticks = synthesizeTicksFrom1m(fallback1m);
    }

    $("chart-loader").classList.remove("show");

    if (!bars.length && !ticks.length) {
      showToast("Replay data nahi mila");
      loadChart();
      return;
    }

    replay.ticks = ticks;
    replay.tickIdx = 0;

    if (ticks.length) {
      while (replay.tickIdx < ticks.length && ticks[replay.tickIdx].T <= startMs) {
        const t = ticks[replay.tickIdx++];
        applyTickToBars(t.p, t.T);
      }
      if (replay.tickIdx === 0) {
        const t0 = ticks[0];
        if (bars.length && bars[bars.length - 1].time < startBarSec) {
          const prevC = bars[bars.length - 1].close;
          bars.push({
            time: startBarSec,
            open: prevC,
            high: Math.max(prevC, t0.p),
            low: Math.min(prevC, t0.p),
            close: t0.p
          });
          lastPrice = t0.p;
          symbolPrices[state.symbol] = t0.p;
        } else {
          applyTickToBars(t0.p, t0.T);
        }
        replay.tickIdx = 1;
        replay.simClockMs = Math.max(startMs, t0.T);
      } else {
        replay.simClockMs = startMs;
      }
    } else if (bars.length) {
      lastPrice = bars[bars.length - 1].close;
      symbolPrices[state.symbol] = lastPrice;
      replay.simClockMs = startMs;
    }

    prevClose = bars.length > 1 ? bars[bars.length - 2].close : lastPrice;
    setSeriesData(bars);
    chart.timeScale().scrollToRealTime();
    updatePriceLines();
    updateUI();
    tickClock();
    updateCountdownBadge();
    renderPositionOverlays();
    updateReplayUI();

    const modeLbl = ticks.length && ticks[0].id !== null ? "Real ticks" : "1m ticks";
    $("replay-status").textContent = `${modeLbl} ready (${ticks.length} buffered)`;
    showToast(`Replay ready (${cfg().short})`);
  }

  async function prefetchMoreTicks() {
    if (replay.fetchingMore || replay.endOfData || !replay.ticks.length) return;
    if (replay.ticks.length - replay.tickIdx > 400) return;

    const lastTick = replay.ticks[replay.ticks.length - 1];
    if (lastTick.id === null || lastTick.T >= Date.now() - 1500) {
      replay.endOfData = true;
      return;
    }

    const rSeq = replay.seq;
    replay.fetchingMore = true;
    const more = await fetchAggTrades(state.symbol, { fromId: lastTick.id + 1, limit: 1000 });
    if (rSeq !== replay.seq) return;

    if (more.length) {
      const nowMs = Date.now();
      const valid = more.filter((t) => t.T <= nowMs);
      if (valid.length) replay.ticks.push(...valid);
      if (valid.length < more.length || more[more.length - 1].T >= nowMs - 1500) {
        replay.endOfData = true;
      }
    } else {
      replay.endOfData = true;
    }
    replay.fetchingMore = false;
  }

  function replayFrame(nowMs) {
    if (replay.active && replay.playing) {
      if (!replay.lastFrameMs) replay.lastFrameMs = nowMs;
      const dt = Math.min(100, nowMs - replay.lastFrameMs);
      replay.lastFrameMs = nowMs;

      const speed = SPEEDS[replay.speedIdx];
      replay.simClockMs += dt * speed;

      let processed = 0;
      while (replay.tickIdx < replay.ticks.length && replay.ticks[replay.tickIdx].T <= replay.simClockMs) {
        const t = replay.ticks[replay.tickIdx++];
        applyTickToBars(t.p, t.T);
        processed++;
      }

      if (processed > 0) {
        flushTickVisuals();
        $("replay-status").textContent = `Playing ${speed}x · ${replay.tickIdx}/${replay.ticks.length} ticks`;
      }

      prefetchMoreTicks();

      if (replay.tickIdx >= replay.ticks.length && replay.endOfData) {
        replay.playing = false;
        updateReplayUI();
        $("replay-status").textContent = "Reached live market";
        showToast("Replay live time tak pahunch gaya");
      }
    } else {
      replay.lastFrameMs = nowMs;
    }

    updateCountdownBadge();
    renderPositionOverlays();
    window.TradingProDrawings?.render();
    requestAnimationFrame(replayFrame);
  }

  function updateReplayUI() {
    $("btn-replay").classList.toggle("active", replay.active);
    $("btn-replay-play").innerHTML = replay.playing ? "&#10074;&#10074; Pause" : "&#9654; Play";
    $("btn-replay-speed").textContent = `${SPEEDS[replay.speedIdx]}x`;
  }

  // --- UI Sync ---
  function updateUI() {
    const c = cfg();
    const lq = (!replay.active && window.__TP_LIVE_QUOTE && !window.__TP_LIVE_QUOTE.mismatch && window.__TP_LIVE_QUOTE.bid > 0) ? window.__TP_LIVE_QUOTE : null;
    const bid = lq ? lq.bid : lastPrice;
    const ask = lq ? lq.ask : (lastPrice + c.spread);
    const { up, down } = candleColors();
    const snap = computeTradeSnapshot();
    const equity = snap.equity;
    const totalPnL = snap.totalPnL;
    const openCnt = snap.openCount;
    const profCnt = snap.profCount;

    const badge = $("acc-badge");
    if (badge) { badge.className = "acc-badge " + (state.badgeMode === "demo" ? "" : state.badgeMode); }
    if (badge) { badge.textContent = state.badgeMode === "real" ? "Real" : "Demo"; }
    $("header-equity").textContent = `${fmtMoney(equity)} ${state.currency}`;
    $("btn-oneclick").classList.toggle("on", state.oneClick);

    // Top Open Positions Strip (0ms Synced — hides Close Profitable cleanly when 0)
    const topStrip = $("open-top-strip");
    const closeProfBtn = $("btn-close-prof");
    if (openCnt > 0 && !selectedPosId) {
      topStrip.classList.add("show");
      $("ots-count").textContent = String(openCnt);
      $("ots-all-cnt").textContent = String(openCnt);
      $("ots-prof-cnt").textContent = String(profCnt);
      closeProfBtn.classList.toggle("is-hidden", profCnt === 0);
      closeProfBtn.disabled = profCnt === 0;
      const closeAllBtn = $("btn-close-all");
      if (closeAllBtn) {
        closeAllBtn.classList.remove("is-hidden");
        closeAllBtn.disabled = false;
        closeAllBtn.hidden = false;
      }
      const pnlEl = $("ots-pnl");
      const sign = totalPnL > 0 ? "+" : totalPnL < 0 ? "-" : "";
      pnlEl.textContent = `${sign}${Math.abs(totalPnL).toFixed(2)} ${state.currency}`;
      pnlEl.style.color = totalPnL > 0 ? "#5ac778" : totalPnL < 0 ? "#f04438" : "#cfd8e0";
    } else {
      topStrip.classList.remove("show");
      closeProfBtn.classList.add("is-hidden");
    }

    // Selected Position Bottom Panel live update
    if (selectedPosId) {
      const sp = state.positions.find((p) => p.id === selectedPosId);
      if (sp) {
        const pnl = calcPosPnL(sp);
        const curP = sp.side === "BUY" ? currentBid(sp.symbol) : currentAsk(sp.symbol);
        const lp = $("pbp-live-pnl");
        const lc = $("pbp-live-cur");
        if (lp) {
          lp.textContent = `${pnl >= 0 ? "+" : "-"}${Math.abs(pnl).toFixed(2)} ${state.currency}`;
          lp.style.color = pnl >= 0 ? "#22c55e" : "#f04438";
        }
        if (lc && curP) lc.textContent = fmtComma(curP, sp.symbol);
      }
    }

    // Auto SL / TP pill look
    const sltpBtn = $("btn-set-sltp");
    if (state.autoSLTP.enabled) {
      sltpBtn.innerHTML = `<span class="sltp-on-chip"><span class="sltp-dot on"></span>On</span><span>Auto SL / TP</span>`;
    } else {
      sltpBtn.innerHTML = `<span class="sltp-dot"></span><span>Set SL / TP</span>`;
    }

    const coin = $("sym-coin");
    coin.style.background = c.coinBg;
    coin.style.color = c.coinColor;
    coin.innerHTML = c.coinHtml;
    $("sym-label").textContent = c.short;
    $("sym-tf").textContent = TF_SHORT[state.tf];

    const curBar = bars.length ? bars[bars.length - 1] : null;
    const isUp = curBar ? curBar.close >= curBar.open : bid >= prevClose;
    const spEl = $("sym-price");
    spEl.textContent = bid ? fmtComma(bid) : "--";
    spEl.style.color = isUp ? up : down;

    $("sell-price").textContent = bid ? fmtRaw(bid) : "--";
    $("buy-price").textContent = bid ? fmtRaw(ask) : "--";
    $("lot-val").textContent = state.lots.toFixed(2);

    const fee = (state.lots * c.feePerLot).toFixed(2);
    const margin = bid ? calcMargin(state.lots, ask).toFixed(2) : "0.00";
    if (!window.OrderInfoEngine && $("info-text")) {
      $("info-text").textContent = `Spread: ${c.spread.toFixed(2)} | Fees: ~ ${fee} ${state.currency} | Margin: ${margin} ${state.currency} (1:${state.leverage})`;
    }

    updateLiveDrawerNumbers();
  }

  function updateLiveDrawerNumbers() {
    if (!activeDrawerTab) return;
    const sh = $("sheet");
    if (!sh) return;
    const eq = getEquity();
    const used = getUsedMargin();
    const free = Math.max(0, eq - used);
    const ml = used > 0 ? ((eq / used) * 100).toFixed(1) + "%" : "-";
    const totalPnl = getTotalPnL();

    const setTxt = (sel, txt, color = null) => {
      const n = sh.querySelector(sel);
      if (n) { n.textContent = txt; if (color) n.style.color = color; }
    };
    setTxt("[data-live-eq]", `${fmtMoney(eq)} ${state.currency}`);
    setTxt("[data-live-margin]", `${fmtMoney(used)} / ${fmtMoney(free)} ${state.currency}`);
    setTxt("[data-live-ml]", ml);
    setTxt("[data-live-pnl]", `${totalPnl >= 0 ? "+" : ""}${fmtMoney(totalPnl)} ${state.currency}`, totalPnl >= 0 ? "#4ade80" : "#f87171");

    state.positions.forEach((p) => {
      const pnl = calcPosPnL(p);
      setTxt(`[data-pos-pnl="${p.id}"]`, `${pnl >= 0 ? "+" : ""}${fmtMoney(pnl)} ${state.currency}`, pnl >= 0 ? "#4ade80" : "#f87171");
      const curP = p.side === "BUY" ? currentBid(p.symbol) : currentAsk(p.symbol);
      if (curP) setTxt(`[data-pos-cur="${p.id}"]`, fmtComma(curP, p.symbol));
    });
  }

  // --- Account & Positions Drawer ---
  function openAccountDrawer(tab = "open") {
    const eq = getEquity();
    const used = getUsedMargin();
    const free = Math.max(0, eq - used);
    const ml = used > 0 ? ((eq / used) * 100).toFixed(1) + "%" : "-";
    const totalPnl = getTotalPnL();

    openSheet(`
      <div class="sheet-head">
        <h3 class="sheet-title">Account &amp; Positions</h3>
        <button class="sheet-close">&times;</button>
      </div>
      <div class="sheet-body" style="padding-bottom:8px;">
        <div class="pos-card">
          <div class="pos-card-mid"><span>Balance</span><strong style="color:#fff;">${fmtMoney(state.balance)} ${state.currency}</strong></div>
          <div class="pos-card-mid"><span>Equity</span><strong data-live-eq style="color:#fff;">${fmtMoney(eq)} ${state.currency}</strong></div>
          <div class="pos-card-mid"><span>Floating P/L</span><strong data-live-pnl style="color:${totalPnl >= 0 ? "#4ade80" : "#f87171"};">${totalPnl >= 0 ? "+" : ""}${fmtMoney(totalPnl)} ${state.currency}</strong></div>
          <div class="pos-card-mid"><span>Margin / Free</span><span data-live-margin>${fmtMoney(used)} / ${fmtMoney(free)} ${state.currency}</span></div>
          <div class="pos-card-mid"><span>Margin Level</span><span data-live-ml>${ml}</span></div>
        </div>
      </div>
      <div class="tabs">
        <button class="tab-btn ${tab === "open" ? "active" : ""}" data-tab="open">Open (${state.positions.length})</button>
        <button class="tab-btn ${tab === "closed" ? "active" : ""}" data-tab="closed">Closed (${state.history.length})</button>
      </div>
      <div id="pos-list-body" class="sheet-body"></div>
    `, (sh) => {
      sh.querySelector(".sheet-close").onclick = closeSheet;
      sh.querySelectorAll(".tab-btn").forEach((b) => b.onclick = () => openAccountDrawer(b.dataset.tab));
      const listEl = sh.querySelector("#pos-list-body");

      if (tab === "open") {
        if (!state.positions.length) {
          listEl.innerHTML = `<div style="text-align:center;color:#8b9aa6;padding:18px 0;font-size:13.5px;">No open positions</div>
            <button id="btn-acc-settings" class="btn-dark">Account Settings (Balance / Demo-Real)</button>`;
          listEl.querySelector("#btn-acc-settings").onclick = () => openSettingsSheet("account");
          return;
        }
        state.positions.forEach((p) => {
          const pnl = calcPosPnL(p);
          const curP = p.side === "BUY" ? currentBid(p.symbol) : currentAsk(p.symbol);
          const card = document.createElement("div");
          card.className = "pos-card";
          card.innerHTML = `
            <div class="pos-card-top">
              <span>${cfg(p.symbol).short} <span style="color:${p.side === "BUY" ? "#38bdf8" : "#f87171"}">${p.side} ${p.lots.toFixed(2)}</span> <small style="color:#7d8e9a;font-weight:500;">#${p.id}</small></span>
              <span data-pos-pnl="${p.id}" style="color:${pnl >= 0 ? "#4ade80" : "#f87171"}">${pnl >= 0 ? "+" : ""}${fmtMoney(pnl)} ${state.currency}</span>
            </div>
            <div class="pos-card-mid">
              <span>${fmtComma(p.entry, p.symbol)} &rarr; <span data-pos-cur="${p.id}">${curP ? fmtComma(curP, p.symbol) : "--"}</span></span>
              <span>SL: ${p.sl ? fmtComma(p.sl, p.symbol) : "-"} | TP: ${p.tp ? fmtComma(p.tp, p.symbol) : "-"}</span>
            </div>
            <div class="pos-card-actions">
              <button data-edit="${p.id}">Edit SL / TP</button>
              <button data-close="${p.id}" style="color:#f87171;">Close</button>
            </div>
          `;
          card.querySelector("[data-edit]").onclick = () => openSetSLTPSheet("position", p.id);
          card.querySelector("[data-close]").onclick = () => closePosition(p.id, "Manual");
          listEl.appendChild(card);
        });
      } else {
        if (!state.history.length) {
          listEl.innerHTML = `<div style="text-align:center;color:#8b9aa6;padding:18px 0;font-size:13.5px;">No closed trades yet</div>`;
          return;
        }
        state.history.forEach((h) => {
          const offset = state.timezone === "IST" ? 19800000 : 0;
          const d = new Date(h.closeTime + offset);
          const tStr = `${String(d.getUTCHours()).padStart(2, "0")}:${String(d.getUTCMinutes()).padStart(2, "0")}:${String(d.getUTCSeconds()).padStart(2, "0")}`;
          const rCls = h.reason === "TP" ? "tp" : h.reason === "SL" ? "sl" : "";
          const card = document.createElement("div");
          card.className = "pos-card";
          card.innerHTML = `
            <div class="pos-card-top">
              <span>${cfg(h.symbol).short} <span style="color:${h.side === "BUY" ? "#38bdf8" : "#f87171"}">${h.side} ${h.lots.toFixed(2)}</span> <span class="reason-tag ${rCls}">${h.reason}</span></span>
              <span style="color:${h.pnl >= 0 ? "#4ade80" : "#f87171"}">${h.pnl >= 0 ? "+" : ""}${fmtMoney(h.pnl)} ${state.currency}</span>
            </div>
            <div class="pos-card-mid">
              <span>${fmtComma(h.entry, h.symbol)} &rarr; ${fmtComma(h.closePrice, h.symbol)}</span>
              <span>${tStr} ${state.timezone}</span>
            </div>
          `;
          listEl.appendChild(card);
        });
      }
    }, tab);
  }

  // --- Set SL / TP & Auto SL / TP Sheet ---
  function openSetSLTPSheet(defaultTab = null, posId = null) {
    const pos = posId
      ? state.positions.find((p) => p.id === posId)
      : state.positions.find((p) => p.symbol === state.symbol) || state.positions[0] || null;
    const tab = defaultTab || (pos ? "position" : "auto");

    openSheet(`
      <div class="sheet-head">
        <h3 class="sheet-title">SL / TP Settings</h3>
        <button class="sheet-close">&times;</button>
      </div>
      <div class="tabs">
        <button class="tab-btn ${tab === "auto" ? "active" : ""}" data-tab="auto">Auto SL / TP</button>
        <button class="tab-btn ${tab === "position" ? "active" : ""}" data-tab="position">Active Position</button>
      </div>
      <div id="sltp-body" class="sheet-body"></div>
    `, (sh) => {
      sh.querySelector(".sheet-close").onclick = closeSheet;
      sh.querySelectorAll(".tab-btn").forEach((b) => b.onclick = () => openSetSLTPSheet(b.dataset.tab, posId));
      const body = sh.querySelector("#sltp-body");

      if (tab === "auto") {
        const a = state.autoSLTP;
        body.innerHTML = `
          <div class="row-ctrl"><span>Enable Auto SL / TP</span><button id="sw-auto-sltp" class="switch ${a.enabled ? "on" : ""}"></button></div>
          <div class="field-group">
            <label>Calculation Mode</label>
            <div class="seg-group">
              <button class="seg-btn ${a.mode === "usd" ? "active" : ""}" data-am="usd">Amount (${state.currency})</button>
              <button class="seg-btn ${a.mode === "dist" ? "active" : ""}" data-am="dist">Price Distance</button>
            </div>
          </div>
          <div class="field-group">
            <label>Take Profit (${a.mode === "usd" ? state.currency : "Price move"})</label>
            <input id="inp-auto-tp" type="number" step="0.01" value="${a.tp || ""}" placeholder="0 = Off" />
          </div>
          <div class="field-group">
            <label>Stop Loss (${a.mode === "usd" ? state.currency : "Price move"})</label>
            <input id="inp-auto-sl" type="number" step="0.01" value="${a.sl || ""}" placeholder="0 = Off" />
          </div>
          <button id="btn-save-auto" class="btn-yellow">Save Auto SL / TP</button>
        `;
        body.querySelector("#sw-auto-sltp").onclick = () => {
          state.autoSLTP.enabled = !state.autoSLTP.enabled; saveState(); updateUI(); openSetSLTPSheet("auto", posId);
        };
        body.querySelectorAll("[data-am]").forEach((b) => b.onclick = () => {
          state.autoSLTP.mode = b.dataset.am; saveState(); openSetSLTPSheet("auto", posId);
        });
        body.querySelector("#btn-save-auto").onclick = () => {
          const tpv = parseFloat(body.querySelector("#inp-auto-tp").value);
          const slv = parseFloat(body.querySelector("#inp-auto-sl").value);
          state.autoSLTP.tp = Number.isFinite(tpv) && tpv > 0 ? tpv : 0;
          state.autoSLTP.sl = Number.isFinite(slv) && slv > 0 ? slv : 0;
          state.autoSLTP.enabled = (state.autoSLTP.tp > 0 || state.autoSLTP.sl > 0) ? true : state.autoSLTP.enabled;
          saveState(); updateUI(); closeSheet();
          showToast(state.autoSLTP.enabled ? "Auto SL / TP ON" : "Auto SL / TP saved");
        };
      } else {
        if (!pos) {
          body.innerHTML = `<div style="text-align:center;color:#8b9aa6;padding:18px 0;font-size:13.5px;">No active position — open a trade or enable Auto SL / TP.</div>`;
          return;
        }
        body.innerHTML = `
          <div class="pos-card">
            <div class="pos-card-top">
              <span>${cfg(pos.symbol).short} <span style="color:${pos.side === "BUY" ? "#38bdf8" : "#f87171"}">${pos.side} ${pos.lots.toFixed(2)}</span></span>
              <span>Entry: ${fmtComma(pos.entry, pos.symbol)}</span>
            </div>
          </div>
          <div class="field-group">
            <label>Take Profit Price</label>
            <input id="inp-pos-tp" type="number" step="0.01" value="${pos.tp !== null ? pos.tp : ""}" placeholder="Not set" />
          </div>
          <div class="field-group">
            <label>Stop Loss Price</label>
            <input id="inp-pos-sl" type="number" step="0.01" value="${pos.sl !== null ? pos.sl : ""}" placeholder="Not set" />
          </div>
          <div id="pos-sltp-est" style="font-size:12.5px;color:#9bb0be;font-variant-numeric:tabular-nums;"></div>
          <button id="btn-apply-pos-sltp" class="btn-yellow">Confirm</button>
          <button id="btn-clear-pos-sltp" class="btn-dark">Clear SL / TP</button>
        `;
        const tpIn = body.querySelector("#inp-pos-tp");
        const slIn = body.querySelector("#inp-pos-sl");
        const est = body.querySelector("#pos-sltp-est");
        const refreshEst = () => {
          const parts = [];
          const tpv = parseFloat(tpIn.value), slv = parseFloat(slIn.value);
          if (Number.isFinite(tpv)) parts.push(`TP: ${fmtSignedUSD(calcProjectedPnL(pos, tpv))}`);
          if (Number.isFinite(slv)) parts.push(`SL: ${fmtSignedUSD(calcProjectedPnL(pos, slv))}`);
          est.textContent = parts.join("   |   ");
        };
        tpIn.oninput = refreshEst;
        slIn.oninput = refreshEst;
        refreshEst();

        body.querySelector("#btn-apply-pos-sltp").onclick = () => {
          const tpv = parseFloat(tpIn.value), slv = parseFloat(slIn.value);
          pos.tp = Number.isFinite(tpv) ? Number(tpv.toFixed(cfg(pos.symbol).decimals)) : null;
          pos.sl = Number.isFinite(slv) ? Number(slv.toFixed(cfg(pos.symbol).decimals)) : null;
          saveState();
          clearPositionSelection();
          closeSheet();
          showPositionModifiedCard(pos);
        };
        body.querySelector("#btn-clear-pos-sltp").onclick = () => {
          pos.tp = null; pos.sl = null; saveState(); clearPositionSelection(); closeSheet(); showPositionModifiedCard(pos);
        };
      }
    });
  }

  function openOrderConfirmSheet(side) {
    const entry = side === "BUY" ? currentAsk() : currentBid();
    const auto = computeAutoSLTP(side, entry, state.lots);
    openSheet(`
      <div class="sheet-head">
        <h3 class="sheet-title">Confirm ${side} ${cfg().short}</h3>
        <button class="sheet-close">&times;</button>
      </div>
      <div class="sheet-body">
        <div class="pos-card">
          <div class="pos-card-mid"><span>Volume</span><strong style="color:#fff;">${state.lots.toFixed(2)} Lots</strong></div>
          <div class="pos-card-mid"><span>Market Price</span><strong style="color:#fff;">${fmtComma(entry)}</strong></div>
          <div class="pos-card-mid"><span>Margin</span><span>${fmtMoney(calcMargin(state.lots, entry))} ${state.currency}</span></div>
        </div>
        <div class="field-group"><label>Take Profit (optional)</label><input id="cnf-tp" type="number" step="0.01" value="${auto.tp !== null ? auto.tp : ""}" placeholder="Not set" /></div>
        <div class="field-group"><label>Stop Loss (optional)</label><input id="cnf-sl" type="number" step="0.01" value="${auto.sl !== null ? auto.sl : ""}" placeholder="Not set" /></div>
        <button id="btn-cnf-go" class="btn-yellow" style="background:${side === "BUY" ? "#1a9bf0" : "#f04438"};color:#fff;">Confirm ${side} ${state.lots.toFixed(2)} Lots</button>
      </div>
    `, (sh) => {
      sh.querySelector(".sheet-close").onclick = closeSheet;
      sh.querySelector("#btn-cnf-go").onclick = () => {
        const tpv = parseFloat(sh.querySelector("#cnf-tp").value);
        const slv = parseFloat(sh.querySelector("#cnf-sl").value);
        closeSheet();
        executeOrder(side, state.lots, Number.isFinite(slv) ? slv : null, Number.isFinite(tpv) ? tpv : null);
      };
    });
  }

  // --- Exact `< Show on chart` Sub-menu (Matches Reference Screenshot 100%) ---
  function openShowOnChartSheet() {
    const sc = state.showOnChart;
    const chk = (on) => tvChk(on);
    openSheet(`
      <div class="sheet-back-head">
        <button id="btn-sc-back" class="sheet-back-btn" aria-label="Back">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="15 18 9 12 15 6"/></svg>
        </button>
        <h3 class="sheet-title">Show on chart</h3>
      </div>
      <button class="sheet-item" data-sc="openPositions"><span>Open positions</span><span>${chk(sc.openPositions)}</span></button>
      <button class="sheet-item" data-sc="tpslLines"><span>TP / SL / Stop / Limit</span><span>${chk(sc.tpslLines)}</span></button>
      <button class="sheet-item" data-sc="closedPositions"><span>Closed positions</span><span>${chk(sc.closedPositions)}</span></button>
      <button class="sheet-item" data-sc="pinStyle">
        <span>Pin style</span>
        <span style="display:inline-flex;align-items:center;gap:6px;color:#cfd8e0;">${sc.pinStyle} <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#8b9aa6" stroke-width="2"><polyline points="9 18 15 12 9 6"/></svg></span>
      </button>
      <div class="sheet-sep"></div>
      <button class="sheet-item" data-sc="verticalGrid">
        <span>Vertical grid<small class="sheet-sub">Applies to Exness charts only. For TradingView, adjust the grid in TradingView Chart Settings.</small></span>
        <span>${chk(sc.verticalGrid)}</span>
      </button>
      <button class="sheet-item" data-sc="hmrPeriods"><span>HMR periods</span><span>${chk(sc.hmrPeriods)}</span></button>
      <button class="sheet-item" data-sc="marketClosed"><span>Market closed periods</span><span>${chk(sc.marketClosed)}</span></button>
      <button class="sheet-item" data-sc="tradingSignals"><span>Trading signals</span><span>${chk(sc.tradingSignals)}</span></button>
      <button class="sheet-item" data-sc="priceAlerts"><span>Price alerts</span><span>${chk(sc.priceAlerts)}</span></button>
      <button class="sheet-item" data-sc="stopOutLine">
        <span>Potential Stop Out line<small class="sheet-sub">Shown when all open positions are on the same instrument and in the same direction.</small></span>
        <span>${chk(sc.stopOutLine)}</span>
      </button>
    `, (sh) => {
      sh.querySelector("#btn-sc-back").onclick = () => openSettingsSheet("chart");
      sh.querySelectorAll("[data-sc]").forEach((btn) => btn.onclick = () => {
        const k = btn.dataset.sc;
        if (k === "pinStyle") {
          sc.pinStyle = sc.pinStyle === "Full" ? "Compact" : "Full";
        } else {
          sc[k] = !sc[k];
        }
        applyChartOptions();
        openShowOnChartSheet();
      });
    });
  }

  // --- Exact TradingView Price Scale, < Labels & < Lines Sheets ---
  function openPriceScaleSheet() {
    const s = state.scale;
    const chev = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#8b9aa6" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"/></svg>`;
    openSheet(`
      <button class="sheet-item" data-act="reset">
        <span class="left">
          <span class="check-slot"><svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/></svg></span>
          <span>Reset price scale</span>
        </span>
      </button>
      <div class="sheet-sep"></div>
      <button class="sheet-item" data-act="auto"><span class="left"><span class="check-slot">${tvChk(s.auto)}</span><span>Auto (fits data to screen)</span></span></button>
      <button class="sheet-item" data-act="lock"><span class="left"><span class="check-slot">${tvChk(s.lockRatio)}</span><span>Lock price to bar ratio</span></span><span style="color:#8b9aa6;font-size:13.5px;">0.3475</span></button>
      <button class="sheet-item" data-act="only"><span class="left"><span class="check-slot">${tvChk(s.scaleChartOnly)}</span><span>Scale price chart only</span></span></button>
      <button class="sheet-item" data-act="invert"><span class="left"><span class="check-slot">${tvChk(s.invert)}</span><span>Invert scale</span></span></button>
      <div class="sheet-sep"></div>
      <button class="sheet-item" data-mode="0"><span class="left"><span class="check-slot">${tvChk(s.mode === 0)}</span><span>Regular</span></span></button>
      <button class="sheet-item" data-mode="2"><span class="left"><span class="check-slot">${tvChk(s.mode === 2)}</span><span>Percent</span></span></button>
      <button class="sheet-item" data-mode="3"><span class="left"><span class="check-slot">${tvChk(s.mode === 3)}</span><span>Indexed to 100</span></span></button>
      <button class="sheet-item" data-mode="1"><span class="left"><span class="check-slot">${tvChk(s.mode === 1)}</span><span>Logarithmic</span></span></button>
      <div class="sheet-sep"></div>
      <button class="sheet-item" data-act="left"><span class="left"><span class="check-slot">${tvChk(s.moveLeft)}</span><span>Move scale to left</span></span></button>
      <div class="sheet-sep"></div>
      <button class="sheet-item" data-act="labels">
        <span class="left"><span class="check-slot"></span><span>Labels</span></span>
        ${chev}
      </button>
      <button class="sheet-item" data-act="lines">
        <span class="left"><span class="check-slot"></span><span>Lines</span></span>
        ${chev}
      </button>
      <button class="sheet-item" data-act="plusbtn">
        <span class="left"><span class="check-slot">${tvChk(state.plusButton)}</span><span>Plus button</span></span>
      </button>
      <div class="sheet-sep"></div>
      <button class="sheet-item" data-act="more">
        <span class="left">
          <span class="check-slot"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round" aria-hidden="true"><polygon points="7.5 4.2 16.5 4.2 21 12 16.5 19.8 7.5 19.8 3 12"/><circle cx="12" cy="12" r="3.1"/></svg></span>
          <span>More settings...</span>
        </span>
      </button>
    `, (sh) => {
      sh.querySelectorAll("[data-act]").forEach((btn) => btn.onclick = () => {
        const a = btn.dataset.act;
        if (a === "labels") { openLabelsSheet(); return; }
        if (a === "lines") { openLinesSheet(); return; }
        if (a === "more") { openSettingsSheet("chart"); return; }
        if (a === "plusbtn") { state.plusButton = !state.plusButton; saveState(); openPriceScaleSheet(); return; }
        if (a === "reset") { s.auto = true; s.invert = false; s.mode = 0; chart.timeScale().fitContent(); }
        if (a === "auto") s.auto = !s.auto;
        if (a === "lock") s.lockRatio = !s.lockRatio;
        if (a === "only") s.scaleChartOnly = !s.scaleChartOnly;
        if (a === "invert") s.invert = !s.invert;
        if (a === "left") s.moveLeft = !s.moveLeft;
        applyChartOptions();
        closeSheet();
      });
      sh.querySelectorAll("[data-mode]").forEach((btn) => btn.onclick = () => {
        s.mode = Number(btn.dataset.mode);
        applyChartOptions();
        closeSheet();
      });
    });
  }

  function openLinesSheet() {
    const ln = state.lines;
    const item = (key, label) => `
      <button class="sheet-item" data-ln="${key}">
        <span class="left"><span class="check-slot">${tvChk(ln[key])}</span><span>${label}</span></span>
      </button>
    `;
    openSheet(`
      <div class="sheet-back-head">
        <button id="btn-ln-back" class="sheet-back-btn" aria-label="Back">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 18 9 12 15 6"/></svg>
        </button>
        <h3 class="sheet-title">Lines</h3>
      </div>
      ${item("priceLine", "Price line")}
      ${item("prevClose", "Previous day close price line")}
      ${item("highLow", "High and low price lines")}
      ${item("bidAsk", "Bid and ask lines")}
    `, (sh) => {
      sh.querySelector("#btn-ln-back").onclick = openPriceScaleSheet;
      sh.querySelectorAll("[data-ln]").forEach((btn) => btn.onclick = () => {
        const k = btn.dataset.ln;
        state.lines[k] = !state.lines[k];
        if (k === "bidAsk") state.showBidAsk = state.lines.bidAsk;
        applyChartOptions();
        openLinesSheet();
      });
    });
  }

  function openLabelsSheet() {
    const l = state.labels;
    const item = (key, label) => `
      <button class="sheet-item" data-lbl="${key}">
        <span class="left"><span class="check-slot">${tvChk(l[key])}</span><span>${label}</span></span>
      </button>
    `;
    openSheet(`
      <div class="sheet-back-head">
        <button id="btn-lbl-back" class="sheet-back-btn" aria-label="Back">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 18 9 12 15 6"/></svg>
        </button>
        <h3 class="sheet-title">Labels</h3>
      </div>
      ${item("symbolName", "Symbol name label")}
      ${item("lastPrice", "Symbol last price label")}
      ${item("prevClose", "Symbol previous day close price label")}
      ${item("highLow", "High and low price labels")}
      ${item("bidAsk", "Bid and ask labels")}
      ${item("indName", "Indicators name labels")}
      ${item("indValue", "Indicators value labels")}
      ${item("countdown", "Countdown to bar close")}
      <div class="sheet-sep"></div>
      ${item("noOverlap", "No overlapping labels")}
    `, (sh) => {
      sh.querySelector("#btn-lbl-back").onclick = openPriceScaleSheet;
      sh.querySelectorAll("[data-lbl]").forEach((btn) => btn.onclick = () => {
        const k = btn.dataset.lbl;
        state.labels[k] = !state.labels[k];
        applyChartOptions();
        openLabelsSheet();
      });
    });
  }

  // --- Main Settings, Symbol, Lots ---
  function openSettingsSheet(tab = "chart") {
    openSheet(`
      <div class="sheet-head">
        <h3 class="sheet-title">Settings</h3>
        <button class="sheet-close">&times;</button>
      </div>
      <div class="tabs">
        <button class="tab-btn ${tab === "chart" ? "active" : ""}" data-tab="chart">Chart</button>
        <button class="tab-btn ${tab === "trading" ? "active" : ""}" data-tab="trading">Trading</button>
        <button class="tab-btn ${tab === "account" ? "active" : ""}" data-tab="account">Account</button>
      </div>
      <div id="set-body" class="sheet-body"></div>
    `, (sh) => {
      sh.querySelector(".sheet-close").onclick = closeSheet;
      sh.querySelectorAll(".tab-btn").forEach((b) => b.onclick = () => openSettingsSheet(b.dataset.tab));
      const body = sh.querySelector("#set-body");

      if (tab === "chart") {
        body.innerHTML = `
          <button id="btn-open-showchart" class="sheet-item" style="padding:10px 4px;border-bottom:1px solid #1e2a33;">
            <span>Show on chart</span>
            <span style="display:inline-flex;align-items:center;gap:6px;color:#8b9aa6;font-size:14px;">${state.showOnChart.pinStyle} <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="9 18 15 12 9 6"/></svg></span>
          </button>
          <div class="field-group">
            <label>Candle Theme</label>
            <div class="seg-group">
              <button class="seg-btn ${state.candleTheme === "blue-red" ? "active" : ""}" data-th="blue-red">Blue / Red</button>
              <button class="seg-btn ${state.candleTheme === "green-red" ? "active" : ""}" data-th="green-red">Green / Red</button>
            </div>
          </div>
          <div class="field-group">
            <label>Chart Style</label>
            <div class="seg-group">
              <button class="seg-btn ${state.chartStyle === "candles" ? "active" : ""}" data-st="candles">Candles</button>
              <button class="seg-btn ${state.chartStyle === "hollow" ? "active" : ""}" data-st="hollow">Hollow</button>
              <button class="seg-btn ${state.chartStyle === "line" ? "active" : ""}" data-st="line">Line</button>
              <button class="seg-btn ${state.chartStyle === "area" ? "active" : ""}" data-st="area">Area</button>
            </div>
          </div>
          <div class="row-ctrl"><span>Countdown to bar close</span><button class="switch ${state.labels.countdown ? "on" : ""}" id="sw-cd"></button></div>
          <div class="row-ctrl"><span>Price Line</span><button class="switch ${state.lines.priceLine ? "on" : ""}" id="sw-pl"></button></div>
          <div class="row-ctrl"><span>Bid / Ask Price Lines</span><button class="switch ${state.lines.bidAsk ? "on" : ""}" id="sw-ba"></button></div>
          <div class="row-ctrl"><span>Grid Lines</span><button class="switch ${state.showGrid ? "on" : ""}" id="sw-gr"></button></div>
          <div class="field-group">
            <label>Timezone</label>
            <div class="seg-group">
              <button class="seg-btn ${state.timezone === "UTC" ? "active" : ""}" data-tz="UTC">UTC</button>
              <button class="seg-btn ${state.timezone === "IST" ? "active" : ""}" data-tz="IST">IST (UTC+5:30)</button>
            </div>
          </div>
        `;
        body.querySelector("#btn-open-showchart").onclick = openShowOnChartSheet;
        body.querySelectorAll("[data-th]").forEach((b) => b.onclick = () => {
          state.candleTheme = b.dataset.th; saveState(); createMainSeries(); updateUI(); openSettingsSheet("chart");
        });
        body.querySelectorAll("[data-st]").forEach((b) => b.onclick = () => {
          state.chartStyle = b.dataset.st; saveState(); createMainSeries(); openSettingsSheet("chart");
        });
        body.querySelector("#sw-cd").onclick = () => { state.labels.countdown = !state.labels.countdown; applyChartOptions(); openSettingsSheet("chart"); };
        body.querySelector("#sw-pl").onclick = () => { state.lines.priceLine = !state.lines.priceLine; applyChartOptions(); openSettingsSheet("chart"); };
        body.querySelector("#sw-ba").onclick = () => { state.lines.bidAsk = !state.lines.bidAsk; state.showBidAsk = state.lines.bidAsk; applyChartOptions(); openSettingsSheet("chart"); };
        body.querySelector("#sw-gr").onclick = () => { state.showGrid = !state.showGrid; applyChartOptions(); openSettingsSheet("chart"); };
        body.querySelectorAll("[data-tz]").forEach((b) => b.onclick = () => { state.timezone = b.dataset.tz; saveState(); tickClock(); openSettingsSheet("chart"); });
      } else if (tab === "trading") {
        body.innerHTML = `
          <div class="row-ctrl"><span>One-click trading</span><button class="switch ${state.oneClick ? "on" : ""}" id="sw-oc"></button></div>
          <div class="field-group">
            <label>Leverage</label>
            <div class="seg-group">
              ${[200, 500, 1000, 2000].map((lv) => `<button class="seg-btn ${state.leverage === lv ? "active" : ""}" data-lv="${lv}">1:${lv}</button>`).join("")}
            </div>
          </div>
          <div class="field-group">
            <label>Spread (${cfg().short})</label>
            <input id="inp-sp" type="number" step="0.01" value="${cfg().spread}" />
          </div>
          <button id="btn-save-tr" class="btn-yellow">Save</button>
        `;
        body.querySelector("#sw-oc").onclick = () => { state.oneClick = !state.oneClick; saveState(); updateUI(); openSettingsSheet("trading"); };
        body.querySelectorAll("[data-lv]").forEach((b) => b.onclick = () => { state.leverage = Number(b.dataset.lv); saveState(); updateUI(); openSettingsSheet("trading"); });
        body.querySelector("#btn-save-tr").onclick = () => {
          const sp = parseFloat(body.querySelector("#inp-sp").value);
          if (Number.isFinite(sp) && sp >= 0) SYMBOLS[state.symbol].spread = sp;
          updatePriceLines(); updateUI(); closeSheet(); showToast("Trading settings saved");
        };
      } else {
        body.innerHTML = `
          <div class="field-group">
            <label>Account Badge</label>
            <div class="seg-group">
              <button class="seg-btn ${state.badgeMode === "demo" ? "active" : ""}" data-bm="demo">Demo</button>
              <button class="seg-btn ${state.badgeMode === "real" ? "active" : ""}" data-bm="real">Real</button>
              <button class="seg-btn ${state.badgeMode === "hidden" ? "active" : ""}" data-bm="hidden">Clean</button>
            </div>
          </div>
          <div class="field-group">
            <label>Currency</label>
            <div class="seg-group">
              <button class="seg-btn ${state.currency === "USD" ? "active" : ""}" data-cur="USD">USD</button>
              <button class="seg-btn ${state.currency === "USC" ? "active" : ""}" data-cur="USC">USC</button>
            </div>
          </div>
          <div class="field-group">
            <label>Balance (${state.currency})</label>
            <input id="inp-bal" type="number" step="0.01" value="${state.balance.toFixed(2)}" />
          </div>
          <button id="btn-save-acc" class="btn-yellow">Update Balance</button>
          <button id="btn-reset-trades" class="btn-dark" style="color:#f87171;">Reset Positions &amp; History</button>
        `;
        body.querySelectorAll("[data-bm]").forEach((b) => b.onclick = () => { state.badgeMode = b.dataset.bm; saveState(); updateUI(); openSettingsSheet("account"); });
        body.querySelectorAll("[data-cur]").forEach((b) => b.onclick = () => { state.currency = b.dataset.cur; saveState(); updateUI(); openSettingsSheet("account"); });
        body.querySelector("#btn-save-acc").onclick = () => {
          const val = parseFloat(body.querySelector("#inp-bal").value);
          if (Number.isFinite(val) && val >= 0) { state.balance = val; saveState(); updateUI(); closeSheet(); showToast("Balance updated"); }
        };
        body.querySelector("#btn-reset-trades").onclick = () => {
          state.positions = []; state.history = []; clearPositionSelection(); saveState(); updateClosedMarkers(); updateUI(); closeSheet(); showToast("Positions & history cleared");
        };
      }
    });
  }

  function openSymbolSheet() {
    openSheet(`
      <div class="sheet-head">
        <h3 class="sheet-title">Select Instrument</h3>
        <button class="sheet-close">&times;</button>
      </div>
      ${Object.entries(SYMBOLS).map(([key, s]) => `
        <button class="sheet-item" data-sym="${key}">
          <span class="left">
            <span class="sym-coin" style="background:${s.coinBg};color:${s.coinColor};">${s.coinHtml}</span>
            <span>${s.short} <small style="color:#8b9aa6;">${s.name}</small></span>
          </span>
          <span class="check-slot">${tvChk(state.symbol === key)}</span>
        </button>
      `).join("")}
    `, (sh) => {
      sh.querySelector(".sheet-close").onclick = closeSheet;
      sh.querySelectorAll("[data-sym]").forEach((btn) => btn.onclick = () => {
        state.symbol = btn.dataset.sym;
        state.lots = state.symbol === "BTCUSDT" ? 1.00 : 0.10;
        clearPositionSelection();
        window.TradingProDrawings?.onSymbolChange();
        saveState();
        closeSheet();
        $("replay-dock").classList.remove("open");
        loadChart();
      });
    });
  }

  function openLotSheet() {
    openSheet(`
      <div class="sheet-head">
        <h3 class="sheet-title">Volume (Lots)</h3>
        <button class="sheet-close">&times;</button>
      </div>
      <div class="sheet-body">
        <div class="seg-group">
          ${[0.01, 0.05, 0.10, 0.50, 1.00].map((v) => `<button class="seg-btn ${state.lots === v ? "active" : ""}" data-lv="${v}">${v.toFixed(2)}</button>`).join("")}
        </div>
        <div class="field-group">
          <label>Custom Lots</label>
          <input id="inp-lot" type="number" step="0.01" value="${state.lots.toFixed(2)}" />
        </div>
        <button id="btn-ok-lot" class="btn-yellow">Set Volume</button>
      </div>
    `, (sh) => {
      sh.querySelector(".sheet-close").onclick = closeSheet;
      sh.querySelectorAll("[data-lv]").forEach((b) => b.onclick = () => {
        state.lots = Number(b.dataset.lv); saveState(); updateUI(); closeSheet();
      });
      sh.querySelector("#btn-ok-lot").onclick = () => {
        const v = parseFloat(sh.querySelector("#inp-lot").value);
        if (Number.isFinite(v) && v >= 0.01) { state.lots = Number(v.toFixed(2)); saveState(); updateUI(); closeSheet(); }
      };
    });
  }

  // --- Wire Controls ---
  $("btn-oneclick").onclick = () => {
    state.oneClick = !state.oneClick; saveState(); updateUI();
    showToast(state.oneClick ? "One-click trading ON" : "One-click trading OFF");
  };
  $("btn-toggle-drawbar").onclick = () => $("draw-bar").classList.toggle("collapsed");
  $("btn-symbol").onclick = openSymbolSheet;
  $("btn-scale-menu").onclick = openPriceScaleSheet;
  $("btn-settings").onclick = () => openSettingsSheet("chart");
  $("btn-balance").onclick = () => openAccountDrawer("open");
  $("ots-open-btn").onclick = () => openAccountDrawer("open");
    $("btn-close-prof").onclick = () => {
    const snap = computeTradeSnapshot();
    if (!snap.profIds.length) return;
    let total = 0;
    [...snap.profIds].forEach((id) => { total += closePosition(id, "Manual", null, { silentAnim: true }) || 0; });
    showClosePnLAnim(total);
  };
    $("btn-close-all").onclick = () => {
    if (!state.positions.length) return;
    let total = 0;
    [...state.positions].forEach((p) => { total += closePosition(p.id, "Manual", null, { silentAnim: true }) || 0; });
    showClosePnLAnim(total);
  };
  $("btn-lot-edit").onclick = openLotSheet;
  $("btn-set-sltp").onclick = () => openSetSLTPSheet();
  $("btn-sell").onclick = () => requestOrder("SELL");
  $("btn-buy").onclick = () => requestOrder("BUY");

  function selectTimeframe(tfId) {
    const norm = registerIntervalId(tfId);
    if (!norm) return;
    state.tf = norm;
    saveState();
    renderTimeframeBar();
    if (replay.active && replay.simClockMs) {
      const wasPlaying = replay.playing;
      startReplayAtMs(replay.simClockMs).then(() => {
        if (wasPlaying) {
          replay.playing = true;
          replay.lastFrameMs = performance.now();
          updateReplayUI();
        }
      });
    } else {
      loadChart();
    }
  }

  function renderTimeframeBar() {
    const strip = $("tf-strip");
    if (!strip) return;
    const favs = [...new Set(state.favIntervals || ["1m", "3m", "5m", "15m", "30m", "1h"])];
    const list = favs.includes(state.tf) ? favs : [...favs, state.tf];
    list.sort((a, b) => (TF_SEC[a] || 60) - (TF_SEC[b] || 60));

    strip.innerHTML = list.map((id) =>
      `<button class="tf-btn ${id === state.tf ? "active" : ""}" data-tf="${id}">${id}</button>`
    ).join("");

    strip.querySelectorAll(".tf-btn").forEach((btn) => {
      btn.onclick = () => selectTimeframe(btn.dataset.tf);
      if (btn.classList.contains("active")) {
        btn.scrollIntoView({ behavior: "smooth", inline: "nearest", block: "nearest" });
      }
    });
  }

  function openIntervalSheet() {
    const chv = $("btn-tf-dropdown");
    if (chv) chv.classList.add("open");

    const starSvg = (filled) => filled
      ? `<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"><polygon points="12 2.8 14.9 8.7 21.4 9.6 16.7 14.2 17.8 20.6 12 17.6 6.2 20.6 7.3 14.2 2.6 9.6 9.1 8.7 12 2.8"/></svg>`
      : `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"><polygon points="12 2.8 14.9 8.7 21.4 9.6 16.7 14.2 17.8 20.6 12 17.6 6.2 20.6 7.3 14.2 2.6 9.6 9.1 8.7 12 2.8"/></svg>`;

    const favSet = new Set(state.favIntervals || []);
    const customList = (state.customIntervals || []).filter((id) => !INTERVAL_SECTIONS.some((s) => s.items.some((x) => x.id === id)));

    const renderSection = (title, items) => `
      <div class="iv-cat">${title}</div>
      ${items.map((it) => `
        <div class="iv-row ${state.tf === it.id ? "active" : ""}">
          <button class="iv-row-main" data-iv="${it.id}">${it.label}</button>
          <button class="iv-star-btn ${favSet.has(it.id) ? "on" : ""}" data-star="${it.id}" aria-label="Favorite">${starSvg(favSet.has(it.id))}</button>
        </div>
      `).join("")}
      <div class="sheet-sep"></div>
    `;

    openSheet(`
      <button id="btn-iv-add-toggle" class="iv-add-btn">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
        <span>Add custom interval...</span>
      </button>
      <div id="iv-custom-box" class="iv-custom-box">
        <input id="iv-cust-num" type="number" min="1" max="999" value="10" />
        <select id="iv-cust-unit">
          <option value="s">Seconds</option>
          <option value="m" selected>Minutes</option>
          <option value="h">Hours</option>
          <option value="d">Days</option>
        </select>
        <button id="iv-cust-save" class="iv-custom-add">Add</button>
      </div>
      ${customList.length ? renderSection("CUSTOM", customList.map((id) => ({ id, label: intervalFullLabel(id) }))) : ""}
      ${INTERVAL_SECTIONS.map((sec) => renderSection(sec.title, sec.items)).join("")}
    `, (sh) => {
      sh.querySelector("#btn-iv-add-toggle").onclick = () => {
        const box = sh.querySelector("#iv-custom-box");
        box.classList.toggle("open");
        if (box.classList.contains("open")) sh.querySelector("#iv-cust-num").focus();
      };
      sh.querySelector("#iv-cust-save").onclick = () => {
        const n = parseInt(sh.querySelector("#iv-cust-num").value, 10);
        const u = sh.querySelector("#iv-cust-unit").value;
        if (!n || n <= 0) { showToast("Valid number enter karein"); return; }
        const id = registerIntervalId(`${n}${u}`);
        if (!id) return;
        if (!state.customIntervals.includes(id)) state.customIntervals.push(id);
        if (!state.favIntervals.includes(id)) state.favIntervals.push(id);
        saveState();
        closeSheet();
        selectTimeframe(id);
        showToast(`Added ${intervalFullLabel(id)}`);
      };
      sh.querySelectorAll("[data-iv]").forEach((b) => b.onclick = () => {
        closeSheet();
        selectTimeframe(b.dataset.iv);
      });
      sh.querySelectorAll("[data-star]").forEach((b) => b.onclick = (e) => {
        e.stopPropagation();
        const id = b.dataset.star;
        if (favSet.has(id)) {
          if (state.favIntervals.length <= 1) { showToast("Kam se kam 1 interval favorite rakhein"); return; }
          state.favIntervals = state.favIntervals.filter((x) => x !== id);
        } else {
          state.favIntervals.push(id);
        }
        const prevTop = sh.scrollTop;
        saveState();
        renderTimeframeBar();
        openIntervalSheet();
        $("sheet").scrollTop = prevTop;
      });
    });
  }

  const tfDropBtn = $("btn-tf-dropdown");
  if (tfDropBtn) tfDropBtn.onclick = openIntervalSheet;
  renderTimeframeBar();

  $("btn-candle-style").onclick = () => {
    const styles = ["candles", "hollow", "line", "area"];
    state.chartStyle = styles[(styles.indexOf(state.chartStyle) + 1) % styles.length];
    saveState(); createMainSeries(); showToast(`Chart style: ${state.chartStyle}`);
  };

  $("btn-pct").onclick = () => { state.scale.mode = state.scale.mode === 2 ? 0 : 2; applyChartOptions(); };
  $("btn-log").onclick = () => { state.scale.mode = state.scale.mode === 1 ? 0 : 1; applyChartOptions(); };
  $("btn-auto").onclick = () => { state.scale.auto = !state.scale.auto; applyChartOptions(); };
  $("btn-date-range").onclick = () => { chart.timeScale().fitContent(); showToast("Range fitted"); };

  $("btn-lot-minus").onclick = () => { state.lots = Math.max(0.01, Number((state.lots - 0.05).toFixed(2))); saveState(); updateUI(); };
  $("btn-lot-plus").onclick = () => { state.lots = Math.min(100, Number((state.lots + 0.05).toFixed(2))); saveState(); updateUI(); };

  // Drawing tools handled by drawings.js

  // --- Wire Bar Replay Buttons ---
  $("btn-replay").onclick = () => {
    const dock = $("replay-dock");
    dock.classList.toggle("open");
    if (!replay.active && dock.classList.contains("open")) startReplayOffset(30);
  };
  $("btn-replay-hide").onclick = () => {
    $("replay-dock").classList.remove("open");
    showToast("Replay hidden (tap icon to show)");
  };
  document.querySelectorAll("[data-jump]").forEach((btn) => {
    btn.onclick = () => {
      document.querySelectorAll("[data-jump]").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      startReplayOffset(Number(btn.dataset.jump));
    };
  });
  $("btn-replay-cut").onclick = () => {
    replay.playing = false; replay.cutMode = true; updateReplayUI(); $("cut-banner").classList.add("show");
  };
  $("btn-replay-play").onclick = () => {
    if (!replay.active) { startReplayOffset(30); return; }
    replay.playing = !replay.playing; replay.lastFrameMs = performance.now(); updateReplayUI();
  };
  $("btn-replay-step").onclick = () => {
    if (!replay.active || replay.tickIdx >= replay.ticks.length) return;
    replay.playing = false;
    const t = replay.ticks[replay.tickIdx++];
    replay.simClockMs = t.T;
    applyTickToBars(t.p, t.T);
    flushTickVisuals();
    tickClock();
    updateReplayUI();
    $("replay-status").textContent = `Step · ${replay.tickIdx}/${replay.ticks.length} ticks`;
  };
  $("btn-replay-speed").onclick = () => {
    replay.speedIdx = (replay.speedIdx + 1) % SPEEDS.length; updateReplayUI();
  };
  $("btn-replay-exit").onclick = () => {
    $("replay-dock").classList.remove("open"); loadChart(); showToast("Switched back to Live");
  };

  $("btn-indicators").onclick = () => showToast("Indicators & Drawing tools Step 6 mein add honge");

  const fsBtn = $("btn-fullscreen");
  if (fsBtn) {
    fsBtn.onclick = () => {
      if (!document.fullscreenElement) document.documentElement.requestFullscreen?.().catch(() => {});
      else document.exitFullscreen?.().catch(() => {});
    };
  }

  function tickClock() {
    const offset = state.timezone === "IST" ? 19800000 : 0;
    const d = new Date(currentClockMs() + offset);
    $("utc-clock").textContent =
      `${String(d.getUTCHours()).padStart(2, "0")}:${String(d.getUTCMinutes()).padStart(2, "0")}:${String(d.getUTCSeconds()).padStart(2, "0")} ${state.timezone}`;
  }
  tickClock();
  setInterval(tickClock, 500);

  // Expose clean read-only bridge for modular tools (drawings.js)
  window.TradingProBridge = {
    chart: () => chart,
    mainSeries: () => mainSeries,
    bars: () => bars,
    lastPrice: () => lastPrice,
    state,
    TF_SEC,
    cfg,
    fmtComma,
    fmtRaw,
    getPriceScaleWidth,
    currentClockMs,
    showToast,
    openSheet,
    closeSheet
  };

  // Boot
  initChart();
  applyChartOptions();
  loadChart();
  requestAnimationFrame(replayFrame);

  // --- Modular Account Engine Bridge ---
  window.__TP_APP_BRIDGE = {
    getState: () => state,
    getLastPrice: () => (typeof lastPrice === "number" ? lastPrice : 0),
    getCfg: () => (typeof cfg === "function" ? cfg() : null),
    getBars: () => (typeof bars !== "undefined" && Array.isArray(bars) ? bars : []),
    applyLiveQuote: (bid, ask, ts) => {
      try {
        if (typeof replay !== "undefined" && replay && replay.active) return false;
        if (typeof bars === "undefined" || !Array.isArray(bars) || !bars.length || typeof mainSeries === "undefined" || !mainSeries) return false;
        const tfSec = (typeof TF_SEC !== "undefined" && TF_SEC[state.tf]) ? TF_SEC[state.tf] : 60;
        const bTime = Math.floor((ts || Date.now()) / 1000 / tfSec) * tfSec;
        const last = bars[bars.length - 1];
        if (last && last.time === bTime) {
          last.close = bid;
          if (bid > last.high) last.high = bid;
          if (bid < last.low) last.low = bid;
          mainSeries.update(last);
        } else if (!last || bTime > last.time) {
          const nb = { time: bTime, open: last ? last.close : bid, high: bid, low: bid, close: bid };
          bars.push(nb);
          mainSeries.update(nb);
        }
        lastPrice = bid;
        if (typeof updateHeader === "function") updateHeader();
        return true;
      } catch {
        return false;
      }
    },
    saveState: () => { try { saveState(); } catch {} },
    refreshUI: () => {
      try { if (typeof updateAccountUI === "function") updateAccountUI(); } catch {}
      try { if (typeof updateHeader === "function") updateHeader(); } catch {}
      try { if (typeof renderPositions === "function") renderPositions(); } catch {}
      try { if (typeof updateOrderPanel === "function") updateOrderPanel(); } catch {}
      try { if (typeof updateTradeFooter === "function") updateTradeFooter(); } catch {}
      try { if (typeof updateMarginInfo === "function") updateMarginInfo(); } catch {}
    },
    openSheet: (h, b) => openSheet(h, b),
    closeSheet: () => closeSheet(),
    showToast: (m) => showToast(m)
  };
  if (window.AccountEngine && typeof window.AccountEngine.attach === "function") {
    window.AccountEngine.attach(window.__TP_APP_BRIDGE);
  }
  if (window.OrderInfoEngine && typeof window.OrderInfoEngine.attach === "function") {
    window.OrderInfoEngine.attach(window.__TP_APP_BRIDGE);
  }
  if (window.LiveSyncEngine && typeof window.LiveSyncEngine.attach === "function") {
    window.LiveSyncEngine.attach(window.__TP_APP_BRIDGE);
  }
  if (window.LotInputEngine && typeof window.LotInputEngine.attach === "function") {
    window.LotInputEngine.attach(window.__TP_APP_BRIDGE);
  }

  // --- __TP_FEED_WATCHDOG: Never hang on Loading + REST live tick fallback ---
  let __lastErrMsg = "";
  window.addEventListener("error", (ev) => { __lastErrMsg = ev && ev.message ? ev.message : "Script error"; });
  window.addEventListener("unhandledrejection", (ev) => { __lastErrMsg = ev && ev.reason ? String(ev.reason.message || ev.reason) : "Async error"; });

  // Live REST price fallback if WebSocket is blocked by mobile ISP
  let __lastObservedPrice = 0;
  let __staleChecks = 0;
  setInterval(async () => {
    try {
      if (typeof replay !== "undefined" && replay && replay.active) return;
      if (!Array.isArray(bars) || !bars.length || !mainSeries) return;
      if (lastPrice && lastPrice !== __lastObservedPrice) {
        __lastObservedPrice = lastPrice;
        __staleChecks = 0;
        return;
      }
      __staleChecks++;
      if (__staleChecks < 2) return; // Wait ~5s before activating REST tick fallback
      const c = typeof cfg === "function" ? cfg() : null;
      const sym = String((c && (c.binanceSymbol || c.symbol)) || state.symbol || "BTCUSDT").toUpperCase().replace(/[^A-Z0-9]/g, "");
      const base = sym.replace(/(USDT|USDC|USD)$/, "") || "BTC";
      const fsym = base === "XAU" || base === "GOLD" ? "PAXG" : base;
      const res = await fetch("https://min-api.cryptocompare.com/data/price?fsym=" + encodeURIComponent(fsym) + "&tsyms=USD", { cache: "no-store" });
      if (!res.ok) return;
      const j = await res.json();
      const px = Number(j && j.USD);
      if (!Number.isFinite(px) || px <= 0) return;
      if (typeof onTickPrice === "function") {
        onTickPrice(px, Date.now());
      } else {
        const tfSec = TF_SEC[state.tf] || 60;
        const bTime = Math.floor(Date.now() / 1000 / tfSec) * tfSec;
        const last = bars[bars.length - 1];
        if (last && last.time === bTime) {
          last.close = px;
          if (px > last.high) last.high = px;
          if (px < last.low) last.low = px;
          mainSeries.update(last);
        } else {
          const nb = { time: bTime, open: last ? last.close : px, high: px, low: px, close: px };
          bars.push(nb);
          mainSeries.update(nb);
        }
        lastPrice = px;
        if (typeof updateHeader === "function") updateHeader();
        if (typeof updateOrderPanel === "function") updateOrderPanel();
        if (typeof updateTradeFooter === "function") updateTradeFooter();
      }
      __lastObservedPrice = px;
    } catch {}
  }, 2500);

  // Loading overlay watchdog: show exact reason + Retry tap if stuck > 7s
  setTimeout(() => {
    const allEls = [...document.querySelectorAll("div, span, button")];
    const loader = allEls.find((el) => el.children.length === 0 && /Loading market data/i.test(el.textContent));
    if (!loader) return;
    const style = window.getComputedStyle(loader);
    const parentStyle = loader.parentElement ? window.getComputedStyle(loader.parentElement) : null;
    if (style.display === "none" || style.visibility === "hidden" || (parentStyle && parentStyle.display === "none")) return;
    if (!Array.isArray(bars) || !bars.length) {
      loader.style.pointerEvents = "auto";
      loader.style.cursor = "pointer";
      loader.textContent = __lastErrMsg ? ("Error: " + __lastErrMsg.slice(0, 48) + " • Tap to retry") : "Network slow • Tap to retry";
      loader.onclick = () => {
        loader.textContent = "Retrying...";
        if (typeof loadChart === "function") loadChart();
        else location.reload();
      };
    }
  }, 7500);

  // --- __TP_SINGLE_EXCHANGE_WATCHDOG: Same-exchange live tick fallback + retry ---
  let __tpLastErr = "";
  window.addEventListener("error", (ev) => { __tpLastErr = ev && ev.message ? ev.message : "JS error"; });
  window.addEventListener("unhandledrejection", (ev) => { __tpLastErr = ev && ev.reason ? String(ev.reason.message || ev.reason) : "Async error"; });

  let __prevPx = 0;
  let __staleCount = 0;
  setInterval(async () => {
    try {
      if (typeof replay !== "undefined" && replay && replay.active) return;
      if (!Array.isArray(bars) || !bars.length || !mainSeries) return;
      if (lastPrice && lastPrice !== __prevPx) {
        __prevPx = lastPrice;
        __staleCount = 0;
        return;
      }
      __staleCount++;
      if (__staleCount < 2) return; // Wait ~5s; only activate if WS is silent

      const prov = window.__TP_LOCKED_EXCHANGE || "binance";
      const c = typeof cfg === "function" ? cfg() : null;
      const sym = String((c && (c.binanceSymbol || c.symbol)) || state.symbol || "BTCUSDT").toUpperCase().replace(/[^A-Z0-9]/g, "");
      let px = NaN;

      if (prov === "binance") {
        // Strictly Binance price ONLY (same exchange as candles!)
        const r = await fetch("https://data-api.binance.vision/api/v3/ticker/price?symbol=" + encodeURIComponent(sym), { cache: "no-store" });
        if (r.ok) {
          const j = await r.json();
          px = parseFloat(j && j.price);
        }
      } else {
        // Strictly CryptoCompare price ONLY (same exchange as backup candles!)
        const base = sym.replace(/(USDT|USDC|USD)$/, "") || "BTC";
        const fsym = base === "XAU" || base === "GOLD" ? "PAXG" : base;
        const r = await fetch("https://min-api.cryptocompare.com/data/price?fsym=" + encodeURIComponent(fsym) + "&tsyms=USD", { cache: "no-store" });
        if (r.ok) {
          const j = await r.json();
          px = Number(j && j.USD);
        }
      }

      if (!Number.isFinite(px) || px <= 0) return;
      const tfSec = TF_SEC[state.tf] || 60;
      const bTime = Math.floor(Date.now() / 1000 / tfSec) * tfSec;
      const last = bars[bars.length - 1];
      if (last && last.time === bTime) {
        last.close = px;
        if (px > last.high) last.high = px;
        if (px < last.low) last.low = px;
        mainSeries.update(last);
      } else {
        const nb = { time: bTime, open: last ? last.close : px, high: px, low: px, close: px };
        bars.push(nb);
        mainSeries.update(nb);
      }
      lastPrice = px;
      __prevPx = px;
      if (typeof updateHeader === "function") updateHeader();
      if (typeof updateOrderPanel === "function") updateOrderPanel();
      if (typeof updateTradeFooter === "function") updateTradeFooter();
    } catch {}
  }, 2500);

  // Never freeze forever on "Loading market data..."
  setTimeout(() => {
    const loader = [...document.querySelectorAll("div, span, button")].find(
      (el) => el.children.length === 0 && /Loading market data/i.test(el.textContent)
    );
    if (!loader) return;
    if (!Array.isArray(bars) || !bars.length) {
      loader.style.pointerEvents = "auto";
      loader.style.cursor = "pointer";
      loader.textContent = __tpLastErr ? ("Err: " + __tpLastErr.slice(0, 44) + " • Tap retry") : "Feed slow • Tap to retry";
      loader.onclick = () => {
        loader.textContent = "Loading market data...";
        window.__TP_LOCKED_EXCHANGE = null;
        if (typeof loadChart === "function") loadChart();
        else location.reload();
      };
    }
  }, 7000);
})();
