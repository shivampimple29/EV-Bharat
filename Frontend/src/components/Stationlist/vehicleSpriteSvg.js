import { getPaintColor } from "./evTripHelpers.js";

/**
 * Pure HTML/SVG generator for Mapbox's live top-down vehicle tracking marker.
 * Nose points strictly North (0deg) so Mapbox `rotationAlignment: "map"` + `setRotation(heading)`
 * always aligns the vehicle directly down the road.
 */
export function getTopDownVehicleSvg(
  silhouette = "suv",
  colorId = "teal",
  { isNavigating = false, customPaint = null } = {}
) {
  const c = getPaintColor(colorId, customPaint);
  const bodyGradId = "ev-vbody";
  const bodyFill = `url(#${bodyGradId})`;
  const bodyDefs = `<defs>
    <linearGradient id="${bodyGradId}" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${c.light}" />
      <stop offset="50%" stop-color="${c.mid}" />
      <stop offset="100%" stop-color="${c.dark}" />
    </linearGradient>
    ${
      isNavigating
        ? `<linearGradient id="hl-ev" x1="0%" y1="100%" x2="0%" y2="0%">
             <stop offset="0%" stop-color="#99f6e4" stop-opacity="0.72" />
             <stop offset="100%" stop-color="#99f6e4" stop-opacity="0" />
           </linearGradient>`
        : ""
    }
  </defs>`;

  const headlights = isNavigating
    ? `<path d="M15 20 L2 -14 L38 -14 L25 20 Z" fill="url(#hl-ev)" opacity="0.58" />`
    : "";

  if (silhouette === "arrow") {
    return `<svg viewBox="0 0 40 48" width="38" height="46" xmlns="http://www.w3.org/2000/svg" style="overflow:visible;filter:drop-shadow(0 3px 6px rgba(15,23,42,0.35));">
      ${bodyDefs}
      ${headlights}
      <path d="M20 4 L35 40 L20 32 L5 40 Z" fill="${bodyFill}" stroke="#ffffff" stroke-width="3" stroke-linejoin="round"/>
      <path d="M20 9 L20 30 L9 36 Z" fill="#ffffff" fill-opacity="0.22"/>
    </svg>`;
  }

  // Top-down electric scooter
  if (silhouette.startsWith("scooter")) {
    return `<svg viewBox="0 0 40 52" width="34" height="44" xmlns="http://www.w3.org/2000/svg" style="overflow:visible;filter:drop-shadow(0 4px 8px rgba(15,23,42,0.34));">
      ${bodyDefs}
      ${headlights}
      <rect x="16.5" y="4" width="7" height="12" rx="3.5" fill="#0f172a"/>
      <rect x="16" y="36" width="8" height="13" rx="4" fill="#0f172a"/>
      <rect x="6" y="13" width="28" height="4.5" rx="2.2" fill="#1e293b" stroke="#ffffff" stroke-width="1"/>
      <path d="M12 14 C12 9, 28 9, 28 14 L27 38 C27 44, 13 44, 13 38 Z" fill="${bodyFill}" stroke="#ffffff" stroke-width="1.6"/>
      <rect x="14.5" y="18" width="11" height="9" rx="2" fill="#1e293b"/>
      <rect x="14" y="25" width="12" height="15" rx="5.5" fill="#0f172a"/>
      <rect x="15.5" y="10.5" width="9" height="3" rx="1.5" fill="#ecfeff"/>
      <rect x="16" y="41" width="8" height="2.2" rx="1.1" fill="#fb7185"/>
    </svg>`;
  }

  // Top-down electric bike
  if (silhouette.startsWith("bike")) {
    return `<svg viewBox="0 0 40 54" width="34" height="46" xmlns="http://www.w3.org/2000/svg" style="overflow:visible;filter:drop-shadow(0 4px 8px rgba(15,23,42,0.36));">
      ${bodyDefs}
      ${headlights}
      <rect x="16" y="3" width="8" height="14" rx="4" fill="#0f172a"/>
      <rect x="15" y="37" width="10" height="14" rx="4.5" fill="#0f172a"/>
      <path d="M7 16 L20 13 L33 16" fill="none" stroke="#1e293b" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M20 7 C27 11, 29 20, 26 28 L24 44 L16 44 L14 28 C11 20, 13 11, 20 7 Z" fill="${bodyFill}" stroke="#ffffff" stroke-width="1.5"/>
      <path d="M16 12 Q20 9 24 12 L23 17 L17 17 Z" fill="#0f172a"/>
      <rect x="16" y="27" width="8" height="13" rx="3.5" fill="#0f172a"/>
      <path d="M16 9.5 L20 8 L24 9.5" fill="none" stroke="#ecfeff" stroke-width="2" stroke-linecap="round"/>
      <rect x="17" y="42.5" width="6" height="2" rx="1" fill="#fb7185"/>
    </svg>`;
  }

  // Top-down EV car (SUV / Coupe / Crossover / Hatchback / Sedan)
  const isSedan = silhouette === "sedan";
  const isCompact = silhouette === "hatchback" || silhouette === "compact-suv";
  const bodyH = isSedan ? 46 : isCompact ? 40 : 44;
  const bodyY = 5;

  return `<svg viewBox="0 0 40 56" width="38" height="52" xmlns="http://www.w3.org/2000/svg" style="overflow:visible;filter:drop-shadow(0 5px 10px rgba(15,23,42,0.36));">
    ${bodyDefs}
    ${headlights}
    <rect x="3" y="18" width="5" height="3.2" rx="1.6" fill="${c.dark}" stroke="#ffffff" stroke-width="0.9"/>
    <rect x="32" y="18" width="5" height="3.2" rx="1.6" fill="${c.dark}" stroke="#ffffff" stroke-width="0.9"/>
    <rect x="6.5" y="${bodyY}" width="27" height="${bodyH}" rx="${isSedan ? 9.5 : 8}" fill="${bodyFill}" stroke="#ffffff" stroke-width="1.8"/>
    <path d="M12 ${bodyY + 3} L28 ${bodyY + 3}" stroke="#ffffff" stroke-opacity="0.45" stroke-width="1.6" stroke-linecap="round"/>
    <path d="M10.5 16 Q20 12.5 29.5 16 L28 23 Q20 21 12 23 Z" fill="#0f172a"/>
    <rect x="11.5" y="23.5" width="17" height="${isCompact ? 13 : 16}" rx="3.2" fill="${c.roof}"/>
    <path d="M13.5 25.5 L20 25.5 L16 36 L13.5 36 Z" fill="#ffffff" fill-opacity="0.14"/>
    <path d="M12 ${bodyY + bodyH - 8} Q20 ${bodyY + bodyH - 6.5} 28 ${bodyY + bodyH - 8} L27 ${bodyY + bodyH - 4} Q20 ${bodyY + bodyH - 3} 13 ${bodyY + bodyH - 4} Z" fill="#0f172a"/>
    <rect x="9.5" y="${bodyY + 1.2}" width="6.5" height="2.4" rx="1.2" fill="#ecfeff"/>
    <rect x="24" y="${bodyY + 1.2}" width="6.5" height="2.4" rx="1.2" fill="#ecfeff"/>
    <rect x="10.5" y="${bodyY + bodyH - 2.6}" width="19" height="2.2" rx="1.1" fill="#fb7185"/>
  </svg>`;
}
