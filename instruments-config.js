/* ============================================================================
   Trading Pro — Modular Instrument & Fee Registry (instruments-config.js)
   Single Source of Truth • Exness Raw Spread Specs • Scalable Multi-Asset Engine
   ============================================================================ */
(() => {
  const ACCOUNT_PROFILES = {
    raw_spread: { label: "Raw Spread", commissionMult: 1, spreadMarkup: 0 },
    standard:   { label: "Standard",   commissionMult: 0, spreadMarkup: 0 }
  };

  let activeProfile = "raw_spread";

  // Pre-configured Exness Raw Spread specifications (ready for Crypto, Metals, Indices & Forex)
  const REGISTRY = {
    BTCUSDT: {
      id: "BTCUSDT",
      short: "BTC",
      displayName: "Bitcoin vs US Dollar",
      category: "crypto",
      decimals: 2,
      spreadDecimals: 2,
      contractSize: 1,
      unitLabel: "BTC",
      pipSize: 0.10,
      commissionPerLot: 4.00,   // Exact Exness Raw Spread: $4.00/lot round-trip
      swapPerLot: -11.15,       // Exact Exness: -11.15 USD/day per 1.00 lot
      typicalSpread: 0.95,
      defaultLot: 1.00,
      maxLeverage: 2000
    },
    ETHUSDT: {
      id: "ETHUSDT",
      short: "ETH",
      displayName: "Ethereum vs US Dollar",
      category: "crypto",
      decimals: 2,
      spreadDecimals: 2,
      contractSize: 1,
      unitLabel: "ETH",
      pipSize: 0.10,
      commissionPerLot: 1.00,
      swapPerLot: -0.95,
      typicalSpread: 0.13,
      defaultLot: 0.10,
      maxLeverage: 2000
    },
    SOLUSDT: {
      id: "SOLUSDT",
      short: "SOL",
      displayName: "Solana vs US Dollar",
      category: "crypto",
      decimals: 2,
      spreadDecimals: 2,
      contractSize: 10,
      unitLabel: "SOL",
      pipSize: 0.01,
      commissionPerLot: 0.50,
      swapPerLot: -0.45,
      typicalSpread: 0.05,
      defaultLot: 0.10,
      maxLeverage: 2000
    },
    XAUUSD: {
      id: "XAUUSD",
      short: "XAU/USD",
      displayName: "Gold vs US Dollar",
      category: "metals",
      decimals: 3,
      spreadDecimals: 2,
      contractSize: 100,        // 1.00 lot = 100 Troy oz. (0.10 lot = 10.00 Troy oz.)
      unitLabel: "Troy oz.",
      pipSize: 0.01,            // 0.10 lot -> 0.10 USD/pip
      commissionPerLot: 7.00,   // Exact Exness Raw Spread: $7.00/lot ($0.70 per 0.10 lot)
      swapPerLot: -188.90,      // Exact Exness: -18.89 USD/day per 0.10 lot
      typicalSpread: 0.06,
      defaultLot: 0.10,
      maxLeverage: 2000
    },
    USTEC: {
      id: "USTEC",
      short: "USTEC",
      displayName: "US Tech 100 Index",
      category: "indices",
      decimals: 2,
      spreadDecimals: 2,
      contractSize: 1,
      unitLabel: "Contract",
      pipSize: 0.10,
      commissionPerLot: 0.00,   // Exness Raw Spread indices: spread-only
      swapPerLot: -4.20,
      typicalSpread: 1.50,
      defaultLot: 0.10,
      maxLeverage: 400
    },
    US30: {
      id: "US30",
      short: "US30",
      displayName: "US Wall Street 30 Index",
      category: "indices",
      decimals: 2,
      spreadDecimals: 2,
      contractSize: 1,
      unitLabel: "Contract",
      pipSize: 0.10,
      commissionPerLot: 0.00,
      swapPerLot: -6.80,
      typicalSpread: 2.50,
      defaultLot: 0.10,
      maxLeverage: 400
    },
    US500: {
      id: "US500",
      short: "US500",
      displayName: "US SPX 500 Index",
      category: "indices",
      decimals: 2,
      spreadDecimals: 2,
      contractSize: 1,
      unitLabel: "Contract",
      pipSize: 0.10,
      commissionPerLot: 0.00,
      swapPerLot: -1.10,
      typicalSpread: 0.50,
      defaultLot: 0.10,
      maxLeverage: 400
    },
    EURUSD: {
      id: "EURUSD",
      short: "EUR/USD",
      displayName: "Euro vs US Dollar",
      category: "forex",
      decimals: 5,
      spreadDecimals: 5,
      contractSize: 100000,
      unitLabel: "EUR",
      pipSize: 0.0001,
      commissionPerLot: 7.00,   // Exact Exness Raw Spread Forex: $7.00/lot round-trip
      swapPerLot: -6.20,
      typicalSpread: 0.00001,
      defaultLot: 0.10,
      maxLeverage: 2000
    }
  };

  const ALIASES = {
    BTC: "BTCUSDT",
    BTCUSD: "BTCUSDT",
    "BTC/USD": "BTCUSDT",
    ETH: "ETHUSDT",
    ETHUSD: "ETHUSDT",
    "ETH/USD": "ETHUSDT",
    SOL: "SOLUSDT",
    SOLUSD: "SOLUSDT",
    "SOL/USD": "SOLUSDT",
    XAU: "XAUUSD",
    "XAU/USD": "XAUUSD",
    GOLD: "XAUUSD",
    PAXGUSDT: "XAUUSD",
    NAS100: "USTEC",
    US100: "USTEC",
    DJ30: "US30",
    SPX500: "US500",
    "EUR/USD": "EURUSD"
  };

  function roundN(v, d = 2) {
    const p = Math.pow(10, d);
    const n = Math.round((Number(v) || 0) * p) / p;
    return Object.is(n, -0) ? 0 : n;
  }

  function normalizeKey(sym) {
    const raw = String(sym || "BTCUSDT").trim().toUpperCase();
    if (REGISTRY[raw]) return raw;
    if (ALIASES[raw]) return ALIASES[raw];
    const compact = raw.replace(/[^A-Z0-9]/g, "");
    if (REGISTRY[compact]) return REGISTRY[compact];
    if (ALIASES[compact]) return ALIASES[compact];
    return compact || "BTCUSDT";
  }

  function get(symbol, fallbackCfg) {
    const key = normalizeKey(symbol);
    if (REGISTRY[key]) return REGISTRY[key];
    const fc = fallbackCfg || {};
    return {
      id: key,
      short: fc.short || key.replace(/USDT$|USD$/, "") || key,
      displayName: fc.name || key,
      category: "custom",
      decimals: Number.isFinite(fc.decimals) ? fc.decimals : 2,
      spreadDecimals: (fc.decimals || 2) >= 4 ? 4 : 2,
      contractSize: Number.isFinite(fc.contractSize) ? fc.contractSize : 1,
      unitLabel: fc.unitLabel || fc.short || "Units",
      pipSize: Number.isFinite(fc.pipSize) ? fc.pipSize : 0.10,
      commissionPerLot: Number.isFinite(fc.commissionPerLot) ? fc.commissionPerLot : 4.00,
      swapPerLot: Number.isFinite(fc.swapPerLot) ? fc.swapPerLot : -5.00,
      typicalSpread: Number.isFinite(fc.spread) ? fc.spread : 0.10,
      defaultLot: 0.10,
      maxLeverage: 2000
    };
  }

  function register(id, spec) {
    const key = normalizeKey(id);
    REGISTRY[key] = { ...get(key), ...spec, id: key };
    if (spec && spec.short) ALIASES[String(spec.short).toUpperCase()] = key;
    return REGISTRY[key];
  }

  function list(category) {
    const all = Object.values(REGISTRY);
    return category ? all.filter((x) => x.category === category) : all;
  }

  function setProfile(profileId) {
    if (ACCOUNT_PROFILES[profileId]) activeProfile = profileId;
    return activeProfile;
  }

  function calcOrderMetrics({ symbol, lots, bid, ask, leverage, equity, currency, fallbackCfg }) {
    const spec = get(symbol, fallbackCfg);
    const prof = ACCOUNT_PROFILES[activeProfile] || ACCOUNT_PROFILES.raw_spread;
    const vol = Math.max(0.01, Number(lots) || 0.01);
    const lev = Math.max(1, Number(leverage) || 2000);
    const cur = currency || "USD";

    const cleanBid = Math.max(0, Number(bid) || 0);
    const rawAsk = Number(ask) > 0 ? Number(ask) : (cleanBid ? cleanBid + spec.typicalSpread : 0);
    const spread = cleanBid > 0 ? Math.max(0, roundN(rawAsk - cleanBid + prof.spreadMarkup, 6)) : spec.typicalSpread;
    const spreadDecimals = spec.spreadDecimals || (spec.pipSize < 0.001 ? 4 : 2);

    const spreadCost = roundN(spread * spec.contractSize * vol, 2);
    const commission = roundN(spec.commissionPerLot * prof.commissionMult * vol, 2);
    const totalFees = roundN(spreadCost + commission, 2);

    const volumeUnits = roundN(vol * spec.contractSize, 2);
    const refPrice = rawAsk || cleanBid;
    const volumeUsd = roundN(volumeUnits * refPrice, 2);
    const margin = roundN(volumeUsd / lev, 2);
    const pipValue = roundN(spec.pipSize * spec.contractSize * vol, 2);
    const swapPerDay = roundN(spec.swapPerLot * vol, 2);

    const eq = Math.max(0, Number(equity) || 0);
    const stopOutMove = volumeUnits > 0 ? (eq / volumeUnits) : 0;
    const stopOutBid = cleanBid > 0 ? Math.max(0, roundN(cleanBid - stopOutMove, spec.decimals)) : 0;

    return {
      spec,
      symbol: spec.id,
      currency: cur,
      lots: vol,
      leverage: lev,
      bid: cleanBid,
      ask: rawAsk,
      spread,
      spreadDecimals,
      spreadCost,
      commission,
      totalFees,
      margin,
      pipValue,
      swapPerDay,
      volumeUnits,
      volumeUsd,
      stopOutBid
    };
  }

  window.InstrumentRegistry = {
    get,
    register,
    list,
    setProfile,
    getProfile: () => activeProfile,
    calcOrderMetrics
  };
})();
