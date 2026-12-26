import { getPaintColor } from "./evTripHelpers.js";

let spriteSeq = 0;

/**
 * Pure HTML/SVG generator for Mapbox's live top-down vehicle tracking marker.
 * Uses unique gradient IDs per render and GPU-safe internal shadow ellipses
 * (zero CSS drop-shadow filters that can drop out under 3D Mapbox pitch + backdrop blur).
 * Nose points strictly North (0deg) so Mapbox `rotationAlignment: "map"` + `setRotation(heading)`
 * always aligns the vehicle directly down the road.
 */
export function getTopDownVehicleSvg(
  silhouette = "suv",
  colorId = "teal",
  { isNavigating = false, customPaint = null } = {}
) {
  spriteSeq = (spriteSeq + 1) % 100000;
  const c = getPaintColor(colorId, customPaint);
  const bodyGradId = `ev-vbody-${spriteSeq}`;
  const hlGradId = `hl-ev-${spriteSeq}`;
  const bodyFill = `url(#${bodyGradId})`;
  const bodyDefs = `<defs>
    <linearGradient id="${bodyGradId}" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${c.light}" />
      <stop offset="50%" stop-color="${c.mid}" />
      <stop offset="100%" stop-color="${c.dark}" />
    </linearGradient>
    ${
      isNavigating
        ? `<linearGradient id="${hlGradId}" x1="0%" y1="100%" x2="0%" y2="0%">
             <stop offset="0%" stop-color="#99f6e4" stop-opacity="0.72" />
             <stop offset="100%" stop-color="#99f6e4" stop-opacity="0" />
           </linearGradient>`
        : ""
    }
  </defs>`;

  const headlights = isNavigating
    ? `<path d="M14 28 L1 -4 L39 -4 L26 28 Z" fill="url(#${hlGradId})" opacity="0.62" />`
    : "";

  if (silhouette === "arrow") {
    return `<svg viewBox="0 0 40 72" width="40" height="72" xmlns="http://www.w3.org/2000/svg" style="display:block;pointer-events:none;">
      ${bodyDefs}
      ${headlights}
      <ellipse cx="20" cy="48" rx="14" ry="18" fill="rgba(15,23,42,0.20)" />
      <path d="M20 22 L35 58 L20 50 L5 58 Z" fill="${bodyFill}" stroke="#ffffff" stroke-width="3" stroke-linejoin="round"/>
      <path d="M20 27 L20 48 L9 54 Z" fill="#ffffff" fill-opacity="0.22"/>
    </svg>`;
  }

  // Top-down electric scooter
  if (silhouette.startsWith("scooter")) {
    return `<svg viewBox="0 0 40 74" width="36" height="68" xmlns="http://www.w3.org/2000/svg" style="display:block;pointer-events:none;">
      ${bodyDefs}
      ${headlights}
      <ellipse cx="20" cy="46" rx="12" ry="21" fill="rgba(15,23,42,0.22)" />
      <rect x="16.5" y="20" width="7" height="12" rx="3.5" fill="#0f172a"/>
      <rect x="16" y="52" width="8" height="13" rx="4" fill="#0f172a"/>
      <rect x="6" y="29" width="28" height="4.5" rx="2.2" fill="#1e293b" stroke="#ffffff" stroke-width="1"/>
      <path d="M12 30 C12 25, 28 25, 28 30 L27 54 C27 60, 13 60, 13 54 Z" fill="${bodyFill}" stroke="#ffffff" stroke-width="1.6"/>
      <rect x="14.5" y="34" width="11" height="9" rx="2" fill="#1e293b"/>
      <rect x="14" y="41" width="12" height="15" rx="5.5" fill="#0f172a"/>
      <rect x="15.5" y="26.5" width="9" height="3" rx="1.5" fill="#ecfeff"/>
      <rect x="16" y="57" width="8" height="2.2" rx="1.1" fill="#fb7185"/>
    </svg>`;
  }

  // Top-down electric bike
  if (silhouette.startsWith("bike")) {
    return `<svg viewBox="0 0 40 76" width="36" height="70" xmlns="http://www.w3.org/2000/svg" style="display:block;pointer-events:none;">
      ${bodyDefs}
      ${headlights}
      <ellipse cx="20" cy="47" rx="12" ry="22" fill="rgba(15,23,42,0.24)" />
      <rect x="16" y="19" width="8" height="14" rx="4" fill="#0f172a"/>
      <rect x="15" y="53" width="10" height="14" rx="4.5" fill="#0f172a"/>
      <path d="M7 32 L20 29 L33 32" fill="none" stroke="#1e293b" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M20 23 C27 27, 29 36, 26 44 L24 60 L16 60 L14 44 C11 36, 13 27, 20 23 Z" fill="${bodyFill}" stroke="#ffffff" stroke-width="1.5"/>
      <path d="M16 28 Q20 25 24 28 L23 33 L17 33 Z" fill="#0f172a"/>
      <rect x="16" y="43" width="8" height="13" rx="3.5" fill="#0f172a"/>
      <path d="M16 25.5 L20 24 L24 25.5" fill="none" stroke="#ecfeff" stroke-width="2" stroke-linecap="round"/>
      <rect x="17" y="58.5" width="6" height="2" rx="1" fill="#fb7185"/>
    </svg>`;
  }

  // Top-down EV car (SUV / Coupe / Crossover / Hatchback / Sedan)
  const isSedan = silhouette === "sedan";
  const isCompact = silhouette === "hatchback" || silhouette === "compact-suv";
  const bodyH = isSedan ? 46 : isCompact ? 40 : 44;
  const bodyY = 20;

  return `<svg viewBox="0 0 40 76" width="40" height="76" xmlns="http://www.w3.org/2000/svg" style="display:block;pointer-events:none;">
    ${bodyDefs}
    ${headlights}
    <ellipse cx="20" cy="${bodyY + bodyH / 2 + 2}" rx="17" ry="${bodyH / 2 + 3}" fill="rgba(15,23,42,0.22)" />
    <rect x="3" y="${bodyY + 13}" width="5" height="3.2" rx="1.6" fill="${c.dark}" stroke="#ffffff" stroke-width="0.9"/>
    <rect x="32" y="${bodyY + 13}" width="5" height="3.2" rx="1.6" fill="${c.dark}" stroke="#ffffff" stroke-width="0.9"/>
    <rect x="6.5" y="${bodyY}" width="27" height="${bodyH}" rx="${isSedan ? 9.5 : 8}" fill="${bodyFill}" stroke="#ffffff" stroke-width="1.8"/>
    <path d="M12 ${bodyY + 3} L28 ${bodyY + 3}" stroke="#ffffff" stroke-opacity="0.45" stroke-width="1.6" stroke-linecap="round"/>
    <path d="M10.5 ${bodyY + 11} Q20 ${bodyY + 7.5} 29.5 ${bodyY + 11} L28 ${bodyY + 18} Q20 ${bodyY + 16} 12 ${bodyY + 18} Z" fill="#0f172a"/>
    <rect x="11.5" y="${bodyY + 18.5}" width="17" height="${isCompact ? 13 : 16}" rx="3.2" fill="${c.roof}"/>
    <path d="M13.5 ${bodyY + 20.5} L20 ${bodyY + 20.5} L16 ${bodyY + 31} L13.5 ${bodyY + 31} Z" fill="#ffffff" fill-opacity="0.14"/>
    <path d="M12 ${bodyY + bodyH - 8} Q20 ${bodyY + bodyH - 6.5} 28 ${bodyY + bodyH - 8} L27 ${bodyY + bodyH - 4} Q20 ${bodyY + bodyH - 3} 13 ${bodyY + bodyH - 4} Z" fill="#0f172a"/>
    <rect x="9.5" y="${bodyY + 1.2}" width="6.5" height="2.4" rx="1.2" fill="#ecfeff"/>
    <rect x="24" y="${bodyY + 1.2}" width="6.5" height="2.4" rx="1.2" fill="#ecfeff"/>
    <rect x="10.5" y="${bodyY + bodyH - 2.6}" width="19" height="2.2" rx="1.1" fill="#fb7185"/>
  </svg>`;
}
