import { useId } from "react";
import { getPaintColor } from "./evTripHelpers";

/**
 * 3D-shaded studio vehicle illustrations (Cars, Electric Scooters, Electric Bikes, Arrow)
 * rendered purely with layered metallic SVG gradients & glass reflections.
 * Zero extra WebGL contexts, instant paint recoloring, razor-sharp on Retina screens.
 */
export function ShowroomVehicle({
  silhouette = "suv",
  colorId = "teal",
  customPaint = null,
  className = "w-full h-full",
}) {
  const uid = useId().replace(/:/g, "");
  const c = getPaintColor(colorId, customPaint);
  const bodyGrad = `url(#b-${uid})`;
  const bodyVert = `url(#bv-${uid})`;
  const glassGrad = `url(#g-${uid})`;
  const shadowGrad = `url(#sh-${uid})`;
  const rimGrad = `url(#r-${uid})`;
  const drlGlow = `url(#d-${uid})`;

  const defs = (
    <defs>
      <linearGradient id={`b-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor={c.light} />
        <stop offset="48%" stopColor={c.mid} />
        <stop offset="100%" stopColor={c.dark} />
      </linearGradient>
      <linearGradient id={`bv-${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor={c.light} />
        <stop offset="55%" stopColor={c.mid} />
        <stop offset="100%" stopColor={c.dark} />
      </linearGradient>
      <linearGradient id={`g-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#334155" />
        <stop offset="38%" stopColor="#0f172a" />
        <stop offset="72%" stopColor="#1e3a5f" />
        <stop offset="100%" stopColor="#0b1220" />
      </linearGradient>
      <radialGradient id={`sh-${uid}`} cx="50%" cy="50%" r="50%">
        <stop offset="0%" stopColor="rgba(15,23,42,0.34)" />
        <stop offset="62%" stopColor="rgba(15,23,42,0.14)" />
        <stop offset="100%" stopColor="rgba(15,23,42,0)" />
      </radialGradient>
      <linearGradient id={`r-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#f8fafc" />
        <stop offset="55%" stopColor="#94a3b8" />
        <stop offset="100%" stopColor="#334155" />
      </linearGradient>
      <radialGradient id={`d-${uid}`} cx="50%" cy="50%" r="50%">
        <stop offset="0%" stopColor="#ffffff" stopOpacity="1" />
        <stop offset="55%" stopColor="#99f6e4" stopOpacity="0.85" />
        <stop offset="100%" stopColor="#14b8a6" stopOpacity="0" />
      </radialGradient>
    </defs>
  );

  // Classic directional arrow option
  if (silhouette === "arrow") {
    return (
      <svg viewBox="0 0 240 140" className={className} aria-hidden="true">
        {defs}
        <ellipse cx="120" cy="116" rx="56" ry="12" fill={shadowGrad} />
        <path
          d="M120 20 L166 108 L120 88 L74 108 Z"
          fill={bodyGrad}
          stroke="#ffffff"
          strokeWidth="5"
          strokeLinejoin="round"
        />
        <path d="M120 26 L120 86 L80 102 Z" fill="#ffffff" fillOpacity="0.18" />
      </svg>
    );
  }

  // ── SCOOTERS (Sport / Cruiser / Classic) ──
  if (silhouette.startsWith("scooter")) {
    const isSport = silhouette === "scooter-sport";
    const isClassic = silhouette === "scooter-classic";
    return (
      <svg viewBox="0 0 240 140" className={className} aria-hidden="true">
        {defs}
        <ellipse cx="122" cy="118" rx="74" ry="13" fill={shadowGrad} />

        {/* Rear & Front Tires */}
        <g>
          <circle cx="72" cy="96" r={isClassic ? "20" : "19"} fill="#0f172a" />
          <circle cx="72" cy="96" r="11" fill={rimGrad} />
          <circle cx="72" cy="96" r="5" fill="#1e293b" />
          <circle cx="172" cy="96" r={isClassic ? "20" : "19"} fill="#0f172a" />
          <circle cx="172" cy="96" r="11" fill={rimGrad} />
          <circle cx="172" cy="96" r="5" fill="#1e293b" />
        </g>

        {/* Front fork */}
        <path d="M157 52 L172 95" stroke="#475569" strokeWidth="6.5" strokeLinecap="round" />

        {/* Underbody floorboard & battery deck */}
        <path
          d="M84 93 L142 93 L150 86 L92 86 Z"
          fill="#1e293b"
          stroke="#334155"
          strokeWidth="1.5"
        />

        {/* Rear contoured body */}
        <path
          d={
            isSport
              ? "M44 76 C50 60, 74 52, 108 58 L112 86 L56 90 C46 88, 42 82, 44 76 Z"
              : isClassic
                ? "M46 72 C52 54, 78 52, 114 58 L116 88 L56 91 C46 88, 44 80, 46 72 Z"
                : "M42 74 C48 56, 76 52, 116 58 L118 89 L52 90 C42 86, 40 80, 42 74 Z"
          }
          fill={bodyGrad}
          stroke="rgba(255,255,255,0.45)"
          strokeWidth="1.4"
        />
        {/* Sculpted highlight ridge */}
        <path
          d="M54 68 C74 58, 96 60, 110 64"
          fill="none"
          stroke="#ffffff"
          strokeOpacity="0.45"
          strokeWidth="2.6"
          strokeLinecap="round"
        />

        {/* Ergonomic Seat */}
        <path
          d={
            isSport
              ? "M66 56 Q94 50 116 55 L112 63 Q88 60 66 62 Z"
              : "M64 56 Q94 49 120 55 L116 64 Q88 61 64 62 Z"
          }
          fill="#0f172a"
        />
        <path d="M72 55 Q94 51 111 55" fill="none" stroke="#475569" strokeWidth="1.5" strokeLinecap="round" />

        {/* Front Apron / Fairing */}
        <path
          d={
            isSport
              ? "M138 92 L149 48 C153 38, 162 34, 169 40 L176 74 C166 78, 152 84, 138 92 Z"
              : "M136 92 L147 46 C152 34, 165 32, 173 42 L180 78 C168 82, 152 88, 136 92 Z"
          }
          fill={bodyVert}
          stroke="rgba(255,255,255,0.5)"
          strokeWidth="1.4"
        />

        {/* Front Fender */}
        <path
          d="M158 84 Q172 72 188 84"
          fill="none"
          stroke={bodyGrad}
          strokeWidth="5.5"
          strokeLinecap="round"
        />

        {/* Handlebar & Digital Dash */}
        <path d="M138 34 L156 36 L160 28" fill="none" stroke="#1e293b" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
        <rect x="148" y="29" width="15" height="9" rx="3" fill={glassGrad} stroke="#e2e8f0" strokeWidth="1" />
        <circle cx="159" cy="24" r="3.5" fill="none" stroke="#334155" strokeWidth="2" />

        {/* LED DRL Headlight & Tail Strip */}
        <ellipse cx="177" cy="49" rx="6" ry="3.5" fill={drlGlow} />
        <rect x="171" y="47" width="8" height="3.2" rx="1.6" fill="#ecfeff" />
        <rect x="44" y="70" width="7" height="3" rx="1.5" fill="#fb7185" />
      </svg>
    );
  }

  // ── ELECTRIC BIKES (Aero Sportbike / Street Commuter) ──
  if (silhouette.startsWith("bike")) {
    const isSport = silhouette === "bike-sport";
    return (
      <svg viewBox="0 0 240 140" className={className} aria-hidden="true">
        {defs}
        <ellipse cx="122" cy="119" rx="79" ry="13" fill={shadowGrad} />

        {/* Rear & Front Chunky Performance Wheels */}
        <circle cx="64" cy="95" r="22" fill="#0f172a" />
        <circle cx="64" cy="95" r="13.5" fill={rimGrad} />
        <circle cx="64" cy="95" r="6" fill="#0f172a" />
        <circle cx="178" cy="95" r="22" fill="#0f172a" />
        <circle cx="178" cy="95" r="13.5" fill={rimGrad} />
        <circle cx="178" cy="95" r="6" fill="#0f172a" />

        {/* Swingarm & Inverted USD Forks */}
        <path d="M64 95 L108 82" stroke="#334155" strokeWidth="7" strokeLinecap="round" />
        <path d="M156 44 L178 95" stroke="#94a3b8" strokeWidth="5.5" strokeLinecap="round" />
        <path d="M156 44 L167 69" stroke={c.dark} strokeWidth="6.5" strokeLinecap="round" />

        {/* Sculpted Battery Core Block */}
        <path
          d="M92 64 L144 58 L152 84 L102 90 Z"
          fill="#0f172a"
          stroke="#334155"
          strokeWidth="1.5"
        />
        <path d="M104 72 L140 68" stroke={c.light} strokeWidth="2.5" strokeLinecap="round" opacity="0.85" />
        <path d="M108 79 L136 76" stroke={c.mid} strokeWidth="2" strokeLinecap="round" opacity="0.7" />

        {/* Aggressive Fairing / Tank */}
        <path
          d={
            isSport
              ? "M110 56 C126 38, 152 38, 174 52 L162 76 L130 78 L108 66 Z"
              : "M108 58 C124 44, 148 44, 166 56 L156 72 L120 72 Z"
          }
          fill={bodyGrad}
          stroke="rgba(255,255,255,0.48)"
          strokeWidth="1.4"
        />

        {/* Tail Section & Rider Seat */}
        <path
          d={
            isSport
              ? "M52 54 L94 60 L108 68 L62 66 Z"
              : "M56 58 L98 60 L110 68 L64 68 Z"
          }
          fill={bodyGrad}
          stroke="rgba(255,255,255,0.35)"
          strokeWidth="1.2"
        />
        <path d="M84 58 Q106 54 118 59 L114 66 L84 64 Z" fill="#0f172a" />

        {/* Clip-on Handlebar & Aero Windscreen */}
        {isSport && (
          <path d="M150 42 Q166 28 176 42 L164 48 Z" fill={glassGrad} opacity="0.88" />
        )}
        <path d="M144 38 L158 38" stroke="#1e293b" strokeWidth="4.5" strokeLinecap="round" />

        {/* Signature DRL & Taillight */}
        <ellipse cx="176" cy="54" rx="7" ry="4" fill={drlGlow} />
        <path d="M168 51 L179 53 L172 57 Z" fill="#ecfeff" />
        <rect x="52" y="57" width="8" height="3" rx="1.5" fill="#fb7185" />
      </svg>
    );
  }

  // ── CARS (SUV / Compact SUV / Crossover / Coupe SUV / Hatchback / Sedan) ──
  const roofProfiles = {
    suv: "M56 64 L78 38 C86 33, 140 33, 152 40 L176 64 Z",
    "compact-suv": "M62 64 L82 40 C90 35, 138 35, 148 42 L172 64 Z",
    crossover: "M52 64 L78 40 C92 34, 138 35, 156 44 L182 64 Z",
    "coupe-suv": "M48 64 L84 38 C100 33, 134 35, 158 46 L186 64 Z",
    hatchback: "M60 65 L80 42 C90 37, 132 37, 146 44 L174 65 Z",
    sedan: "M46 66 L78 43 C96 36, 134 36, 154 46 L188 66 Z",
  };
  const bodyProfiles = {
    suv: "M34 86 L36 68 C38 61, 48 59, 60 60 L176 60 C194 61, 206 66, 208 77 L207 88 C206 94, 198 96, 186 96 L48 96 C38 96, 34 92, 34 86 Z",
    "compact-suv": "M42 86 L44 68 C46 61, 56 59, 66 60 L172 60 C188 61, 200 67, 202 78 L201 88 C199 94, 192 96, 182 96 L54 96 C45 96, 42 92, 42 86 Z",
    crossover: "M30 87 L33 68 C36 61, 46 59, 58 60 L180 60 C198 61, 209 67, 211 78 L210 89 C208 94, 200 96, 188 96 L44 96 C34 96, 30 92, 30 87 Z",
    "coupe-suv": "M30 87 L34 69 C38 61, 48 59, 60 60 L182 60 C200 61, 211 67, 213 78 L211 89 C209 94, 201 96, 190 96 L44 96 C34 96, 30 92, 30 87 Z",
    hatchback: "M42 88 L44 69 C46 62, 54 60, 64 60 L174 60 C190 61, 200 67, 202 79 L201 89 C199 94, 192 96, 182 96 L54 96 C45 96, 42 92, 42 88 Z",
    sedan: "M28 89 L32 71 C36 64, 46 62, 58 62 L182 62 C200 63, 212 69, 214 80 L212 89 C210 94, 202 96, 192 96 L42 96 C32 96, 28 93, 28 89 Z",
  };

  const rPath = roofProfiles[silhouette] || roofProfiles.suv;
  const bPath = bodyProfiles[silhouette] || bodyProfiles.suv;
  const frontWheelX = silhouette === "sedan" ? 174 : silhouette === "hatchback" ? 166 : 172;
  const rearWheelX = silhouette === "sedan" ? 66 : silhouette === "hatchback" ? 72 : 68;

  return (
    <svg viewBox="0 0 240 140" className={className} aria-hidden="true">
      {defs}
      {/* Ground studio contact shadow */}
      <ellipse cx="122" cy="108" rx="92" ry="15" fill={shadowGrad} />

      {/* Lower greenhouse / cabin */}
      <path d={rPath} fill={c.roof} stroke="rgba(255,255,255,0.28)" strokeWidth="1.2" />
      <path d={rPath} fill={glassGrad} transform="translate(0,3) scale(0.94 0.90)" style={{ transformOrigin: "120px 60px" }} />
      {/* Glass specular slash */}
      <path d="M98 42 L116 42 L106 60 L90 60 Z" fill="#ffffff" fillOpacity="0.18" />
      <path d="M124 42 L134 42 L126 60 L118 60 Z" fill="#ffffff" fillOpacity="0.11" />
      {/* B-pillar */}
      <rect x="118" y="39" width="3.5" height="23" fill="#0b1220" opacity="0.85" />

      {/* Sculpted Main Body Shell */}
      <path d={bPath} fill={bodyGrad} stroke="rgba(255,255,255,0.5)" strokeWidth="1.4" />

      {/* Crisp aerodynamic side shoulder crease */}
      <path
        d="M46 72 Q120 68 194 74"
        fill="none"
        stroke="#ffffff"
        strokeOpacity="0.5"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      {/* Lower aero skirt shading */}
      <path
        d="M44 91 L196 91"
        fill="none"
        stroke="#0f172a"
        strokeOpacity="0.28"
        strokeWidth="3.5"
        strokeLinecap="round"
      />

      {/* Flush EV door handles */}
      <rect x="92" y="75" width="11" height="2.4" rx="1.2" fill="#ffffff" fillOpacity="0.65" />
      <rect x="130" y="75" width="11" height="2.4" rx="1.2" fill="#ffffff" fillOpacity="0.65" />

      {/* Wing mirror */}
      <path d="M148 58 L158 55 L159 61 L148 61 Z" fill={c.dark} stroke="rgba(255,255,255,0.35)" strokeWidth="1" />

      {/* Connected EV LED DRL Headlight */}
      <ellipse cx="204" cy="70" rx="8" ry="4" fill={drlGlow} />
      <path d="M188 67 L207 69 L204 72 L188 70 Z" fill="#f0fdfa" />
      {/* Connected rear LED tailbar */}
      <rect x="34" y="68" width="11" height="3.2" rx="1.6" fill="#fb7185" />

      {/* Front & Rear Aero EV Alloy Wheels */}
      {[rearWheelX, frontWheelX].map((wx) => (
        <g key={wx}>
          <circle cx={wx} cy="96" r="19" fill="#0f172a" />
          <circle cx={wx} cy="96" r="12.5" fill={rimGrad} />
          <circle cx={wx} cy="96" r="8.5" fill="#1e293b" />
          <path
            d={`M${wx} 87 L${wx} 105 M${wx - 9} 96 L${wx + 9} 96 M${wx - 6.3} 89.7 L${wx + 6.3} 102.3 M${wx + 6.3} 89.7 L${wx - 6.3} 102.3`}
            stroke="#e2e8f0"
            strokeWidth="1.9"
            strokeLinecap="round"
          />
          <circle cx={wx} cy="96" r="3" fill={c.mid} />
        </g>
      ))}
    </svg>
  );
}
