(() => {
  const B = window.TradingProBridge;
  if (!B) return;

  const $ = (id) => document.getElementById(id);
  const STORAGE_KEY = "trading_pro_drawings_v6";
  const PREFS_KEY = "trading_pro_draw_prefs_v65";

  // Exact 10x8 TradingView Mobile Color Matrix
  const TV_PALETTE = [
    "#ffffff", "#d1d4dc", "#b2b5be", "#9598a1", "#787b86", "#5d606b", "#434651", "#2a2e39", "#131722", "#000000",
    "#f23645", "#ff9800", "#ffeb3b", "#4caf50", "#089981", "#00bcd4", "#2962ff", "#673ab7", "#9c27b0", "#e91e63",
    "#fccbcd", "#ffe0b2", "#fff9c4", "#c8e6c9", "#ace5dc", "#b2ebf2", "#bbd9fb", "#d1c4e9", "#e1bee7", "#f8bbd0",
    "#faa1a4", "#ffcc80", "#fff59d", "#a5d6a7", "#70ccbd", "#80deea", "#90bff9", "#b39ddb", "#ce93d8", "#f48fb1",
    "#f77c80", "#ffb74d", "#fff176", "#81c784", "#42bda8", "#4dd0e1", "#5b9cf6", "#9575cd", "#ba68c8", "#f06292",
    "#f7525f", "#ffa726", "#ffee58", "#66bb6a", "#22ab94", "#26c6da", "#3179f5", "#7e57c2", "#ab47bc", "#ec407a",
    "#b22833", "#f57c00", "#fbc02d", "#388e3c", "#056656", "#0097a7", "#1848cc", "#512da8", "#7b1fa2", "#c2185b",
    "#801922", "#e65100", "#f57f17", "#1b5e20", "#00332a", "#006064", "#0c3299", "#311b92", "#4a148c", "#880e4f"
  ];

  const TV_FIB_LEVELS = [
    { v: 0,     color: "#787b86", fill: "rgba(120, 123, 134, 0.10)", on: true },
    { v: 0.236, color: "#f44336", fill: "rgba(244, 67, 54, 0.12)",   on: true },
    { v: 0.382, color: "#81c784", fill: "rgba(129, 199, 132, 0.12)", on: true },
    { v: 0.5,   color: "#4caf50", fill: "rgba(76, 175, 80, 0.12)",   on: true },
    { v: 0.618, color: "#009688", fill: "rgba(0, 150, 136, 0.12)",   on: true },
    { v: 0.786, color: "#64b5f6", fill: "rgba(100, 181, 246, 0.12)", on: true },
    { v: 1,     color: "#787b86", fill: "rgba(120, 123, 134, 0.10)", on: true },
    { v: 1.618, color: "#2962ff", fill: "rgba(41, 98, 255, 0.10)",   on: true }
  ];

  const TV_ICONS = ["▲", "▼", "★", "✓", "✕", "⚡", "🎯", "🔥", "💎", "⚑", "☺", "⚠"];

  const SVG_IC = {
    trendline: `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4"><line x1="6.5" y1="17.5" x2="17.5" y2="6.5"/><circle cx="5" cy="19" r="2"/><circle cx="19" cy="5" r="2"/></svg>`,
    ray:       `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4"><line x1="6.5" y1="17.5" x2="20" y2="4"/><circle cx="5" cy="19" r="2"/><circle cx="12.5" cy="11.5" r="2" fill="#131c22"/></svg>`,
    infoline:  `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4"><line x1="6.5" y1="17.5" x2="17.5" y2="6.5"/><circle cx="5" cy="19" r="2"/><circle cx="19" cy="5" r="2"/><rect x="13" y="13" width="7" height="5" rx="1"/></svg>`,
    extline:   `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4"><line x1="3" y1="21" x2="21" y2="3"/><circle cx="8" cy="16" r="2" fill="#131c22"/><circle cx="16" cy="8" r="2" fill="#131c22"/></svg>`,
    angle:     `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4"><line x1="5" y1="18" x2="19" y2="5"/><line x1="5" y1="18" x2="20" y2="18" stroke-dasharray="2.5 2"/><path d="M12.5 18a7.5 7.5 0 0 0-2.2-5.3"/><circle cx="5" cy="18" r="1.8" fill="#131c22"/><circle cx="18.5" cy="5.5" r="1.8" fill="#131c22"/></svg>`,
    hline:     `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4"><line x1="3" y1="12" x2="21" y2="12"/><circle cx="12" cy="12" r="2.2" fill="#131c22"/></svg>`,
    hray:      `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4"><line x1="6" y1="12" x2="21" y2="12"/><circle cx="5" cy="12" r="2" fill="#131c22"/></svg>`,
    vline:     `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4"><line x1="12" y1="3" x2="12" y2="21"/><circle cx="12" cy="12" r="2.2" fill="#131c22"/></svg>`,
    crossline: `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4"><line x1="3" y1="12" x2="21" y2="12"/><line x1="12" y1="3" x2="12" y2="21"/><circle cx="12" cy="12" r="2" fill="#131c22"/></svg>`,
    arrow:     `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4"><line x1="5" y1="19" x2="18.5" y2="5.5"/><polyline points="12 5.5 18.5 5.5 18.5 12"/></svg>`,
    channel:   `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4"><line x1="4" y1="15" x2="16" y2="4"/><line x1="8" y1="20" x2="20" y2="9"/><line x1="6" y1="17.5" x2="18" y2="6.5" stroke-dasharray="2.5 2"/></svg>`,
    fib:       `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4"><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="11" x2="21" y2="11"/><line x1="3" y1="16" x2="21" y2="16"/><line x1="3" y1="20" x2="21" y2="20"/></svg>`,
    xabcd:     `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4"><polyline points="4 19 8 6 12 13 16 6 20 19"/></svg>`,
    path:      `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4"><polyline points="4 18 9 9 14 14 20 6"/><polyline points="16 6 20 6 20 10"/></svg>`,
    long:      `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4"><rect x="4" y="4" width="16" height="9" fill="#089981" fill-opacity="0.28" stroke="#089981"/><rect x="4" y="13" width="16" height="7" fill="#f23645" fill-opacity="0.28" stroke="#f23645"/></svg>`,
    short:     `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4"><rect x="4" y="4" width="16" height="7" fill="#f23645" fill-opacity="0.28" stroke="#f23645"/><rect x="4" y="11" width="16" height="9" fill="#089981" fill-opacity="0.28" stroke="#089981"/></svg>`,
    brush:     `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4"><path d="M4 19c3 0 5-1 7-3l9-9-3-3-9 9c-2 2-3 4-4 6z"/></svg>`,
    highlighter:`<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4"><path d="M15 4l5 5-9 9H6v-5l9-9z"/><line x1="4" y1="21" x2="18" y2="21" stroke-width="2.5"/></svg>`,
    rect:      `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4"><rect x="4" y="6" width="16" height="12" rx="1"/></svg>`,
    text:      `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M6 8V5h12v3M12 5v14M9 19h6"/></svg>`,
    callout:   `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4"><rect x="7" y="4" width="13" height="9" rx="2"/><path d="M9 13l-4 7"/></svg>`,
    pricenote: `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4"><circle cx="5" cy="18" r="2"/><line x1="6.5" y1="16.5" x2="12" y2="11"/><rect x="11" y="5" width="9" height="6" rx="1.5"/></svg>`
  };

  const TOOL_GROUPS = {
    trendline: {
      title: "LINES",
      items: [
        { id: "trendline", label: "Trend Line" },
        { id: "ray",       label: "Ray" },
        { id: "infoline",  label: "Info Line" },
        { id: "extline",   label: "Extended Line" },
        { id: "angle",     label: "Trend Angle" },
        { id: "hline",     label: "Horizontal Line" },
        { id: "hray",      label: "Horizontal Ray" },
        { id: "vline",     label: "Vertical Line" },
        { id: "crossline", label: "Cross Line" },
        { id: "arrow",     label: "Arrow" },
        { id: "channel",   label: "Parallel Channel" }
      ]
    },
    fib: {
      title: "FIBONACCI",
      items: [
        { id: "fib", label: "Fib Retracement" }
      ]
    },
    pattern: {
      title: "PATTERNS",
      items: [
        { id: "xabcd", label: "XABCD Pattern" },
        { id: "path",  label: "Path" }
      ]
    },
    position: {
      title: "PROJECTION",
      items: [
        { id: "long",  label: "Long Position" },
        { id: "short", label: "Short Position" }
      ]
    },
    brush: {
      title: "BRUSH & GEOMETRIC SHAPES",
      items: [
        { id: "brush",       label: "Brush" },
        { id: "highlighter", label: "Highlighter" },
        { id: "rect",        label: "Rectangle" }
      ]
    },
    text: {
      title: "ANNOTATION",
      items: [
        { id: "text",      label: "Text" },
        { id: "callout",   label: "Callout" },
        { id: "pricenote", label: "Price Note" }
      ]
    }
  };

  const TOOL_LABELS = {
    trendline: "Trend Line", ray: "Ray", infoline: "Info Line", extline: "Extended Line",
    angle: "Trend Angle", hline: "Horizontal Line", hray: "Horizontal Ray",
    vline: "Vertical Line", crossline: "Cross Line", arrow: "Arrow", channel: "Parallel Channel",
    fib: "Fib Retracement", xabcd: "XABCD Pattern", path: "Path",
    long: "Long Position", short: "Short Position",
    brush: "Brush", highlighter: "Highlighter", rect: "Rectangle",
    text: "Text", callout: "Callout", pricenote: "Price Note",
    icon: "Icon", ruler: "Measure", zoom: "Zoom In"
  };

  function loadJSON(key, fallback) {
    try { const v = JSON.parse(localStorage.getItem(key) || "null"); return v ?? fallback; } catch { return fallback; }
  }

  let drawings = loadJSON(STORAGE_KEY, []);
  if (!Array.isArray(drawings)) drawings = [];
  let prefs = {
    magnet: false,
    stay: false,
    lockAll: false,
    hideAll: false,
    activeIcon: "▲",
    favorites: ["trendline", "hline", "fib", "rect", "long"],
    templates: [],
    subSelection: { trendline: "trendline", fib: "fib", pattern: "xabcd", position: "long", brush: "brush", text: "text" },
    ...loadJSON(PREFS_KEY, {})
  };

  let undoStack = [];
  let activeGroup = "crosshair";
  let activeType = "crosshair";
  let selectedId = null;
  let draft = null;
  let anchorCursor = null;     // { x, y } TradingView Mobile movable blue crosshair anchor
  let drawBarWasOpen = false;
  let measureBox = null;
  let zoomBox = null;
  let activeEditDrag = null;   // { kind: "handle"|"body", drawing, handleIdx, pointerId, ... }
  let activePop = null;        // "color" | "fill" | "width" | "lstyle" | "more" | null
  let floatPos = null;         // Custom user-dragged position for floating bar
  let chartTapTrack = null;

  const canvas = $("draw-canvas");
  const ctx = canvas ? canvas.getContext("2d") : null;
  const handlesLayer = $("draw-handles-layer");
  const floatBar = $("draw-float-bar");
  const popover = $("draw-popover");
  const anchorBanner = $("tv-anchor-banner");
  const chartContainer = $("chart-container");

  function saveDrawings() { try { localStorage.setItem(STORAGE_KEY, JSON.stringify(drawings)); } catch {} }
  function savePrefs() { try { localStorage.setItem(PREFS_KEY, JSON.stringify(prefs)); } catch {} }
  function pushUndo() {
    undoStack.push(JSON.stringify(drawings));
    if (undoStack.length > 40) undoStack.shift();
  }
  function undo() {
    if (!undoStack.length) { B.showToast("Nothing to undo"); return; }
    try {
      drawings = JSON.parse(undoStack.pop());
      if (selectedId && !drawings.some((d) => d.id === selectedId)) selectedId = null;
      saveDrawings(); closePopover(); updateFloatBar(); render();
      B.showToast("Undo");
    } catch {}
  }

  function setChartInteractive(enabled) {
    const ch = B.chart();
    if (!ch) return;
    ch.applyOptions({
      handleScroll: enabled ? { vertTouchDrag: true, horzTouchDrag: true } : false,
      handleScale: enabled ? { axisPressedMouseMove: true, pinch: true } : false
    });
  }

  function hexToRgba(hex, alpha = 1) {
    if (!hex) return `rgba(41, 98, 255, ${alpha})`;
    if (hex.startsWith("rgba") || hex.startsWith("rgb")) return hex;
    let h = hex.replace("#", "");
    if (h.length === 3) h = h.split("").map((c) => c + c).join("");
    const r = parseInt(h.slice(0, 2), 16) || 41;
    const g = parseInt(h.slice(2, 4), 16) || 98;
    const b = parseInt(h.slice(4, 6), 16) || 255;
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  }

  // --- Coordinate Conversion Engine (Exact Time/Price Sync Across All TFs) ---
  function getPlotBounds() {
    const w = chartContainer ? chartContainer.clientWidth : 320;
    const h = chartContainer ? chartContainer.clientHeight : 400;
    const psW = B.getPriceScaleWidth();
    const isLeft = B.state.scale.moveLeft;
    return {
      w, h, psW, isLeft,
      left: isLeft ? psW : 0,
      right: isLeft ? w : Math.max(80, w - psW),
      top: 0,
      bottom: Math.max(60, h - 26)
    };
  }

  function timeToLogical(timeSec) {
    const bars = B.bars();
    if (!bars.length) return null;
    const tfSec = B.TF_SEC[B.state.tf] || 60;
    const first = bars[0].time;
    const lastIdx = bars.length - 1;
    const last = bars[lastIdx].time;
    if (timeSec <= first) return (timeSec - first) / tfSec;
    if (timeSec >= last) return lastIdx + (timeSec - last) / tfSec;

    let lo = 0, hi = lastIdx;
    while (lo <= hi) {
      const mid = (lo + hi) >> 1;
      const mt = bars[mid].time;
      if (mt === timeSec) return mid;
      if (mt < timeSec) lo = mid + 1;
      else hi = mid - 1;
    }
    const i = Math.max(0, hi);
    const j = Math.min(lastIdx, i + 1);
    const span = bars[j].time - bars[i].time;
    return span > 0 ? i + (timeSec - bars[i].time) / span : i;
  }

  function logicalToTime(logical) {
    const bars = B.bars();
    if (!bars.length) return Math.floor(B.currentClockMs() / 1000);
    const tfSec = B.TF_SEC[B.state.tf] || 60;
    const lastIdx = bars.length - 1;
    if (logical <= 0) return Math.round(bars[0].time + logical * tfSec);
    if (logical >= lastIdx) return Math.round(bars[lastIdx].time + (logical - lastIdx) * tfSec);
    const i = Math.floor(logical);
    const frac = logical - i;
    const j = Math.min(lastIdx, i + 1);
    return Math.round(bars[i].time + (bars[j].time - bars[i].time) * frac);
  }

  function pointToXY(pt) {
    const ch = B.chart(), sr = B.mainSeries();
    if (!ch || !sr || !pt) return null;
    const logical = timeToLogical(pt.time);
    if (logical === null) return null;
    const x = ch.timeScale().logicalToCoordinate(logical);
    const y = sr.priceToCoordinate(pt.price);
    if (x === null || y === null || !Number.isFinite(x) || !Number.isFinite(y)) return null;
    return { x, y };
  }

  function xyToPoint(x, y, allowMagnet = true) {
    const ch = B.chart(), sr = B.mainSeries();
    if (!ch || !sr) return null;
    const logical = ch.timeScale().coordinateToLogical(x);
    let price = sr.coordinateToPrice(y);
    if (logical === null || price === null || !Number.isFinite(logical) || !Number.isFinite(price)) return null;
    let time = logicalToTime(logical);

    if (allowMagnet && prefs.magnet) {
      const bars = B.bars();
      if (bars.length) {
        const idx = Math.max(0, Math.min(bars.length - 1, Math.round(logical)));
        const bar = bars[idx];
        const ohlc = [bar.open, bar.high, bar.low, bar.close];
        let best = ohlc[0], bestDist = Infinity;
        for (const p of ohlc) {
          const py = sr.priceToCoordinate(p);
          if (py !== null) {
            const dist = Math.abs(py - y);
            if (dist < bestDist) { bestDist = dist; best = p; }
          }
        }
        if (bestDist <= 42) {
          price = best;
          time = bar.time;
        }
      }
    }
    return { time, price: Number(price.toFixed(B.cfg().decimals)) };
  }

  function formatAxisDate(timeSec) {
    const offset = B.state.timezone === "IST" ? 19800 : 0;
    const d = new Date((timeSec + offset) * 1000);
    const days = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
    const mos = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    const yr = String(d.getUTCFullYear()).slice(-2);
    const hh = String(d.getUTCHours()).padStart(2, "0");
    const mm = String(d.getUTCMinutes()).padStart(2, "0");
    return `${days[d.getUTCDay()]} ${String(d.getUTCDate()).padStart(2, "0")} ${mos[d.getUTCMonth()]} '${yr}  ${hh}:${mm}`;
  }

  function formatDuration(secDiff) {
    const abs = Math.abs(Math.round(secDiff));
    if (abs < 60) return `${abs}s`;
    const mins = Math.floor(abs / 60);
    if (mins < 60) return `${mins}m`;
    const hrs = Math.floor(mins / 60);
    const remM = mins % 60;
    if (hrs < 24) return remM ? `${hrs}h ${remM}m` : `${hrs}h`;
    const days = Math.floor(hrs / 24);
    const remH = hrs % 24;
    return remH ? `${days}d ${remH}h` : `${days}d`;
  }

  // --- Drawing Factory ---
  function createDrawingObject(type, points, extra = {}) {
    const baseStyle = {
      color: "#2962ff",
      colorOpacity: 1,
      fillColor: "#2962ff",
      fillOpacity: 0.16,
      width: 2,
      lineStyle: "solid",
      textColor: "#eef3f7",
      fontSize: 13,
      bold: false,
      textBg: false,
      textBgColor: "#1b2631",
      extendRight: false,
      extendLeft: false,
      showMidline: false
    };

    if (type === "highlighter") {
      baseStyle.color = "#ffeb3b"; baseStyle.colorOpacity = 0.35; baseStyle.width = 16;
    } else if (type === "fib") {
      baseStyle.color = "#787b86"; baseStyle.width = 1; baseStyle.fillOpacity = 0.12;
      baseStyle.showFill = true; baseStyle.showPrices = true; baseStyle.reverse = false;
      baseStyle.levels = structuredClone(TV_FIB_LEVELS);
    } else if (type === "long" || type === "short") {
      baseStyle.color = "#787b86"; baseStyle.profitColor = "#089981"; baseStyle.stopColor = "#f23645";
      baseStyle.fillOpacity = 0.22; baseStyle.width = 1;
    } else if (type === "channel") {
      baseStyle.showMidline = true; baseStyle.fillOpacity = 0.15;
    } else if (type === "text" || type === "callout" || type === "pricenote") {
      baseStyle.textBg = type !== "text"; baseStyle.fillOpacity = 0.92;
    } else if (type === "icon") {
      baseStyle.color = "#ffeb3b"; baseStyle.fontSize = 24;
    }

    return {
      id: "D" + Date.now().toString(36) + Math.random().toString(36).slice(2, 5),
      symbol: B.state.symbol,
      tf: B.state.tf,
      type,
      name: TOOL_LABELS[type] || type,
      createdAt: B.currentClockMs(),
      visible: true,
      locked: false,
      points,
      text: extra.text || "",
      iconChar: extra.iconChar || prefs.activeIcon || "▲",
      style: { ...baseStyle, ...(extra.style || {}) }
    };
  }

  // --- Geometry & Hit Detection ---
  function distToSegment(px, py, x1, y1, x2, y2) {
    const dx = x2 - x1, dy = y2 - y1;
    const lenSq = dx * dx + dy * dy;
    if (lenSq === 0) return Math.hypot(px - x1, py - y1);
    const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / lenSq));
    return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
  }

  function getDrawingHandlesXY(d) {
    if (d.type === "brush" || d.type === "highlighter") {
      if (!d.points.length) return [];
      const f = pointToXY(d.points[0]), l = pointToXY(d.points[d.points.length - 1]);
      const out = [];
      if (f) out.push({ idx: 0, ...f });
      if (l && d.points.length > 1) out.push({ idx: d.points.length - 1, ...l });
      return out;
    }
    if (d.type === "long" || d.type === "short") {
      const p0 = pointToXY(d.points[0]), p1 = pointToXY(d.points[1]), p2 = pointToXY(d.points[2]);
      if (!p0 || !p1 || !p2) return [];
      return [
        { idx: 0, x: p0.x, y: p0.y },
        { idx: 3, x: p1.x, y: p0.y },
        { idx: 1, x: p0.x, y: p1.y },
        { idx: 2, x: p0.x, y: p2.y }
      ];
    }
    const out = [];
    for (let i = 0; i < d.points.length; i++) {
      const xy = pointToXY(d.points[i]);
      if (xy) out.push({ idx: i, ...xy });
    }
    return out;
  }

  function hitTestDrawing(d, px, py, bounds) {
    if (!d.visible) return null;
    const handles = getDrawingHandlesXY(d);
    for (const h of handles) {
      if (Math.hypot(px - h.x, py - h.y) <= 22) return { kind: "handle", handleIdx: h.idx };
    }
    const pts = d.points.map(pointToXY);
    if (pts.some((p) => !p)) return null;
    const tol = 18;

    if (d.type === "hline") {
      if (Math.abs(py - pts[0].y) <= tol && px >= bounds.left && px <= bounds.right) return { kind: "body" };
    } else if (d.type === "hray") {
      if (Math.abs(py - pts[0].y) <= tol && px >= pts[0].x - 8 && px <= bounds.right) return { kind: "body" };
    } else if (d.type === "vline") {
      if (Math.abs(px - pts[0].x) <= tol && py >= bounds.top && py <= bounds.bottom) return { kind: "body" };
    } else if (d.type === "crossline") {
      if (Math.abs(py - pts[0].y) <= tol || Math.abs(px - pts[0].x) <= tol) return { kind: "body" };
    } else if (["trendline", "ray", "infoline", "extline", "angle", "arrow"].includes(d.type)) {
      let x1 = pts[0].x, y1 = pts[0].y, x2 = pts[1].x, y2 = pts[1].y;
      const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy) || 1;
      if (d.type === "extline" || d.style.extendLeft) { x1 -= (dx / len) * 2000; y1 -= (dy / len) * 2000; }
      if (d.type === "ray" || d.type === "extline" || d.style.extendRight) { x2 += (dx / len) * 2000; y2 += (dy / len) * 2000; }
      if (distToSegment(px, py, x1, y1, x2, y2) <= tol) return { kind: "body" };
    } else if (d.type === "channel" && pts.length >= 3) {
      const ox = pts[2].x - pts[0].x, oy = pts[2].y - pts[0].y;
      const p3 = { x: pts[1].x + ox, y: pts[1].y + oy };
      if (distToSegment(px, py, pts[0].x, pts[0].y, pts[1].x, pts[1].y) <= tol ||
          distToSegment(px, py, pts[2].x, pts[2].y, p3.x, p3.y) <= tol) return { kind: "body" };
      if (px >= Math.min(pts[0].x, pts[1].x, pts[2].x, p3.x) && px <= Math.max(pts[0].x, pts[1].x, pts[2].x, p3.x) &&
          py >= Math.min(pts[0].y, pts[1].y, pts[2].y, p3.y) && py <= Math.max(pts[0].y, pts[1].y, pts[2].y, p3.y)) return { kind: "body" };
    } else if (d.type === "rect" || d.type === "fib") {
      const x1 = Math.min(pts[0].x, pts[1].x), x2 = d.style.extendRight ? bounds.right : Math.max(pts[0].x, pts[1].x);
      const y1 = Math.min(pts[0].y, pts[1].y), y2 = Math.max(pts[0].y, pts[1].y);
      if (px >= x1 - 8 && px <= x2 + 8 && py >= y1 - 8 && py <= y2 + 8) return { kind: "body" };
    } else if ((d.type === "long" || d.type === "short") && pts.length >= 3) {
      const x1 = Math.min(pts[0].x, pts[1].x), x2 = Math.max(pts[0].x, pts[1].x);
      const y1 = Math.min(pts[0].y, pts[1].y, pts[2].y), y2 = Math.max(pts[0].y, pts[1].y, pts[2].y);
      if (px >= x1 - 6 && px <= x2 + 6 && py >= y1 - 6 && py <= y2 + 6) return { kind: "body" };
    } else if (["xabcd", "path", "brush", "highlighter"].includes(d.type)) {
      for (let i = 0; i < pts.length - 1; i++) {
        if (distToSegment(px, py, pts[i].x, pts[i].y, pts[i + 1].x, pts[i + 1].y) <= tol + (d.type === "highlighter" ? 8 : 0)) {
          return { kind: "body" };
        }
      }
    } else if (d.type === "text" || d.type === "icon") {
      const r = d.type === "icon" ? 24 : 38 + (d.text ? d.text.length * 3.5 : 0);
      if (Math.abs(px - pts[0].x) <= r && Math.abs(py - pts[0].y) <= 24) return { kind: "body" };
    } else if (d.type === "callout" || d.type === "pricenote") {
      const pEnd = pts[1] || pts[0];
      if (distToSegment(px, py, pts[0].x, pts[0].y, pEnd.x, pEnd.y) <= tol) return { kind: "body" };
      if (Math.abs(px - pEnd.x) <= 60 && Math.abs(py - pEnd.y) <= 22) return { kind: "body" };
    }
    return null;
  }

  function findHit(px, py) {
    const bounds = getPlotBounds();
    const list = drawings.filter((d) => d.symbol === B.state.symbol);
    if (selectedId) {
      const sel = list.find((d) => d.id === selectedId);
      if (sel) {
        const h = hitTestDrawing(sel, px, py, bounds);
        if (h) return { drawing: sel, ...h };
      }
    }
    for (let i = list.length - 1; i >= 0; i--) {
      const h = hitTestDrawing(list[i], px, py, bounds);
      if (h) return { drawing: list[i], ...h };
    }
    return null;
  }

  // --- Dedicated 44x44px Interactive DOM Handles (Zero Lag, 100% Mobile Touch Reliability) ---
  function syncHandlesDOM() {
    if (!handlesLayer) return;
    const d = (activeType === "crosshair" && selectedId && !prefs.hideAll)
      ? drawings.find((x) => x.id === selectedId && x.symbol === B.state.symbol && x.visible)
      : null;

    if (!d) {
      if (handlesLayer.childElementCount) handlesLayer.innerHTML = "";
      return;
    }

    const bounds = getPlotBounds();
    const handles = getDrawingHandlesXY(d);
    const keep = new Set();

    handles.forEach((h) => {
      if (h.x < bounds.left - 18 || h.x > bounds.right + 18 || h.y < bounds.top - 18 || h.y > bounds.bottom + 18) return;
      const key = `${d.id}-${h.idx}`;
      keep.add(key);
      let el = handlesLayer.querySelector(`[data-hkey="${key}"]`);
      if (!el) {
        el = document.createElement("div");
        el.className = "tv-handle-hit";
        el.dataset.hkey = key;
        el.innerHTML = `<div class="tv-handle-ring"></div>`;

        el.addEventListener("pointerdown", (e) => {
          e.preventDefault();
          e.stopPropagation();
          closePopover();
          if (prefs.lockAll || d.locked) { B.showToast("Drawing locked"); return; }
          pushUndo();
          setChartInteractive(false);
          el.classList.add("dragging");
          try { el.setPointerCapture(e.pointerId); } catch {}
          activeEditDrag = {
            kind: "handle",
            drawing: d,
            handleIdx: h.idx,
            pointerId: e.pointerId,
            el,
            curX: h.x,
            curY: h.y
          };
        });

        el.addEventListener("pointermove", (e) => {
          if (!activeEditDrag || activeEditDrag.kind !== "handle" || activeEditDrag.pointerId !== e.pointerId) return;
          e.preventDefault();
          e.stopPropagation();
          const rect = chartContainer.getBoundingClientRect();
          const b = getPlotBounds();
          const rx = Math.max(b.left + 2, Math.min(b.right - 2, e.clientX - rect.left));
          const ry = Math.max(b.top + 4, Math.min(b.bottom - 4, e.clientY - rect.top));
          const pt = xyToPoint(rx, ry, true);
          if (!pt) return;

          const dd = activeEditDrag.drawing;
          const idx = activeEditDrag.handleIdx;
          if (dd.type === "long" || dd.type === "short") {
            const isLong = dd.type === "long";
            if (idx === 0) { dd.points[0].time = pt.time; dd.points[0].price = pt.price; dd.points[2].time = pt.time; }
            else if (idx === 3) { dd.points[1].time = pt.time; }
            else if (idx === 1) { dd.points[1].price = isLong ? Math.max(dd.points[0].price + 0.01, pt.price) : Math.min(dd.points[0].price - 0.01, pt.price); }
            else if (idx === 2) { dd.points[2].price = isLong ? Math.min(dd.points[0].price - 0.01, pt.price) : Math.max(dd.points[0].price + 0.01, pt.price); }
          } else {
            dd.points[idx] = pt;
          }
          const snapped = pointToXY(pt) || { x: rx, y: ry };
          activeEditDrag.curX = snapped.x;
          activeEditDrag.curY = snapped.y;
          render();
        });

        const endHandleDrag = (e) => {
          if (!activeEditDrag || activeEditDrag.kind !== "handle" || activeEditDrag.pointerId !== e.pointerId) return;
          el.classList.remove("dragging");
          activeEditDrag = null;
          setChartInteractive(true);
          saveDrawings();
          render();
        };
        el.addEventListener("pointerup", endHandleDrag);
        el.addEventListener("pointercancel", endHandleDrag);
        handlesLayer.appendChild(el);
      }
      el.style.transform = `translate3d(${Math.round(h.x)}px, ${Math.round(h.y)}px, 0)`;
    });

    Array.from(handlesLayer.children).forEach((ch) => {
      if (!keep.has(ch.dataset.hkey)) ch.remove();
    });
  }

  // --- Canvas Rendering (Exact TradingView Visuals + Blue Price/Time Axis Badges) ---
  function applyLineDash(style) {
    if (style === "dashed") ctx.setLineDash([6, 4]);
    else if (style === "dotted") ctx.setLineDash([2, 3]);
    else ctx.setLineDash([]);
  }

  function drawRoundedRect(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function drawPriceAxisPill(y, text, bg, bounds, fg = "#ffffff") {
    const x = bounds.isLeft ? 0 : bounds.right;
    const w = bounds.psW;
    const h = 20;
    ctx.save();
    ctx.fillStyle = bg;
    ctx.fillRect(x, Math.round(y - h / 2), w, h);
    ctx.fillStyle = fg;
    ctx.font = "500 11.5px -apple-system, BlinkMacSystemFont, Roboto, sans-serif";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText(text, x + 7, Math.round(y));
    ctx.restore();
  }

  function drawTimeAxisPill(x, text, bg, bounds, fg = "#ffffff") {
    ctx.save();
    ctx.font = "500 11px -apple-system, BlinkMacSystemFont, Roboto, sans-serif";
    const tw = ctx.measureText(text).width + 14;
    const h = 22;
    const y = bounds.bottom + 2;
    const bx = Math.max(bounds.left + 2, Math.min(bounds.right - tw - 2, Math.round(x - tw / 2)));
    drawRoundedRect(bx, y, tw, h, 3);
    ctx.fillStyle = bg;
    ctx.fill();
    ctx.fillStyle = fg;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text, bx + tw / 2, y + h / 2);
    ctx.restore();
  }

  function drawArrowHead(x1, y1, x2, y2, color, size = 11) {
    const angle = Math.atan2(y2 - y1, x2 - x1);
    ctx.save();
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x2, y2);
    ctx.lineTo(x2 - size * Math.cos(angle - Math.PI / 6), y2 - size * Math.sin(angle - Math.PI / 6));
    ctx.lineTo(x2 - size * Math.cos(angle + Math.PI / 6), y2 - size * Math.sin(angle + Math.PI / 6));
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawSingle(d, isSelected, bounds, pricePills, timePills) {
    if (!d.visible || !d.points.length) return;
    const pts = d.points.map(pointToXY);
    if (pts.some((p) => !p)) return;
    const st = d.style;
    const strokeCol = hexToRgba(st.color, st.colorOpacity ?? 1);

    ctx.save();
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    if (d.type === "hline" || d.type === "hray") {
      const x1 = d.type === "hline" ? bounds.left : pts[0].x;
      ctx.strokeStyle = strokeCol;
      ctx.lineWidth = st.width;
      applyLineDash(st.lineStyle);
      ctx.beginPath(); ctx.moveTo(x1, pts[0].y); ctx.lineTo(bounds.right, pts[0].y); ctx.stroke();
      ctx.setLineDash([]);
      if (d.text) {
        ctx.font = `${st.bold ? "700" : "500"} ${st.fontSize || 12}px -apple-system, Roboto, sans-serif`;
        ctx.fillStyle = st.textColor || strokeCol;
        ctx.textAlign = "left"; ctx.textBaseline = "bottom";
        ctx.fillText(d.text, Math.max(bounds.left + 8, x1 + 8), pts[0].y - 4);
      }
      pricePills.push({ y: pts[0].y, text: B.fmtComma(d.points[0].price), bg: isSelected ? "#2962ff" : st.color });
    } else if (d.type === "vline") {
      ctx.strokeStyle = strokeCol;
      ctx.lineWidth = st.width;
      applyLineDash(st.lineStyle);
      ctx.beginPath(); ctx.moveTo(pts[0].x, bounds.top); ctx.lineTo(pts[0].x, bounds.bottom); ctx.stroke();
      ctx.setLineDash([]);
      timePills.push({ x: pts[0].x, text: formatAxisDate(d.points[0].time), bg: isSelected ? "#2962ff" : st.color });
    } else if (d.type === "crossline") {
      ctx.strokeStyle = strokeCol;
      ctx.lineWidth = st.width;
      applyLineDash(st.lineStyle);
      ctx.beginPath();
      ctx.moveTo(bounds.left, pts[0].y); ctx.lineTo(bounds.right, pts[0].y);
      ctx.moveTo(pts[0].x, bounds.top); ctx.lineTo(pts[0].x, bounds.bottom);
      ctx.stroke();
      ctx.setLineDash([]);
      pricePills.push({ y: pts[0].y, text: B.fmtComma(d.points[0].price), bg: isSelected ? "#2962ff" : st.color });
      timePills.push({ x: pts[0].x, text: formatAxisDate(d.points[0].time), bg: isSelected ? "#2962ff" : st.color });
    } else if (["trendline", "ray", "infoline", "extline", "angle", "arrow"].includes(d.type)) {
      let x1 = pts[0].x, y1 = pts[0].y, x2 = pts[1].x, y2 = pts[1].y;
      const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy) || 1;
      if (d.type === "extline" || st.extendLeft) { x1 -= (dx / len) * 2000; y1 -= (dy / len) * 2000; }
      if (d.type === "ray" || d.type === "extline" || st.extendRight) { x2 += (dx / len) * 2000; y2 += (dy / len) * 2000; }

      ctx.strokeStyle = strokeCol;
      ctx.lineWidth = st.width;
      applyLineDash(st.lineStyle);
      ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
      ctx.setLineDash([]);

      if (d.type === "arrow") drawArrowHead(pts[0].x, pts[0].y, pts[1].x, pts[1].y, strokeCol, 12);

      // Trend Angle Arc + Degrees
      if (d.type === "angle") {
        const deg = -Math.round((Math.atan2(pts[1].y - pts[0].y, pts[1].x - pts[0].x) * 180) / Math.PI);
        const rad = Math.min(48, Math.max(24, len * 0.4));
        ctx.strokeStyle = hexToRgba(st.color, 0.7);
        ctx.lineWidth = 1;
        ctx.setLineDash([3, 3]);
        ctx.beginPath(); ctx.moveTo(pts[0].x, pts[0].y); ctx.lineTo(pts[0].x + rad + 16, pts[0].y); ctx.stroke();
        ctx.setLineDash([]);
        const ang = Math.atan2(pts[1].y - pts[0].y, pts[1].x - pts[0].x);
        ctx.beginPath();
        ctx.arc(pts[0].x, pts[0].y, rad, 0, ang, ang < 0);
        ctx.stroke();
        ctx.fillStyle = "#e6eef4";
        ctx.font = "500 11.5px -apple-system, Roboto, sans-serif";
        ctx.textAlign = "left"; ctx.textBaseline = "middle";
        ctx.fillText(`${deg}°`, pts[0].x + rad + 6, pts[0].y + (ang < 0 ? -10 : 12));
      }

      // Info Line Box
      if (d.type === "infoline") {
        const diff = d.points[1].price - d.points[0].price;
        const pct = d.points[0].price ? ((diff / d.points[0].price) * 100).toFixed(2) : "0.00";
        const deg = -Math.round((Math.atan2(pts[1].y - pts[0].y, pts[1].x - pts[0].x) * 180) / Math.PI);
        const barsCnt = Math.round(Math.abs(d.points[1].time - d.points[0].time) / (B.TF_SEC[B.state.tf] || 60));
        const l1 = `${diff >= 0 ? "+" : ""}${B.fmtRaw(diff)} (${diff >= 0 ? "+" : ""}${pct}%)`;
        const l2 = `${barsCnt} bars, ${formatDuration(d.points[1].time - d.points[0].time)} · ${deg}°`;
        const mx = (pts[0].x + pts[1].x) / 2, my = (pts[0].y + pts[1].y) / 2;
        ctx.font = "500 11px -apple-system, Roboto, sans-serif";
        const tw = Math.max(ctx.measureText(l1).width, ctx.measureText(l2).width) + 16;
        drawRoundedRect(mx - tw / 2, my + 10, tw, 36, 5);
        ctx.fillStyle = "rgba(22, 31, 39, 0.94)"; ctx.fill();
        ctx.strokeStyle = strokeCol; ctx.lineWidth = 1; ctx.stroke();
        ctx.fillStyle = "#eef3f7"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
        ctx.fillText(l1, mx, my + 22);
        ctx.fillStyle = "#9fb0be"; ctx.fillText(l2, mx, my + 36);
      }

      if (d.text) {
        const mx = (pts[0].x + pts[1].x) / 2, my = (pts[0].y + pts[1].y) / 2;
        ctx.font = `${st.bold ? "700" : "500"} ${st.fontSize || 12}px -apple-system, Roboto, sans-serif`;
        ctx.fillStyle = st.textColor || strokeCol;
        ctx.textAlign = "center"; ctx.textBaseline = "bottom";
        ctx.fillText(d.text, mx, my - 7);
      }
    } else if (d.type === "channel" && pts.length >= 2) {
      const p2 = pts[2] || { x: pts[0].x, y: pts[0].y + 42 };
      const ox = p2.x - pts[0].x, oy = p2.y - pts[0].y;
      const p3 = { x: pts[1].x + ox, y: pts[1].y + oy };
      ctx.fillStyle = hexToRgba(st.fillColor || st.color, st.fillOpacity ?? 0.15);
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y); ctx.lineTo(pts[1].x, pts[1].y);
      ctx.lineTo(p3.x, p3.y); ctx.lineTo(p2.x, p2.y); ctx.closePath(); ctx.fill();

      ctx.strokeStyle = strokeCol; ctx.lineWidth = st.width; applyLineDash(st.lineStyle);
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y); ctx.lineTo(pts[1].x, pts[1].y);
      ctx.moveTo(p2.x, p2.y); ctx.lineTo(p3.x, p3.y); ctx.stroke();

      if (st.showMidline !== false) {
        ctx.setLineDash([4, 4]); ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(pts[0].x + ox / 2, pts[0].y + oy / 2);
        ctx.lineTo(pts[1].x + ox / 2, pts[1].y + oy / 2); ctx.stroke();
      }
      ctx.setLineDash([]);
    } else if (d.type === "rect" && pts.length >= 2) {
      const x = Math.min(pts[0].x, pts[1].x), y = Math.min(pts[0].y, pts[1].y);
      const w = (st.extendRight ? bounds.right : Math.max(pts[0].x, pts[1].x)) - x;
      const h = Math.max(2, Math.abs(pts[1].y - pts[0].y));
      ctx.fillStyle = hexToRgba(st.fillColor || st.color, st.fillOpacity ?? 0.16);
      ctx.fillRect(x, y, w, h);
      ctx.strokeStyle = strokeCol; ctx.lineWidth = st.width; applyLineDash(st.lineStyle);
      ctx.strokeRect(x, y, w, h);
      if (st.showMidline) {
        ctx.setLineDash([4, 4]);
        ctx.beginPath(); ctx.moveTo(x, y + h / 2); ctx.lineTo(x + w, y + h / 2); ctx.stroke();
      }
      ctx.setLineDash([]);
      if (d.text) {
        ctx.font = `${st.bold ? "700" : "500"} ${st.fontSize || 12.5}px -apple-system, Roboto, sans-serif`;
        ctx.fillStyle = st.textColor || "#eef3f7";
        ctx.textAlign = "center"; ctx.textBaseline = "middle";
        ctx.fillText(d.text, x + w / 2, y + h / 2);
      }
    } else if (d.type === "fib" && pts.length >= 2) {
      const sr = B.mainSeries();
      const xL = Math.min(pts[0].x, pts[1].x);
      const xR = st.extendRight ? bounds.right : Math.max(pts[0].x, pts[1].x);
      const pStart = st.reverse ? d.points[1].price : d.points[0].price;
      const pEnd = st.reverse ? d.points[0].price : d.points[1].price;
      const diff = pStart - pEnd;
      const levels = (st.levels || TV_FIB_LEVELS).filter((l) => l.on);

      ctx.strokeStyle = "rgba(138, 155, 168, 0.78)";
      ctx.lineWidth = 1; ctx.setLineDash([3, 3]);
      ctx.beginPath(); ctx.moveTo(pts[0].x, pts[0].y); ctx.lineTo(pts[1].x, pts[1].y); ctx.stroke();
      ctx.setLineDash([]);

      const coords = levels.map((lv) => {
        const price = pEnd + diff * lv.v;
        return { ...lv, price, y: sr.priceToCoordinate(price) };
      }).filter((c) => c.y !== null && Number.isFinite(c.y));

      if (st.showFill !== false) {
        for (let i = 0; i < coords.length - 1; i++) {
          const a = coords[i], b = coords[i + 1];
          ctx.fillStyle = hexToRgba(b.color, st.fillOpacity ?? 0.12);
          ctx.fillRect(xL, Math.min(a.y, b.y), Math.max(2, xR - xL), Math.abs(b.y - a.y));
        }
      }
      ctx.font = "400 11px -apple-system, Roboto, sans-serif";
      ctx.textAlign = "left"; ctx.textBaseline = "bottom";
      for (const c of coords) {
        ctx.strokeStyle = c.color; ctx.lineWidth = st.width || 1; applyLineDash(st.lineStyle);
        ctx.beginPath(); ctx.moveTo(xL, c.y); ctx.lineTo(xR, c.y); ctx.stroke(); ctx.setLineDash([]);
        ctx.fillStyle = c.color;
        ctx.fillText(st.showPrices !== false ? `${c.v} (${B.fmtComma(c.price)})` : `${c.v}`, xL + 4, c.y - 2);
      }
    } else if ((d.type === "long" || d.type === "short") && pts.length >= 3) {
      const pE = d.points[0].price, pTP = d.points[1].price, pSL = d.points[2].price;
      const xL = Math.min(pts[0].x, pts[1].x), xR = Math.max(pts[0].x, pts[1].x);
      const boxW = Math.max(26, xR - xL);
      const yE = pts[0].y, yTP = pts[1].y, ySL = pts[2].y;
      const pCol = st.profitColor || "#089981", sCol = st.stopColor || "#f23645", op = st.fillOpacity ?? 0.22;

      ctx.fillStyle = hexToRgba(pCol, op);
      ctx.fillRect(xL, Math.min(yE, yTP), boxW, Math.max(2, Math.abs(yTP - yE)));
      ctx.strokeStyle = hexToRgba(pCol, 0.9); ctx.lineWidth = st.width || 1; applyLineDash(st.lineStyle);
      ctx.beginPath(); ctx.moveTo(xL, yTP); ctx.lineTo(xL + boxW, yTP); ctx.stroke();

      ctx.fillStyle = hexToRgba(sCol, op);
      ctx.fillRect(xL, Math.min(yE, ySL), boxW, Math.max(2, Math.abs(ySL - yE)));
      ctx.strokeStyle = hexToRgba(sCol, 0.9); ctx.lineWidth = st.width || 1;
      ctx.beginPath(); ctx.moveTo(xL, ySL); ctx.lineTo(xL + boxW, ySL); ctx.stroke();

      ctx.strokeStyle = "#8a9ba8"; ctx.lineWidth = st.width || 1;
      ctx.beginPath(); ctx.moveTo(xL, yE); ctx.lineTo(xL + boxW, yE); ctx.stroke(); ctx.setLineDash([]);

      const reward = Math.abs(pTP - pE), risk = Math.abs(pE - pSL);
      const rr = risk > 0 ? (reward / risk).toFixed(2) : "∞";
      const tpPct = pE > 0 ? ((reward / pE) * 100).toFixed(2) : "0.00";
      const slPct = pE > 0 ? ((risk / pE) * 100).toFixed(2) : "0.00";
      const cx = xL + boxW / 2;
      const drawPill = (txt, py, bg) => {
        ctx.font = "500 11px -apple-system, Roboto, sans-serif";
        const tw = ctx.measureText(txt).width + 14;
        drawRoundedRect(cx - tw / 2, py - 10, tw, 20, 4);
        ctx.fillStyle = bg; ctx.fill();
        ctx.fillStyle = "#ffffff"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
        ctx.fillText(txt, cx, py);
      };
      const isLong = d.type === "long";
      drawPill(`Target: ${B.fmtRaw(reward)} (${tpPct}%)`, isLong ? yTP - 13 : yTP + 13, pCol);
      drawPill(`Stop: ${B.fmtRaw(risk)} (${slPct}%)`, isLong ? ySL + 13 : ySL - 13, sCol);
      drawPill(`Risk/Reward Ratio: ${rr}`, yE, "rgba(38, 50, 62, 0.94)");

      if (isSelected) {
        pricePills.push({ y: yTP, text: B.fmtComma(pTP), bg: pCol });
        pricePills.push({ y: yE,  text: B.fmtComma(pE),  bg: "#4d5e6d" });
        pricePills.push({ y: ySL, text: B.fmtComma(pSL), bg: sCol });
      }
    } else if (d.type === "xabcd") {
      ctx.fillStyle = hexToRgba(st.fillColor || st.color, st.fillOpacity ?? 0.16);
      if (pts.length >= 3) {
        ctx.beginPath(); ctx.moveTo(pts[0].x, pts[0].y); ctx.lineTo(pts[1].x, pts[1].y); ctx.lineTo(pts[2].x, pts[2].y); ctx.closePath(); ctx.fill();
      }
      if (pts.length >= 5) {
        ctx.beginPath(); ctx.moveTo(pts[2].x, pts[2].y); ctx.lineTo(pts[3].x, pts[3].y); ctx.lineTo(pts[4].x, pts[4].y); ctx.closePath(); ctx.fill();
      }
      ctx.strokeStyle = strokeCol; ctx.lineWidth = st.width || 1.5; applyLineDash(st.lineStyle);
      ctx.beginPath(); pts.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y))); ctx.stroke(); ctx.setLineDash([]);

      const ratioLeg = (i1, i2, a, b, c, e) => {
        if (pts.length <= Math.max(i1, i2)) return;
        ctx.save(); ctx.strokeStyle = hexToRgba(st.color, 0.75); ctx.lineWidth = 1; ctx.setLineDash([4, 3]);
        ctx.beginPath(); ctx.moveTo(pts[i1].x, pts[i1].y); ctx.lineTo(pts[i2].x, pts[i2].y); ctx.stroke(); ctx.setLineDash([]);
        const den = Math.abs(d.points[e].price - d.points[c].price);
        if (den > 0) {
          const r = (Math.abs(d.points[b].price - d.points[a].price) / den).toFixed(3);
          const mx = (pts[i1].x + pts[i2].x) / 2, my = (pts[i1].y + pts[i2].y) / 2;
          ctx.font = "500 10.5px -apple-system, Roboto, sans-serif";
          const tw = ctx.measureText(r).width + 8;
          drawRoundedRect(mx - tw / 2, my - 8, tw, 16, 3);
          ctx.fillStyle = "rgba(15, 21, 26, 0.88)"; ctx.fill();
          ctx.fillStyle = "#d8e3ec"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(r, mx, my);
        }
        ctx.restore();
      };
      ratioLeg(0, 2, 1, 2, 0, 1); ratioLeg(1, 3, 2, 3, 1, 2); ratioLeg(2, 4, 3, 4, 2, 3); ratioLeg(0, 4, 0, 4, 0, 1);

      const labels = ["X", "A", "B", "C", "D"];
      pts.forEach((p, i) => {
        const isPeak = (i > 0 && p.y < pts[i - 1].y) || (i === 0 && pts[1] && p.y < pts[1].y);
        const ly = isPeak ? p.y - 14 : p.y + 14;
        drawRoundedRect(p.x - 10, ly - 9, 20, 18, 4);
        ctx.fillStyle = st.color; ctx.fill();
        ctx.fillStyle = "#ffffff"; ctx.font = "600 11px -apple-system, Roboto, sans-serif";
        ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(labels[i] || "", p.x, ly);
      });
    } else if (d.type === "path") {
      ctx.strokeStyle = strokeCol; ctx.lineWidth = st.width || 2; applyLineDash(st.lineStyle);
      ctx.beginPath(); pts.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y))); ctx.stroke();
      ctx.setLineDash([]);
      if (pts.length >= 2) drawArrowHead(pts[pts.length - 2].x, pts[pts.length - 2].y, pts[pts.length - 1].x, pts[pts.length - 1].y, strokeCol, 11);
    } else if (d.type === "brush" || d.type === "highlighter") {
      if (pts.length >= 2) {
        ctx.strokeStyle = d.type === "highlighter" ? hexToRgba(st.color, st.colorOpacity ?? 0.35) : strokeCol;
        ctx.lineWidth = st.width || (d.type === "highlighter" ? 16 : 2);
        ctx.beginPath(); ctx.moveTo(pts[0].x, pts[0].y);
        for (let i = 1; i < pts.length - 1; i++) {
          ctx.quadraticCurveTo(pts[i].x, pts[i].y, (pts[i].x + pts[i + 1].x) / 2, (pts[i].y + pts[i + 1].y) / 2);
        }
        ctx.lineTo(pts[pts.length - 1].x, pts[pts.length - 1].y);
        ctx.stroke();
      }
    } else if (d.type === "text") {
      const txt = d.text || "Text";
      ctx.font = `${st.bold ? "700" : "400"} ${st.fontSize || 13}px -apple-system, Roboto, sans-serif`;
      const lines = txt.split("\n"), lh = (st.fontSize || 13) * 1.3;
      const boxW = Math.max(...lines.map((l) => ctx.measureText(l).width)) + 16;
      const boxH = lines.length * lh + 10;
      if (st.textBg) {
        drawRoundedRect(pts[0].x - 8, pts[0].y - boxH / 2, boxW, boxH, 5);
        ctx.fillStyle = hexToRgba(st.textBgColor || "#1b2631", st.fillOpacity ?? 0.92); ctx.fill();
        ctx.strokeStyle = strokeCol; ctx.lineWidth = 1; ctx.stroke();
      }
      ctx.fillStyle = st.textColor || "#eef3f7"; ctx.textAlign = "left"; ctx.textBaseline = "middle";
      lines.forEach((line, idx) => ctx.fillText(line, pts[0].x, pts[0].y - boxH / 2 + 5 + lh * (idx + 0.5)));
    } else if (d.type === "callout" || d.type === "pricenote") {
      const pEnd = pts[1] || { x: pts[0].x + 56, y: pts[0].y - 34 };
      const label = d.type === "pricenote" ? `${B.fmtComma(d.points[0].price)}${d.text ? " · " + d.text : ""}` : (d.text || "Callout");
      ctx.strokeStyle = strokeCol; ctx.lineWidth = st.width || 1.4; applyLineDash(st.lineStyle);
      ctx.beginPath(); ctx.moveTo(pts[0].x, pts[0].y); ctx.lineTo(pEnd.x, pEnd.y); ctx.stroke(); ctx.setLineDash([]);
      ctx.beginPath(); ctx.arc(pts[0].x, pts[0].y, 3.5, 0, Math.PI * 2); ctx.fillStyle = strokeCol; ctx.fill();
      ctx.font = `${st.bold ? "700" : "500"} ${st.fontSize || 12.5}px -apple-system, Roboto, sans-serif`;
      const tw = ctx.measureText(label).width + 18;
      drawRoundedRect(pEnd.x - tw / 2, pEnd.y - 13, tw, 26, 5);
      ctx.fillStyle = hexToRgba(st.textBgColor || "#1b2631", 0.94); ctx.fill();
      ctx.strokeStyle = strokeCol; ctx.lineWidth = 1.2; ctx.stroke();
      ctx.fillStyle = st.textColor || "#eef3f7"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText(label, pEnd.x, pEnd.y);
    } else if (d.type === "icon") {
      ctx.font = `${st.fontSize || 24}px -apple-system, "Segoe UI Emoji", Roboto, sans-serif`;
      ctx.fillStyle = strokeCol; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText(d.iconChar || "▲", pts[0].x, pts[0].y);
    }

    ctx.restore();

    // Exact TradingView Mobile Selected Axis Highlight (Blue Price & Date Pills for anchor points!)
    if (isSelected && !["long", "short", "hline", "hray", "vline", "crossline", "brush", "highlighter"].includes(d.type)) {
      const anchorIndices = pts.length <= 2 ? pts.map((_, i) => i) : [0, pts.length - 1];
      anchorIndices.forEach((i) => {
        pricePills.push({ y: pts[i].y, text: B.fmtComma(d.points[i].price), bg: "#2962ff" });
        timePills.push({ x: pts[i].x, text: formatAxisDate(d.points[i].time), bg: "#2962ff" });
      });
    }
  }

  function drawMeasureOverlay(m, bounds) {
    const p0 = pointToXY(m.p0), p1 = pointToXY(m.p1);
    if (!p0 || !p1) return;
    const diff = m.p1.price - m.p0.price, isUp = diff >= 0, col = isUp ? "#2962ff" : "#f23645";
    const x = Math.min(p0.x, p1.x), y = Math.min(p0.y, p1.y), w = Math.abs(p1.x - p0.x), h = Math.abs(p1.y - p0.y);
    ctx.save();
    ctx.fillStyle = hexToRgba(col, 0.22); ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = hexToRgba(col, 0.85); ctx.lineWidth = 1; ctx.strokeRect(x, y, w, h);
    const cx = x + w / 2, cy = y + h / 2;
    ctx.beginPath(); ctx.moveTo(x, cy); ctx.lineTo(x + w, cy); ctx.moveTo(cx, y); ctx.lineTo(cx, y + h); ctx.stroke();
    const pct = m.p0.price ? ((diff / m.p0.price) * 100).toFixed(2) : "0.00";
    const barCnt = Math.round(Math.abs(m.p1.time - m.p0.time) / (B.TF_SEC[B.state.tf] || 60));
    const l1 = `${diff >= 0 ? "+" : ""}${B.fmtRaw(diff)} (${diff >= 0 ? "+" : ""}${pct}%)`;
    const l2 = `${barCnt} bars, ${formatDuration(m.p1.time - m.p0.time)}`;
    ctx.font = "600 11.5px -apple-system, Roboto, sans-serif";
    const tw = Math.max(ctx.measureText(l1).width, ctx.measureText(l2).width) + 20;
    const bx = Math.max(bounds.left + 6, Math.min(bounds.right - tw - 6, cx - tw / 2));
    const by = isUp ? Math.max(8, y - 46) : Math.min(bounds.bottom - 46, y + h + 8);
    drawRoundedRect(bx, by, tw, 38, 6); ctx.fillStyle = col; ctx.fill();
    ctx.fillStyle = "#ffffff"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText(l1, bx + tw / 2, by + 13);
    ctx.font = "400 11px -apple-system, Roboto, sans-serif"; ctx.fillText(l2, bx + tw / 2, by + 27);
    ctx.restore();
  }

  function render() {
    if (!canvas || !ctx) return;
    const bounds = getPlotBounds();
    const dpr = Math.min(window.devicePixelRatio || 1, 3);
    const tw = Math.round(bounds.w * dpr), th = Math.round(bounds.h * dpr);
    if (canvas.width !== tw || canvas.height !== th) { canvas.width = tw; canvas.height = th; }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, bounds.w, bounds.h);

    const pricePills = [];
    const timePills = [];

    ctx.save();
    ctx.beginPath();
    ctx.rect(bounds.left, bounds.top, bounds.right - bounds.left, bounds.bottom - bounds.top);
    ctx.clip();

    if (!prefs.hideAll) {
      const sym = B.state.symbol;
      for (const d of drawings) {
        if (d.symbol !== sym) continue;
        drawSingle(d, d.id === selectedId, bounds, pricePills, timePills);
      }
      if (draft) drawSingle(draft, false, bounds, pricePills, timePills);
    }

    if (measureBox) drawMeasureOverlay(measureBox, bounds);

    if (zoomBox) {
      const zx = Math.min(zoomBox.x0, zoomBox.x1), zw = Math.abs(zoomBox.x1 - zoomBox.x0);
      ctx.fillStyle = "rgba(41, 98, 255, 0.22)"; ctx.fillRect(zx, bounds.top, zw, bounds.bottom - bounds.top);
      ctx.strokeStyle = "#2962ff"; ctx.lineWidth = 1; ctx.strokeRect(zx, bounds.top, zw, bounds.bottom - bounds.top);
    }

    // Active Handle-Drag Dashed Alignment Crosshair (Exact video_2.mp4 00:24)
    if (activeEditDrag && activeEditDrag.kind === "handle") {
      const hx = activeEditDrag.curX, hy = activeEditDrag.curY;
      ctx.save();
      ctx.strokeStyle = "rgba(180, 195, 208, 0.65)";
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(bounds.left, hy); ctx.lineTo(bounds.right, hy);
      ctx.moveTo(hx, bounds.top); ctx.lineTo(hx, bounds.bottom);
      ctx.stroke();
      ctx.restore();
    }

    // TradingView Mobile Movable Blue Anchor Crosshair (Exact video_2.mp4 00:04-00:14)
    if (anchorCursor && activeType !== "crosshair") {
      const pt = xyToPoint(anchorCursor.x, anchorCursor.y, true);
      const snapped = pt ? (pointToXY(pt) || anchorCursor) : anchorCursor;
      ctx.save();
      ctx.strokeStyle = "rgba(41, 98, 255, 0.78)";
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(bounds.left, snapped.y); ctx.lineTo(bounds.right, snapped.y);
      ctx.moveTo(snapped.x, bounds.top); ctx.lineTo(snapped.x, bounds.bottom);
      ctx.stroke();
      ctx.setLineDash([]);

      // Crisp Blue Anchor Target Ring
      ctx.beginPath();
      ctx.arc(snapped.x, snapped.y, 7.5, 0, Math.PI * 2);
      ctx.fillStyle = "#0f151a";
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = "#2962ff";
      ctx.stroke();
      ctx.restore();

      if (pt) {
        pricePills.push({ y: snapped.y, text: B.fmtComma(pt.price), bg: "#323c46" });
        timePills.push({ x: snapped.x, text: formatAxisDate(pt.time), bg: "#323c46" });
      }
    }

    ctx.restore();

    // Render Price Axis Pills & Time Axis Pills cleanly outside plot clip
    for (const p of pricePills) {
      if (p.y > 10 && p.y < bounds.bottom - 8) drawPriceAxisPill(p.y, p.text, p.bg, bounds);
    }
    // Keep up to 2 non-overlapping time pills cleanly on bottom time axis
    const drawnTimeXs = [];
    for (const t of timePills) {
      if (t.x > bounds.left + 4 && t.x < bounds.right - 4) {
        if (!drawnTimeXs.some((ox) => Math.abs(ox - t.x) < 126)) {
          drawTimeAxisPill(t.x, t.text, t.bg, bounds);
          drawnTimeXs.push(t.x);
        }
      }
    }

    syncHandlesDOM();
  }

  // --- Tool Activation & Anchor Crosshair Flow ---
  function isDirectFingerTool(type) {
    return type === "brush" || type === "highlighter" || type === "zoom";
  }

  function enterToolMode(group, subType) {
    activeGroup = group;
    activeType = subType;
    if (TOOL_GROUPS[group]) { prefs.subSelection[group] = subType; savePrefs(); }

    selectedId = null;
    draft = null;
    measureBox = null;
    zoomBox = null;
    closePopover();
    updateFloatBar();

    if (activeType === "crosshair") {
      anchorCursor = null;
      canvas.classList.remove("drawing-active");
      setChartInteractive(true);
      if (drawBarWasOpen) { $("draw-bar").classList.remove("collapsed"); drawBarWasOpen = false; }
    } else {
      // Auto-hide left draw bar while placing anchor for full chart width (exact video_2.mp4)
      const db = $("draw-bar");
      if (db && !db.classList.contains("collapsed") && !isDirectFingerTool(activeType)) {
        drawBarWasOpen = true;
        db.classList.add("collapsed");
      }
      canvas.classList.add("drawing-active");
      setChartInteractive(false);
      if (!isDirectFingerTool(activeType)) {
        const b = getPlotBounds();
        anchorCursor = { x: Math.round((b.left + b.right) / 2), y: Math.round((b.top + b.bottom) / 2) };
      } else {
        anchorCursor = null;
      }
    }

    syncLeftToolbarUI();
    updateAnchorBanner();
    render();
  }

  function syncLeftToolbarUI() {
    document.querySelectorAll(".draw-tool").forEach((btn) => {
      const t = btn.dataset.tool;
      if (t === "magnet") btn.classList.toggle("active", prefs.magnet);
      else if (t === "stay") btn.classList.toggle("active", prefs.stay);
      else if (t === "lock") btn.classList.toggle("active", prefs.lockAll);
      else if (t === "hide") btn.classList.toggle("active", prefs.hideAll);
      else btn.classList.toggle("active", t === activeGroup);
    });
  }

  function updateAnchorBanner() {
    if (!anchorBanner) return;
    if (activeType === "crosshair") {
      anchorBanner.classList.remove("show");
      return;
    }

    let msg = "Move the point to position the anchor then tap to place";
    let showDone = false;
    if (isDirectFingerTool(activeType)) {
      msg = activeType === "zoom" ? "Drag across candles to zoom in" : `Draw freehand with ${TOOL_LABELS[activeType]}`;
    } else if (draft) {
      if (draft.type === "xabcd") msg = `Move point ${["X","A","B","C","D"][draft.points.length] || "D"} (${draft.points.length}/5) then tap to place`;
      else if (draft.type === "path") { msg = "Move next point then tap (or Done to finish)"; showDone = draft.points.length >= 2; }
      else if (draft.type === "channel" && draft.points.length === 2) msg = "Move to set parallel channel width then tap";
      else msg = "Move to position second anchor then tap to place";
    }

    anchorBanner.innerHTML = `
      <span>${msg}</span>
      <span class="tv-anchor-acts">
        ${showDone ? `<button id="tv-ab-done" class="tv-anchor-done">Done</button>` : ""}
        <button id="tv-ab-x" class="tv-anchor-x" aria-label="Cancel">&times;</button>
      </span>
    `;
    anchorBanner.classList.add("show");
    const doneBtn = $("tv-ab-done");
    if (doneBtn) doneBtn.onclick = (e) => { e.stopPropagation(); if (draft && draft.points.length >= 2) commitDrawing(draft); };
    $("tv-ab-x").onclick = (e) => { e.stopPropagation(); enterToolMode("crosshair", "crosshair"); };
  }

  function commitDrawing(d, openTextAfter = false) {
    pushUndo();
    drawings.push(d);
    selectedId = d.id;
    draft = null;
    saveDrawings();

    if (!prefs.stay) {
      activeGroup = "crosshair";
      activeType = "crosshair";
      anchorCursor = null;
      canvas.classList.remove("drawing-active");
      setChartInteractive(true);
      if (drawBarWasOpen) { $("draw-bar").classList.remove("collapsed"); drawBarWasOpen = false; }
      syncLeftToolbarUI();
    } else {
      const b = getPlotBounds();
      if (!isDirectFingerTool(activeType)) {
        anchorCursor = { x: Math.round((b.left + b.right) / 2), y: Math.round((b.top + b.bottom) / 2) };
      }
    }

    updateAnchorBanner();
    updateFloatBar();
    render();
    if (openTextAfter) openDrawingStyleSheet(d, "text");
  }

  // --- Place Anchor Point at Current Crosshair Position ---
  function placeAnchorAtCursor() {
    if (!anchorCursor) return;
    const pt = xyToPoint(anchorCursor.x, anchorCursor.y, true);
    if (!pt) return;

    // 1. Single-anchor instant tools
    if (["hline", "hray", "vline", "crossline"].includes(activeType)) {
      commitDrawing(createDrawingObject(activeType, [pt]));
      return;
    }
    if (activeType === "text") {
      commitDrawing(createDrawingObject("text", [pt], { text: "Text" }), true);
      return;
    }
    if (activeType === "icon") {
      commitDrawing(createDrawingObject("icon", [pt], { iconChar: prefs.activeIcon }));
      return;
    }
    if (activeType === "long" || activeType === "short") {
      const tfSec = B.TF_SEC[B.state.tf] || 60;
      const step = Math.max(B.cfg().spread * 12, B.lastPrice() * 0.0022);
      const isLong = activeType === "long";
      const tp = Number((isLong ? pt.price + step * 2 : pt.price - step * 2).toFixed(B.cfg().decimals));
      const sl = Number((isLong ? pt.price - step : pt.price + step).toFixed(B.cfg().decimals));
      commitDrawing(createDrawingObject(activeType, [pt, { time: pt.time + tfSec * 14, price: tp }, { time: pt.time, price: sl }]));
      return;
    }
    if (activeType === "ruler") {
      if (!measureBox || measureBox.done) {
        measureBox = { p0: pt, p1: { ...pt }, done: false };
      } else {
        measureBox.p1 = pt;
        measureBox.done = true;
        enterToolMode("crosshair", "crosshair");
        return;
      }
      render();
      return;
    }

    // 2. Multi-anchor tools (XABCD 5-tap, Path, Channel 3-tap, Standard 2-tap)
    if (activeType === "xabcd") {
      if (!draft) draft = createDrawingObject("xabcd", [pt, { ...pt }]);
      else {
        draft.points[draft.points.length - 1] = pt;
        if (draft.points.length >= 5) { commitDrawing(draft); return; }
        draft.points.push({ ...pt });
      }
      updateAnchorBanner(); render(); return;
    }
    if (activeType === "path") {
      if (!draft) draft = createDrawingObject("path", [pt, { ...pt }]);
      else {
        draft.points[draft.points.length - 1] = pt;
        draft.points.push({ ...pt });
      }
      updateAnchorBanner(); render(); return;
    }
    if (activeType === "channel") {
      if (!draft) {
        draft = createDrawingObject("channel", [pt, { ...pt }]);
      } else if (draft.points.length === 2) {
        draft.points[1] = pt;
        draft.points.push({ ...pt });
      } else {
        draft.points[2] = pt;
        commitDrawing(draft);
        return;
      }
      updateAnchorBanner(); render(); return;
    }

    // Standard 2-point tools (Trendline, Ray, InfoLine, ExtLine, Angle, Arrow, Fib, Rect, Callout, PriceNote)
    if (!draft) {
      draft = createDrawingObject(activeType, [pt, { ...pt }]);
      updateAnchorBanner();
      render();
    } else {
      draft.points[1] = pt;
      commitDrawing(draft, activeType === "callout" || activeType === "pricenote");
    }
  }

  // --- Drawing Mode Canvas Touch/Pointer Handlers (1:1 Relative Crosshair Slide + Tap to Place) ---
  let drawPointer = null;

  canvas.addEventListener("pointerdown", (e) => {
    if (activeType === "crosshair") return;
    e.preventDefault();
    e.stopPropagation();
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left, y = e.clientY - rect.top;

    if (isDirectFingerTool(activeType)) {
      try { canvas.setPointerCapture(e.pointerId); } catch {}
      if (activeType === "zoom") {
        zoomBox = { x0: x, x1: x };
        drawPointer = { mode: "zoom", pointerId: e.pointerId, startX: x, moved: false };
      } else {
        const pt = xyToPoint(x, y, false);
        if (!pt) return;
        draft = createDrawingObject(activeType, [pt]);
        drawPointer = { mode: "freehand", pointerId: e.pointerId, lastX: x, lastY: y };
      }
      render();
      return;
    }

    // Relative Anchor Slide Mode (Thumb never covers the anchor point!)
    try { canvas.setPointerCapture(e.pointerId); } catch {}
    drawPointer = {
      mode: "anchor",
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      origAX: anchorCursor ? anchorCursor.x : x,
      origAY: anchorCursor ? anchorCursor.y : y,
      moved: false
    };
  });

  canvas.addEventListener("pointermove", (e) => {
    if (!drawPointer || drawPointer.pointerId !== e.pointerId) return;
    e.preventDefault();
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left, y = e.clientY - rect.top;

    if (drawPointer.mode === "zoom" && zoomBox) {
      zoomBox.x1 = x;
      if (Math.abs(x - drawPointer.startX) > 10) drawPointer.moved = true;
      render(); return;
    }

    if (drawPointer.mode === "freehand" && draft) {
      if (Math.hypot(x - drawPointer.lastX, y - drawPointer.lastY) >= 4) {
        const pt = xyToPoint(x, y, false);
        if (pt) {
          draft.points.push(pt);
          drawPointer.lastX = x; drawPointer.lastY = y;
          render();
        }
      }
      return;
    }

    if (drawPointer.mode === "anchor" && anchorCursor) {
      const dx = e.clientX - drawPointer.startX;
      const dy = e.clientY - drawPointer.startY;
      if (Math.hypot(dx, dy) > 6) drawPointer.moved = true;
      const b = getPlotBounds();
      anchorCursor.x = Math.max(b.left + 4, Math.min(b.right - 4, drawPointer.origAX + dx));
      anchorCursor.y = Math.max(b.top + 6, Math.min(b.bottom - 6, drawPointer.origAY + dy));

      const pt = xyToPoint(anchorCursor.x, anchorCursor.y, true);
      if (pt) {
        if (draft && draft.points.length >= 2) draft.points[draft.points.length - 1] = pt;
        if (measureBox && !measureBox.done) measureBox.p1 = pt;
      }
      render();
    }
  });

  function finishDrawPointer(e) {
    if (!drawPointer || drawPointer.pointerId !== e.pointerId) return;
    const dp = drawPointer;
    drawPointer = null;

    if (dp.mode === "zoom") {
      const ch = B.chart();
      if (zoomBox && ch) {
        if (dp.moved) {
          const l1 = ch.timeScale().coordinateToLogical(Math.min(zoomBox.x0, zoomBox.x1));
          const l2 = ch.timeScale().coordinateToLogical(Math.max(zoomBox.x0, zoomBox.x1));
          if (l1 !== null && l2 !== null && l2 - l1 > 2) ch.timeScale().setVisibleLogicalRange({ from: l1, to: l2 });
        } else {
          const vr = ch.timeScale().getVisibleLogicalRange();
          if (vr) {
            const span = (vr.to - vr.from) * 0.65, mid = (vr.from + vr.to) / 2;
            ch.timeScale().setVisibleLogicalRange({ from: mid - span / 2, to: mid + span / 2 });
          }
        }
      }
      zoomBox = null;
      enterToolMode("crosshair", "crosshair");
      return;
    }

    if (dp.mode === "freehand") {
      if (draft && draft.points.length >= 2) commitDrawing(draft);
      else { draft = null; render(); }
      return;
    }

    if (dp.mode === "anchor" && !dp.moved) {
      placeAnchorAtCursor();
    }
  }
  canvas.addEventListener("pointerup", finishDrawPointer);
  canvas.addEventListener("pointercancel", finishDrawPointer);

  // --- Crosshair Mode: Clean Tap-to-Select & Smooth Selected-Body Drag ---
  chartContainer.addEventListener("pointerdown", (e) => {
    if (activeType !== "crosshair" || !e.isPrimary) return;
    closePopover();
    if (measureBox) { measureBox = null; render(); }
    if (prefs.hideAll) return;

    const rect = chartContainer.getBoundingClientRect();
    const x = e.clientX - rect.left, y = e.clientY - rect.top;

    // If a drawing is ALREADY selected and user touches its body -> smooth whole-body drag!
    if (selectedId) {
      const sel = drawings.find((d) => d.id === selectedId && d.symbol === B.state.symbol && d.visible);
      if (sel && !prefs.lockAll && !sel.locked) {
        const hit = hitTestDrawing(sel, x, y, getPlotBounds());
        if (hit && hit.kind === "body") {
          const originPt = xyToPoint(x, y, false);
          if (originPt) {
            e.preventDefault();
            e.stopPropagation();
            pushUndo();
            setChartInteractive(false);
            activeEditDrag = {
              kind: "body",
              drawing: sel,
              pointerId: e.pointerId,
              originPt,
              origPoints: structuredClone(sel.points),
              startX: e.clientX,
              startY: e.clientY,
              moved: false
            };
            return;
          }
        }
      }
    }

    // Otherwise let LightweightCharts pan/zoom natively — only select on clean quick tap!
    chartTapTrack = { pointerId: e.pointerId, x, y, cx: e.clientX, cy: e.clientY, time: Date.now() };
  }, true);

  window.addEventListener("pointermove", (e) => {
    if (!activeEditDrag || activeEditDrag.kind !== "body" || activeEditDrag.pointerId !== e.pointerId) return;
    e.preventDefault();
    const rect = chartContainer.getBoundingClientRect();
    const x = e.clientX - rect.left, y = e.clientY - rect.top;
    const curPt = xyToPoint(x, y, false);
    if (!curPt) return;
    if (Math.hypot(e.clientX - activeEditDrag.startX, e.clientY - activeEditDrag.startY) > 4) activeEditDrag.moved = true;
    const dt = curPt.time - activeEditDrag.originPt.time;
    const dp = curPt.price - activeEditDrag.originPt.price;
    activeEditDrag.drawing.points = activeEditDrag.origPoints.map((p) => ({
      time: Math.round(p.time + dt),
      price: Number((p.price + dp).toFixed(B.cfg().decimals))
    }));
    render();
  }, { passive: false });

  function finishWindowDrag(e) {
    if (activeEditDrag && activeEditDrag.kind === "body" && activeEditDrag.pointerId === e.pointerId) {
      const moved = activeEditDrag.moved;
      activeEditDrag = null;
      setChartInteractive(true);
      if (moved) saveDrawings();
      render();
      return;
    }

    if (chartTapTrack && chartTapTrack.pointerId === e.pointerId) {
      const t = chartTapTrack;
      chartTapTrack = null;
      if (Math.hypot(e.clientX - t.cx, e.clientY - t.cy) <= 10 && Date.now() - t.time < 420) {
        const hit = findHit(t.x, t.y);
        if (hit) {
          selectedId = hit.drawing.id;
          updateFloatBar();
          render();
        } else if (selectedId) {
          selectedId = null;
          closePopover();
          updateFloatBar();
          render();
        }
      }
    }
  }
  window.addEventListener("pointerup", finishWindowDrag);
  window.addEventListener("pointercancel", finishWindowDrag);

  // --- Exact TradingView Floating Bar + Popovers (Templates, Pencil, T, 0.5-4px, Line Style, Angle, Trash, More) ---
  function getSelected() {
    return selectedId ? drawings.find((d) => d.id === selectedId) : null;
  }

  function closePopover() {
    activePop = null;
    if (popover) popover.classList.remove("open");
  }

  function fmtWidth(w) {
    const n = Number(w);
    if (!Number.isFinite(n) || n <= 0) return "1px";
    return `${n}px`;
  }

  function lineStyleSvg(style, w = 22) {
    if (style === "dashed") {
      return `<svg width="${w}" height="18" viewBox="0 0 ${w} 18" fill="none"><line x1="1" y1="9" x2="${w - 1}" y2="9" stroke="currentColor" stroke-width="1.6" stroke-dasharray="5 3.2"/></svg>`;
    }
    if (style === "dotted") {
      return `<svg width="${w}" height="18" viewBox="0 0 ${w} 18" fill="none"><line x1="1.5" y1="9" x2="${w - 1.5}" y2="9" stroke="currentColor" stroke-width="2" stroke-dasharray="0.6 4.4" stroke-linecap="round"/></svg>`;
    }
    return `<svg width="${w}" height="18" viewBox="0 0 ${w} 18" fill="none"><line x1="1" y1="9" x2="${w - 1}" y2="9" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>`;
  }

  function openColorPopover(d, mode) {
    // mode: "color" | "fill" | "text"
    const st = d.style;
    const isPos = d.type === "long" || d.type === "short";
    let colKey = "color";
    let opKey = "colorOpacity";
    if (mode === "fill") {
      colKey = isPos ? "stopColor" : (["text", "callout", "pricenote"].includes(d.type) ? "textBgColor" : "fillColor");
      opKey = "fillOpacity";
    } else if (mode === "text") {
      colKey = "textColor";
      opKey = null;
    } else if (isPos) {
      colKey = "profitColor";
      opKey = "fillOpacity";
    }

    const curCol = (st[colKey] || "#2962ff").toLowerCase();
    const curOp = opKey ? Math.round((st[opKey] ?? (mode === "fill" ? 0.2 : 1)) * 100) : 100;

    popover.className = "tv-popover open";
    popover.innerHTML = `
      <div class="tv-color-grid">
        ${TV_PALETTE.map((c) => `<button class="tv-sw ${curCol === c ? "active" : ""}" data-c="${c}" style="background:${c};"></button>`).join("")}
      </div>
      ${opKey ? `
        <div class="tv-op-row">
          <div class="tv-op-label">Opacity</div>
          <div class="tv-op-ctrl">
            <input id="tv-op-sl" class="tv-op-slider" type="range" min="0" max="100" value="${curOp}" />
            <div id="tv-op-txt" class="tv-op-val">${curOp}%</div>
          </div>
        </div>
      ` : ""}
    `;

    popover.querySelectorAll("[data-c]").forEach((sw) => sw.onclick = (e) => {
      e.stopPropagation();
      pushUndo();
      st[colKey] = sw.dataset.c;
      if (d.type === "text" && mode === "color") st.textColor = sw.dataset.c;
      saveDrawings();
      updateFloatBar();
      render();
      openColorPopover(d, mode);
    });

    const sl = popover.querySelector("#tv-op-sl");
    if (sl) {
      const txt = popover.querySelector("#tv-op-txt");
      sl.oninput = (e) => {
        const val = Number(e.target.value);
        txt.textContent = `${val}%`;
        st[opKey] = val / 100;
        saveDrawings();
        updateFloatBar();
        render();
      };
    }
  }

  function openWidthPopover(d) {
    const widths = [0.5, 1, 2, 3, 4];
    const curW = Number(d.style.width) || 1;
    popover.className = "tv-popover tv-list-pop open";
    popover.innerHTML = widths.map((w) => {
      const sw = w === 0.5 ? 0.75 : w;
      return `
        <button class="tv-list-row ${Math.abs(curW - w) < 0.05 ? "active" : ""}" data-w="${w}">
          <svg width="34" height="16" viewBox="0 0 34 16" fill="none"><line x1="1" y1="8" x2="33" y2="8" stroke="currentColor" stroke-width="${sw}" stroke-linecap="round"/></svg>
          <span>${w}px</span>
        </button>
      `;
    }).join("");
    popover.querySelectorAll("[data-w]").forEach((b) => b.onclick = (e) => {
      e.stopPropagation();
      pushUndo();
      d.style.width = Number(b.dataset.w);
      saveDrawings(); closePopover(); updateFloatBar(); render();
    });
  }

  function openLineStylePopover(d) {
    const items = [
      { id: "solid",  label: "Line" },
      { id: "dashed", label: "Dashed line" },
      { id: "dotted", label: "Dotted line" }
    ];
    popover.className = "tv-popover tv-list-pop open";
    popover.innerHTML = items.map((it) => `
      <button class="tv-list-row ${d.style.lineStyle === it.id ? "active" : ""}" data-ls="${it.id}">
        ${lineStyleSvg(it.id, 34)}
        <span>${it.label}</span>
      </button>
    `).join("");
    popover.querySelectorAll("[data-ls]").forEach((b) => b.onclick = (e) => {
      e.stopPropagation();
      pushUndo();
      d.style.lineStyle = b.dataset.ls;
      saveDrawings(); closePopover(); updateFloatBar(); render();
    });
  }

  function openTemplatesPopover(d) {
    if (!Array.isArray(prefs.templates)) prefs.templates = [];
    popover.className = "tv-popover tv-list-pop open";
    popover.innerHTML = `
      <button class="tv-list-row" data-tpl="save"><span>Save as...</span></button>
      <button class="tv-list-row" data-tpl="default"><span>Apply default</span></button>
      ${prefs.templates.length ? '<div class="sheet-sep"></div>' : ''}
      ${prefs.templates.map((t, i) => `
        <div class="tv-list-row tv-tpl-row" data-apply="${i}">
          <span style="display:inline-flex;align-items:center;gap:8px;">
            <span class="dfb-swatch" style="background:${t.style.color || "#2962ff"};width:12px;height:12px;"></span>
            <span>${t.name}</span>
          </span>
          <button class="tv-tpl-del" data-del="${i}" aria-label="Delete">&times;</button>
        </div>
      `).join("")}
    `;
    popover.querySelector('[data-tpl="save"]').onclick = (e) => {
      e.stopPropagation();
      const name = `${d.name} ${prefs.templates.length + 1}`;
      prefs.templates.push({ name, style: structuredClone(d.style) });
      savePrefs();
      closePopover();
      B.showToast(`Template saved: ${name}`);
    };
    popover.querySelector('[data-tpl="default"]').onclick = (e) => {
      e.stopPropagation();
      pushUndo();
      const fresh = createDrawingObject(d.type, d.points);
      d.style = fresh.style;
      saveDrawings(); closePopover(); updateFloatBar(); render();
      B.showToast("Default style applied");
    };
    popover.querySelectorAll("[data-apply]").forEach((row) => {
      row.onclick = (e) => {
        if (e.target.closest("[data-del]")) return;
        e.stopPropagation();
        const t = prefs.templates[Number(row.dataset.apply)];
        if (!t) return;
        pushUndo();
        d.style = { ...d.style, ...structuredClone(t.style) };
        saveDrawings(); closePopover(); updateFloatBar(); render();
        B.showToast(`Applied: ${t.name}`);
      };
    });
    popover.querySelectorAll("[data-del]").forEach((btn) => {
      btn.onclick = (e) => {
        e.stopPropagation();
        prefs.templates.splice(Number(btn.dataset.del), 1);
        savePrefs();
        openTemplatesPopover(d);
      };
    });
  }

  function openAngleOptionsPopover(d) {
    const st = d.style;
    const isPos = d.type === "long" || d.type === "short";
    const isFib = d.type === "fib";
    popover.className = "tv-popover tv-list-pop open";
    popover.innerHTML = `
      ${["trendline", "rect", "fib"].includes(d.type) ? `
        <button class="tv-list-row ${st.extendRight ? "active" : ""}" data-opt="extR"><span>Extend right</span></button>
      ` : ""}
      ${d.type === "trendline" ? `
        <button class="tv-list-row ${st.extendLeft ? "active" : ""}" data-opt="extL"><span>Extend left</span></button>
      ` : ""}
      ${["rect", "channel"].includes(d.type) ? `
        <button class="tv-list-row ${st.showMidline ? "active" : ""}" data-opt="mid"><span>Middle line</span></button>
      ` : ""}
      ${isFib ? `
        <button class="tv-list-row ${st.reverse ? "active" : ""}" data-opt="rev"><span>Reverse levels</span></button>
      ` : ""}
      ${isPos ? `
        <button class="tv-list-row" data-opt="flip"><span>Flip Long / Short</span></button>
      ` : ""}
      <button class="tv-list-row" data-opt="settings"><span>All settings...</span></button>
    `;
    popover.querySelectorAll("[data-opt]").forEach((b) => b.onclick = (e) => {
      e.stopPropagation();
      const o = b.dataset.opt;
      if (o === "settings") { closePopover(); openDrawingStyleSheet(d, isFib ? "levels" : "style"); return; }
      pushUndo();
      if (o === "extR") st.extendRight = !st.extendRight;
      else if (o === "extL") st.extendLeft = !st.extendLeft;
      else if (o === "mid") st.showMidline = !st.showMidline;
      else if (o === "rev") st.reverse = !st.reverse;
      else if (o === "flip") {
        const eP = d.points[0].price, tpD = Math.abs(d.points[1].price - eP), slD = Math.abs(d.points[2].price - eP);
        d.type = d.type === "long" ? "short" : "long"; d.name = TOOL_LABELS[d.type];
        d.points[1].price = Number((d.type === "long" ? eP + tpD : eP - tpD).toFixed(B.cfg().decimals));
        d.points[2].price = Number((d.type === "long" ? eP - slD : eP + slD).toFixed(B.cfg().decimals));
      }
      saveDrawings(); closePopover(); updateFloatBar(); render();
    });
  }

  function openMorePopover(d) {
    popover.className = "tv-popover tv-list-pop open";
    popover.innerHTML = `
      <button class="tv-list-row" data-m="settings"><span>Settings</span></button>
      <button class="tv-list-row" data-m="lock"><span>${d.locked ? "Unlock" : "Lock"}</span></button>
      <button class="tv-list-row" data-m="clone"><span>Clone</span></button>
      <button class="tv-list-row" data-m="undo"><span>Undo</span></button>
      <button class="tv-list-row" data-m="hide"><span>${d.visible ? "Hide" : "Show"}</span></button>
      <button class="tv-list-row" data-m="hist"><span>Markings History</span></button>
    `;
    popover.querySelectorAll("[data-m]").forEach((b) => b.onclick = (e) => {
      e.stopPropagation();
      const m = b.dataset.m;
      closePopover();
      if (m === "settings") openDrawingStyleSheet(d, d.type === "fib" ? "levels" : "style");
      else if (m === "lock") { pushUndo(); d.locked = !d.locked; saveDrawings(); updateFloatBar(); B.showToast(d.locked ? "Locked" : "Unlocked"); }
      else if (m === "clone") {
        pushUndo();
        const cp = structuredClone(d);
        cp.id = "D" + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
        cp.createdAt = B.currentClockMs();
        const sh = Math.max(B.cfg().spread * 5, B.lastPrice() * 0.0008);
        cp.points.forEach((p) => { p.price = Number((p.price + sh).toFixed(B.cfg().decimals)); });
        drawings.push(cp); selectedId = cp.id;
        saveDrawings(); updateFloatBar(); render(); B.showToast("Cloned");
      } else if (m === "undo") undo();
      else if (m === "hide") { pushUndo(); d.visible = !d.visible; selectedId = null; saveDrawings(); updateFloatBar(); render(); }
      else if (m === "hist") openHistorySheet(false);
    });
  }

  function updateFloatBar() {
    const d = getSelected();
    if (!d) {
      floatBar.classList.remove("open");
      closePopover();
      return;
    }
    const st = d.style;
    const isPos = d.type === "long" || d.type === "short";
    const hasFill = ["rect", "channel", "fib", "xabcd", "long", "short", "callout", "pricenote"].includes(d.type);
    const hasLine = d.type !== "icon" && d.type !== "text";
    const cMain = isPos ? (st.profitColor || "#089981") : st.color;
    const cMainOp = isPos ? (st.fillOpacity ?? 0.22) : (st.colorOpacity ?? 1);
    const cFill = isPos ? (st.stopColor || "#f23645") : (st.fillColor || st.textBgColor || st.color);
    const cFillOp = st.fillOpacity ?? 0.16;
    const cText = st.textColor || "#2962ff";

    floatBar.innerHTML = `
      <span id="dfb-grip" class="dfb-grip" title="Move toolbar">
        <svg width="10" height="18" viewBox="0 0 10 18" fill="currentColor">
          <circle cx="2.5" cy="3" r="1.2"/><circle cx="7.5" cy="3" r="1.2"/>
          <circle cx="2.5" cy="9" r="1.2"/><circle cx="7.5" cy="9" r="1.2"/>
          <circle cx="2.5" cy="15" r="1.2"/><circle cx="7.5" cy="15" r="1.2"/>
        </svg>
      </span>

      <button class="dfb-btn" data-act="templates" title="Templates">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
          <rect x="4" y="4" width="6.2" height="6.2" rx="1.4"/>
          <rect x="13.8" y="4" width="6.2" height="6.2" rx="1.4"/>
          <rect x="4" y="13.8" width="6.2" height="6.2" rx="1.4"/>
          <line x1="16.9" y1="13.8" x2="16.9" y2="20"/>
          <line x1="13.8" y1="16.9" x2="20" y2="16.9"/>
        </svg>
      </button>

      <button class="dfb-btn" data-act="color" title="Line Color & Opacity">
        <span class="dfb-color-ic">
          <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
            <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L8.5 17.5 4 19l1.5-4.5L16.5 3.5z"/>
            <line x1="14" y1="6" x2="17" y2="9"/>
          </svg>
          <span class="dfb-pill-track"><span class="dfb-pill-fill" style="background:${hexToRgba(cMain, cMainOp)};"></span></span>
        </span>
      </button>

      ${hasFill ? `
        <button class="dfb-btn" data-act="fill" title="Fill Color & Opacity">
          <span class="dfb-color-ic">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
              <path d="M18.5 11.5L11 4 4.5 10.5a2.1 2.1 0 0 0 0 3l4.5 4.5a2.1 2.1 0 0 0 3 0l6.5-6.5z"/>
              <path d="M20 16.5c1.3 1.4 1.3 3.1 0 4a2.1 2.1 0 0 1-2.2 0c-1.3-.9-1.3-2.6 0-4l1.1-1.2 1.1 1.2z"/>
            </svg>
            <span class="dfb-pill-track"><span class="dfb-pill-fill" style="background:${hexToRgba(cFill, cFillOp)};"></span></span>
          </span>
        </button>
      ` : ""}

      <button class="dfb-btn" data-act="text" title="Text">
        <span class="dfb-color-ic">
          <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round">
            <path d="M5.5 7.5V4.8h13v2.7"/>
            <line x1="12" y1="4.8" x2="12" y2="19.5"/>
            <line x1="8.8" y1="19.5" x2="15.2" y2="19.5"/>
          </svg>
          <span class="dfb-pill-track"><span class="dfb-pill-fill" style="background:${cText};"></span></span>
        </span>
      </button>

      ${hasLine ? `
        <button class="dfb-btn dfb-width-btn" data-act="width" title="Line Width">${fmtWidth(st.width)}</button>
        <button class="dfb-btn" data-act="lstyle" title="Line Style">${lineStyleSvg(st.lineStyle, 22)}</button>
      ` : ""}

      <button class="dfb-btn" data-act="angle" title="Options">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
          <path d="M18.5 5.5L5.5 18.5h13"/>
          <path d="M12.5 18.5a7 7 0 0 0-2.1-4.9"/>
        </svg>
      </button>

      <button class="dfb-btn danger" data-act="delete" title="Delete">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
          <line x1="4.5" y1="7" x2="19.5" y2="7"/>
          <path d="M9 7V5a1.5 1.5 0 0 1 1.5-1.5h3A1.5 1.5 0 0 1 15 5v2"/>
          <path d="M6.8 7l1 12.2a1.8 1.8 0 0 0 1.8 1.6h4.8a1.8 1.8 0 0 0 1.8-1.6l1-12.2"/>
        </svg>
      </button>

      <button class="dfb-btn" data-act="more" title="More">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
          <circle cx="5.5" cy="12" r="1.7"/>
          <circle cx="12" cy="12" r="1.7"/>
          <circle cx="18.5" cy="12" r="1.7"/>
        </svg>
      </button>
    `;

    // Draggable Floating Bar via ⋮⋮ grip
    const grip = $("dfb-grip");
    grip.onpointerdown = (e) => {
      e.preventDefault(); e.stopPropagation();
      const stageRect = document.querySelector(".chart-stage").getBoundingClientRect();
      const barRect = floatBar.getBoundingClientRect();
      const offX = e.clientX - barRect.left, offY = e.clientY - barRect.top;
      try { grip.setPointerCapture(e.pointerId); } catch {}
      grip.onpointermove = (ev) => {
        const nl = Math.max(4, Math.min(stageRect.width - barRect.width - 4, ev.clientX - stageRect.left - offX));
        const nt = Math.max(4, Math.min(stageRect.height - 64, ev.clientY - stageRect.top - offY));
        floatPos = { left: nl, top: nt };
        floatBar.style.left = `${Math.round(nl)}px`;
        floatBar.style.top = `${Math.round(nt)}px`;
        floatBar.style.transform = "none";
      };
      grip.onpointerup = () => { grip.onpointermove = null; };
    };

    if (floatPos) {
      floatBar.style.left = `${Math.round(floatPos.left)}px`;
      floatBar.style.top = `${Math.round(floatPos.top)}px`;
      floatBar.style.transform = "none";
    }

    floatBar.querySelectorAll("[data-act]").forEach((btn) => {
      btn.onclick = (e) => {
        e.stopPropagation();
        const act = btn.dataset.act;
        if (act === "templates") { if (activePop === "templates") closePopover(); else { activePop = "templates"; openTemplatesPopover(d); } }
        else if (act === "color") { if (activePop === "color") closePopover(); else { activePop = "color"; openColorPopover(d, "color"); } }
        else if (act === "fill") { if (activePop === "fill") closePopover(); else { activePop = "fill"; openColorPopover(d, "fill"); } }
        else if (act === "width") { if (activePop === "width") closePopover(); else { activePop = "width"; openWidthPopover(d); } }
        else if (act === "lstyle") { if (activePop === "lstyle") closePopover(); else { activePop = "lstyle"; openLineStylePopover(d); } }
        else if (act === "angle") { if (activePop === "angle") closePopover(); else { activePop = "angle"; openAngleOptionsPopover(d); } }
        else if (act === "more") { if (activePop === "more") closePopover(); else { activePop = "more"; openMorePopover(d); } }
        else if (act === "text") { closePopover(); openDrawingStyleSheet(d, "text"); }
        else if (act === "delete") { pushUndo(); drawings = drawings.filter((x) => x.id !== d.id); selectedId = null; saveDrawings(); updateFloatBar(); render(); }
      };
    });

    floatBar.classList.add("open");
  }

  // --- Full-Width TradingView Tool Picker Sheet (Exact video_2.mp4 00:00-00:02) ---
  function openToolPickerSheet(group) {
    const grp = TOOL_GROUPS[group];
    if (!grp) return;
    const favs = new Set(prefs.favorites || []);
    const activeSub = prefs.subSelection[group] || grp.items[0].id;

    B.openSheet(`
      <div class="tv-sheet-cat">${grp.title}</div>
      ${grp.items.map((it) => `
        <div class="tv-tool-row ${activeSub === it.id ? "active" : ""}">
          <button class="tv-tool-main" data-pick="${it.id}">
            ${SVG_IC[it.id] || ""}
            <span>${it.label}</span>
          </button>
          <button class="tv-star-btn ${favs.has(it.id) ? "on" : ""}" data-star="${it.id}" aria-label="Favorite">${favs.has(it.id) ? "★" : "☆"}</button>
        </div>
      `).join("")}
    `, (sh) => {
      sh.querySelectorAll("[data-pick]").forEach((b) => b.onclick = () => {
        B.closeSheet();
        enterToolMode(group, b.dataset.pick);
      });
      sh.querySelectorAll("[data-star]").forEach((b) => b.onclick = (e) => {
        e.stopPropagation();
        const id = b.dataset.star;
        if (favs.has(id)) favs.delete(id); else favs.add(id);
        prefs.favorites = [...favs];
        savePrefs();
        openToolPickerSheet(group);
      });
    });
  }

  // --- Full Settings Sheet (Text / Fib Levels / Extend / Flip) ---
  function openDrawingStyleSheet(d, tab = "style") {
    const st = d.style;
    const isPos = d.type === "long" || d.type === "short";
    const isFib = d.type === "fib";

    B.openSheet(`
      <div class="sheet-head">
        <h3 class="sheet-title">${d.name} Settings</h3>
        <button class="sheet-close">&times;</button>
      </div>
      <div class="tabs">
        <button class="tab-btn ${tab === "style" ? "active" : ""}" data-tab="style">Options</button>
        <button class="tab-btn ${tab === "text" ? "active" : ""}" data-tab="text">Text</button>
        ${isFib ? `<button class="tab-btn ${tab === "levels" ? "active" : ""}" data-tab="levels">Fib Levels</button>` : ""}
      </div>
      <div id="ds-body" class="sheet-body"></div>
    `, (sh) => {
      sh.querySelector(".sheet-close").onclick = B.closeSheet;
      sh.querySelectorAll(".tab-btn").forEach((b) => b.onclick = () => openDrawingStyleSheet(d, b.dataset.tab));
      const body = sh.querySelector("#ds-body");

      if (tab === "style") {
        body.innerHTML = `
          ${["trendline", "rect", "fib"].includes(d.type) ? `
            <div class="row-ctrl"><span>Extend Right</span><button id="sw-extr" class="switch ${st.extendRight ? "on" : ""}"></button></div>
          ` : ""}
          ${d.type === "trendline" ? `
            <div class="row-ctrl"><span>Extend Left</span><button id="sw-extl" class="switch ${st.extendLeft ? "on" : ""}"></button></div>
          ` : ""}
          ${["rect", "channel"].includes(d.type) ? `
            <div class="row-ctrl"><span>Show Midline</span><button id="sw-mid" class="switch ${st.showMidline ? "on" : ""}"></button></div>
          ` : ""}
          ${isFib ? `
            <div class="row-ctrl"><span>Background Fill</span><button id="sw-ffill" class="switch ${st.showFill !== false ? "on" : ""}"></button></div>
            <div class="row-ctrl"><span>Show Prices</span><button id="sw-fprice" class="switch ${st.showPrices !== false ? "on" : ""}"></button></div>
            <div class="row-ctrl"><span>Reverse Levels</span><button id="sw-frev" class="switch ${st.reverse ? "on" : ""}"></button></div>
          ` : ""}
          ${isPos ? `<button id="btn-flip-pos" class="btn-dark">Flip to ${d.type === "long" ? "Short" : "Long"} Position</button>` : ""}
          ${d.type === "icon" ? `
            <div class="field-group"><label>Icon</label><div class="icon-grid">
              ${TV_ICONS.map((ic) => `<button class="icon-cell ${d.iconChar === ic ? "active" : ""}" data-ic="${ic}">${ic}</button>`).join("")}
            </div></div>
          ` : ""}
          <div class="row-ctrl"><span>Lock Drawing</span><button id="sw-lck" class="switch ${d.locked ? "on" : ""}"></button></div>
        `;
        const bindSw = (id, key, def = false) => {
          const el = body.querySelector(id);
          if (el) el.onclick = () => { pushUndo(); st[key] = !(st[key] ?? def); saveDrawings(); render(); openDrawingStyleSheet(d, "style"); };
        };
        bindSw("#sw-extr", "extendRight"); bindSw("#sw-extl", "extendLeft"); bindSw("#sw-mid", "showMidline");
        bindSw("#sw-ffill", "showFill", true); bindSw("#sw-fprice", "showPrices", true); bindSw("#sw-frev", "reverse");
        body.querySelector("#sw-lck").onclick = () => { pushUndo(); d.locked = !d.locked; saveDrawings(); updateFloatBar(); openDrawingStyleSheet(d, "style"); };
        body.querySelectorAll("[data-ic]").forEach((b) => b.onclick = () => { pushUndo(); d.iconChar = b.dataset.ic; saveDrawings(); render(); openDrawingStyleSheet(d, "style"); });
        const flip = body.querySelector("#btn-flip-pos");
        if (flip) flip.onclick = () => {
          pushUndo();
          const eP = d.points[0].price, tpD = Math.abs(d.points[1].price - eP), slD = Math.abs(d.points[2].price - eP);
          d.type = d.type === "long" ? "short" : "long"; d.name = TOOL_LABELS[d.type];
          d.points[1].price = Number((d.type === "long" ? eP + tpD : eP - tpD).toFixed(B.cfg().decimals));
          d.points[2].price = Number((d.type === "long" ? eP - slD : eP + slD).toFixed(B.cfg().decimals));
          saveDrawings(); updateFloatBar(); render(); openDrawingStyleSheet(d, "style");
        };
      } else if (tab === "text") {
        body.innerHTML = `
          <div class="field-group"><label>Text</label><input id="inp-dtxt" type="text" value="${(d.text || "").replace(/"/g, "&quot;")}" placeholder="e.g. Order Block, BOS, Supply..." /></div>
          <div class="field-group"><label>Text Color</label><div class="tv-color-grid" id="txt-cgrid" style="grid-template-columns:repeat(10,1fr);">
            ${TV_PALETTE.slice(0, 20).map((c) => `<button class="tv-sw ${(st.textColor || "#2962ff").toLowerCase() === c ? "active" : ""}" data-tc="${c}" style="background:${c};width:100%;"></button>`).join("")}
          </div></div>
          <div class="field-group"><label>Font Size</label><div class="seg-group">
            ${[11, 13, 15, 18, 24].map((fs) => `<button class="seg-btn ${(st.fontSize || 13) === fs ? "active" : ""}" data-fs="${fs}">${fs}</button>`).join("")}
          </div></div>
          <div class="row-ctrl"><span>Bold</span><button id="sw-bold" class="switch ${st.bold ? "on" : ""}"></button></div>
          <div class="row-ctrl"><span>Text Background</span><button id="sw-tbg" class="switch ${st.textBg ? "on" : ""}"></button></div>
          <button id="btn-save-dtxt" class="btn-yellow">Apply</button>
        `;
        body.querySelectorAll("[data-tc]").forEach((b) => b.onclick = () => { st.textColor = b.dataset.tc; saveDrawings(); updateFloatBar(); render(); openDrawingStyleSheet(d, "text"); });
        body.querySelectorAll("[data-fs]").forEach((b) => b.onclick = () => { st.fontSize = Number(b.dataset.fs); saveDrawings(); render(); openDrawingStyleSheet(d, "text"); });
        body.querySelector("#sw-bold").onclick = () => { st.bold = !st.bold; saveDrawings(); render(); openDrawingStyleSheet(d, "text"); };
        body.querySelector("#sw-tbg").onclick = () => { st.textBg = !st.textBg; saveDrawings(); render(); openDrawingStyleSheet(d, "text"); };
        body.querySelector("#btn-save-dtxt").onclick = () => { pushUndo(); d.text = body.querySelector("#inp-dtxt").value.trim(); saveDrawings(); render(); B.closeSheet(); };
      } else if (tab === "levels" && isFib) {
        if (!st.levels) st.levels = structuredClone(TV_FIB_LEVELS);
        body.innerHTML = st.levels.map((lv, idx) => `
          <div class="row-ctrl">
            <span style="display:inline-flex;align-items:center;gap:8px;"><span class="dfb-swatch" style="background:${lv.color};"></span><span>Level ${lv.v}</span></span>
            <button class="switch ${lv.on ? "on" : ""}" data-lv-idx="${idx}"></button>
          </div>
        `).join("");
        body.querySelectorAll("[data-lv-idx]").forEach((b) => b.onclick = () => {
          pushUndo(); st.levels[Number(b.dataset.lvIdx)].on = !st.levels[Number(b.dataset.lvIdx)].on; saveDrawings(); render(); openDrawingStyleSheet(d, "levels");
        });
      }
    });
  }

  function openIconPickerSheet() {
    B.openSheet(`
      <div class="sheet-head"><h3 class="sheet-title">Icons</h3><button class="sheet-close">&times;</button></div>
      <div class="sheet-body"><div class="icon-grid">
        ${TV_ICONS.map((ic) => `<button class="icon-cell ${prefs.activeIcon === ic ? "active" : ""}" data-ic="${ic}">${ic}</button>`).join("")}
      </div></div>
    `, (sh) => {
      sh.querySelector(".sheet-close").onclick = B.closeSheet;
      sh.querySelectorAll("[data-ic]").forEach((b) => b.onclick = () => {
        prefs.activeIcon = b.dataset.ic; savePrefs(); B.closeSheet(); enterToolMode("icon", "icon");
      });
    });
  }

  function openHistorySheet(showAll = false) {
    const sym = B.state.symbol;
    const list = (showAll ? drawings : drawings.filter((d) => d.symbol === sym)).slice().reverse();
    B.openSheet(`
      <div class="sheet-head"><h3 class="sheet-title">Markings History (${list.length})</h3><button class="sheet-close">&times;</button></div>
      <div class="tabs">
        <button class="tab-btn ${!showAll ? "active" : ""}" data-sc="cur">${B.cfg().short} (${drawings.filter((d) => d.symbol === sym).length})</button>
        <button class="tab-btn ${showAll ? "active" : ""}" data-sc="all">All (${drawings.length})</button>
      </div>
      <div id="hist-body" class="sheet-body"></div>
    `, (sh) => {
      sh.querySelector(".sheet-close").onclick = B.closeSheet;
      sh.querySelectorAll("[data-sc]").forEach((b) => b.onclick = () => openHistorySheet(b.dataset.sc === "all"));
      const body = sh.querySelector("#hist-body");
      if (!list.length) {
        body.innerHTML = `<div style="text-align:center;color:#8b9aa6;padding:18px 0;font-size:13.5px;">No saved markings yet.</div>`;
        return;
      }
      list.forEach((d) => {
        const dt = new Date(d.createdAt || Date.now());
        const tStr = `${String(dt.getHours()).padStart(2, "0")}:${String(dt.getMinutes()).padStart(2, "0")}`;
        const col = (d.type === "long" || d.type === "short") ? (d.style.profitColor || "#089981") : d.style.color;
        const row = document.createElement("div");
        row.className = "hist-item";
        row.innerHTML = `
          <div class="hist-main">
            <div class="hist-title"><span class="dfb-swatch" style="background:${col};width:11px;height:11px;"></span><span>${d.name}${d.text ? " · " + d.text : ""}</span></div>
            <div class="hist-meta">${B.cfg(d.symbol).short} · ${d.tf} · ${tStr}</div>
          </div>
          <div class="hist-acts">
            <button class="hist-icon-btn ${d.visible ? "" : "on"}" data-vis>${d.visible ? "👁" : "🚫"}</button>
            <button class="hist-icon-btn ${d.locked ? "on" : ""}" data-lck>🔒</button>
            <button class="hist-icon-btn del" data-del>&times;</button>
          </div>
        `;
        row.querySelector(".hist-main").onclick = () => {
          if (d.symbol === B.state.symbol) { selectedId = d.id; updateFloatBar(); render(); B.closeSheet(); }
          else B.showToast(`Switch to ${B.cfg(d.symbol).short}`);
        };
        row.querySelector("[data-vis]").onclick = () => { d.visible = !d.visible; saveDrawings(); render(); openHistorySheet(showAll); };
        row.querySelector("[data-lck]").onclick = () => { d.locked = !d.locked; saveDrawings(); updateFloatBar(); openHistorySheet(showAll); };
        row.querySelector("[data-del]").onclick = () => {
          pushUndo(); drawings = drawings.filter((x) => x.id !== d.id);
          if (selectedId === d.id) selectedId = null;
          saveDrawings(); updateFloatBar(); render(); openHistorySheet(showAll);
        };
        body.appendChild(row);
      });
      const clr = document.createElement("button");
      clr.className = "btn-dark"; clr.style.color = "#f87171";
      clr.textContent = showAll ? `Clear All (${drawings.length})` : `Clear ${B.cfg().short} Markings`;
      clr.onclick = () => {
        pushUndo(); drawings = showAll ? [] : drawings.filter((x) => x.symbol !== sym);
        selectedId = null; saveDrawings(); updateFloatBar(); render(); B.closeSheet(); B.showToast("Cleared");
      };
      body.appendChild(clr);
    });
  }

  // --- Wire Left Drawing Bar (Exact TradingView Mobile Sheet on Tool Tap) ---
  document.querySelectorAll(".draw-tool").forEach((btn) => {
    const tool = btn.dataset.tool;
    if (TOOL_GROUPS[tool] && TOOL_GROUPS[tool].items.length > 1) btn.classList.add("has-sub");
    btn.onclick = (e) => {
      e.stopPropagation();
      closePopover();
      if (tool === "crosshair") { enterToolMode("crosshair", "crosshair"); return; }
      if (tool === "magnet") { prefs.magnet = !prefs.magnet; savePrefs(); syncLeftToolbarUI(); B.showToast(prefs.magnet ? "Magnet ON" : "Magnet OFF"); return; }
      if (tool === "stay") { prefs.stay = !prefs.stay; savePrefs(); syncLeftToolbarUI(); B.showToast(prefs.stay ? "Stay in Drawing Mode ON" : "Stay OFF"); return; }
      if (tool === "lock") { prefs.lockAll = !prefs.lockAll; savePrefs(); syncLeftToolbarUI(); B.showToast(prefs.lockAll ? "All Drawings Locked" : "Unlocked"); return; }
      if (tool === "hide") { prefs.hideAll = !prefs.hideAll; savePrefs(); syncLeftToolbarUI(); render(); B.showToast(prefs.hideAll ? "Drawings Hidden" : "Visible"); return; }
      if (tool === "history") { openHistorySheet(false); return; }
      if (tool === "trash") {
        const cnt = drawings.filter((d) => d.symbol === B.state.symbol).length;
        if (!cnt) { B.showToast("No drawings"); return; }
        pushUndo(); drawings = drawings.filter((d) => d.symbol !== B.state.symbol);
        selectedId = null; saveDrawings(); updateFloatBar(); render(); B.showToast(`Removed ${cnt} drawings`);
        return;
      }
      if (tool === "icon") { openIconPickerSheet(); return; }
      if (tool === "ruler" || tool === "zoom") { enterToolMode(tool, tool); return; }
      if (tool === "fib") { enterToolMode("fib", "fib"); return; }
      if (TOOL_GROUPS[tool]) { openToolPickerSheet(tool); return; }
    };
  });

  document.addEventListener("keydown", (e) => {
    if (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA") return;
    if (e.key === "Escape") { selectedId = null; enterToolMode("crosshair", "crosshair"); }
    else if ((e.key === "Delete" || e.key === "Backspace") && selectedId) {
      pushUndo(); drawings = drawings.filter((x) => x.id !== selectedId);
      selectedId = null; saveDrawings(); updateFloatBar(); render();
    } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") { e.preventDefault(); undo(); }
  });

  syncLeftToolbarUI();
  window.TradingProDrawings = {
    render,
    onSymbolChange: () => { selectedId = null; draft = null; measureBox = null; closePopover(); updateFloatBar(); render(); },
    openHistory: () => openHistorySheet(false)
  };
})();
