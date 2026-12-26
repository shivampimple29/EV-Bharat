// Pure geometry & maneuver helpers for Google Maps–style turn-by-turn navigation.
// Runs 100% locally in JS — zero extra Mapbox API calls per GPS tick.

const EARTH_R_METERS = 6371000;
const toRad = (deg) => (deg * Math.PI) / 180;
const toDeg = (rad) => (rad * 180) / Math.PI;

export function haversineMeters(a, b) {
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const s =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_R_METERS * Math.asin(Math.sqrt(Math.min(1, s)));
}

// Compass bearing (0..360°) from point A toward point B so the road points straight ahead.
export function calculateBearing(from, to) {
  const lat1 = toRad(from.lat);
  const lat2 = toRad(to.lat);
  const dLng = toRad(to.lng - from.lng);
  const y = Math.sin(dLng) * Math.cos(lat2);
  const x =
    Math.cos(lat1) * Math.sin(lat2) -
    Math.sin(lat1) * Math.cos(lat2) * Math.cos(dLng);
  return (toDeg(Math.atan2(y, x)) + 360) % 360;
}

// Finds closest vertex on the active route polyline and computes TRUE remaining road distance.
export function closestPointOnRoute(loc, coords) {
  if (!coords?.length) {
    return { index: 0, distanceToRouteM: 0, remainingMeters: 0 };
  }

  let bestIdx = 0;
  let bestDist = Infinity;

  // Inspect vertices efficiently (sample stride for ultra-long highway routes)
  const stride = coords.length > 600 ? Math.floor(coords.length / 400) : 1;
  for (let i = 0; i < coords.length; i += stride) {
    const d = haversineMeters(loc, { lng: coords[i][0], lat: coords[i][1] });
    if (d < bestDist) {
      bestDist = d;
      bestIdx = i;
    }
  }

  // Refine around bestIdx if strided
  if (stride > 1) {
    const start = Math.max(0, bestIdx - stride);
    const end = Math.min(coords.length - 1, bestIdx + stride);
    for (let i = start; i <= end; i++) {
      const d = haversineMeters(loc, { lng: coords[i][0], lat: coords[i][1] });
      if (d < bestDist) {
        bestDist = d;
        bestIdx = i;
      }
    }
  }

  // Sum actual remaining polyline distance from closest vertex to destination
  let remainingMeters = bestDist;
  for (let i = bestIdx; i < coords.length - 1; i++) {
    remainingMeters += haversineMeters(
      { lng: coords[i][0], lat: coords[i][1] },
      { lng: coords[i + 1][0], lat: coords[i + 1][1] },
    );
  }

  return { index: bestIdx, distanceToRouteM: bestDist, remainingMeters };
}

export function formatStepDistance(meters) {
  if (meters == null || Number.isNaN(meters)) return "";
  if (meters < 25) return "Now";
  if (meters < 1000) {
    const rounded = meters < 100 ? Math.round(meters / 10) * 10 : Math.round(meters / 50) * 50;
    return `${rounded} m`;
  }
  const km = meters / 1000;
  return `${km >= 10 ? Math.round(km) : km.toFixed(1)} km`;
}

// Human-readable trip duration: "15 min", "4h 7m", "2h", "1d 3h"
export function formatDuration(totalMinutes) {
  const mins = Math.max(0, Math.round(Number(totalMinutes) || 0));
  if (mins < 60) {
    return { value: String(mins), unit: "min", full: `${mins} min` };
  }
  const hours = Math.floor(mins / 60);
  const remMins = mins % 60;
  if (hours < 24) {
    const label = remMins > 0 ? `${hours}h ${remMins}m` : `${hours}h`;
    return { value: label, unit: "drive", full: label };
  }
  const days = Math.floor(hours / 24);
  const remHours = hours % 24;
  const label = remHours > 0 ? `${days}d ${remHours}h` : `${days}d`;
  return { value: label, unit: "drive", full: label };
}

// Normalizes a Mapbox Directions step into a crisp maneuver icon key + instruction
export function parseMapboxStep(step) {
  const m = step?.maneuver || {};
  const type = m.type || "continue";
  const mod = (m.modifier || "").toLowerCase();

  let arrow = "straight";
  if (type === "arrive") {
    arrow = "arrive";
  } else if (type === "roundabout" || type === "rotary") {
    arrow = "roundabout";
  } else if (mod.includes("uturn")) {
    arrow = "uturn";
  } else if (mod.includes("sharp left")) {
    arrow = "sharp-left";
  } else if (mod.includes("sharp right")) {
    arrow = "sharp-right";
  } else if (mod.includes("slight left")) {
    arrow = "slight-left";
  } else if (mod.includes("slight right")) {
    arrow = "slight-right";
  } else if (mod.includes("left")) {
    arrow = "left";
  } else if (mod.includes("right")) {
    arrow = "right";
  }

  return {
    arrow,
    type,
    modifier: mod,
    instruction: m.instruction || "Continue straight",
    location: m.location ? { lng: m.location[0], lat: m.location[1] } : null,
    distance: typeof step?.distance === "number" ? step.distance : 0,
    name: step?.name || "",
  };
}
