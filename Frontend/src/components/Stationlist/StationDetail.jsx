import { useEffect, useState, useRef, useCallback, useMemo } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faBolt,
  faChevronLeft,
  faChevronRight,
  faRoute,
  faTicket,
  faMagnifyingGlass,
  faMapLocationDot,
  faStar,
  faCircleCheck,
  faCircleXmark,
  faBuilding,
  faLocationDot,
  faLocationCrosshairs,
  faPlug,
  faXmark,
} from "@fortawesome/free-solid-svg-icons";
import MapView from "./MapView";
import MapPanelContent from "./MapPanelContent";
import MobileBottomSheet from "./MobileBottomSheet";
import TurnBanner from "./TurnBanner";
import EVGarageModal from "./EVGarageModal";
import EVLoader from "../EVLoader";
import { evToast } from "../EVToast";
import { formatDuration } from "./navHelpers";
import {
  loadEvProfile,
  saveEvProfile,
  loadRecentTrips,
  saveRecentTrip,
  findNearbyBackupStation,
} from "./evTripHelpers";

function StationDetail() {
  const navigate = useNavigate();
  const { id } = useParams();
  const mapRef = useRef(null);

  const [station, setStation] = useState(null);
  const [loading, setLoading] = useState(true);
  const [reviews, setReviews] = useState([]);
  const [reviewsLoading, setReviewsLoading] = useState(true);

  // Strict per-user monthly Mapbox quota gate (100/month, uniform across ALL roles)
  const [quotaState, setQuotaState] = useState({ status: "checking", quota: null });
  const quotaRequestedRef = useRef(false);

  // Consume exactly 1 map credit per /stations/:id mount (pin switches keep MapView mounted -> 0 extra credits!)
  useEffect(() => {
    if (quotaRequestedRef.current) return;
    quotaRequestedRef.current = true;

    const token = localStorage.getItem("token");
    if (!token) {
      setQuotaState({ status: "blocked", quota: null });
      evToast.error("Please log in to view the live station map.");
      return;
    }

    const formatReset = (iso) =>
      iso
        ? new Date(iso).toLocaleDateString("en-IN", {
            day: "numeric",
            month: "short",
            year: "numeric",
          })
        : "the 1st of next month";

    const consumeCredit = async () => {
      try {
        const res = await fetch(
          "https://ev-bharat-backend-j5s4.onrender.com/api/users/map-quota/consume",
          {
            method: "POST",
            headers: { Authorization: `Bearer ${token}` },
          },
        );

        // During the brief deploy window before Render restarts with the new route, don't break existing maps
        if (res.status === 404) {
          setQuotaState({ status: "allowed", quota: null });
          return;
        }

        const data = await res.json().catch(() => ({}));

        if (res.status === 429) {
          setQuotaState({ status: "blocked", quota: data.quota || { used: 100, limit: 100, remaining: 0 } });
          evToast.error(
            `Monthly map limit reached (100/100). Please try again on ${formatReset(data.quota?.resetAt)}.`,
          );
          return;
        }

        if (!res.ok) {
          setQuotaState({ status: "blocked", quota: null });
          evToast.error(data.message || "Unable to verify map credits. Please try again.");
          return;
        }

        const q = data.quota || null;
        setQuotaState({ status: "allowed", quota: q });

        // Fire exact milestone alert once per threshold across all devices
        if (q?.milestone === 25) {
          evToast.success(`Map usage: 25 of ${q.limit} monthly loads used (${q.remaining} remaining).`);
        } else if (q?.milestone === 50) {
          evToast.warning(`Map usage: 50 of ${q.limit} monthly loads used. Half of your monthly limit is used.`);
        } else if (q?.milestone === 75) {
          evToast.warning(`Map usage: 75 of ${q.limit} monthly loads used. Only ${q.remaining} loads left this month.`);
        } else if (q?.milestone === 90) {
          evToast.error(`Warning: 90 of ${q.limit} monthly map loads used. Only ${q.remaining} remaining.`);
        } else if (q?.milestone === 100) {
          evToast.error(`Limit reached: you have used your ${q.limit}th map load for this month.`);
        }
      } catch {
        // Fail open only on transient offline/network error
        setQuotaState({ status: "allowed", quota: null });
      }
    };

    consumeCredit();
  }, []);

  const [activeTab, setActiveTab] = useState("ports");
  const [activeMode, setActiveMode] = useState("station"); // "station" | "directions" | "planner" | "book"
  const [desktopCollapsed, setDesktopCollapsed] = useState(false);

  // Mobile draggable sheet state ("collapsed" shows compact summary; "expanded" shows stats, hours, ports & reviews)
  const [mobileSnap, setMobileSnap] = useState("collapsed");
  const [mobileSheetOffset, setMobileSheetOffset] = useState(160);

  // In-memory stations cache from MapView for instant token-free search autocomplete
  const [loadedStations, setLoadedStations] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchFocused, setSearchFocused] = useState(false);
  const searchInputRef = useRef(null);
  const searchBoxRef = useRef(null);

  // Close search dropdown on outside click
  useEffect(() => {
    const onOutsideClick = (e) => {
      if (searchBoxRef.current && !searchBoxRef.current.contains(e.target)) {
        setSearchFocused(false);
        setSearchQuery("");
      }
    };
    document.addEventListener("mousedown", onOutsideClick);
    document.addEventListener("touchstart", onOutsideClick);
    return () => {
      document.removeEventListener("mousedown", onOutsideClick);
      document.removeEventListener("touchstart", onOutsideClick);
    };
  }, []);

  // Navigation / directions state owned here so MapPanelContent stays pure
  const [directionsState, setDirectionsState] = useState({
    loading: false,
    gpsLoading: false,
    rerouting: false,
    error: null,
    routeInfo: null,
    userLocation: null,
    navActive: false,
    isNavigating: false,
    isLiveTracking: false,
    followUser: false,
    arrived: false,
    steps: [],
    currentStep: null,
    nextStep: null,
    distanceToTurn: null,
  });

  // Shared EV vehicle profile (persisted in localStorage, powers live SoC, range ring, AND map avatar!)
  const [evProfile, setEvProfile] = useState(() => loadEvProfile());
  const [garageOpen, setGarageOpen] = useState(false);
  const [recentTrips, setRecentTrips] = useState(() => loadRecentTrips());

  const handleChangeEvProfile = useCallback((nextProfile) => {
    setEvProfile(nextProfile);
    saveEvProfile(nextProfile);
    mapRef.current?.updateUserVehicle(nextProfile);
    mapRef.current?.updateTripRangeMarker(nextProfile);
  }, []);

  // Route planner state owned here (full navigation parity + EV smart stops)
  const [plannerState, setPlannerState] = useState({
    sourceInput: "",
    destInput: "",
    loading: false,
    gpsLoading: false,
    rerouting: false,
    error: null,
    routeInfo: null,
    stations: [],
    waypoints: [],
    activeFilter: "all",
    plannerTab: "plan", // "plan" | "stops" | "steps"
    navActive: false,
    isNavigating: false,
    isLiveTracking: false,
    followUser: false,
    arrived: false,
    steps: [],
    currentStep: null,
    nextStep: null,
    distanceToTurn: null,
  });

  // Mark body so Footer/Chatbot/ScrollToTop stay cleanly hidden on full-viewport map page
  useEffect(() => {
    document.body.classList.add("ev-map-page");
    return () => {
      document.body.classList.remove("ev-map-page");
    };
  }, []);

  // Fetch station + reviews whenever route `:id` changes (keeps MapView mounted!)
  useEffect(() => {
    let cancelled = false;

    const loadStation = async () => {
      // Only show fullscreen loader on initial entry (not when tapping another pin on live map!)
      if (!station) setLoading(true);
      try {
        const res = await fetch(`https://ev-bharat-backend-j5s4.onrender.com/api/stations/${id}`);
        const result = await res.json();
        if (!cancelled && result.station) {
          setStation(result.station);
        } else if (!cancelled && !result.station) {
          setStation(null);
        }
      } catch (err) {
        console.error(err);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    const loadReviews = async () => {
      setReviewsLoading(true);
      try {
        const res = await fetch(
          `https://ev-bharat-backend-j5s4.onrender.com/api/stations/${id}/reviews`
        );
        const data = await res.json();
        if (!cancelled) setReviews(data.reviews || []);
      } catch (err) {
        console.error("Reviews fetch error:", err);
      } finally {
        if (!cancelled) setReviewsLoading(false);
      }
    };

    loadStation();
    loadReviews();

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  // Smooth marker click handler — swaps station IN PLACE with ZERO Mapbox reload!
  const handleSelectStation = useCallback(
    (clickedStation) => {
      if (!clickedStation?._id) return;
      setStation(clickedStation);
      setActiveMode("station");
      setActiveTab("ports");
      setDesktopCollapsed(false);
      setMobileSnap("collapsed");
      setSearchFocused(false);
      setSearchQuery("");
      searchInputRef.current?.blur();
      navigate(`/stations/${clickedStation._id}`, { replace: false });
    },
    [navigate]
  );

  // Instant token-free station recommendations matched locally from already-loaded map stations
  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return loadedStations
      .filter((s) => {
        const name = (s.name || "").toLowerCase();
        const op = (s.operator || "").toLowerCase();
        const city = (s.address?.city || "").toLowerCase();
        const state = (s.address?.state || "").toLowerCase();
        return name.includes(q) || op.includes(q) || city.includes(q) || state.includes(q);
      })
      .slice(0, 6);
  }, [loadedStations, searchQuery]);

  // Backup station recommendation computed locally for single-station Directions (MUST stay above early returns!)
  const backupStation = useMemo(
    () => (station && loadedStations.length > 1 ? findNearbyBackupStation(station, loadedStations, 15) : null),
    [station, loadedStations]
  );

  const handleSetMode = useCallback((mode) => {
    setActiveMode(mode);
    setDesktopCollapsed(false);
    if (mode === "directions" || mode === "planner") {
      setMobileSnap("half");
    } else if (mode === "station") {
      setMobileSnap("collapsed");
    }
  }, []);

  const handleStartDirections = useCallback(() => {
    setActiveMode("directions");
    setDesktopCollapsed(false);
    setMobileSnap("half");
    mapRef.current?.startNavigation(station);
  }, [station]);

  const handleBeginNav = useCallback(() => {
    setMobileSnap("collapsed");
    mapRef.current?.beginActiveNavigation();
  }, []);

  const handleExitNav = useCallback(() => {
    setMobileSnap("half");
    mapRef.current?.exitActiveNavigation();
  }, []);

  const handleRecenter = useCallback(() => {
    mapRef.current?.recenter();
  }, []);

  const handleStepsToggle = useCallback((isOpen) => {
    setMobileSnap(isOpen ? "expanded" : "half");
  }, []);

  const handleClearDirections = useCallback(() => {
    mapRef.current?.clearNavigation();
  }, []);

  const handleUseGPSForSource = useCallback(() => {
    mapRef.current?.useGPSForSource();
  }, []);

  const handleSearchRoute = useCallback(
    (overrideSrc, overrideDst, overrideWaypoints) => {
      const src = (overrideSrc ?? plannerState.sourceInput).trim();
      const dst = (overrideDst ?? plannerState.destInput).trim();
      const wps = overrideWaypoints ?? plannerState.waypoints;
      if (src && dst) {
        setRecentTrips(saveRecentTrip(src, dst));
      }
      mapRef.current?.searchAlongRoute(src, dst, wps, evProfile, plannerState.activeFilter);
    },
    [plannerState.sourceInput, plannerState.destInput, plannerState.waypoints, plannerState.activeFilter, evProfile]
  );

  const handleSwapPlanner = useCallback(() => {
    setPlannerState((p) => ({
      ...p,
      sourceInput: p.destInput,
      destInput: p.sourceInput,
      waypoints: [...p.waypoints].reverse(),
    }));
  }, []);

  const handleApplyRecent = useCallback(
    (trip) => {
      setPlannerState((p) => ({
        ...p,
        sourceInput: trip.src,
        destInput: trip.dst,
        waypoints: [],
      }));
      mapRef.current?.searchAlongRoute(trip.src, trip.dst, [], evProfile, plannerState.activeFilter);
    },
    [evProfile, plannerState.activeFilter]
  );

  const handleToggleWaypoint = useCallback(
    (stopStation) => {
      if (!stopStation?._id) return;
      const exists = plannerState.waypoints.some((w) => w._id === stopStation._id);
      let nextWps;
      if (exists) {
        nextWps = plannerState.waypoints.filter((w) => w._id !== stopStation._id);
      } else {
        if (plannerState.waypoints.length >= 3) {
          evToast.warning("You can add up to 3 charging stops per trip.");
          return;
        }
        nextWps = [...plannerState.waypoints, stopStation].sort((a, b) => (a.atKm || 0) - (b.atKm || 0));
      }
      setPlannerState((p) => ({ ...p, waypoints: nextWps }));
      if (plannerState.sourceInput.trim() && plannerState.destInput.trim()) {
        mapRef.current?.searchAlongRoute(
          plannerState.sourceInput,
          plannerState.destInput,
          nextWps,
          evProfile,
          plannerState.activeFilter
        );
      }
    },
    [plannerState.waypoints, plannerState.sourceInput, plannerState.destInput, plannerState.activeFilter, evProfile]
  );

  const handleFilterChange = useCallback((filterKey) => {
    setPlannerState((p) => ({ ...p, activeFilter: filterKey }));
    mapRef.current?.filterRouteStationMarkers(filterKey);
  }, []);

  const handlePlannerTabChange = useCallback((tab) => {
    setPlannerState((p) => ({ ...p, plannerTab: tab }));
    if (tab === "stops" || tab === "steps") {
      setMobileSnap("expanded");
    } else {
      setMobileSnap("half");
    }
  }, []);

  const handleBeginPlannerNav = useCallback(() => {
    setPlannerState((p) => ({ ...p, plannerTab: "plan" }));
    setMobileSnap("collapsed");
    mapRef.current?.beginActiveNavigation("planner");
  }, []);

  const handleBookStop = useCallback((stopStation) => {
    if (!stopStation?._id) return;
    setStation(stopStation);
    setActiveMode("book");
    setDesktopCollapsed(false);
    setMobileSnap("expanded");
  }, []);

  const handleClearPlanner = useCallback(() => {
    mapRef.current?.clearRoutePlanner();
    setPlannerState({
      sourceInput: "",
      destInput: "",
      loading: false,
      gpsLoading: false,
      rerouting: false,
      error: null,
      routeInfo: null,
      stations: [],
      waypoints: [],
      activeFilter: "all",
      plannerTab: "plan",
      navActive: false,
      isNavigating: false,
      isLiveTracking: false,
      followUser: false,
      arrived: false,
      steps: [],
      currentStep: null,
      nextStep: null,
      distanceToTurn: null,
    });
  }, []);

  const handleDirectionsUpdate = useCallback((patch) => {
    if (patch.error) evToast.error(patch.error);
    if (patch.arrived) setMobileSnap("half");
    setDirectionsState((prev) => ({ ...prev, ...patch }));
  }, []);

  const handlePlannerUpdate = useCallback((patch) => {
    if (patch.error) evToast.error(patch.error);
    if (patch.arrived) setMobileSnap("half");
    setPlannerState((prev) => ({ ...prev, ...patch }));
  }, []);

  const handleSheetVisibleHeight = useCallback((visiblePx) => {
    setMobileSheetOffset(visiblePx);
  }, []);

  // ── Loading / Quota gate ───────────────────────────────────────────────────
  if ((loading && !station) || quotaState.status === "checking") {
    return (
      <EVLoader
        fullScreen
        label="Loading Station..."
        sublabel={quotaState.status === "checking" ? "Checking map credits" : "EV Bharat Network"}
      />
    );
  }

  // ── Quota exceeded — NEVER mount MapView (0 Mapbox tokens spent!) ──────────
  if (quotaState.status === "blocked") {
    const used = quotaState.quota?.used ?? 100;
    const limit = quotaState.quota?.limit ?? 100;
    const resetLabel = quotaState.quota?.resetAt
      ? new Date(quotaState.quota.resetAt).toLocaleDateString("en-IN", {
          day: "numeric",
          month: "short",
          year: "numeric",
        })
      : "1st of next month";

    return (
      <div className="fixed inset-0 flex items-center justify-center bg-[#f8fafc] px-4">
        <div className="max-w-md w-full bg-white border border-rose-200/70 rounded-2xl shadow-sm overflow-hidden">
          <div className="h-[3px] w-full bg-gradient-to-r from-red-400 to-rose-500" />
          <div className="p-6 sm:p-8 text-center">
            <span className="inline-flex items-center px-3 py-1 rounded-full bg-rose-50 border border-rose-200 text-rose-600 text-[11px] font-bold uppercase tracking-wider mb-4 tabular-nums">
              {used} / {limit} Map Loads Used
            </span>
            <h1 className="text-2xl font-bold tracking-tight bg-gradient-to-br from-red-400 to-rose-500 bg-clip-text text-transparent inline-block mb-2">
              Monthly Limit Reached
            </h1>
            <p className="text-sm text-slate-600 leading-relaxed mb-6">
              You have used all {limit} Mapbox map loads included with your
              account this month. Access resets automatically on{" "}
              <span className="font-semibold text-[#0b1220]">{resetLabel}</span>.
            </p>
            <div className="flex flex-col gap-2.5">
              <button
                type="button"
                onClick={() => navigate("/profile")}
                className="w-full py-3 rounded-xl ev-bg-gradient text-white text-sm font-semibold shadow-sm hover:brightness-110 transition-all cursor-pointer"
              >
                View Usage in Profile
              </button>
              <button
                type="button"
                onClick={() => navigate("/stations")}
                className="w-full py-3 rounded-xl bg-white border border-[#14b8a6]/25 text-[#0f7a8a] text-sm font-semibold hover:border-[#0f7a8a]/45 transition-colors cursor-pointer"
              >
                Back to Stations
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ── Not found ──────────────────────────────────────────────────────────────
  if (!station) {
    return (
      <div className="fixed inset-0 flex items-center justify-center bg-slate-50 px-6">
        <div className="text-center max-w-xs">
          <div className="w-16 h-16 rounded-2xl bg-white border border-slate-200 shadow-sm flex items-center justify-center mx-auto mb-4">
            <FontAwesomeIcon icon={faBolt} className="text-slate-300 text-xl" />
          </div>
          <p className="text-slate-900 font-bold text-base">Station not found</p>
          <p className="text-slate-500 text-sm mt-1">This station may have been removed.</p>
          <button
            type="button"
            onClick={() => navigate("/stations")}
            className="mt-4 px-5 py-2.5 rounded-xl text-sm font-semibold ev-bg-gradient text-white shadow-sm active:scale-95 transition-all cursor-pointer"
          >
            Back to Stations
          </button>
        </div>
      </div>
    );
  }

  const chargers = station.chargers || [];
  const totalPorts = chargers.reduce((sum, c) => sum + (c.totalPorts || 1), 0);
  const chargerTypes = [...new Set(chargers.map((c) => c.type).filter(Boolean))];
  const isOperational =
    station.isOperational === false
      ? false
      : station.status
        ? station.status === "approved"
        : true;

  const directionsApi = {
    ...directionsState,
    onStart: handleStartDirections,
    onBeginNav: handleBeginNav,
    onExitNav: handleExitNav,
    onRecenter: handleRecenter,
    onStepsToggle: handleStepsToggle,
    onClear: handleClearDirections,
  };

  const plannerApi = {
    ...plannerState,
    recentTrips,
    setSourceInput: (v) => setPlannerState((p) => ({ ...p, sourceInput: v })),
    setDestInput: (v) => setPlannerState((p) => ({ ...p, destInput: v })),
    onUseGPS: handleUseGPSForSource,
    onSwap: handleSwapPlanner,
    onSearch: () => handleSearchRoute(),
    onClear: handleClearPlanner,
    onBeginNav: handleBeginPlannerNav,
    onExitNav: handleExitNav,
    onRecenter: handleRecenter,
    onStepsToggle: handleStepsToggle,
    onFilterChange: handleFilterChange,
    onPlannerTabChange: handlePlannerTabChange,
    onToggleWaypoint: handleToggleWaypoint,
    onApplyRecent: handleApplyRecent,
  };

  // Unified active turn-by-turn state across BOTH Directions AND Plan Route
  const activeNavIsRunning = Boolean(
    (activeMode === "directions" && directionsState.isNavigating) ||
      (activeMode === "planner" && plannerState.isNavigating)
  );
  const activeNavState = activeMode === "planner" ? plannerState : directionsState;
  const activeNavLabel =
    activeMode === "planner"
      ? plannerState.destInput || "Active EV Trip"
      : station.name;

  // Compact header shown inside the mobile sheet drag handle
  const mobileSheetHeader =
    activeNavIsRunning ? (
      <div className="flex items-center justify-between gap-3 py-0.5">
        <div className="min-w-0">
          <p className="text-lg font-bold text-slate-900 leading-none tabular-nums">
            {activeNavState.routeInfo ? formatDuration(activeNavState.routeInfo.duration).full : "Navigating"}
          </p>
          <p className="text-xs text-slate-500 mt-1 truncate tabular-nums">
            {activeNavState.routeInfo ? `${activeNavState.routeInfo.distance} km · ` : ""}
            {activeNavLabel}
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {!activeNavState.followUser && (
            <button
              type="button"
              onClick={handleRecenter}
              aria-label="Re-center on location"
              className="h-9 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-slate-800 flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <FontAwesomeIcon icon={faLocationCrosshairs} className="ev-icon-gradient text-xs" />
              Re-center
            </button>
          )}
          <button
            type="button"
            onClick={handleExitNav}
            aria-label="Exit navigation"
            className="h-9 px-4 rounded-xl ev-bg-gradient hover:brightness-110 text-white text-xs font-semibold flex items-center gap-1.5 shadow-sm active:scale-95 transition-all cursor-pointer"
          >
            <FontAwesomeIcon icon={faXmark} className="text-[11px]" />
            Exit
          </button>
        </div>
      </div>
    ) : activeMode === "station" ? (
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-1.5 min-w-0">
            <p className="text-[16px] font-bold text-slate-900 leading-tight truncate">
              {station.name}
            </p>
            <FontAwesomeIcon
              icon={isOperational ? faCircleCheck : faCircleXmark}
              title={isOperational ? "Operational" : "Not operational"}
              aria-label={isOperational ? "Operational" : "Not operational"}
              className={`text-sm shrink-0 ${isOperational ? "ev-icon-gradient" : "text-red-500"}`}
            />
          </div>
          <button
            type="button"
            onClick={() => setMobileSnap((s) => (s === "expanded" ? "collapsed" : "expanded"))}
            className="shrink-0 text-[11px] font-semibold ev-text-gradient py-0.5 px-1 cursor-pointer"
          >
            {mobileSnap === "expanded" ? "Less" : "Details"}
          </button>
        </div>

        {/* Always visible in compact ("Less") state: Operator and Location */}
        <div className="space-y-1.5 pt-2 border-t border-slate-100">
          {station.operator && (
            <p className="flex items-center gap-1.5 text-xs font-medium text-slate-600 truncate">
              <FontAwesomeIcon icon={faBuilding} className="ev-icon-gradient text-[11px] shrink-0" />
              <span className="truncate">{station.operator}</span>
            </p>
          )}
          <p className="flex items-start gap-1.5 text-xs text-slate-500 leading-snug">
            <FontAwesomeIcon icon={faLocationDot} className="ev-icon-gradient mt-0.5 shrink-0 text-[11px]" />
            <span className="truncate">
              {[station.address?.city, station.address?.state, station.address?.country]
                .filter(Boolean)
                .join(", ") || "Location not available"}
            </span>
          </p>
        </div>

        {/* Always visible in compact ("Less") state: Types, Ports, Rating */}
        <div className="grid grid-cols-3 divide-x divide-slate-100 rounded-xl border border-slate-100 bg-slate-50/70 py-2.5 mt-2">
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
      </div>
    ) : null;

  return (
    <div className="fixed inset-0 z-10 overflow-hidden bg-slate-100">
      {/* ── PERMANENT FULL-BLEED MAP CANVAS (both mobile & desktop) ── */}
      <MapView
        ref={mapRef}
        selectedStation={station}
        evProfile={evProfile}
        mobileSheetOffset={mobileSheetOffset}
        mobileSheetSnap={mobileSnap}
        onSelectStation={handleSelectStation}
        onStationsLoaded={setLoadedStations}
        onDirectionsUpdate={handleDirectionsUpdate}
        onPlannerUpdate={handlePlannerUpdate}
        onOpenGarage={() => setGarageOpen(true)}
      />

      {/* ── FLOATING TURN-BY-TURN BANNER (shared by Directions AND Plan Route) ── */}
      {activeNavIsRunning && (
        <TurnBanner
          currentStep={activeNavState.currentStep}
          nextStep={activeNavState.nextStep}
          distanceToTurn={activeNavState.distanceToTurn}
          rerouting={activeNavState.rerouting}
        />
      )}

      {/* ── MOBILE Top Floating Pill Bar + Quick Action Chips (hidden while navigating so TurnBanner owns top edge) ── */}
      {!activeNavIsRunning && (
      <div className="lg:hidden fixed inset-x-0 top-3 z-20 px-3 pointer-events-none">
        {/* Top interactive search bar — station name acts as temporary placeholder until tapped */}
        <div ref={searchBoxRef} className="pointer-events-auto relative group">
          <div
            aria-hidden="true"
            className="absolute -inset-1 rounded-full ev-bg-gradient blur opacity-0 group-focus-within:opacity-55 group-active:opacity-50 transition-all duration-500 ease-in-out pointer-events-none"
          />
          <div className="relative flex items-center gap-2 h-12 px-2 rounded-full bg-white/95 backdrop-blur-md shadow-[0_6px_20px_rgba(15,23,42,0.14)] group-focus-within:shadow-2xl group-focus-within:shadow-emerald-900/20 border border-slate-200/70 transition-shadow duration-300">
            <button
              type="button"
              onClick={() => navigate("/stations")}
              aria-label="Back to stations"
              className="w-8 h-8 rounded-full flex items-center justify-center text-slate-600 hover:bg-slate-100 active:scale-95 transition shrink-0"
            >
              <FontAwesomeIcon icon={faChevronLeft} className="text-sm" />
            </button>

            <input
              ref={searchInputRef}
              type="text"
              value={searchFocused ? searchQuery : station.name}
              onFocus={() => {
                setSearchFocused(true);
                setSearchQuery("");
              }}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && searchResults.length > 0) {
                  handleSelectStation(searchResults[0]);
                } else if (e.key === "Escape") {
                  setSearchFocused(false);
                  setSearchQuery("");
                  searchInputRef.current?.blur();
                }
              }}
              placeholder={station.name}
              aria-label="Search stations"
              autoComplete="off"
              className="flex-1 min-w-0 bg-transparent outline-none text-sm font-medium text-slate-800 placeholder:text-slate-400 truncate pr-1"
            />

            {searchFocused && searchQuery ? (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery("");
                  searchInputRef.current?.focus();
                }}
                aria-label="Clear search"
                className="w-8 h-8 flex items-center justify-center text-slate-400 hover:text-slate-600 shrink-0 active:scale-95 transition"
              >
                <FontAwesomeIcon icon={faXmark} className="text-xs" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => searchInputRef.current?.focus()}
                aria-label="Focus search"
                className="w-8 h-8 flex items-center justify-center shrink-0 active:scale-95 transition"
              >
                <FontAwesomeIcon icon={faMagnifyingGlass} className="ev-icon-gradient text-sm" />
              </button>
            )}
          </div>

          {/* Instant token-free station recommendations dropdown */}
          {searchFocused && searchQuery.trim().length > 0 && (
            <div className="absolute inset-x-0 top-[calc(100%+8px)] z-40 rounded-2xl bg-white border border-slate-200/80 shadow-[0_12px_32px_rgba(15,23,42,0.16)] overflow-hidden divide-y divide-slate-100 max-h-72 overflow-y-auto">
              {searchResults.length > 0 ? (
                searchResults.map((s) => (
                  <button
                    key={s._id}
                    type="button"
                    onClick={() => handleSelectStation(s)}
                    className="w-full px-3.5 py-2.5 flex items-center gap-3 text-left hover:bg-slate-50 active:bg-slate-100 transition-colors"
                  >
                    <FontAwesomeIcon icon={faLocationDot} className="ev-icon-gradient text-sm shrink-0" />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-slate-900 truncate leading-tight">
                        {s.name}
                      </p>
                      <p className="text-xs text-slate-500 truncate mt-0.5">
                        {[s.operator, s.address?.city, s.address?.state]
                          .filter(Boolean)
                          .join(" · ")}
                      </p>
                    </div>
                  </button>
                ))
              ) : (
                <p className="px-4 py-3 text-xs text-slate-500 text-center">
                  No matching stations found nearby
                </p>
              )}
            </div>
          )}
        </div>

        {/* Evenly spaced full-width 3-pill action bar */}
        <div className="pointer-events-auto grid grid-cols-3 gap-1.5 sm:gap-2 mt-2">
          <button
            type="button"
            onClick={handleStartDirections}
            className={`h-8 px-1.5 sm:px-2 rounded-full text-[11px] sm:text-xs font-semibold flex items-center justify-center gap-1 sm:gap-1.5 shadow-[0_3px_10px_rgba(15,23,42,0.12)] border transition active:scale-95 whitespace-nowrap min-w-0
              ${
                activeMode === "directions"
                  ? "ev-bg-gradient text-white border-transparent"
                  : "bg-white/95 backdrop-blur-md text-slate-700 border-slate-200/70"
              }`}
          >
            <FontAwesomeIcon
              icon={faRoute}
              className={`text-[10px] shrink-0 ${activeMode === "directions" ? "text-white" : "ev-icon-gradient"}`}
            />
            <span>Directions</span>
          </button>

          <button
            type="button"
            onClick={() => handleSetMode("planner")}
            className={`h-8 px-1.5 sm:px-2 rounded-full text-[11px] sm:text-xs font-semibold flex items-center justify-center gap-1 sm:gap-1.5 shadow-[0_3px_10px_rgba(15,23,42,0.12)] border transition active:scale-95 whitespace-nowrap min-w-0
              ${
                activeMode === "planner"
                  ? "ev-bg-gradient text-white border-transparent"
                  : "bg-white/95 backdrop-blur-md text-slate-700 border-slate-200/70"
              }`}
          >
            <FontAwesomeIcon
              icon={faMapLocationDot}
              className={`text-[10px] shrink-0 ${activeMode === "planner" ? "text-white" : "ev-icon-gradient"}`}
            />
            <span>Plan Route</span>
          </button>

          <button
            type="button"
            onClick={() => handleSetMode("book")}
            className={`h-8 px-1.5 sm:px-2 rounded-full text-[11px] sm:text-xs font-semibold flex items-center justify-center gap-1 sm:gap-1.5 shadow-[0_3px_10px_rgba(15,23,42,0.12)] border transition active:scale-95 whitespace-nowrap min-w-0
              ${
                activeMode === "book"
                  ? "ev-bg-gradient text-white border-transparent"
                  : "bg-white/95 backdrop-blur-md text-slate-700 border-slate-200/70"
              }`}
          >
            <FontAwesomeIcon
              icon={faTicket}
              className={`text-[10px] shrink-0 ${activeMode === "book" ? "text-white" : "ev-icon-gradient"}`}
            />
            <span>Book Slot</span>
          </button>
        </div>
      </div>
      )}

      {/* ── MOBILE Draggable Bottom Sheet (opens full screen in Book Slot mode; freely draggable down to 46%) ── */}
      <MobileBottomSheet
        snap={mobileSnap}
        onSnapChange={setMobileSnap}
        collapsedHeight={98}
        freeDrag={activeMode === "book"}
        minFreeRatio={0.46}
        initialFreeRatio={1}
        headerContent={mobileSheetHeader}
        onVisibleHeightChange={handleSheetVisibleHeight}
      >
        <MapPanelContent
          station={station}
          reviews={reviews}
          reviewsLoading={reviewsLoading}
          activeTab={activeTab}
          setActiveTab={setActiveTab}
          activeMode={activeMode}
          onSetMode={handleSetMode}
          directionsState={directionsApi}
          plannerState={plannerApi}
          evProfile={evProfile}
          onOpenGarage={() => setGarageOpen(true)}
          backupStation={backupStation}
          onSelectStation={handleSelectStation}
          onBookStop={handleBookStop}
          variant="mobile"
        />
      </MobileBottomSheet>

      {/* ── DESKTOP Collapsible Floating Left Card Panel ── */}
      <div
        className={`hidden lg:flex fixed top-4 bottom-4 left-4 z-20 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]
          ${desktopCollapsed ? "-translate-x-[calc(100%-8px)]" : "translate-x-0"}`}
      >
        <div className="w-[390px] xl:w-[410px] h-full bg-white/98 backdrop-blur-md rounded-2xl border border-slate-200/80 shadow-[0_12px_40px_rgba(15,23,42,0.16)] overflow-y-auto p-5">
          <MapPanelContent
            station={station}
            reviews={reviews}
            reviewsLoading={reviewsLoading}
            activeTab={activeTab}
            setActiveTab={setActiveTab}
            activeMode={activeMode}
            onSetMode={handleSetMode}
            onBack={() => navigate("/stations")}
            directionsState={directionsApi}
            plannerState={plannerApi}
            evProfile={evProfile}
            onOpenGarage={() => setGarageOpen(true)}
            backupStation={backupStation}
            onSelectStation={handleSelectStation}
            onBookStop={handleBookStop}
            variant="desktop"
          />
        </div>

        {/* Edge collapse/expand tab (classic Google Maps desktop) */}
        <button
          type="button"
          onClick={() => setDesktopCollapsed((c) => !c)}
          aria-label={desktopCollapsed ? "Show station panel" : "Hide station panel"}
          title={desktopCollapsed ? "Show station details" : "Collapse panel"}
          className="self-center -ml-px w-6 h-12 rounded-r-xl bg-white/95 backdrop-blur-md border border-l-0 border-slate-200/80 shadow-[4px_0_14px_rgba(15,23,42,0.1)] flex items-center justify-center text-slate-500 hover:text-teal-600 hover:bg-white transition cursor-pointer"
        >
          <FontAwesomeIcon
            icon={desktopCollapsed ? faChevronRight : faChevronLeft}
            className="text-[10px]"
          />
        </button>
      </div>

      {/* ── EV-BHARAT 3D VIRTUAL GARAGE LOBBY ── */}
      <EVGarageModal
        open={garageOpen}
        profile={evProfile}
        onClose={() => setGarageOpen(false)}
        onConfirm={handleChangeEvProfile}
      />
    </div>
  );
}

export default StationDetail;
