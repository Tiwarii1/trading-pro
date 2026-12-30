/* ============================================================================
   Trading Pro — Modular Exness Inline Lot Input Engine (lot-input-engine.js)
   Direct inline numeric typing • 0.01–200.00 validation • Smooth keypad lift
   ============================================================================ */
(() => {
  const MIN_LOT = 0.01;
  const MAX_LOT = 200.0;
  const STEP = 0.01;

  let bridge = null;
  let lotBoxEl = null;
  let inputEl = null;
  let minusBtn = null;
  let plusBtn = null;
  let sellBtn = null;
  let buyBtn = null;
  let legacyValEl = null;
  let lastValidLot = 0.10;
  let isInvalid = false;
  let holdTimer = null;
  let holdInterval = null;
  let vpBound = false;

  function clampRound(n) {
    const v = Math.round(Number(n) * 100) / 100;
    if (!Number.isFinite(v)) return lastValidLot;
    return Math.min(MAX_LOT, Math.max(MIN_LOT, v));
  }

  function formatLot(n) {
    return clampRound(n).toFixed(2);
  }

  function getStateLot() {
    const st = bridge && typeof bridge.getState === "function" ? bridge.getState() : null;
    if (st && Number.isFinite(st.lots) && st.lots >= MIN_LOT && st.lots <= MAX_LOT) {
      return clampRound(st.lots);
    }
    return lastValidLot;
  }

  function setInvalidUI(invalid) {
    isInvalid = Boolean(invalid);
    if (lotBoxEl) lotBoxEl.classList.toggle("tp-lot-invalid", isInvalid);
    if (sellBtn) sellBtn.classList.toggle("tp-trade-disabled", isInvalid);
    if (buyBtn) buyBtn.classList.toggle("tp-trade-disabled", isInvalid);
    window.__TP_LOT_ERROR = isInvalid ? `${MIN_LOT.toFixed(2)}–${MAX_LOT.toFixed(2)}` : null;
    if (window.OrderInfoEngine && typeof window.OrderInfoEngine.syncFromQuote === "function") {
      window.OrderInfoEngine.syncFromQuote();
    }
  }

  function commitLotToApp(val, syncInputText) {
    const clean = clampRound(val);
    lastValidLot = clean;
    const st = bridge && typeof bridge.getState === "function" ? bridge.getState() : null;
    if (st) {
      st.lots = clean;
      if (typeof bridge.saveState === "function") bridge.saveState();
    }
    if (legacyValEl) legacyValEl.textContent = clean.toFixed(2);
    if (syncInputText && inputEl) inputEl.value = clean.toFixed(2);
    setInvalidUI(false);
  }

  function sanitizeRaw(raw) {
    let s = String(raw || "").replace(/,/g, ".").replace(/[^0-9.]/g, "");
    const firstDot = s.indexOf(".");
    if (firstDot !== -1) {
      const before = s.slice(0, firstDot);
      const after = s.slice(firstDot + 1).replace(/\./g, "").slice(0, 2);
      s = before + "." + after;
    }
    if (s.length > 7) s = s.slice(0, 7);
    return s;
  }

  function handleTyping() {
    if (!inputEl) return;
    const cleaned = sanitizeRaw(inputEl.value);
    if (inputEl.value !== cleaned) inputEl.value = cleaned;

    if (cleaned === "" || cleaned === "." || cleaned === "0" || cleaned === "0." || cleaned === "0.0" || cleaned === "0.00") {
      setInvalidUI(true);
      return;
    }
    const num = parseFloat(cleaned);
    if (!Number.isFinite(num) || num < MIN_LOT || num > MAX_LOT) {
      setInvalidUI(true);
      return;
    }

    // Valid on every keystroke -> instantly sync fees, margin & active Sell/Buy buttons
    commitLotToApp(num, false);
  }

  function stepLot(delta) {
    const cur = isInvalid ? lastValidLot : (parseFloat(inputEl ? inputEl.value : "") || getStateLot());
    const next = clampRound(cur + delta);
    commitLotToApp(next, true);
  }

  function bindHoldButton(btn, delta) {
    if (!btn || btn.dataset.tpLotStepBound) return;
    btn.dataset.tpLotStepBound = "1";

    const stopHold = () => {
      if (holdTimer) { clearTimeout(holdTimer); holdTimer = null; }
      if (holdInterval) { clearInterval(holdInterval); holdInterval = null; }
    };

    // Capture click to prevent old app.js handlers from double-stepping
    btn.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopImmediatePropagation();
    }, true);

    btn.addEventListener("pointerdown", (e) => {
      e.preventDefault(); // Keep inline input focused if keypad is open (exact Exness behavior!)
      e.stopImmediatePropagation();
      stepLot(delta);
      stopHold();
      holdTimer = setTimeout(() => {
        let ticks = 0;
        holdInterval = setInterval(() => {
          ticks++;
          const mult = ticks > 12 ? 10 : ticks > 5 ? 5 : 1;
          stepLot(delta * mult);
        }, 85);
      }, 360);
    }, true);

    btn.addEventListener("pointerup", stopHold);
    btn.addEventListener("pointercancel", stopHold);
    btn.addEventListener("pointerleave", stopHold);
  }

  function bindViewportLift() {
    if (vpBound || !window.visualViewport) return;
    vpBound = true;
    const vv = window.visualViewport;
    let rafId = null;

    const updateVp = () => {
      rafId = null;
      const kbOpen = document.activeElement === inputEl && vv.height < window.innerHeight - 90;
      document.documentElement.classList.toggle("tp-kb-open", kbOpen);
      if (kbOpen) {
        document.documentElement.style.setProperty("--tp-vv-h", `${Math.round(vv.height)}px`);
      } else {
        document.documentElement.style.removeProperty("--tp-vv-h");
      }
      window.dispatchEvent(new Event("resize"));
    };

    const schedule = () => {
      if (!rafId) rafId = requestAnimationFrame(updateVp);
    };

    vv.addEventListener("resize", schedule);
    vv.addEventListener("scroll", schedule);
  }

  function mountInlineLotUI() {
    sellBtn = document.getElementById("btn-sell");
    buyBtn = document.getElementById("btn-buy");
    if (!sellBtn || !buyBtn) return false;

    const tradeRow = sellBtn.parentElement;
    if (!tradeRow) return false;

    // Locate the middle Lots box sitting between #btn-sell and #btn-buy
    const box = [...tradeRow.children].find(
      (ch) => ch !== sellBtn && ch !== buyBtn && (/lots/i.test(ch.textContent) || ch.querySelectorAll("button").length >= 2)
    );
    if (!box) return false;

    lotBoxEl = box;
    lotBoxEl.classList.add("tp-lot-box");

    // Block trade execution while lot input is invalid (exact Exness safety)
    [sellBtn, buyBtn].forEach((b) => {
      if (!b.dataset.tpLotGuard) {
        b.dataset.tpLotGuard = "1";
        b.addEventListener("click", (e) => {
          if (isInvalid) {
            e.preventDefault();
            e.stopImmediatePropagation();
          }
        }, true);
      }
    });

    // Identify '-' and '+' buttons
    const btns = [...box.querySelectorAll("button")];
    minusBtn = btns.find((b) => /[-−]/.test(b.textContent.trim())) || btns[0] || null;
    plusBtn = btns.find((b) => /\+/.test(b.textContent.trim())) || btns[btns.length - 1] || null;

    if (minusBtn) minusBtn.classList.add("tp-lot-step-btn", "tp-lot-minus");
    if (plusBtn) plusBtn.classList.add("tp-lot-step-btn", "tp-lot-plus");

    // Locate the center trigger / value container (everything except minus & plus)
    let centerEl = [...box.children].find((ch) => ch !== minusBtn && ch !== plusBtn);
    if (!centerEl) {
      centerEl = document.createElement("div");
      if (plusBtn) box.insertBefore(centerEl, plusBtn);
      else box.appendChild(centerEl);
    }

    // Preserve any legacy element IDs as hidden stubs so app.js NEVER throws null!
    const existingWithIds = [...centerEl.querySelectorAll("[id]")];
    if (centerEl.id) existingWithIds.unshift(centerEl);
    legacyValEl = existingWithIds.find((el) => el !== centerEl && /lot/i.test(el.id)) || existingWithIds.find((el) => el !== centerEl) || null;

    const preservedStubs = [];
    existingWithIds.forEach((el) => {
      if (el === centerEl) return;
      const stub = document.createElement("span");
      stub.id = el.id;
      stub.hidden = true;
      stub.style.display = "none";
      stub.textContent = el.textContent;
      if (el === legacyValEl) legacyValEl = stub;
      preservedStubs.push(stub);
    });

    // Cleanly rebuild center content as crisp Exness inline label + decimal input
    centerEl.classList.add("tp-lot-center");
    centerEl.innerHTML = "";
    preservedStubs.forEach((stEl) => centerEl.appendChild(stEl));

    const lbl = document.createElement("span");
    lbl.className = "tp-lot-lbl";
    lbl.textContent = "Lots";

    inputEl = document.createElement("input");
    inputEl.id = "tp-lots-inline";
    inputEl.className = "tp-lot-input";
    inputEl.type = "text";
    inputEl.setAttribute("inputmode", "decimal");
    inputEl.setAttribute("enterkeyhint", "done");
    inputEl.setAttribute("autocomplete", "off");
    inputEl.setAttribute("autocorrect", "off");
    inputEl.setAttribute("spellcheck", "false");
    inputEl.setAttribute("aria-label", "Volume in Lots");

    lastValidLot = getStateLot();
    inputEl.value = formatLot(lastValidLot);

    centerEl.appendChild(lbl);
    centerEl.appendChild(inputEl);

    // Intercept clicks on center/box so old "Volume (Lots)" bottom sheet NEVER opens
    const focusInline = (e) => {
      if (minusBtn && minusBtn.contains(e.target)) return;
      if (plusBtn && plusBtn.contains(e.target)) return;
      e.stopImmediatePropagation();
      if (document.activeElement !== inputEl) {
        inputEl.focus();
        // Place caret at end smoothly (like Exness video)
        const len = inputEl.value.length;
        try { inputEl.setSelectionRange(len, len); } catch {}
      }
    };
    centerEl.addEventListener("click", focusInline, true);
    lotBoxEl.addEventListener("click", focusInline, true);

    inputEl.addEventListener("focus", () => {
      lotBoxEl.classList.add("tp-lot-focused");
      // Trim trailing zero only? Keep exact value so user can edit freely like Exness
      const len = inputEl.value.length;
      setTimeout(() => {
        try { inputEl.setSelectionRange(len, len); } catch {}
      }, 0);
    });

    inputEl.addEventListener("input", handleTyping);

    inputEl.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        inputEl.blur();
      }
    });

    inputEl.addEventListener("blur", () => {
      lotBoxEl.classList.remove("tp-lot-focused");
      const num = parseFloat(sanitizeRaw(inputEl.value));
      if (!Number.isFinite(num) || num < MIN_LOT || num > MAX_LOT) {
        commitLotToApp(lastValidLot, true);
      } else {
        commitLotToApp(num, true);
      }
      document.documentElement.classList.remove("tp-kb-open");
      document.documentElement.style.removeProperty("--tp-vv-h");
      window.dispatchEvent(new Event("resize"));
    });

    bindHoldButton(minusBtn, -STEP);
    bindHoldButton(plusBtn, STEP);
    bindViewportLift();

    // Sync if app.js externally changes state.lots (e.g. symbol change) while not focused
    setInterval(() => {
      if (!inputEl || document.activeElement === inputEl || isInvalid) return;
      const stLot = getStateLot();
      const curDisp = parseFloat(inputEl.value);
      if (Math.abs(stLot - curDisp) > 0.001) {
        lastValidLot = stLot;
        inputEl.value = formatLot(stLot);
      }
    }, 600);

    return true;
  }

  function attach(appBridge) {
    bridge = appBridge;
    mountInlineLotUI();
  }

  window.LotInputEngine = {
    attach,
    getLot: () => lastValidLot,
    setLot: (v) => commitLotToApp(v, true),
    focus: () => { if (inputEl) inputEl.focus(); }
  };

  if (window.__TP_APP_BRIDGE) {
    attach(window.__TP_APP_BRIDGE);
  } else {
    document.addEventListener("DOMContentLoaded", () => {
      if (window.__TP_APP_BRIDGE) attach(window.__TP_APP_BRIDGE);
    });
  }
})();
