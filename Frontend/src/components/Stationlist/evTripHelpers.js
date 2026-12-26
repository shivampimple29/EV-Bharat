// Pure local EV trip math, Indian EV catalog, paint finishes, detour scoring, and backup helpers.
// Zero extra Mapbox or backend calls — runs 100% in memory from existing station schema fields.

import { haversineMeters, closestPointOnRoute } from "./navHelpers.js";

export const EV_PROFILE_KEY = "ev_bharat_vehicle_profile";
export const RECENT_TRIPS_KEY = "ev_bharat_recent_trips";

// 6 EV-Bharat Studio Paint Finishes — live-recolors BOTH the showroom model AND the live Mapbox avatar
export const EV_PAINT_COLORS = [
  { id: "teal", label: "EV Teal", light: "#2dd4bf", mid: "#14b8a6", dark: "#0f7a8a", roof: "#0c4a5a", glow: "rgba(20,184,166,0.34)" },
  { id: "mint", label: "Mint Surge", light: "#5eead4", mid: "#2dd4a8", dark: "#0d9488", roof: "#0f5f5c", glow: "rgba(45,212,168,0.34)" },
  { id: "cyan", label: "Cyan Pulse", light: "#67e8f9", mid: "#06b6d4", dark: "#0369a1", roof: "#0c3f63", glow: "rgba(6,182,212,0.34)" },
  { id: "navy", label: "Ocean Navy", light: "#3b82f6", mid: "#0e4e73", dark: "#0f2557", roof: "#09183a", glow: "rgba(14,78,115,0.34)" },
  { id: "white", label: "Glacier White", light: "#ffffff", mid: "#e2e8f0", dark: "#94a3b8", roof: "#1e293b", glow: "rgba(148,163,184,0.34)" },
  { id: "silver", label: "Slate Silver", light: "#e2e8f0", mid: "#94a3b8", dark: "#475569", roof: "#1e293b", glow: "rgba(100,116,139,0.32)" },
];

// ── Pure hex/RGB helpers so any user-chosen RGB color or dual-stop gradient gets realistic 3D metallic shading ──
function clampByte(n) {
  return Math.max(0, Math.min(255, Math.round(n)));
}

function normalizeHex(hex, fallback = "#14b8a6") {
  if (typeof hex !== "string") return fallback;
  const clean = hex.trim();
  if (/^#[0-9a-fA-F]{6}$/.test(clean)) return clean.toLowerCase();
  if (/^#[0-9a-fA-F]{3}$/.test(clean)) {
    return `#${clean[1]}${clean[1]}${clean[2]}${clean[2]}${clean[3]}${clean[3]}`.toLowerCase();
  }
  return fallback;
}

function hexToRgb(hex) {
  const h = normalizeHex(hex);
  return {
    r: parseInt(h.slice(1, 3), 16),
    g: parseInt(h.slice(3, 5), 16),
    b: parseInt(h.slice(5, 7), 16),
  };
}

function rgbToHex(r, g, b) {
  const toHex = (n) => clampByte(n).toString(16).padStart(2, "0");
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

function mixHex(hexA, hexB, ratio = 0.5) {
  const a = hexToRgb(hexA);
  const b = hexToRgb(hexB);
  return rgbToHex(
    a.r + (b.r - a.r) * ratio,
    a.g + (b.g - a.g) * ratio,
    a.b + (b.b - a.b) * ratio
  );
}

export function isLightHex(hex) {
  const { r, g, b } = hexToRgb(hex);
  return (r * 299 + g * 587 + b * 114) / 1000 > 180;
}

// Pure HSL (h: 0..360, s: 0..100, l: 0..100) <-> Hex helpers for the floating 360° Color Ring
export function hslToHex(h, s = 88, l = 50) {
  const hue = ((Number(h) % 360) + 360) % 360;
  const sat = Math.max(0, Math.min(100, Number(s))) / 100;
  const lig = Math.max(0, Math.min(100, Number(l))) / 100;
  const c = (1 - Math.abs(2 * lig - 1)) * sat;
  const x = c * (1 - Math.abs(((hue / 60) % 2) - 1));
  const m = lig - c / 2;
  let r = 0;
  let g = 0;
  let b = 0;
  if (hue < 60) { r = c; g = x; }
  else if (hue < 120) { r = x; g = c; }
  else if (hue < 180) { g = c; b = x; }
  else if (hue < 240) { g = x; b = c; }
  else if (hue < 300) { r = x; b = c; }
  else { r = c; b = x; }
  return rgbToHex((r + m) * 255, (g + m) * 255, (b + m) * 255);
}

export function hexToHsl(hex) {
  const { r, g, b } = hexToRgb(hex);
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const d = max - min;
  const l = (max + min) / 2;
  let h = 0;
  let s = 0;
  if (d !== 0) {
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case rn:
        h = (gn - bn) / d + (gn < bn ? 6 : 0);
        break;
      case gn:
        h = (bn - rn) / d + 2;
        break;
      default:
        h = (rn - gn) / d + 4;
        break;
    }
    h *= 60;
  }
  return {
    h: Math.round(h) % 360,
    s: Math.round(s * 100),
    l: Math.round(l * 100),
  };
}

export const DEFAULT_CUSTOM_PAINT = {
  mode: "gradient", // "solid" | "gradient"
  colorA: "#14b8a6",
  colorB: "#ec4899",
};

export function resolvePaintColor(colorId, customPaint = null) {
  if (colorId === "custom" && customPaint) {
    const a = normalizeHex(customPaint.colorA, DEFAULT_CUSTOM_PAINT.colorA);
    const b = normalizeHex(customPaint.colorB, DEFAULT_CUSTOM_PAINT.colorB);
    const isGrad = customPaint.mode === "gradient";
    const { r, g, b: bl } = hexToRgb(a);

    if (isGrad) {
      return {
        id: "custom",
        label: `Custom (${a.toUpperCase()} → ${b.toUpperCase()})`,
        light: a,
        mid: mixHex(a, b, 0.5),
        dark: b,
        roof: mixHex(b, "#0b1220", 0.58),
        glow: `rgba(${r},${g},${bl},0.34)`,
        isCustomGradient: true,
      };
    }

    return {
      id: "custom",
      label: `Custom (${a.toUpperCase()})`,
      light: mixHex(a, "#ffffff", 0.32),
      mid: a,
      dark: mixHex(a, "#0f172a", 0.32),
      roof: mixHex(a, "#0f172a", 0.62),
      glow: `rgba(${r},${g},${bl},0.34)`,
      isCustomGradient: false,
    };
  }
  return EV_PAINT_COLORS.find((c) => c.id === colorId) || EV_PAINT_COLORS[0];
}

export function getPaintColor(colorId, customPaint = null) {
  return resolvePaintColor(colorId, customPaint);
}

export const EV_CATEGORIES = [
  { id: "car", label: "Cars" },
  { id: "scooter", label: "Scooters" },
  { id: "bike", label: "Bikes" },
  { id: "custom", label: "Custom" },
];

export const CUSTOM_SILHOUETTES = [
  { id: "suv", label: "SUV" },
  { id: "coupe-suv", label: "Coupe" },
  { id: "hatchback", label: "Hatch" },
  { id: "sedan", label: "Sedan" },
  { id: "scooter-sport", label: "Scooter" },
  { id: "bike-sport", label: "Bike" },
];

// Real Indian EV lineup across Cars, Electric Scooters, Electric Bikes + Custom
export const EV_PRESETS = [
  // ── CARS ──
  {
    id: "nexon-45",
    category: "car",
    silhouette: "suv",
    label: "Tata Nexon EV 45",
    shortLabel: "Nexon EV",
    bodyStyle: "Compact SUV",
    batteryKwh: 45,
    realRangeKm: 325,
    plug: "CCS2",
    matchPlugs: ["CCS2", "Type 2"],
  },
  {
    id: "punch-lr",
    category: "car",
    silhouette: "compact-suv",
    label: "Tata Punch EV LR",
    shortLabel: "Punch EV",
    bodyStyle: "Micro SUV",
    batteryKwh: 35,
    realRangeKm: 265,
    plug: "CCS2",
    matchPlugs: ["CCS2", "Type 2"],
  },
  {
    id: "mg-zs",
    category: "car",
    silhouette: "crossover",
    label: "MG ZS EV",
    shortLabel: "MG ZS EV",
    bodyStyle: "Touring Crossover",
    batteryKwh: 50.3,
    realRangeKm: 360,
    plug: "CCS2",
    matchPlugs: ["CCS2", "Type 2"],
  },
  {
    id: "xev-9e",
    category: "car",
    silhouette: "coupe-suv",
    label: "Mahindra XEV 9e",
    shortLabel: "XEV 9e",
    bodyStyle: "Coupe SUV",
    batteryKwh: 59,
    realRangeKm: 430,
    plug: "CCS2",
    matchPlugs: ["CCS2", "Type 2"],
  },
  {
    id: "tiago-24",
    category: "car",
    silhouette: "hatchback",
    label: "Tata Tiago EV",
    shortLabel: "Tiago EV",
    bodyStyle: "City Hatchback",
    batteryKwh: 24,
    realRangeKm: 185,
    plug: "CCS2 / Type 2",
    matchPlugs: ["CCS2", "Type 2", "Bharat DC-001", "Bharat AC-001"],
  },
  {
    id: "byd-seal",
    category: "car",
    silhouette: "sedan",
    label: "BYD Seal",
    shortLabel: "BYD Seal",
    bodyStyle: "Aero Sedan",
    batteryKwh: 82.5,
    realRangeKm: 510,
    plug: "CCS2",
    matchPlugs: ["CCS2", "Type 2"],
  },

  // ── SCOOTERS ──
  {
    id: "ather-450x",
    category: "scooter",
    silhouette: "scooter-sport",
    label: "Ather 450X",
    shortLabel: "Ather 450X",
    bodyStyle: "Sport Scooter",
    batteryKwh: 3.7,
    realRangeKm: 105,
    plug: "LECCS",
    matchPlugs: ["LECCS", "Type 2", "Bharat AC-001", "3-Pin"],
  },
  {
    id: "ola-s1-pro",
    category: "scooter",
    silhouette: "scooter-cruiser",
    label: "Ola S1 Pro",
    shortLabel: "Ola S1 Pro",
    bodyStyle: "Smart Scooter",
    batteryKwh: 4,
    realRangeKm: 125,
    plug: "Hyper / 3-Pin",
    matchPlugs: ["3-Pin", "Bharat AC-001", "Type 2"],
  },
  {
    id: "tvs-iqube-st",
    category: "scooter",
    silhouette: "scooter-classic",
    label: "TVS iQube ST",
    shortLabel: "iQube ST",
    bodyStyle: "Family Scooter",
    batteryKwh: 5.1,
    realRangeKm: 145,
    plug: "Type 2 / 3-Pin",
    matchPlugs: ["Type 2", "Bharat AC-001", "3-Pin"],
  },

  // ── BIKES ──
  {
    id: "uv-f77",
    category: "bike",
    silhouette: "bike-sport",
    label: "Ultraviolette F77",
    shortLabel: "UV F77",
    bodyStyle: "Aero Sportbike",
    batteryKwh: 10.3,
    realRangeKm: 230,
    plug: "Type 6 / 3-Pin",
    matchPlugs: ["Type 6", "Type 2", "Bharat AC-001", "3-Pin"],
  },
  {
    id: "revolt-rv400",
    category: "bike",
    silhouette: "bike-street",
    label: "Revolt RV400",
    shortLabel: "RV400",
    bodyStyle: "Street Commuter",
    batteryKwh: 3.2,
    realRangeKm: 100,
    plug: "3-Pin Portable",
    matchPlugs: ["3-Pin", "Bharat AC-001"],
  },

  // ── CUSTOM ──
  {
    id: "custom",
    category: "custom",
    silhouette: "suv",
    label: "Custom EV",
    shortLabel: "Custom EV",
    bodyStyle: "Custom Build",
    batteryKwh: 40,
    realRangeKm: 300,
    plug: "CCS2 / Type 2",
    matchPlugs: ["CCS2", "Type 2", "Bharat AC-001", "Bharat DC-001"],
  },
];

export const DEFAULT_EV_PROFILE = {
  presetId: "nexon-45",
  category: "car",
  silhouette: "suv",
  colorId: "teal",
  customPaint: { ...DEFAULT_CUSTOM_PAINT },
  avatarStyle: "vehicle", // "vehicle" | "arrow"
  batteryKwh: 45,
  realRangeKm: 325,
  startSoc: 80,
  minBufferSoc: 15,
};

export function getPresetById(presetId) {
  return EV_PRESETS.find((p) => p.id === presetId) || EV_PRESETS[0];
}

export function loadEvProfile() {
  try {
    const raw = localStorage.getItem(EV_PROFILE_KEY);
    if (!raw) return { ...DEFAULT_EV_PROFILE };
    const parsed = JSON.parse(raw);
    const preset = getPresetById(parsed.presetId);
    const isCustom = parsed.presetId === "custom";
    return {
      presetId: preset.id,
      category: parsed.category || preset.category || DEFAULT_EV_PROFILE.category,
      silhouette: isCustom
        ? parsed.silhouette || "suv"
        : preset.silhouette || DEFAULT_EV_PROFILE.silhouette,
      colorId:
        parsed.colorId === "custom" || EV_PAINT_COLORS.some((c) => c.id === parsed.colorId)
          ? parsed.colorId
          : DEFAULT_EV_PROFILE.colorId,
      customPaint: {
        mode: parsed.customPaint?.mode === "solid" ? "solid" : "gradient",
        colorA: normalizeHex(parsed.customPaint?.colorA, DEFAULT_CUSTOM_PAINT.colorA),
        colorB: normalizeHex(parsed.customPaint?.colorB, DEFAULT_CUSTOM_PAINT.colorB),
      },
      avatarStyle: parsed.avatarStyle === "arrow" ? "arrow" : "vehicle",
      batteryKwh: Math.max(2, Math.min(200, Number(parsed.batteryKwh) || preset.batteryKwh)),
      realRangeKm: Math.max(30, Math.min(1000, Number(parsed.realRangeKm) || preset.realRangeKm)),
      startSoc: Math.max(10, Math.min(100, Number(parsed.startSoc) || DEFAULT_EV_PROFILE.startSoc)),
      minBufferSoc: Math.max(5, Math.min(40, Number(parsed.minBufferSoc) || DEFAULT_EV_PROFILE.minBufferSoc)),
    };
  } catch {
    return { ...DEFAULT_EV_PROFILE };
  }
}

export function saveEvProfile(profile) {
  try {
    localStorage.setItem(EV_PROFILE_KEY, JSON.stringify(profile));
  } catch {
    // Ignore storage quota / private mode failures
  }
}

export function getPresetShortLabel(profile) {
  const found = EV_PRESETS.find((p) => p.id === profile?.presetId);
  return found ? found.shortLabel : "EV";
}

export function getProfilePlugLabel(profile) {
  const found = getPresetById(profile?.presetId);
  return found?.plug || "CCS2";
}

// Checks whether a station has at least one charger type matching the selected vehicle
export function doesStationMatchVehicle(station, profile) {
  const chargers = station?.chargers || [];
  if (!chargers.length || !profile) return false;
  const preset = getPresetById(profile.presetId);
  const allowed = (preset?.matchPlugs || []).map((t) => t.toLowerCase());
  if (!allowed.length) return true;
  return chargers.some((c) => {
    const type = String(c.type || "").toLowerCase();
    return allowed.some((a) => type.includes(a) || a.includes(type));
  });
}

export function loadRecentTrips() {
  try {
    const raw = localStorage.getItem(RECENT_TRIPS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.slice(0, 3) : [];
  } catch {
    return [];
  }
}

export function saveRecentTrip(src, dst) {
  const s = (src || "").trim();
  const d = (dst || "").trim();
  if (!s || !d) return loadRecentTrips();
  try {
    const existing = loadRecentTrips().filter(
      (t) => !(t.src.toLowerCase() === s.toLowerCase() && t.dst.toLowerCase() === d.toLowerCase())
    );
    const updated = [{ src: s, dst: d }, ...existing].slice(0, 3);
    localStorage.setItem(RECENT_TRIPS_KEY, JSON.stringify(updated));
    return updated;
  } catch {
    return [];
  }
}

export function estimateArrivalSoc({ distanceKm, startSoc, realRangeKm, minBufferSoc = 15, addedChargePct = 0 }) {
  const safeRange = Math.max(30, Number(realRangeKm) || 300);
  const usedPct = (Math.max(0, Number(distanceKm) || 0) / safeRange) * 100;
  const rawSoc = Math.min(100, Number(startSoc || 80) + addedChargePct) - usedPct;
  const soc = Math.round(rawSoc);
  let tier = "safe";
  if (soc < 10) tier = "critical";
  else if (soc < Math.max(20, minBufferSoc)) tier = "low";
  const deficitPct = Math.max(0, usedPct - Number(startSoc || 80) + minBufferSoc);
  const estimatedStopsNeeded =
    soc < minBufferSoc ? Math.max(1, Math.ceil(deficitPct / Math.max(25, 80 - minBufferSoc))) : 0;
  return {
    soc,
    displayValue: soc < 0 ? "Stop req." : `~${soc}%`,
    subLabel: soc < 0 ? `${estimatedStopsNeeded} stop${estimatedStopsNeeded > 1 ? "s" : ""}` : "arr.",
    usedPct: Math.round(usedPct),
    tier,
    needsStop: soc < minBufferSoc,
    estimatedStopsNeeded,
  };
}

export function buildCumulativeKm(coords) {
  if (!coords?.length) return [0];
  const cum = [0];
  for (let i = 1; i < coords.length; i++) {
    const dM = haversineMeters(
      { lng: coords[i - 1][0], lat: coords[i - 1][1] },
      { lng: coords[i][0], lat: coords[i][1] }
    );
    cum.push(cum[i - 1] + dM / 1000);
  }
  return cum;
}

export function findBufferPointOnRoute(coords, profile) {
  if (!coords || coords.length < 2 || !profile) return null;
  const usablePct = Math.max(0, profile.startSoc - (profile.minBufferSoc ?? 15));
  const reachableKm = (usablePct / 100) * Math.max(30, profile.realRangeKm);
  const cumKm = buildCumulativeKm(coords);
  const totalKm = cumKm[cumKm.length - 1];

  if (reachableKm >= totalKm) return null;
  if (reachableKm <= 0) {
    return { lngLat: coords[0], atKm: 0, bufferSoc: profile.minBufferSoc ?? 15 };
  }
  for (let i = 1; i < cumKm.length; i++) {
    if (cumKm[i] >= reachableKm) {
      return {
        lngLat: coords[i],
        atKm: Math.round(reachableKm),
        bufferSoc: profile.minBufferSoc ?? 15,
      };
    }
  }
  return null;
}

export function estimateChargeTimeMinutes({ batteryKwh, fromSoc, toSoc = 80, maxPowerKw = 30 }) {
  const cap = Math.max(2, Number(batteryKwh) || 40);
  const effectiveKw = Math.max(3.3, Math.min(Number(maxPowerKw) || 7.4, cap * 2.2));
  const start = Math.max(0, Math.min(99, Number(fromSoc) || 20));
  const target = Math.max(start, Math.min(100, Number(toSoc) || 80));
  if (target <= start) return 0;

  let minutes = 0;
  if (start < 80) {
    const bulkPct = Math.min(80, target) - start;
    const bulkKwh = (bulkPct / 100) * cap;
    minutes += (bulkKwh / (effectiveKw * 0.88)) * 60;
  }
  if (target > 80) {
    const taperStart = Math.max(80, start);
    const taperPct = target - taperStart;
    const taperKwh = (taperPct / 100) * cap;
    minutes += (taperKwh / (effectiveKw * 0.48)) * 60;
  }
  return Math.max(5, Math.round(minutes));
}

export function getStationStats(station) {
  const chargers = station?.chargers || [];
  const maxPowerKw = chargers.reduce((m, c) => Math.max(m, Number(c.power) || 0), 0);
  const totalPorts = chargers.reduce((s, c) => s + (Number(c.totalPorts) || 0), 0);
  const availablePorts = chargers.reduce((s, c) => s + (Number(c.availablePorts) || 0), 0);
  const isDcFast = maxPowerKw >= 30;
  return { maxPowerKw, totalPorts, availablePorts, isDcFast };
}

export function matchesStationFilter(station, filterKey) {
  if (!filterKey || filterKey === "all") return true;
  const { isDcFast, availablePorts } = getStationStats(station);
  if (filterKey === "fast") return isDcFast;
  if (filterKey === "available") return availablePorts > 0;
  if (filterKey === "verified") return Boolean(station?.isVerified);
  return true;
}

export function findNearbyBackupStation(targetStation, allStations = [], maxKm = 15) {
  const tCoords = targetStation?.location?.coordinates;
  if (!tCoords || !allStations?.length) return null;
  const targetId = targetStation._id;

  let best = null;
  for (const s of allStations) {
    if (!s?._id || s._id === targetId || !s.location?.coordinates) continue;
    const distKm =
      haversineMeters(
        { lng: tCoords[0], lat: tCoords[1] },
        { lng: s.location.coordinates[0], lat: s.location.coordinates[1] }
      ) / 1000;
    if (distKm > maxKm) continue;

    const { availablePorts, maxPowerKw } = getStationStats(s);
    const rank =
      (s.isVerified ? 25 : 0) +
      (availablePorts > 0 ? 30 : 0) +
      Math.min(maxPowerKw, 60) * 0.2 -
      distKm * 1.4;

    if (!best || rank > best.rank) {
      best = { station: s, distanceKm: distKm, rank };
    }
  }
  return best ? { station: best.station, distanceKm: Number(best.distanceKm.toFixed(1)) } : null;
}

export function enrichRouteStations(stations = [], coords = [], profile = DEFAULT_EV_PROFILE) {
  if (!stations?.length) return [];
  const cumKm = buildCumulativeKm(coords);
  const safeRange = Math.max(30, Number(profile?.realRangeKm) || 300);

  const enriched = stations.map((station) => {
    const sCoords = station?.location?.coordinates;
    const stats = getStationStats(station);
    let detourKm = 0;
    let atKm = 0;

    if (sCoords && coords.length > 1) {
      const { index, distanceToRouteM } = closestPointOnRoute(
        { lng: sCoords[0], lat: sCoords[1] },
        coords
      );
      detourKm = Number((distanceToRouteM / 1000).toFixed(1));
      atKm = Math.round(cumKm[Math.min(index, cumKm.length - 1)] || 0);
    }

    const detourMin = detourKm < 0.3 ? 0 : Math.max(1, Math.round((detourKm * 2 / 38) * 60));
    const arrivalSoc = Math.round((profile?.startSoc ?? 80) - (atKm / safeRange) * 100);
    const reachable = arrivalSoc >= 5;
    const targetChargeSoc = Math.max(80, Math.min(100, arrivalSoc + 15));
    const chargeMinTo80 =
      arrivalSoc < 80
        ? estimateChargeTimeMinutes({
            batteryKwh: profile?.batteryKwh ?? 45,
            fromSoc: Math.max(10, arrivalSoc),
            toSoc: targetChargeSoc,
            maxPowerKw: stats.maxPowerKw || 30,
          })
        : 0;

    const smartScore =
      (reachable ? 40 : -60) +
      (stats.availablePorts > 0 ? 22 : -15) +
      (station.isVerified ? 14 : 0) +
      Math.min(stats.maxPowerKw, 120) * 0.25 +
      (Number(station.averageRating) || 0) * 3 -
      detourMin * 1.6;

    return {
      ...station,
      ...stats,
      detourKm,
      detourMin,
      atKm,
      arrivalSoc,
      reachable,
      chargeMinTo80,
      smartScore,
      backupStation: findNearbyBackupStation(station, stations, 15),
    };
  });

  return enriched.sort((a, b) => b.smartScore - a.smartScore);
}

export function estimateMultiStopArrivalSoc({ totalDistanceKm, waypoints = [], profile }) {
  const safeRange = Math.max(30, Number(profile?.realRangeKm) || 300);
  if (!waypoints.length) {
    return estimateArrivalSoc({
      distanceKm: totalDistanceKm,
      startSoc: profile.startSoc,
      realRangeKm: safeRange,
      minBufferSoc: profile.minBufferSoc,
    });
  }

  const sortedStops = [...waypoints].sort((a, b) => (a.atKm || 0) - (b.atKm || 0));
  let curSoc = profile.startSoc;
  let prevKm = 0;
  let totalChargeMin = 0;

  for (const stop of sortedStops) {
    const legKm = Math.max(0, (stop.atKm || 0) - prevKm);
    curSoc = curSoc - (legKm / safeRange) * 100;
    const arriveHere = Math.round(curSoc);
    if (arriveHere < 80) {
      const stopMin = estimateChargeTimeMinutes({
        batteryKwh: profile.batteryKwh,
        fromSoc: Math.max(5, arriveHere),
        toSoc: 80,
        maxPowerKw: stop.maxPowerKw || 30,
      });
      totalChargeMin += stopMin;
      curSoc = 80;
    }
    prevKm = stop.atKm || prevKm;
  }

  const finalLegKm = Math.max(0, totalDistanceKm - prevKm);
  curSoc -= (finalLegKm / safeRange) * 100;
  const soc = Math.round(curSoc);
  let tier = "safe";
  if (soc < 10) tier = "critical";
  else if (soc < Math.max(20, profile.minBufferSoc ?? 15)) tier = "low";
  const minBuf = profile.minBufferSoc ?? 15;
  const estimatedStopsNeeded =
    soc < minBuf
      ? Math.max(1, Math.ceil((minBuf - soc) / Math.max(25, 80 - minBuf)))
      : 0;
  return {
    soc,
    displayValue: soc < 0 ? "Stop req." : `~${soc}%`,
    subLabel: soc < 0 ? `${estimatedStopsNeeded} more` : "arr.",
    tier,
    needsStop: soc < minBuf,
    totalChargeMin,
    estimatedStopsNeeded,
  };
}

// Smart next-stop picker: skips already-added stops and avoids clustering right next to the previous waypoint.
// Targets the sweet spot ~65–85% through the vehicle's usable leg range from the last stop.
export function pickBestNextStop(stations = [], waypoints = [], profile = DEFAULT_EV_PROFILE, totalDistanceKm = 0) {
  if (!stations?.length) return null;
  const waypointIds = new Set((waypoints || []).map((w) => w._id));
  const sortedStops = [...(waypoints || [])].sort((a, b) => (a.atKm || 0) - (b.atKm || 0));
  const lastKm = sortedStops.length ? sortedStops[sortedStops.length - 1].atKm || 0 : 0;
  const startSocForLeg = sortedStops.length ? 80 : profile?.startSoc ?? 80;
  const minBuf = profile?.minBufferSoc ?? 15;
  const safeRange = Math.max(30, Number(profile?.realRangeKm) || 300);
  const legReachableKm = Math.max(15, ((startSocForLeg - minBuf) / 100) * safeRange);
  const idealKm = lastKm + legReachableKm * 0.78;
  const minSpacingKm = totalDistanceKm >= 40 ? 15 : 5;

  const candidates = stations.filter((s) => {
    if (!s?._id || waypointIds.has(s._id)) return false;
    const km = s.atKm || 0;
    if (km <= lastKm + minSpacingKm) return false;
    return km <= lastKm + legReachableKm * 1.15;
  });

  if (!candidates.length) {
    // Fallback: pick farthest forward non-added station
    const forward = stations
      .filter((s) => s?._id && !waypointIds.has(s._id) && (s.atKm || 0) > lastKm)
      .sort((a, b) => (b.atKm || 0) - (a.atKm || 0));
    return forward[0] || null;
  }

  return candidates
    .map((s) => {
      const distFromIdeal = Math.abs((s.atKm || 0) - idealKm);
      const sweetSpotScore =
        Math.max(0, 60 - distFromIdeal * 1.1) +
        (s.availablePorts > 0 ? 20 : -12) +
        (s.isVerified ? 12 : 0) +
        Math.min(s.maxPowerKw || 0, 120) * 0.2 -
        (s.detourMin || 0) * 1.5;
      return { station: s, score: sweetSpotScore };
    })
    .sort((a, b) => b.score - a.score)[0].station;
}
