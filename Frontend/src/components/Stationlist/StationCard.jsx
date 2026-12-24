import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faBolt,
  faLocationDot,
  faPlug,
  faPlugCircleBolt,
  faChargingStation,
} from "@fortawesome/free-solid-svg-icons";

// Shorten verbose DB connector names for clean single-line card display
// (full connector details remain visible on the Station Detail page).
function formatConnectorLabel(type = "") {
  const clean = type.trim();
  if (/^ccs\s*\(\s*type\s*2\s*\)$/i.test(clean)) return "CCS2";
  if (/^type\s*2\s*\(/i.test(clean)) return "Type 2";
  if (/^chademo/i.test(clean)) return "CHAdeMO";
  return clean.replace(/\s*\([^)]*\)/g, "").trim() || clean;
}

function StationCard({ station, onClick }) {
  const city = station?.address?.city || "Unknown city";
  const state = station?.address?.state || "";
  const stationName = station?.name || "EV Charging Station";
  const operator = station?.operator || null;
  const chargers = station?.chargers || [];

  // Unique raw charger types summary
  const chargerTypes = [
    ...new Set(chargers.map((c) => c.type).filter(Boolean)),
  ];
  const primaryConnector = chargerTypes.length ? formatConnectorLabel(chargerTypes[0]) : null;
  const extraConnectors = chargerTypes.length > 1 ? chargerTypes.length - 1 : 0;

  // Total ports
  const totalPorts = chargers.reduce((sum, c) => sum + (c.ports || 1), 0);

  // Highest power
  const maxPower = chargers.length
    ? Number(Math.max(...chargers.map((charger) => charger.power || 0)).toFixed(2))
    : null;

  return (
    <div onClick={onClick} className="relative group cursor-pointer">
      {/* Gradient hover glow — opacity-only GPU transition */}
      <div
        className="absolute -inset-0.5 rounded-2xl
                      bg-gradient-to-br from-teal-500 to-emerald-400
                      blur-md opacity-0 group-hover:opacity-20
                      transition-opacity duration-300 ease-out pointer-events-none"
      />

      {/* Card */}
      <div
        className="relative bg-white rounded-2xl border border-gray-200
                      px-5 py-4 shadow-sm
                      group-hover:shadow-xl group-hover:shadow-emerald-100/60
                      group-hover:border-emerald-200
                      group-hover:-translate-y-0.5
                      transition-[transform,box-shadow,border-color] duration-300 ease-out overflow-hidden"
      >
        {/* Sweep bar bottom — horizontal left-to-right brand gradient, GPU-composited scaleX */}
        <div className="absolute bottom-0 left-0 right-0 h-0.5 rounded-b-2xl overflow-hidden pointer-events-none">
          <div
            className="h-full w-full origin-left scale-x-0 group-hover:scale-x-100
                          bg-gradient-to-r from-teal-500 to-emerald-400
                          transition-transform duration-300 ease-out will-change-transform"
          />
        </div>

        <div className="flex items-center">
          {/* Main info */}
          <div className="flex-1 min-w-0">
            {/* Title — stays slate-900 on hover */}
            <h2 className="text-[15px] font-semibold text-slate-900 truncate">
              {stationName}
            </h2>

            {/* Operator — matches location row color & brand gradient icon */}
            {operator && (
              <p className="text-slate-500 text-xs flex items-center gap-2 mt-1.5">
                <FontAwesomeIcon
                  icon={faChargingStation}
                  className="text-[11px] ev-icon-gradient shrink-0"
                />
                <span className="truncate">{operator}</span>
              </p>
            )}

            {/* Location */}
            <p className="text-slate-500 text-xs flex items-center gap-2 mt-1">
              <FontAwesomeIcon
                icon={faLocationDot}
                className="text-[11px] ev-icon-gradient shrink-0"
              />
              <span className="truncate">
                {city}
                {state && `, ${state}`}
              </span>
            </p>

            {/* Spec Row — single left-aligned horizontal row (compact +N on mobile, full list on desktop) */}
            <div className="flex items-center justify-start flex-nowrap gap-5 mt-3.5 pt-3 border-t border-slate-100 text-xs font-semibold text-slate-700">
              {primaryConnector && (
                <span className="inline-flex items-center gap-1.5 min-w-0">
                  <FontAwesomeIcon
                    icon={faPlugCircleBolt}
                    className="text-[11px] ev-icon-gradient shrink-0"
                  />
                  {/* Mobile: concise label + +N overflow cue */}
                  <span className="sm:hidden inline-flex items-center gap-1.5 min-w-0">
                    <span className="truncate">{primaryConnector}</span>
                    {extraConnectors > 0 && (
                      <span className="text-[11px] font-semibold ev-text-gradient shrink-0">
                        +{extraConnectors}
                      </span>
                    )}
                  </span>
                  {/* Desktop/Tablet: full connector names using available horizontal space */}
                  <span className="hidden sm:inline truncate">
                    {chargerTypes.slice(0, 4).join(" / ")}
                    {chargerTypes.length > 4 && (
                      <span className="ml-1.5 text-[11px] font-semibold ev-text-gradient">
                        +{chargerTypes.length - 4}
                      </span>
                    )}
                  </span>
                </span>
              )}

              {maxPower > 0 && (
                <span className="inline-flex items-center gap-1.5 shrink-0 whitespace-nowrap">
                  <FontAwesomeIcon icon={faBolt} className="text-[10px] ev-icon-gradient" />
                  {maxPower} kW
                </span>
              )}

              <span className="inline-flex items-center gap-1.5 shrink-0 whitespace-nowrap">
                <FontAwesomeIcon icon={faPlug} className="text-[10px] ev-icon-gradient" />
                {totalPorts} port{totalPorts !== 1 ? "s" : ""}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default StationCard;
