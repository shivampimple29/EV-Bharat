import { useState } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import BookingSection from "./BookingSection";
import { ManeuverIcon } from "./TurnBanner";
import { formatStepDistance } from "./navHelpers";
import {
  getPresetShortLabel,
  getProfilePlugLabel,
  doesStationMatchVehicle,
  estimateArrivalSoc,
  estimateMultiStopArrivalSoc,
  matchesStationFilter,
  getStationStats,
} from "./evTripHelpers";
import { ShowroomVehicle } from "./VehicleArt";
import {
  faLocationDot, faStar, faBolt, faPlug, faBuilding,
  faWifi, faParking, faUtensils, faShield, faRestroom,
  faCircleCheck, faCircleXmark, faClock, faIndianRupeeSign, faChevronLeft,
  faChevronDown, faChevronUp,
  faRoute, faTicket, faSpinner, faRoad,
  faLocationCrosshairs, faXmark, faMagnifyingGlass, faPlugCircleBolt,
  faPaperPlane, faArrowRightArrowLeft, faBatteryThreeQuarters, faPlus, faCheck,
} from "@fortawesome/free-solid-svg-icons";

const facilityIconMap = {
  wifi: faWifi,
  parking: faParking,
  cafe: faUtensils,
  food: faUtensils,
  security: faShield,
  restroom: faRestroom,
  toilet: faRestroom,
};

const socBadgeClass = (tier) => {
  if (tier === "critical") return "text-rose-600";
  if (tier === "low") return "text-amber-600";
  return "ev-text-gradient";
};

function EvProfilePill({ evProfile, onOpenGarage }) {
  if (!evProfile || !onOpenGarage) return null;

  const shortName = getPresetShortLabel(evProfile);
  const plugLabel = getProfilePlugLabel(evProfile);
  const displaySilhouette = evProfile.avatarStyle === "arrow" ? "arrow" : evProfile.silhouette || "suv";

  return (
    <button
      type="button"
      onClick={onOpenGarage}
      className="w-full px-2.5 py-2 rounded-2xl border border-[#14b8a6]/25 bg-gradient-to-r from-teal-50/70 via-white to-slate-50/80
                 hover:border-[#14b8a6]/55 hover:shadow-sm flex items-center justify-between gap-2.5 transition-all cursor-pointer group"
    >
      <div className="flex items-center gap-2.5 min-w-0">
        <div className="w-14 h-9 rounded-xl bg-white border border-slate-100 shadow-xs flex items-center justify-center shrink-0 overflow-hidden">
          <ShowroomVehicle
            silhouette={displaySilhouette}
            colorId={evProfile.colorId || "teal"}
            customPaint={evProfile.customPaint || null}
            className="w-13 h-8"
          />
        </div>
        <div className="min-w-0 text-left">
          <p className="text-xs font-bold text-slate-900 truncate flex items-center gap-1.5 leading-tight">
            <span className="truncate">{shortName}</span>
            <span className="text-[11px] font-bold tabular-nums ev-text-gradient shrink-0">
              {evProfile.startSoc}%
            </span>
          </p>
          <p className="text-[10px] font-medium text-slate-500 truncate mt-0.5 tabular-nums">
            ~{evProfile.realRangeKm} km · {plugLabel}
          </p>
        </div>
      </div>

      <span className="shrink-0 px-2.5 py-1 rounded-full bg-white border border-slate-200/80 group-hover:border-[#14b8a6]/40 text-[10px] font-bold text-[#0f7a8a] transition-colors">
        Garage
      </span>
    </button>
  );
}

/**
 * Shared panel content rendered inside both the Desktop floating left panel
 * and the Mobile draggable bottom sheet. Follows EV Bharat's exact site-wide
 * palette (slate-900 / slate-500 + canonical teal-500 -> emerald-400 gradient)
 * and StationCard's clean monochrome hairline aesthetic.
 */
function MapPanelContent({
  station,
  reviews = [],
  reviewsLoading = false,
  activeTab,
  setActiveTab,
  activeMode = "station",
  onSetMode,
  onBack,
  directionsState,
  plannerState,
  evProfile,
  onOpenGarage,
  backupStation = null,
  onSelectStation,
  onBookStop,
  variant = "desktop",
}) {
  const [showSteps, setShowSteps] = useState(false);
  const [showAllStops, setShowAllStops] = useState(false);

  if (!station) return null;

  const chargers = station.chargers || [];
  const totalPorts = chargers.reduce((sum, c) => sum + (c.totalPorts || 1), 0);
  const chargerTypes = [...new Set(chargers.map((c) => c.type).filter(Boolean))];
  const isDesktop = variant === "desktop";
  const isOperational =
    station.isOperational === false
      ? false
      : station.status
        ? station.status === "approved"
        : true;

  // ── MODE: BOOK SLOT (rendered right over the map — zero Mapbox reload!) ──
  if (activeMode === "book") {
    return (
      <BookingSection
        station={station}
        embedded
        onClose={() => onSetMode("station")}
        onGetDirections={() =>
          directionsState?.onStart
            ? directionsState.onStart()
            : onSetMode("directions")
        }
      />
    );
  }

  // ── MODE: ROUTE PLANNER (Full Nav Parity + EV-Bharat Smart Wow Features) ──
  if (activeMode === "planner") {
    const {
      sourceInput = "",
      destInput = "",
      loading = false,
      rerouting = false,
      routeInfo = null,
      stations: tripStations = [],
      waypoints = [],
      activeFilter = "all",
      steps = [],
      navActive = false,
      isNavigating = false,
      isLiveTracking = false,
      followUser = false,
      arrived = false,
      recentTrips = [],
      onUseGPS,
      onSwap,
      onSearch,
      onClear,
      onBeginNav,
      onExitNav,
      onRecenter,
      onStepsToggle,
      onFilterChange,
      onToggleWaypoint,
      onApplyRecent,
    } = plannerState || {};

    const hideDuplicateMobileNavChrome = !isDesktop && isNavigating;
    const isPreview = Boolean(navActive && !isNavigating && !arrived && routeInfo);
    const totalDistanceKm = routeInfo ? Number(routeInfo.distance) || 0 : 0;

    const arrival = routeInfo
      ? estimateMultiStopArrivalSoc({ totalDistanceKm, waypoints, profile: evProfile })
      : null;

    const filteredStations = tripStations.filter((s) => matchesStationFilter(s, activeFilter));
    const visibleStations = showAllStops ? filteredStations : filteredStations.slice(0, 4);
    const waypointIds = new Set((waypoints || []).map((w) => w._id));
    const bestReachableStop = tripStations.find((s) => s.reachable && !waypointIds.has(s._id));

    return (
      <div className="space-y-3.5">
        {!hideDuplicateMobileNavChrome && (
          <div className="flex items-start justify-between gap-2 pb-2.5 border-b border-slate-100">
            <div className="min-w-0">
              {isDesktop && (
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] ev-text-gradient">
                  {arrived ? "Arrived" : isNavigating ? "Navigating Trip" : "Route Planner"}
                </p>
              )}
              <h2 className="text-base font-bold text-slate-900 leading-snug">
                {arrived
                  ? "Trip Complete"
                  : isNavigating
                    ? destInput || "Active EV Trip"
                    : "Find Stations Along Route"}
              </h2>
            </div>
            <button
              type="button"
              onClick={() => {
                onClear?.();
                onSetMode("station");
              }}
              aria-label="Close route planner"
              className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500
                         flex items-center justify-center shrink-0 transition-colors cursor-pointer"
            >
              <FontAwesomeIcon icon={faXmark} className="text-xs" />
            </button>
          </div>
        )}

        {/* Compact EV Vehicle Profile Pill (opens 3D Virtual Garage) */}
        {!arrived && (
          <EvProfilePill evProfile={evProfile} onOpenGarage={onOpenGarage} />
        )}

        {/* Route inputs + Swap + GPS (hidden while actively navigating for clean map view) */}
        {!isNavigating && !arrived && (
          <div className="space-y-2.5">
            <div className="relative space-y-2.5">
              <span
                aria-hidden="true"
                className="pointer-events-none absolute left-[18px] top-[28px] bottom-[28px] w-px border-l border-dashed border-slate-300 z-10"
              />

              <div className="relative">
                <span
                  aria-hidden="true"
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 w-2.5 h-2.5 rounded-full border-2 border-teal-500 bg-white z-20"
                />
                <input
                  type="text"
                  value={sourceInput}
                  onChange={(e) => plannerState.setSourceInput(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && onSearch?.()}
                  placeholder="Starting point (e.g. Mumbai)"
                  className="w-full pl-9 pr-20 py-2.5 text-sm bg-white border border-slate-200 rounded-xl
                             text-slate-800 placeholder:text-slate-400
                             outline-none focus:border-teal-400 focus:shadow-2xl focus:shadow-emerald-900/20 transition-all duration-300"
                />
                <button
                  type="button"
                  onClick={onUseGPS}
                  disabled={loading}
                  className="absolute right-1.5 top-1/2 -translate-y-1/2 px-2.5 py-1.5 rounded-lg
                             ev-bg-gradient text-white text-[11px] font-semibold
                             hover:opacity-90 disabled:opacity-50 flex items-center gap-1 cursor-pointer transition-opacity"
                >
                  <FontAwesomeIcon icon={faLocationCrosshairs} className="text-[10px]" />
                  GPS
                </button>
              </div>

              <div className="relative">
                <span
                  aria-hidden="true"
                  className="absolute left-[13px] top-1/2 -translate-y-1/2 flex items-center justify-center z-20"
                >
                  <FontAwesomeIcon icon={faLocationDot} className="ev-icon-gradient text-xs" />
                </span>
                <input
                  type="text"
                  value={destInput}
                  onChange={(e) => plannerState.setDestInput(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && onSearch?.()}
                  placeholder="Destination (e.g. Pune)"
                  className="w-full pl-9 pr-11 py-2.5 text-sm bg-white border border-slate-200 rounded-xl
                             text-slate-800 placeholder:text-slate-400
                             outline-none focus:border-teal-400 focus:shadow-2xl focus:shadow-emerald-900/20 transition-all duration-300"
                />
                <button
                  type="button"
                  onClick={onSwap}
                  title="Swap origin and destination"
                  aria-label="Swap origin and destination"
                  className="absolute right-1.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-lg bg-slate-50 hover:bg-slate-100 border border-slate-200/70
                             flex items-center justify-center text-slate-600 transition-colors cursor-pointer"
                >
                  <FontAwesomeIcon icon={faArrowRightArrowLeft} className="text-[10px] rotate-90" />
                </button>
              </div>
            </div>

            {/* Recent corridor quick-replay chips */}
            {!routeInfo && !sourceInput && !destInput && recentTrips.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {recentTrips.map((trip) => (
                  <button
                    key={`${trip.src}-${trip.dst}`}
                    type="button"
                    onClick={() => onApplyRecent?.(trip)}
                    className="px-2.5 py-1 rounded-full bg-slate-50 hover:bg-slate-100 border border-slate-200/80
                               text-[11px] font-medium text-slate-600 truncate max-w-full cursor-pointer transition-colors"
                  >
                    {trip.src} → {trip.dst}
                  </button>
                ))}
              </div>
            )}

            <button
              type="button"
              onClick={() => onSearch?.()}
              disabled={loading || !sourceInput.trim() || !destInput.trim()}
              className={`w-full py-2.5 rounded-xl text-sm font-semibold
                         flex items-center justify-center gap-2
                         active:scale-[0.98] disabled:opacity-55 disabled:cursor-not-allowed
                         transition-all cursor-pointer ${
                           isPreview
                             ? "bg-white border border-slate-200 text-slate-800 hover:bg-slate-50"
                             : "ev-bg-gradient text-white shadow-sm shadow-emerald-200/60"
                         }`}
            >
              {loading ? (
                <>
                  <FontAwesomeIcon icon={faSpinner} className="animate-spin" />
                  Searching route...
                </>
              ) : (
                <>
                  <FontAwesomeIcon icon={faMagnifyingGlass} className="text-xs" />
                  {isPreview ? "Update Route & Stops" : "Find Stations Along Route"}
                </>
              )}
            </button>
          </div>
        )}

        {(rerouting || (isNavigating && loading)) && (
          <div className="flex items-center justify-center gap-2 py-3 rounded-xl bg-slate-50 border border-slate-100 text-slate-600 text-sm">
            <FontAwesomeIcon icon={faSpinner} className="animate-spin text-teal-500" />
            Rerouting to fastest path...
          </div>
        )}

        {arrived && !loading && (
          <div className="space-y-3">
            <div className="rounded-2xl bg-slate-50 border border-slate-100 px-4 py-4 text-center space-y-1">
              <FontAwesomeIcon icon={faCircleCheck} className="ev-icon-gradient text-2xl" />
              <p className="text-sm font-bold text-slate-900">You have arrived</p>
              <p className="text-xs text-slate-500 truncate">{destInput || "Destination reached"}</p>
            </div>
            <button
              type="button"
              onClick={() => {
                onClear?.();
                onSetMode("station");
              }}
              className="w-full py-2.5 rounded-xl text-sm font-semibold ev-bg-gradient text-white active:scale-[0.98] transition-all cursor-pointer"
            >
              Done
            </button>
          </div>
        )}

        {/* 4-Metric EV Trip Summary Card */}
        {routeInfo && !loading && !arrived && (
          <div className="grid grid-cols-4 divide-x divide-slate-100 rounded-2xl bg-slate-50 border border-slate-100 py-3">
            <div className="flex flex-col items-center gap-0.5 px-1">
              <FontAwesomeIcon icon={faRoad} className="ev-icon-gradient text-xs mb-0.5" />
              <span className="text-base font-bold text-slate-900 leading-none tabular-nums">
                {routeInfo.distance}
              </span>
              <span className="text-[10px] text-slate-500">km</span>
            </div>
            <div className="flex flex-col items-center gap-0.5 px-1">
              <FontAwesomeIcon icon={faClock} className="ev-icon-gradient text-xs mb-0.5" />
              <span className="text-base font-bold text-slate-900 leading-none tabular-nums">
                {routeInfo.duration}
              </span>
              <span className="text-[10px] text-slate-500">min</span>
            </div>
            <div className="flex flex-col items-center gap-0.5 px-1">
              <FontAwesomeIcon icon={faBolt} className="ev-icon-gradient text-xs mb-0.5" />
              <span className="text-base font-bold text-slate-900 leading-none tabular-nums">
                {routeInfo.stationCount}
              </span>
              <span className="text-[10px] text-slate-500">stops</span>
            </div>
            <div className="flex flex-col items-center gap-0.5 px-1">
              <FontAwesomeIcon
                icon={faBatteryThreeQuarters}
                className={`text-xs mb-0.5 ${
                  arrival?.tier === "critical"
                    ? "text-rose-500"
                    : arrival?.tier === "low"
                      ? "text-amber-500"
                      : "ev-icon-gradient"
                }`}
              />
              <span className={`text-base font-bold leading-none tabular-nums ${socBadgeClass(arrival?.tier)}`}>
                ~{arrival?.soc}%
              </span>
              <span className="text-[10px] text-slate-500">arr.</span>
            </div>
          </div>
        )}

        {/* Active live GPS status (NO redundant Live pill) */}
        {isLiveTracking && !arrived && (
          <div className="bg-slate-50 border border-slate-100 rounded-xl px-3 py-2 flex items-center gap-2 text-xs text-slate-700">
            <FontAwesomeIcon icon={faLocationCrosshairs} className="ev-icon-gradient" />
            <span className="font-medium">Live GPS tracking active</span>
          </div>
        )}

        {/* Low-battery smart suggestion (unique EV-Bharat wow!) */}
        {!isNavigating && !arrived && arrival?.needsStop && bestReachableStop && (
          <div className="rounded-xl bg-amber-50 border border-amber-200/80 p-3 flex items-start justify-between gap-2.5">
            <div className="min-w-0">
              <p className="text-xs font-bold text-amber-800 leading-snug">
                Charging stop recommended
              </p>
              <p className="text-[11px] text-amber-700 leading-snug mt-0.5">
                You'd arrive below {evProfile?.minBufferSoc ?? 15}%. Best stop:{" "}
                <span className="font-semibold">{bestReachableStop.name}</span>{" "}
                (at km {bestReachableStop.atKm}).
              </p>
            </div>
            <button
              type="button"
              onClick={() => onToggleWaypoint?.(bestReachableStop)}
              className="shrink-0 px-2.5 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-600 text-white text-[11px] font-semibold cursor-pointer transition-colors"
            >
              + Add
            </button>
          </div>
        )}

        {/* Added charging waypoints strip */}
        {waypoints.length > 0 && !arrived && (
          <div className="space-y-1.5">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              Planned Charging Stops ({waypoints.length}/3)
            </p>
            <div className="space-y-1.5">
              {waypoints.map((wp, idx) => (
                <div
                  key={wp._id}
                  className="flex items-center gap-2 px-2.5 py-2 rounded-xl bg-teal-50/70 border border-[#14b8a6]/25"
                >
                  <span className="w-5 h-5 rounded-full ev-bg-gradient text-white text-[10px] font-bold flex items-center justify-center shrink-0">
                    {idx + 1}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-semibold text-slate-900 truncate">{wp.name}</p>
                    <p className="text-[10px] text-slate-500 tabular-nums">
                      {wp.chargeMinTo80 > 0 ? `~${wp.chargeMinTo80} min charge to 80%` : `at km ${wp.atKm}`}
                    </p>
                  </div>
                  {!isNavigating && (
                    <button
                      type="button"
                      onClick={() => onToggleWaypoint?.(wp)}
                      aria-label={`Remove ${wp.name}`}
                      className="w-6 h-6 rounded-full hover:bg-white text-slate-400 hover:text-slate-700 flex items-center justify-center cursor-pointer"
                    >
                      <FontAwesomeIcon icon={faXmark} className="text-[10px]" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Stage actions: Start Navigation (Preview) / Re-center & Exit (Desktop active nav) */}
        {isPreview && !loading && (
          <button
            type="button"
            onClick={onBeginNav}
            className="w-full py-2.5 rounded-xl text-sm font-semibold ev-bg-gradient text-white
                       flex items-center justify-center gap-2 shadow-sm active:scale-[0.98] transition-all cursor-pointer"
          >
            <FontAwesomeIcon icon={faPaperPlane} className="text-xs" />
            Start Navigation
          </button>
        )}

        {isNavigating && isDesktop && (
          <div className="flex items-center gap-2">
            {!followUser && (
              <button
                type="button"
                onClick={onRecenter}
                className="flex-1 py-2.5 rounded-xl text-sm font-semibold
                           bg-white border border-slate-200 hover:bg-slate-50 text-slate-800
                           flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
              >
                <FontAwesomeIcon icon={faLocationCrosshairs} className="ev-icon-gradient text-xs" />
                Re-center
              </button>
            )}
            <button
              type="button"
              onClick={onExitNav}
              className={`${followUser ? "flex-1" : "px-5"} py-2.5 rounded-xl text-sm font-semibold
                         ev-bg-gradient hover:brightness-110 text-white shadow-sm
                         flex items-center justify-center gap-1.5 active:scale-[0.98] transition-all cursor-pointer`}
            >
              <FontAwesomeIcon icon={faXmark} className="text-xs" />
              Exit
            </button>
          </div>
        )}

        {/* Smart Filter Chips + Ranked Pit-Stop Cards (instant local filtering) */}
        {!isNavigating && !arrived && tripStations.length > 0 && !loading && (
          <div className="space-y-2.5 pt-1">
            <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
              {[
                { key: "all", label: `All (${tripStations.length})` },
                { key: "fast", label: "DC Fast" },
                { key: "available", label: "Available" },
                { key: "verified", label: "Verified" },
              ].map((chip) => (
                <button
                  key={chip.key}
                  type="button"
                  onClick={() => onFilterChange?.(chip.key)}
                  className={`px-2.5 py-1 rounded-full text-[11px] font-semibold whitespace-nowrap border transition-colors cursor-pointer ${
                    activeFilter === chip.key
                      ? "ev-bg-gradient text-white border-transparent shadow-sm"
                      : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
                  }`}
                >
                  {chip.label}
                </button>
              ))}
            </div>

            {filteredStations.length === 0 ? (
              <p className="text-xs text-slate-500 text-center py-3 rounded-xl bg-slate-50 border border-slate-100">
                No stations match this filter along the route.
              </p>
            ) : (
              <div className="space-y-2">
                {visibleStations.map((st) => {
                  const isAdded = waypointIds.has(st._id);
                  const canAddMore = isAdded || waypoints.length < 3;
                  return (
                    <div
                      key={st._id}
                      className={`rounded-xl border p-3 transition-colors ${
                        isAdded
                          ? "bg-teal-50/50 border-[#14b8a6]/35"
                          : "bg-white border-slate-100 hover:border-slate-200"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <button
                            type="button"
                            onClick={() => onSelectStation?.(st)}
                            className="text-left text-xs font-bold text-slate-900 hover:text-[#0f7a8a] leading-snug truncate block max-w-full cursor-pointer"
                          >
                            {st.name}
                          </button>
                          <p className="text-[11px] text-slate-500 tabular-nums mt-0.5">
                            at km {st.atKm}
                            {st.detourMin > 0 ? ` · +${st.detourMin} min detour` : " · On route"}
                          </p>
                        </div>
                        {st.maxPowerKw > 0 && (
                          <span className="shrink-0 px-2 py-0.5 rounded-full ev-bg-gradient text-white text-[10px] font-bold tabular-nums">
                            {st.maxPowerKw} kW
                          </span>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px] text-slate-600 mt-2 tabular-nums">
                        <span className={st.availablePorts > 0 ? "text-teal-700 font-semibold" : "text-rose-500 font-medium"}>
                          {st.availablePorts}/{st.totalPorts} free
                        </span>
                        {st.averageRating > 0 && (
                          <span className="inline-flex items-center gap-1">
                            <FontAwesomeIcon icon={faStar} className="ev-icon-gradient text-[9px]" />
                            {Number(st.averageRating).toFixed(1)}
                          </span>
                        )}
                        {st.chargeMinTo80 > 0 && (
                          <span className="text-slate-500">~{st.chargeMinTo80}m to 80%</span>
                        )}
                        {st.isVerified && (
                          <FontAwesomeIcon icon={faCircleCheck} className="ev-icon-gradient text-[10px]" title="Verified" />
                        )}
                        {doesStationMatchVehicle(st, evProfile) && (
                          <span className="px-1.5 py-0.5 rounded-full bg-teal-50 border border-[#14b8a6]/30 text-[10px] font-semibold text-[#0f7a8a]">
                            Plug match
                          </span>
                        )}
                      </div>

                      {st.backupStation && (
                        <p className="text-[10px] text-slate-400 truncate mt-1.5">
                          Backup: {st.backupStation.station.name} ({st.backupStation.distanceKm} km)
                        </p>
                      )}

                      <div className="flex items-center gap-1.5 mt-2.5">
                        <button
                          type="button"
                          disabled={!canAddMore}
                          onClick={() => onToggleWaypoint?.(st)}
                          className={`flex-1 py-1.5 rounded-lg text-[11px] font-semibold flex items-center justify-center gap-1 transition-all cursor-pointer disabled:opacity-45 ${
                            isAdded
                              ? "ev-bg-gradient text-white"
                              : "bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200/80"
                          }`}
                        >
                          <FontAwesomeIcon icon={isAdded ? faCheck : faPlus} className="text-[9px]" />
                          {isAdded ? "Stop Added" : "Add Stop"}
                        </button>
                        <button
                          type="button"
                          onClick={() => onBookStop?.(st)}
                          className="flex-1 py-1.5 rounded-lg text-[11px] font-semibold bg-white hover:bg-slate-50 text-slate-700 border border-slate-200/80 flex items-center justify-center gap-1 transition-colors cursor-pointer"
                        >
                          <FontAwesomeIcon icon={faTicket} className="ev-icon-gradient text-[9px]" />
                          Book Slot
                        </button>
                      </div>
                    </div>
                  );
                })}

                {filteredStations.length > 4 && (
                  <button
                    type="button"
                    onClick={() => setShowAllStops((v) => !v)}
                    className="w-full py-1.5 text-[11px] font-semibold ev-text-gradient cursor-pointer"
                  >
                    {showAllStops
                      ? "Show fewer stops"
                      : `Show all ${filteredStations.length} stops`}
                  </button>
                )}
              </div>
            )}
          </div>
        )}

        {/* Full-sheet expandable turn-by-turn steps list (no nested scroll trap!) */}
        {!arrived && steps.length > 0 && !loading && (
          <div className="border border-slate-100 rounded-xl overflow-hidden bg-white">
            <button
              type="button"
              onClick={() => {
                const next = !showSteps;
                setShowSteps(next);
                if (!isDesktop) onStepsToggle?.(next);
              }}
              className="w-full px-3 py-2.5 flex items-center justify-between text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
            >
              <span>{showSteps ? "Hide steps" : `View steps (${steps.length})`}</span>
              <FontAwesomeIcon
                icon={showSteps ? faChevronUp : faChevronDown}
                className="text-[10px] text-slate-400"
              />
            </button>

            {showSteps && (
              <div className="divide-y divide-slate-100 border-t border-slate-100">
                {steps.map((step, idx) => (
                  <div key={`${step.instruction}-${idx}`} className="px-3 py-2.5 flex items-start gap-2.5">
                    <ManeuverIcon arrow={step.arrow} className="w-4 h-4 text-[#0f7a8a] shrink-0 mt-0.5" />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-medium text-slate-900 leading-snug">
                        {step.instruction}
                      </p>
                      {step.distance > 0 && (
                        <p className="text-[11px] text-slate-500 tabular-nums mt-0.5">
                          {formatStepDistance(step.distance)}
                        </p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    );
  }

  // ── MODE: DIRECTIONS / NAVIGATION ──────────────────────────────────────────
  if (activeMode === "directions") {
    const {
      loading,
      gpsLoading,
      rerouting,
      routeInfo,
      userLocation,
      navActive,
      isNavigating,
      isLiveTracking,
      followUser,
      arrived,
      steps = [],
      onStart,
      onBeginNav,
      onExitNav,
      onRecenter,
      onStepsToggle,
      onClear,
    } = directionsState || {};

    const isPreview = Boolean(navActive && !isNavigating && !arrived && routeInfo);
    const hideDuplicateMobileNavChrome = !isDesktop && isNavigating;

    return (
      <div className="space-y-3.5">
        {!hideDuplicateMobileNavChrome && (
          <div className="flex items-start justify-between gap-2 pb-2.5 border-b border-slate-100">
            <div className="min-w-0">
              {isDesktop && (
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] ev-text-gradient">
                  {arrived ? "Arrived" : isNavigating ? "Navigating" : "Directions"}
                </p>
              )}
              <h2 className="text-base font-bold text-slate-900 leading-snug truncate">
                {station.name}
              </h2>
              <p className="text-xs text-slate-500 truncate mt-0.5">
                {[station.address?.city, station.address?.state].filter(Boolean).join(", ")}
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                onClear?.();
                onSetMode("station");
              }}
              aria-label="Cancel navigation"
              className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500
                         flex items-center justify-center shrink-0 transition-colors cursor-pointer"
            >
              <FontAwesomeIcon icon={faXmark} className="text-xs" />
            </button>
          </div>
        )}

        {(rerouting || loading || gpsLoading) && (
          <div className="flex items-center justify-center gap-2 py-4 rounded-xl bg-slate-50 border border-slate-100 text-slate-600 text-sm">
            <FontAwesomeIcon icon={faSpinner} className="animate-spin text-teal-500" />
            {rerouting
              ? "Rerouting to fastest path..."
              : gpsLoading
                ? "Getting your GPS location..."
                : "Calculating route..."}
          </div>
        )}

        {arrived && !loading && (
          <div className="rounded-2xl bg-slate-50 border border-slate-100 px-4 py-4 text-center space-y-1">
            <FontAwesomeIcon icon={faCircleCheck} className="ev-icon-gradient text-2xl" />
            <p className="text-sm font-bold text-slate-900">You have arrived</p>
            <p className="text-xs text-slate-500 truncate">{station.name}</p>
          </div>
        )}

        {routeInfo && !loading && !arrived && (() => {
          const dirArrival = estimateArrivalSoc({
            distanceKm: Number(routeInfo.distance) || 0,
            startSoc: evProfile?.startSoc ?? 80,
            realRangeKm: evProfile?.realRangeKm ?? 325,
            minBufferSoc: evProfile?.minBufferSoc ?? 15,
          });
          return (
            <div className="space-y-2.5">
              <EvProfilePill evProfile={evProfile} onOpenGarage={onOpenGarage} />
              <div className="grid grid-cols-3 divide-x divide-slate-100 rounded-2xl bg-slate-50 border border-slate-100 py-3">
                <div className="flex flex-col items-center gap-0.5 px-2">
                  <FontAwesomeIcon icon={faRoad} className="ev-icon-gradient text-sm mb-0.5" />
                  <span className="text-xl font-bold text-slate-900 leading-none tabular-nums">
                    {routeInfo.distance}
                  </span>
                  <span className="text-[11px] text-slate-500">km</span>
                </div>
                <div className="flex flex-col items-center gap-0.5 px-2">
                  <FontAwesomeIcon icon={faClock} className="ev-icon-gradient text-sm mb-0.5" />
                  <span className="text-xl font-bold text-slate-900 leading-none tabular-nums">
                    {routeInfo.duration}
                  </span>
                  <span className="text-[11px] text-slate-500">min</span>
                </div>
                <div className="flex flex-col items-center gap-0.5 px-2">
                  <FontAwesomeIcon
                    icon={faBatteryThreeQuarters}
                    className={`text-sm mb-0.5 ${
                      dirArrival.tier === "critical"
                        ? "text-rose-500"
                        : dirArrival.tier === "low"
                          ? "text-amber-500"
                          : "ev-icon-gradient"
                    }`}
                  />
                  <span className={`text-xl font-bold leading-none tabular-nums ${socBadgeClass(dirArrival.tier)}`}>
                    ~{dirArrival.soc}%
                  </span>
                  <span className="text-[11px] text-slate-500">arr.</span>
                </div>
              </div>
              {getStationStats(station).availablePorts === 0 && backupStation && (
                <button
                  type="button"
                  onClick={() => onSelectStation?.(backupStation.station)}
                  className="w-full text-left px-3 py-2 rounded-xl bg-amber-50 border border-amber-200/80 text-[11px] text-amber-800 flex items-center justify-between gap-2 cursor-pointer hover:bg-amber-100/70 transition-colors"
                >
                  <span className="truncate">
                    No free ports here · Backup: <span className="font-semibold">{backupStation.station.name}</span>
                  </span>
                  <span className="shrink-0 font-bold tabular-nums">{backupStation.distanceKm} km</span>
                </button>
              )}
            </div>
          );
        })()}

        {userLocation && !gpsLoading && !arrived && (
          <div className="bg-slate-50 border border-slate-100 rounded-xl px-3 py-2 flex items-center gap-2 text-xs text-slate-700">
            <FontAwesomeIcon icon={faLocationCrosshairs} className="ev-icon-gradient" />
            <span className="font-medium">
              {isLiveTracking
                ? "Live GPS tracking active"
                : "Route calculated from your GPS location"}
            </span>
          </div>
        )}

        {/* Stage actions (on mobile active nav, header already owns Re-center & Exit) */}
        {arrived ? (
          <button
            type="button"
            onClick={() => {
              onClear?.();
              onSetMode("station");
            }}
            className="w-full py-2.5 rounded-xl text-sm font-semibold ev-bg-gradient text-white
                       flex items-center justify-center gap-2 active:scale-[0.98] transition-all cursor-pointer"
          >
            Done
          </button>
        ) : isNavigating ? (
          isDesktop ? (
            <div className="flex items-center gap-2">
              {!followUser && (
                <button
                  type="button"
                  onClick={onRecenter}
                  className="flex-1 py-2.5 rounded-xl text-sm font-semibold
                             bg-white border border-slate-200 hover:bg-slate-50 text-slate-800
                             flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  <FontAwesomeIcon icon={faLocationCrosshairs} className="ev-icon-gradient text-xs" />
                  Re-center
                </button>
              )}
              <button
                type="button"
                onClick={onExitNav}
                className={`${followUser ? "flex-1" : "px-5"} py-2.5 rounded-xl text-sm font-semibold
                           ev-bg-gradient hover:brightness-110 text-white shadow-sm
                           flex items-center justify-center gap-1.5 active:scale-[0.98] transition-all cursor-pointer`}
              >
                <FontAwesomeIcon icon={faXmark} className="text-xs" />
                Exit
              </button>
            </div>
          ) : null
        ) : (
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={gpsLoading || loading}
              onClick={isPreview ? onBeginNav : onStart}
              className="flex-1 py-2.5 rounded-xl text-sm font-semibold
                         ev-bg-gradient text-white
                         flex items-center justify-center gap-2 active:scale-[0.98]
                         disabled:opacity-60 transition-all cursor-pointer"
            >
              <FontAwesomeIcon icon={isPreview ? faPaperPlane : faRoute} className="text-xs" />
              {isPreview ? "Start Navigation" : "Start Route"}
            </button>

            {isDesktop && (
              <button
                type="button"
                onClick={() => onSetMode("book")}
                className="px-4 py-2.5 rounded-xl text-sm font-semibold
                           bg-white border border-slate-200 hover:bg-slate-50 text-slate-800
                           flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer"
              >
                <FontAwesomeIcon icon={faTicket} className="ev-icon-gradient text-xs" />
                Book
              </button>
            )}
          </div>
        )}

        {/* Turn-by-turn steps list — expands sheet fully so every step is clearly visible */}
        {!arrived && steps.length > 0 && !loading && (
          <div className="border border-slate-100 rounded-xl overflow-hidden bg-white">
            <button
              type="button"
              onClick={() => {
                const next = !showSteps;
                setShowSteps(next);
                if (!isDesktop) onStepsToggle?.(next);
              }}
              className="w-full px-3 py-2.5 flex items-center justify-between text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
            >
              <span>{showSteps ? "Hide steps" : `View steps (${steps.length})`}</span>
              <FontAwesomeIcon
                icon={showSteps ? faChevronUp : faChevronDown}
                className="text-[10px] text-slate-400"
              />
            </button>

            {showSteps && (
              <div className="divide-y divide-slate-100 border-t border-slate-100">
                {steps.map((step, idx) => (
                  <div key={`${step.instruction}-${idx}`} className="px-3 py-2.5 flex items-start gap-2.5">
                    <ManeuverIcon arrow={step.arrow} className="w-4 h-4 text-[#0f7a8a] shrink-0 mt-0.5" />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-medium text-slate-900 leading-snug">
                        {step.instruction}
                      </p>
                      {step.distance > 0 && (
                        <p className="text-[11px] text-slate-500 tabular-nums mt-0.5">
                          {formatStepDistance(step.distance)}
                        </p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    );
  }

  // ── MODE: STATION OVERVIEW (DEFAULT) ───────────────────────────────────────
  return (
    <div className="space-y-4">
      {/* Desktop back row */}
      {isDesktop && onBack && (
        <button
          type="button"
          onClick={onBack}
          className="group inline-flex items-center gap-1.5 text-slate-500 hover:text-slate-900 text-xs font-semibold transition-colors cursor-pointer"
        >
          <FontAwesomeIcon
            icon={faChevronLeft}
            className="text-[10px] transition-transform group-hover:-translate-x-0.5"
          />
          Back to Stations
        </button>
      )}

      {/* Desktop title block */}
      {isDesktop && (
        <div className="space-y-1.5">
          <div className="flex items-center gap-2 min-w-0">
            <h1 className="text-xl font-bold text-slate-900 leading-snug truncate">{station.name}</h1>
            <FontAwesomeIcon
              icon={isOperational ? faCircleCheck : faCircleXmark}
              title={isOperational ? "Operational" : "Not operational"}
              aria-label={isOperational ? "Operational" : "Not operational"}
              className={`text-base shrink-0 ${isOperational ? "ev-icon-gradient" : "text-red-500"}`}
            />
          </div>
          {station.operator && (
            <p className="flex items-center gap-1.5 text-xs font-medium text-slate-600">
              <FontAwesomeIcon icon={faBuilding} className="ev-icon-gradient text-[11px]" />
              {station.operator}
            </p>
          )}
          <p className="flex items-start gap-1.5 text-xs text-slate-500 leading-relaxed">
            <FontAwesomeIcon icon={faLocationDot} className="ev-icon-gradient mt-0.5 shrink-0" />
            <span>
              {[station.address?.city, station.address?.state, station.address?.country]
                .filter(Boolean)
                .join(", ") || "Location not available"}
            </span>
          </p>
        </div>
      )}

      {/* Desktop primary action row (mobile already has Directions / Plan Route / Book Slot chips at top) */}
      {isDesktop && (
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => {
              onSetMode("directions");
              directionsState.onStart();
            }}
            className="flex items-center justify-center gap-2 py-2.5 rounded-xl
                       text-sm font-semibold ev-bg-gradient
                       text-white shadow-sm shadow-emerald-200/70
                       active:scale-[0.98] transition-all cursor-pointer"
          >
            <FontAwesomeIcon icon={faRoute} className="text-xs" />
            Directions
          </button>

          <button
            type="button"
            onClick={() => onSetMode("book")}
            className="flex items-center justify-center gap-2 py-2.5 rounded-xl
                       text-sm font-semibold border border-slate-200 bg-white
                       text-slate-800 hover:bg-slate-50 active:scale-[0.98] transition-all cursor-pointer"
          >
            <FontAwesomeIcon icon={faTicket} className="text-xs ev-icon-gradient" />
            Book Slot
          </button>
        </div>
      )}

      {/* Compact Stats Row — desktop only (mobile shows this inside the compact "Less" header) */}
      {isDesktop && (
        <div className="grid grid-cols-3 divide-x divide-slate-100 rounded-xl border border-slate-100 bg-slate-50/70 py-2.5">
          {[
            { icon: faPlug, value: chargerTypes.length || chargers.length, label: "Types", iconClass: "ev-icon-gradient" },
            { icon: faBolt, value: totalPorts, label: "Ports", iconClass: "ev-icon-gradient" },
            {
              icon: faStar,
              value: station.averageRating ? station.averageRating.toFixed(1) : "N/A",
              label: "Rating",
              iconClass: "ev-icon-gradient",
            },
          ].map((stat) => (
            <div key={stat.label} className="flex flex-col items-center justify-center px-2">
              <FontAwesomeIcon icon={stat.icon} className={`${stat.iconClass} text-xs mb-1`} />
              <span className="text-sm font-bold text-slate-900 leading-none">{stat.value}</span>
              <span className="text-[10px] font-medium text-slate-500 mt-1">{stat.label}</span>
            </div>
          ))}
        </div>
      )}

      {/* Rate & Hours */}
      {(station.pricePerUnit || station.openingHours) && (
        <div className="rounded-xl border border-slate-100 bg-slate-50/60 divide-y divide-slate-100">
          {station.pricePerUnit && (
            <div className="flex items-center justify-between px-3.5 py-2.5 text-xs">
              <span className="flex items-center gap-2 text-slate-500">
                <FontAwesomeIcon icon={faIndianRupeeSign} className="ev-icon-gradient text-[11px]" />
                Charging Rate
              </span>
              <span className="ev-text-gradient font-bold whitespace-nowrap">₹{station.pricePerUnit}/kWh</span>
            </div>
          )}
          {station.openingHours && (
            <div className="flex items-center justify-between px-3.5 py-2.5 text-xs">
              <span className="flex items-center gap-2 text-slate-500">
                <FontAwesomeIcon icon={faClock} className="ev-icon-gradient text-[11px]" />
                Hours
              </span>
              <span className="font-semibold text-slate-700">{station.openingHours}</span>
            </div>
          )}
        </div>
      )}

      {/* Facilities */}
      {station.facilities?.length > 0 && (
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-400 mb-2">
            Facilities
          </p>
          <div className="flex flex-wrap gap-1.5">
            {station.facilities.map((facility, i) => {
              const icon = facilityIconMap[facility.toLowerCase()] || faCircleCheck;
              return (
                <span
                  key={i}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-50 border border-slate-100 text-slate-600 text-xs font-medium"
                >
                  <FontAwesomeIcon icon={icon} className="ev-icon-gradient text-[10px]" />
                  <span className="capitalize">{facility}</span>
                </span>
              );
            })}
          </div>
        </div>
      )}

      {/* Charging Ports & Reviews Tabs (EV Bharat brand gradient indicator) */}
      <div>
        <div className="flex border-b border-slate-100 mb-3">
          {[
            { key: "ports", label: "Ports", count: chargers.length },
            { key: "reviews", label: "Reviews", count: reviews.length },
          ].map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveTab(tab.key)}
              className={`flex-1 flex items-center justify-center gap-1.5 py-2.5 text-xs font-semibold relative transition-colors cursor-pointer
                ${activeTab === tab.key ? "text-slate-900" : "text-slate-400 hover:text-slate-600"}`}
            >
              {tab.label}
              <span
                className={`px-1.5 py-0.5 rounded-md text-[10px] font-bold
                  ${activeTab === tab.key ? "ev-text-gradient bg-slate-50" : "bg-slate-100 text-slate-400"}`}
              >
                {tab.count}
              </span>
              <span
                className={`absolute bottom-0 inset-x-4 h-0.5 rounded-full ev-bg-gradient transition-opacity
                  ${activeTab === tab.key ? "opacity-100" : "opacity-0"}`}
              />
            </button>
          ))}
        </div>

        {/* Ports — clean StationCard-style single-color hairline rows (no multicolor pills!) */}
        {activeTab === "ports" && (
          <div className="divide-y divide-slate-100 rounded-xl border border-slate-100 bg-white overflow-hidden">
            {chargers.length > 0 ? (
              chargers.map((charger, index) => (
                <div key={index} className="px-3.5 py-3 flex items-center justify-between gap-3">
                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                      <span>Port {index + 1}</span>
                      {charger.type && (
                        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600">
                          <FontAwesomeIcon icon={faPlugCircleBolt} className="ev-icon-gradient text-[11px]" />
                          {charger.type}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-4 text-xs text-slate-600">
                      {charger.power && (
                        <span className="inline-flex items-center gap-1 font-medium">
                          <FontAwesomeIcon icon={faBolt} className="ev-icon-gradient text-[10px]" />
                          {charger.power} kW
                        </span>
                      )}
                      {charger.totalPorts && (
                        <span className="inline-flex items-center gap-1 font-medium">
                          <FontAwesomeIcon icon={faPlug} className="ev-icon-gradient text-[10px]" />
                          {charger.totalPorts} port{charger.totalPorts !== 1 ? "s" : ""}
                        </span>
                      )}
                    </div>
                  </div>
                  <span className="text-xs font-semibold ev-text-gradient shrink-0">
                    Available
                  </span>
                </div>
              ))
            ) : (
              <p className="text-center text-xs text-slate-400 py-6">No charger data available</p>
            )}
          </div>
        )}

        {/* Reviews — EV Bharat logo gradient avatars (never Deep Emerald #064E3B) */}
        {activeTab === "reviews" && (
          <div className="space-y-2.5">
            {reviewsLoading ? (
              <p className="text-center text-xs text-slate-400 py-6">Loading reviews...</p>
            ) : reviews.length > 0 ? (
              reviews.map((review, index) => (
                <div
                  key={index}
                  className="p-3 rounded-xl border border-slate-100 bg-slate-50/70 space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <div className="w-7 h-7 rounded-full ev-bg-gradient text-white text-xs font-semibold flex items-center justify-center shrink-0 shadow-sm">
                        {review.userName?.[0]?.toUpperCase() || "U"}
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-slate-900 truncate">
                          {review.userName || "Anonymous"}
                        </p>
                        {review.createdAt && (
                          <p className="text-[10px] text-slate-400">
                            {new Date(review.createdAt).toLocaleDateString("en-IN", {
                              day: "numeric",
                              month: "short",
                              year: "numeric",
                            })}
                          </p>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-0.5 shrink-0">
                      {[1, 2, 3, 4, 5].map((s) => (
                        <FontAwesomeIcon
                          key={s}
                          icon={faStar}
                          className={`text-[10px] ${
                            s <= Math.round(review.rating) ? "ev-icon-gradient" : "text-slate-200"
                          }`}
                        />
                      ))}
                    </div>
                  </div>
                  {review.comment && (
                    <p className="text-xs text-slate-600 leading-relaxed pt-1 border-t border-slate-100">
                      {review.comment}
                    </p>
                  )}
                </div>
              ))
            ) : (
              <p className="text-center text-xs text-slate-400 py-6">
                No reviews yet — be the first to review this station.
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export default MapPanelContent;
