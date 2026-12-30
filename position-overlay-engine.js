/* ============================================================================
   Trading Pro — Global Chart Position Overlay Engine (position-overlay-engine.js)
   True-Price Lock • Exness Smart Proximity Clustering • Exact Inline Stop Out
   Zero Layout-Thrash 60fps Renderer • Reusable Across Any Symbol / Scale
   ============================================================================ */
(() => {
  let B = null; // App bridge
  let lastColKey = "";

  function fmtLotPin(v) {
    return String(Number((Number(v) || 0).toFixed(2)));
  }

  function setText(el, val) {
    if (el && el.textContent !== val) el.textContent = val;
  }

  function setClass(el, cls) {
    if (el && el.className !== cls) el.className = cls;
  }

  function clusterByProximity(items, minGapPx) {
    if (!items.length) return [];
    const sorted = [...items].sort((a, b) => a.y - b.y);
    const groups = [];
    for (const it of sorted) {
      const last = groups[groups.length - 1];
      if (last && Math.abs(it.y - last.anchorY) < minGapPx) {
        last.items.push(it);
        const totalLots = last.items.reduce((s, x) => s + x.pos.lots, 0);
        const avgEntry = last.items.reduce((s, x) => s + x.pos.entry * x.pos.lots, 0) / totalLots;
        last.totalLots = totalLots;
        last.avgEntry = avgEntry;
        last.y = last.items.reduce((s, x) => s + x.y * x.pos.lots, 0) / totalLots;
      } else {
        groups.push({
          side: it.pos.side,
          anchorY: it.y,
          y: it.y,
          totalLots: it.pos.lots,
          avgEntry: it.pos.entry,
          items: [it]
        });
      }
    }
    return groups;
  }

  function renderStopOut(root, needed, active, state, mainSeries, psW, chartH, isLeft, placedTagYs) {
    if (!state.showOnChart.stopOutLine || !active.length || active.length !== state.positions.length) return;
    const sameDir = active.every((p) => p.side === active[0].side);
    if (!sameDir) return;

    const totalLots = active.reduce((s, p) => s + p.lots, 0);
    const avgEntry = active.reduce((s, p) => s + p.entry * p.lots, 0) / totalLots;
    const mult = totalLots * B.cfg().contractSize;
    if (mult <= 0) return;

    const dist = state.balance / mult;
    const soPrice = active[0].side === "BUY" ? (avgEntry - dist) : (avgEntry + dist);
    const ySO = mainSeries.priceToCoordinate(soPrice);
    if (ySO === null || !Number.isFinite(ySO) || ySO <= 14 || ySO >= chartH - 28) return;

    const soKey = "stopout-line";
    needed.add(soKey);
    let el = root.querySelector(`[data-key="${soKey}"]`);
    if (!el || !el.querySelector(".ex-so-row")) {
      if (el) el.remove();
      el = document.createElement("div");
      el.dataset.key = soKey;
      el.className = "ex-track ex-track-stopout";
      el.innerHTML = `
        <div class="ex-so-row">
          <div class="ex-so-dots"></div>
          <span class="ex-so-label">Stop Out</span>
        </div>
        <div class="ex-axis-tag stopout"></div>
      `;
      root.appendChild(el);
    }

    const row = el.querySelector(".ex-so-row");
    setClass(row, `ex-so-row ${isLeft ? "left-scale" : ""}`);
    row.style.left = isLeft ? `${psW}px` : "0px";
    row.style.right = isLeft ? "0px" : `${psW}px`;

    const tag = el.querySelector(".ex-axis-tag");
    setClass(tag, `ex-axis-tag stopout ${isLeft ? "left-scale" : ""}`);
    tag.style.width = `${psW}px`;
    setText(tag, B.fmtComma(soPrice));

    el.style.transform = `translate3d(0, ${Math.round(ySO)}px, 0)`;
    placedTagYs.push(ySO);
  }

  function renderTPSL(root, needed, pos, kind, priceVal, yCoord, psW, isLeft, isFull, fixedLeft, activeDrag) {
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
        const cur = B.state.positions.find((x) => x.id === pos.id);
        if (cur) B.beginDrag(e, cur, kind, "pin", pin);
      });

      el.querySelector(".ex-tpsl-x").addEventListener("click", (e) => {
        e.stopPropagation();
        B.onRemoveTPSL(pos.id, kind);
      });

      root.appendChild(el);
    }

    const ln = el.querySelector(".ex-line");
    setClass(ln, `ex-line ${kind} ${isLeft ? "left-scale" : ""}`);
    ln.style.left = isLeft ? `${psW}px` : "0px";
    ln.style.right = isLeft ? "0px" : `${psW}px`;

    const pin = el.querySelector(".ex-tpsl-pin");
    const draggingThis = Boolean(activeDrag && activeDrag.posId === pos.id && activeDrag.kind === kind);
    setClass(pin, `ex-tpsl-pin ${kind} ${isLeft ? "left-scale" : ""} ${isFull ? "pin-full" : "pin-compact"} ${draggingThis ? "dragging" : ""}`);

    const proj = B.calcProjectedPnL(pos, priceVal);
    setText(el.querySelector(".ex-tpsl-left"), (draggingThis || !isFull) ? kind.toUpperCase() : fmtLotPin(pos.lots));
    setText(el.querySelector(".ex-tpsl-mid"), isFull ? B.fmtSignedUSD(proj) : B.fmtCompactPnL(proj));
    el.querySelector(".ex-tpsl-x").style.display = draggingThis ? "none" : "inline-flex";

    pin.style.left = `${Math.round(fixedLeft + 66)}px`;

    const tag = el.querySelector(".ex-axis-tag");
    setClass(tag, `ex-axis-tag ${kind} ${isLeft ? "left-scale" : ""}`);
    tag.style.width = `${psW}px`;
    setText(tag, B.fmtComma(priceVal, pos.symbol));

    el.style.zIndex = draggingThis ? "18" : "10";
    el.style.transform = `translate3d(0, ${Math.round(yCoord)}px, 0)`;
    return pin;
  }

  function render() {
    if (!B) return;
    const root = document.getElementById("pos-overlay");
    const mainSeries = B.mainSeries();
    const chartEl = document.getElementById("chart-container");
    if (!root || !mainSeries || !chartEl) return;

    const state = B.state;
    if (!state.showOnChart.openPositions) {
      if (root.children.length) root.innerHTML = "";
      return;
    }

    const active = state.positions.filter((p) => p.symbol === state.symbol);
    const needed = new Set();
    const psW = B.getPriceScaleWidth();
    const chartH = chartEl.clientHeight || 300;
    const chartW = chartEl.clientWidth || 320;
    const isLeft = state.scale.moveLeft;
    const isFull = state.showOnChart.pinStyle === "Full";
    const drawBar = document.getElementById("draw-bar");
    const drawerOpen = drawBar ? !drawBar.classList.contains("collapsed") : false;

    const selectedPosId = B.getSelectedPosId();
    const draftEdit = B.getDraftEdit();
    const activeDrag = B.getActiveDrag();
    const tradeSnap = B.getTradeSnap();
    const lastPrice = B.getLastPrice();

    // Reserve live price badge Y so axis tags never collide with live price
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
          setClass(z, `drag-zone ${activeDrag.kind}`);
          z.style.left = isLeft ? `${psW}px` : "0px";
          z.style.right = isLeft ? "0px" : `${psW}px`;
          z.style.transform = `translate3d(0, ${Math.round(top)}px, 0)`;
          z.style.height = `${Math.round(height)}px`;
        }
      }
    }

    // 2. Exact Exness Inline Stop Out Line & Label
    renderStopOut(root, needed, active, state, mainSeries, psW, chartH, isLeft, placedTagYs);

    // 3. Project all visible positions to exact true Y coordinates (ZERO artificial price drift)
    const buyItems = [];
    const sellItems = [];
    for (const pos of active) {
      const y = mainSeries.priceToCoordinate(pos.entry);
      if (y === null || !Number.isFinite(y) || y <= -12 || y >= chartH - 24) continue;
      const item = { pos, y };
      if (pos.side === "BUY") buyItems.push(item);
      else sellItems.push(item);
    }

    // Group same-side orders within 28px into ONE true-price Exness cluster (auto-splits on zoom-in!)
    const CLUSTER_GAP = 28;
    const buyClusters = clusterByProximity(buyItems, CLUSTER_GAP);
    const sellClusters = clusterByProximity(sellItems, CLUSTER_GAP);
    const clusters = [...buyClusters, ...sellClusters];

    // If an opposite-side BUY and SELL sit on the exact same price (< 28px apart), apply a tiny <=15px hedge hug
    for (const bc of buyClusters) {
      for (const sc of sellClusters) {
        const diff = bc.y - sc.y;
        if (Math.abs(diff) < 28) {
          const mid = (bc.y + sc.y) / 2;
          const nudge = 15;
          if (bc.avgEntry >= sc.avgEntry) {
            bc.pinDy = Math.round((mid - nudge) - bc.y);
            sc.pinDy = Math.round((mid + nudge) - sc.y);
          } else {
            sc.pinDy = Math.round((mid - nudge) - sc.y);
            bc.pinDy = Math.round((mid + nudge) - bc.y);
          }
        }
      }
    }

    // Shared global horizontal anchor (razor-straight columns)
    const plotStart = isLeft ? psW : 0;
    const plotEnd = isLeft ? chartW : Math.max(120, chartW - psW);
    const fixedLeft = Math.round(plotStart + (drawerOpen ? 5 : 14));
    const maxAvailW = Math.max(160, (plotEnd - 6) - fixedLeft);
    const renderedWraps = [];
    const renderedTpsl = [];

    // 4. Render each true-price Position / Cluster Track
    for (const cl of clusters) {
      const isCluster = cl.items.length > 1;
      const leadPos = cl.items.find((x) => x.pos.id === selectedPosId)?.pos || cl.items[0].pos;
      const posIds = cl.items.map((x) => x.pos.id);
      const key = isCluster ? `cluster-${cl.side}-${posIds[0]}` : `entry-${leadPos.id}`;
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
          const cur = B.state.positions.find((x) => x.id === el._leadId);
          if (cur) B.beginDrag(e, cur, "tp", "chip", tpBtn);
        });
        slBtn.addEventListener("pointerdown", (e) => {
          const cur = B.state.positions.find((x) => x.id === el._leadId);
          if (cur) B.beginDrag(e, cur, "sl", "chip", slBtn);
        });
        mainPin.addEventListener("click", (e) => {
          if (e.target.closest(".ex-x-btn")) return;
          e.stopPropagation();
          if (el._clusterIds && el._clusterIds.length > 1) {
            B.openAccountDrawer();
          } else if (el._leadId) {
            B.onSelectPos(el._leadId);
          }
        });
        closeBtn.addEventListener("click", (e) => {
          e.stopPropagation();
          if (el._clusterIds && el._clusterIds.length > 1) {
            B.onCloseCluster(el._clusterIds);
          } else if (el._leadId) {
            B.onClosePos(el._leadId);
          }
        });

        root.appendChild(el);
      }

      el._leadId = leadPos.id;
      el._clusterIds = posIds;

      const sideCls = cl.side === "BUY" ? "entry-buy" : "entry-sell";
      const ln = el.querySelector(".ex-line");
      setClass(ln, `ex-line ${sideCls} ${isLeft ? "left-scale" : ""}`);
      ln.style.left = isLeft ? `${psW}px` : "0px";
      ln.style.right = isLeft ? "0px" : `${psW}px`;

      const wrap = el.querySelector(".ex-pos-wrap");
      setClass(wrap, `ex-pos-wrap ${isLeft ? "left-scale" : ""} ${isFull ? "pin-full" : "pin-compact"} ${isCluster ? "is-cluster" : ""}`);

      const effSL = !isCluster ? B.getEffectiveSL(leadPos) : null;
      const effTP = !isCluster ? B.getEffectiveTP(leadPos) : null;

      const tpChip = el.querySelector(".ex-chip-btn.tp");
      const slChip = el.querySelector(".ex-chip-btn.sl");
      const showTP = !isCluster && state.showOnChart.tpslLines && effTP === null;
      const showSL = !isCluster && state.showOnChart.tpslLines && effSL === null;
      tpChip.style.display = showTP ? "inline-flex" : "none";
      slChip.style.display = showSL ? "inline-flex" : "none";

      const mainPin = el.querySelector(".ex-main-pin");
      const hasChips = showTP || showSL;
      setClass(mainPin, `ex-main-pin ${cl.side === "BUY" ? "buy" : "sell"} ${hasChips ? "has-chips" : ""}`);

      // Compute exact combined PnL from atomic trade snapshot
      let pnl = 0;
      for (const it of cl.items) {
        pnl += (tradeSnap && tradeSnap.byId[it.pos.id]) ? tradeSnap.byId[it.pos.id].pnl : B.calcPosPnL(it.pos);
      }
      pnl = Math.round(pnl * 100) / 100;

      const lotStr = `${cl.side === "BUY" ? "" : "-"}${fmtLotPin(cl.totalLots)}`;
      const lotEl = el.querySelector(".ex-lot-seg");
      if (isCluster) {
        const badgeHtml = `<span class="ex-cl-cnt">${cl.items.length}</span><span>${lotStr}</span>`;
        if (lotEl.dataset.html !== badgeHtml) {
          lotEl.innerHTML = badgeHtml;
          lotEl.dataset.html = badgeHtml;
        }
      } else {
        if (lotEl.dataset.html) {
          lotEl.dataset.html = "";
          lotEl.textContent = lotStr;
        } else {
          setText(lotEl, lotStr);
        }
      }

      const pnlEl = el.querySelector(".ex-pnl-seg");
      setText(pnlEl, isFull ? B.fmtSignedUSD(pnl) : B.fmtCompactPnL(pnl));
      setClass(pnlEl, `ex-pnl-seg ${pnl >= 0 ? "profit" : "loss"}`);

      // Align cluster pins directly with the main-pin column even when TP/SL chips are hidden
      const pinLeft = isCluster ? (fixedLeft + (state.showOnChart.tpslLines ? 66 : 0)) : fixedLeft;
      wrap.style.left = `${pinLeft}px`;
      wrap.style.setProperty("--dy-pin", `${cl.pinDy || 0}px`);
      renderedWraps.push(wrap);

      // Axis tag stays at TRUE price Y (never drifts down to fake prices; hides cleanly if colliding)
      const tag = el.querySelector(".ex-axis-tag");
      const tagCollides = placedTagYs.some((ty) => Math.abs(ty - cl.y) < 20);
      if (!tagCollides) placedTagYs.push(cl.y);
      setClass(tag, `ex-axis-tag ${sideCls} ${isLeft ? "left-scale" : ""} ${tagCollides ? "is-buried" : ""}`);
      tag.style.width = `${psW}px`;
      tag.style.setProperty("--dy-tag", "0px");
      setText(tag, B.fmtComma(cl.avgEntry, leadPos.symbol));

      const isSel = posIds.includes(selectedPosId);
      el.style.zIndex = isSel ? "15" : (isCluster ? "10" : "8");
      el.style.transform = `translate3d(0, ${Math.round(cl.y)}px, 0)`;
    }

    // 5. Render individual TP / SL tracks for active positions
    if (state.showOnChart.tpslLines) {
      for (const pos of active) {
        const effSL = B.getEffectiveSL(pos);
        const effTP = B.getEffectiveTP(pos);
        if (effSL !== null) {
          const ySL = mainSeries.priceToCoordinate(effSL);
          if (ySL !== null && Number.isFinite(ySL) && ySL > -12 && ySL < chartH - 24) {
            const pEl = renderTPSL(root, needed, pos, "sl", effSL, ySL, psW, isLeft, isFull, fixedLeft, activeDrag);
            if (pEl) renderedTpsl.push(pEl);
          }
        }
        if (effTP !== null) {
          const yTP = mainSeries.priceToCoordinate(effTP);
          if (yTP !== null && Number.isFinite(yTP) && yTP > -12 && yTP < chartH - 24) {
            const pEl = renderTPSL(root, needed, pos, "tp", effTP, yTP, psW, isLeft, isFull, fixedLeft, activeDrag);
            if (pEl) renderedTpsl.push(pEl);
          }
        }
      }
    }

    // 6. Clean low-overhead uniform column sizing (only re-measures when key/length changes)
    const allPins = [...renderedWraps, ...renderedTpsl];
    if (allPins.length) {
      const colSig = [
        isFull ? 1 : 0,
        maxAvailW,
        allPins.length,
        ...renderedWraps.map((w) => {
          const l = w.querySelector(".ex-lot-seg");
          const p = w.querySelector(".ex-pnl-seg");
          return `${w.classList.contains("is-cluster") ? "C" : "S"}:${l ? l.textContent.length : 0}:${p ? p.textContent.length : 0}`;
        })
      ].join("|");

      if (colSig !== lastColKey) {
        lastColKey = colSig;
        root.style.setProperty("--col-lot-w", "auto");
        root.style.setProperty("--col-pnl-w", "auto");

        let maxLotW = 40;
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
        const sc = maxTotalW > maxAvailW ? Math.max(0.86, maxAvailW / maxTotalW) : 1;
        root.style.setProperty("--pin-sc", sc.toFixed(3));
      }
    } else {
      lastColKey = "";
    }

    Array.from(root.children).forEach((child) => {
      if (!needed.has(child.dataset.key)) child.remove();
    });
  }

  function attach(overlayBridge) {
    B = overlayBridge;
    lastColKey = "";
    render();
  }

  window.PositionOverlayEngine = { attach, render };

  if (window.__TP_OVERLAY_BRIDGE) {
    attach(window.__TP_OVERLAY_BRIDGE);
  } else {
    document.addEventListener("DOMContentLoaded", () => {
      if (window.__TP_OVERLAY_BRIDGE) attach(window.__TP_OVERLAY_BRIDGE);
    });
  }
})();
