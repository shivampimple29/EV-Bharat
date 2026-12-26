import { formatStepDistance } from "./navHelpers";

// Crisp vector maneuver icons matching Google Maps turn clarity
function ManeuverIcon({ arrow, className = "w-7 h-7" }) {
  switch (arrow) {
    case "left":
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
          <path d="M16 20v-8a2 2 0 0 0-2-2H5" />
          <path d="m9 6-4 4 4 4" />
        </svg>
      );
    case "right":
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
          <path d="M8 20v-8a2 2 0 0 1 2-2h9" />
          <path d="m15 6 4 4-4 4" />
        </svg>
      );
    case "slight-left":
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
          <path d="M15 20v-7L7 5" />
          <path d="M12 5H7v5" />
        </svg>
      );
    case "slight-right":
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
          <path d="M9 20v-7l8-8" />
          <path d="M12 5h5v5" />
        </svg>
      );
    case "sharp-left":
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
          <path d="M17 20V8L6 18" />
          <path d="M6 12v6h6" />
        </svg>
      );
    case "sharp-right":
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
          <path d="M7 20V8l11 10" />
          <path d="M18 12v6h-6" />
        </svg>
      );
    case "uturn":
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
          <path d="M17 20V9a5 5 0 0 0-10 0v9" />
          <path d="m4 15 3 3 3-3" />
        </svg>
      );
    case "roundabout":
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
          <circle cx="12" cy="12" r="4" />
          <path d="M12 20v-4" />
          <path d="M12 8V4" />
          <path d="m9 6 3-3 3 3" />
        </svg>
      );
    case "arrive":
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
          <path d="M5 4v16" />
          <path d="M5 5h11l-2.2 4L16 13H5" />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
          <path d="M12 20V5" />
          <path d="m7 10 5-5 5 5" />
        </svg>
      );
  }
}

export { ManeuverIcon };

export default function TurnBanner({
  currentStep,
  nextStep,
  distanceToTurn,
  rerouting = false,
}) {
  if (!currentStep && !rerouting) return null;

  const showThen =
    !rerouting &&
    nextStep &&
    distanceToTurn != null &&
    distanceToTurn <= 400 &&
    currentStep?.arrow !== "arrive";

  return (
    <div className="fixed top-3 inset-x-3 lg:left-[434px] lg:right-4 lg:max-w-lg z-30 pointer-events-none">
      <div className="pointer-events-auto rounded-2xl ev-bg-gradient shadow-[0_12px_32px_rgba(15,118,110,0.32)] border border-white/20 overflow-hidden">
        <div className="flex items-center gap-3.5 px-4 py-3.5 text-white">
          <div className="w-11 h-11 rounded-xl bg-white/20 flex items-center justify-center shrink-0 text-white shadow-inner shadow-white/10">
            {rerouting ? (
              <span className="w-5 h-5 rounded-full border-2 border-white/35 border-t-white animate-spin" />
            ) : (
              <ManeuverIcon arrow={currentStep.arrow} className="w-7 h-7" />
            )}
          </div>

          <div className="min-w-0 flex-1">
            {rerouting ? (
              <>
                <p className="text-base font-bold leading-tight text-white">
                  Rerouting...
                </p>
                <p className="text-xs text-white/85 truncate mt-0.5">
                  Finding fastest route to your station
                </p>
              </>
            ) : (
              <>
                <p className="text-lg font-bold leading-none tabular-nums text-white">
                  {formatStepDistance(distanceToTurn ?? currentStep.distance)}
                </p>
                <p className="text-xs sm:text-[13px] font-medium text-white/95 leading-snug mt-1 line-clamp-2">
                  {currentStep.instruction}
                </p>
              </>
            )}
          </div>
        </div>

        {/* Compact "Then" preview strip when approaching the current maneuver */}
        {showThen && (
          <div className="px-4 py-1.5 bg-black/15 border-t border-white/20 flex items-center gap-2 text-[11px] font-medium text-white/95">
            <span className="text-white/75">Then</span>
            <ManeuverIcon arrow={nextStep.arrow} className="w-3.5 h-3.5 text-white shrink-0" />
            <span className="truncate">{nextStep.instruction}</span>
          </div>
        )}
      </div>
    </div>
  );
}
