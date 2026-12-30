import { useEffect, useState, useRef } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import StationCard from "./StationCard";
import EVLoader from "../EVLoader";

const FALLBACK_CITIES = ["Mumbai", "Delhi", "Bengaluru", "Pune", "Chennai"];
const PAGE_SIZE = 10;

// Ordered desktop inline filter slots with conservative pixel widths (including
// longest <option> label + padding + border) so pills never overlap Near You.
const DESKTOP_FILTER_SLOTS = [
  { key: "available", width: 146 },
  { key: "verified", width: 136 },
  { key: "chargerType", width: 150 },
  { key: "minPower", width: 134 },
  { key: "minRating", width: 138 },
  { key: "sortBy", width: 138 },
];

function StationList() {
  const navigate = useNavigate();

  const [filteredStations, setFilteredStations] = useState([]);
  const [totalStations, setTotalStations] = useState(0);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [searchFocused, setSearchFocused] = useState(false);
  const [userLoc, setUserLoc] = useState(null);
  // "checking" | "prompt" | "requesting" | "granted" | "denied" | "city"
  const [locationStatus, setLocationStatus] = useState("checking");
  const [showLocationCard, setShowLocationCard] = useState(false);
  const [gpsError, setGpsError] = useState("");
  const [searchParams] = useSearchParams();
  const query = searchParams.get("q") || "";
  const debounceRef = useRef(null);
  const unpaginatedCacheRef = useRef(null); // Fallback slice if live Render backend hasn't deployed pagination yet
  const [chargerType, setChargerType] = useState("");
  const [minPower, setMinPower] = useState("");
  const [available, setAvailable] = useState(false);
  const [verified, setVerified] = useState(false);
  const [minRating, setMinRating] = useState("");
  const [city, setCity] = useState("");
  const [state, setState] = useState("");
  const [sortBy, setSortBy] = useState("rating");
  const [showMobileFilters, setShowMobileFilters] = useState(false);
  const [hasLoadedOnce, setHasLoadedOnce] = useState(false);
  const [visibleDesktopKeys, setVisibleDesktopKeys] = useState(() =>
    DESKTOP_FILTER_SLOTS.map((s) => s.key)
  );
  const [showMobileAvailable, setShowMobileAvailable] = useState(() =>
    typeof window !== "undefined" ? window.innerWidth >= 400 : false
  );
  const desktopBarRef = useRef(null);
  const desktopFiltersBtnRef = useRef(null);
  const desktopLocationBtnRef = useRef(null);
  const mobileBarRef = useRef(null);
  const mobileFiltersBtnRef = useRef(null);
  const mobileAvailableBtnRef = useRef(null);
  const mobileLocationBtnRef = useRef(null);
  const mobileAvailableWidthRef = useRef(134);

  const activeFilterCount =
    (chargerType ? 1 : 0) +
    (minPower ? 1 : 0) +
    (minRating ? 1 : 0) +
    (available ? 1 : 0) +
    (verified ? 1 : 0) +
    (sortBy !== "rating" ? 1 : 0);

  // Measure actual toolbar + pinned button widths so inline filters NEVER collide with Near You
  useEffect(() => {
    const el = desktopBarRef.current;
    if (!el) return;

    const recalc = () => {
      const barWidth = el.clientWidth;
      if (barWidth === 0) return; // hidden on mobile
      const filtersW = desktopFiltersBtnRef.current?.offsetWidth || 120;
      const locationW = desktopLocationBtnRef.current?.offsetWidth || 128;
      // 16px outer gap between left group and Near You + 16px safety breathing room
      const safety = 32;
      let remaining = barWidth - filtersW - locationW - safety;
      const gap = 8;
      const next = [];
      for (const slot of DESKTOP_FILTER_SLOTS) {
        if (remaining >= slot.width + gap) {
          next.push(slot.key);
          remaining -= slot.width + gap;
        } else {
          break;
        }
      }
      setVisibleDesktopKeys((prev) =>
        prev.length === next.length && prev.every((k, i) => k === next[i])
          ? prev
          : next
      );
    };

    recalc();
    if (typeof ResizeObserver !== "undefined") {
      const ro = new ResizeObserver(recalc);
      ro.observe(el);
      if (desktopFiltersBtnRef.current) ro.observe(desktopFiltersBtnRef.current);
      if (desktopLocationBtnRef.current) ro.observe(desktopLocationBtnRef.current);
      return () => ro.disconnect();
    }
    window.addEventListener("resize", recalc);
    return () => window.removeEventListener("resize", recalc);
  }, [activeFilterCount, city, locationStatus]);

  // Measure actual mobile toolbar width so Filters + Available Now + Location stay on ONE row (justify-start)
  // and cleanly hide "Available Now" (still inside Filters) whenever all 3 full labels wouldn't fit.
  useEffect(() => {
    const el = mobileBarRef.current;
    if (!el) return;

    const recalcMobile = () => {
      const barWidth = el.clientWidth;
      if (barWidth === 0) return; // hidden on >= 640px
      const filtersW = mobileFiltersBtnRef.current?.offsetWidth || (activeFilterCount > 0 ? 104 : 84);
      const locationW = mobileLocationBtnRef.current?.offsetWidth || 108;
      if (mobileAvailableBtnRef.current?.offsetWidth) {
        mobileAvailableWidthRef.current = mobileAvailableBtnRef.current.offsetWidth;
      }
      // Full "Available Now" pill width + two 8px gaps + 8px safety buffer (hysteresis-free)
      const availableW = mobileAvailableWidthRef.current;
      const needed = filtersW + availableW + locationW + 24;
      setShowMobileAvailable(barWidth >= needed);
    };

    recalcMobile();
    if (typeof ResizeObserver !== "undefined") {
      const ro = new ResizeObserver(recalcMobile);
      ro.observe(el);
      if (mobileFiltersBtnRef.current) ro.observe(mobileFiltersBtnRef.current);
      if (mobileLocationBtnRef.current) ro.observe(mobileLocationBtnRef.current);
      return () => ro.disconnect();
    }
    window.addEventListener("resize", recalcMobile);
    return () => window.removeEventListener("resize", recalcMobile);
  }, [activeFilterCount, city, locationStatus, userLoc]);

  const resetFilters = () => {
    setChargerType("");
    setMinPower("");
    setMinRating("");
    setAvailable(false);
    setVerified(false);
    setSortBy("rating");
  };

  // Lock body scroll & support Escape while mobile filter sheet is open
  useEffect(() => {
    if (!showMobileFilters) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (e) => {
      if (e.key === "Escape") setShowMobileFilters(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [showMobileFilters]);

  useEffect(() => {
    if (query) {
      setSearch(query);
    }
  }, [query]);

  const requestGPS = () => {
    if (!navigator.geolocation) {
      setLocationStatus("denied");
      setShowLocationCard(false);
      setGpsError("Location is not supported by your browser. Choose a city instead.");
      return;
    }
    setGpsError("");
    setLocationStatus("requesting");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setUserLoc({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setCity("");
        setLocationStatus("granted");
        setShowLocationCard(false);
        setPage(1);
      },
      () => {
        setUserLoc(null);
        setLocationStatus("denied");
        setShowLocationCard(false);
        setGpsError("Location access was declined. Select a city below or search directly.");
        setPage(1);
      },
      { enableHighAccuracy: false, timeout: 8000, maximumAge: 60000 }
    );
  };

  const selectFallbackCity = (selectedCity) => {
    setUserLoc(null);
    setCity(selectedCity);
    setSearch("");
    setGpsError("");
    setLocationStatus("city");
    setShowLocationCard(false);
    setPage(1);
  };

  // ── Check browser geolocation permission ONCE on mount (soft ask pattern) ──
  useEffect(() => {
    let active = true;

    // If user arrived directly from Hero search (?q=...), skip the location gate
    if (query.trim()) {
      setLocationStatus("city");
      return;
    }

    if (!navigator.geolocation) {
      setLocationStatus("denied");
      return;
    }

    if (navigator.permissions?.query) {
      navigator.permissions
        .query({ name: "geolocation" })
        .then((perm) => {
          if (!active) return;
          if (perm.state === "granted") {
            requestGPS();
          } else if (perm.state === "denied") {
            setLocationStatus("denied");
          } else {
            // "prompt" — show our friendly pre-permission card before Chrome's native dialog
            setLocationStatus("prompt");
            setShowLocationCard(true);
          }
        })
        .catch(() => {
          if (!active) return;
          setLocationStatus("prompt");
          setShowLocationCard(true);
        });
    } else {
      setLocationStatus("prompt");
      setShowLocationCard(true);
    }

    return () => {
      active = false;
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const queryKey = JSON.stringify([search.trim(), userLoc?.lat, userLoc?.lng, chargerType, minPower, available, verified, minRating, city, state, sortBy]);
  const prevQueryKeyRef = useRef(queryKey);

  useEffect(() => {
    // Wait until permission check / user choice resolves (unless searching directly)
    const waitingForChoice =
      locationStatus === "checking" ||
      locationStatus === "requesting" ||
      (locationStatus === "prompt" && !search.trim() && !city.trim());

    if (waitingForChoice) {
      setLoading(false);
      setHasLoadedOnce(true);
      return;
    }

    // If filters/search/location changed while on page > 1, reset to page 1 immediately (no duplicate fetch!)
    const queryChanged = prevQueryKeyRef.current !== queryKey;
    prevQueryKeyRef.current = queryKey;
    if (queryChanged) {
      unpaginatedCacheRef.current = null;
      if (page !== 1) {
        setPage(1);
        return;
      }
    }

    // If Render's older backend returned the full unpaginated array, slice next 10 instantly (no extra network call)
    if (!queryChanged && page > 1 && unpaginatedCacheRef.current) {
      const fullList = unpaginatedCacheRef.current;
      const nextCount = page * PAGE_SIZE;
      setFilteredStations(fullList.slice(0, nextCount));
      setTotalStations(fullList.length);
      setHasMore(nextCount < fullList.length);
      return;
    }

    if (debounceRef.current) clearTimeout(debounceRef.current);

    debounceRef.current = setTimeout(async () => {
      const effectivePage = queryChanged ? 1 : page;
      const isLoadMore = effectivePage > 1;
      if (isLoadMore) {
        setLoadingMore(true);
      } else {
        setLoading(true);
      }

      try {
        const token = localStorage.getItem("token");

        // ── Build params — filters + pagination always sent ───────────
        const params = new URLSearchParams();
        if (search.trim()) params.set("search", search.trim());
        if (chargerType.trim()) params.set("chargerType", chargerType.trim());
        if (minPower) params.set("minPower", minPower);
        if (available) params.set("available", "true");
        if (verified) params.set("verified", "true");
        if (minRating) params.set("minRating", minRating);
        if (city.trim()) params.set("city", city.trim());
        if (state.trim()) params.set("state", state.trim());
        params.set("sortBy", sortBy);
        params.set("page", String(effectivePage));
        params.set("limit", String(PAGE_SIZE));

        // ── GPS coords injected when available ────────────────────────
        if (userLoc && !search.trim() && !city.trim()) {
          params.set("lat", userLoc.lat);
          params.set("lng", userLoc.lng);
          params.set("radius", "200000");
        }

        const response = await fetch(
          `https://ev-bharat-backend-j5s4.onrender.com/api/stations?${params}`,
          { headers: { Authorization: `Bearer ${token}` } }
        );
        const data = await response.json();
        if (data && Array.isArray(data.stations)) {
          // Live backend hasn't deployed pagination yet (returned > PAGE_SIZE items in one shot): cache & slice cleanly
          if (!isLoadMore && data.stations.length > PAGE_SIZE) {
            unpaginatedCacheRef.current = data.stations;
            setFilteredStations(data.stations.slice(0, PAGE_SIZE));
            setTotalStations(data.stations.length);
            setHasMore(data.stations.length > PAGE_SIZE);
          } else {
            unpaginatedCacheRef.current = null;
            setFilteredStations((prev) =>
              isLoadMore ? [...prev, ...data.stations] : data.stations
            );
            const total = typeof data.total === "number" ? data.total : data.stations.length;
            setTotalStations(total);
            setHasMore(
              typeof data.hasMore === "boolean"
                ? data.hasMore
                : effectivePage * PAGE_SIZE < total
            );
          }
        }
      } catch (error) {
        console.error("Error fetching stations:", error);
      } finally {
        setLoading(false);
        setLoadingMore(false);
        setHasLoadedOnce(true);
      }
    }, search.trim() ? 400 : 0);

    return () => clearTimeout(debounceRef.current);
  }, [queryKey, page, locationStatus]);
  if (loading && !hasLoadedOnce) {
    return <EVLoader fullScreen label="Loading Charging Stations..." />;
  }

  return (
    <div className="min-h-screen bg-gray-50 py-10 sm:py-14 px-4 sm:px-6">
      <div className="max-w-5xl mx-auto">
        {/* Heading — stays on a single line across every screen size (including narrow phones) */}
        <div className="mb-8 animate-[fadeInUp_0.4s_ease_forwards]">
          <h1 className="text-[clamp(1.3rem,6.2vw,1.875rem)] sm:text-3xl font-bold text-gray-900 whitespace-nowrap leading-tight">
            EV Charging{" "}
            <span
              className="ev-bg-gradient
                             bg-clip-text text-transparent"
            >
              Stations
            </span>
          </h1>
          <p className="text-gray-400 text-sm mt-1">
            Find the nearest charging point around you.
          </p>
        </div>

        {/* Search Bar */}
        <div className="relative mb-8 group animate-[fadeInUp_0.45s_ease_forwards]">
          {/* Glow ring on focus */}
          <div
            className={`absolute -inset-0.5 rounded-xl
                          ev-bg-gradient
                          blur transition-all duration-500 ease-in-out
                          ${searchFocused ? "opacity-40 scale-100" : "opacity-0 scale-95"}`}
          />

          <div
            className={`relative flex items-center bg-white rounded-xl
                          border transition-all duration-300 ease-in-out shadow-sm
                          ${searchFocused
                ? "border-emerald-400 shadow-emerald-100 shadow-md"
                : "border-gray-200 hover:border-gray-300 hover:shadow-md"
              }`}
          >
            {/* Search Icon */}
            <div
              className={`ml-4 transition-all duration-300
                            ${searchFocused ? "text-teal-500 scale-110" : "text-gray-400"}`}
            >
              <svg
                className="w-4 h-4"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M21 21l-4.35-4.35M17 11A6 6 0 1 1 5 11a6 6 0 0 1 12 0z"
                />
              </svg>
            </div>

            <input
              type="text"
              placeholder="Search nearby stations..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onFocus={() => setSearchFocused(true)}
              onBlur={() => setSearchFocused(false)}
              className="w-full bg-transparent px-4 py-3 text-gray-800
                         placeholder:text-gray-400 text-sm outline-none
                         transition-all duration-200"
            />

            {/* Clear button */}
            {search && (
              <button
                onClick={() => setSearch("")}
                className="mr-3 w-6 h-6 rounded-full bg-gray-100
                           flex items-center justify-center
                           text-gray-400 hover:text-gray-600 hover:bg-gray-200
                           hover:scale-110 active:scale-95
                           transition-all duration-200
                           animate-[fadeInUp_0.15s_ease_forwards]"
              >
                <svg
                  className="w-3 h-3"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={2.5}
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M6 18L18 6M6 6l12 12"
                  />
                </svg>
              </button>
            )}
          </div>
        </div>

        {/* ── Mobile Toolbar (< 640px): ALWAYS single row, flex-start; hides "Available Now" if narrow ── */}
        <div
          ref={mobileBarRef}
          className="flex sm:hidden items-center justify-start flex-nowrap gap-2 mt-4 mb-5 overflow-hidden py-1 -my-1"
        >
          <button
            ref={mobileFiltersBtnRef}
            onClick={() => setShowMobileFilters(true)}
            className={`text-xs px-3 h-9 rounded-full border font-semibold inline-flex items-center gap-1.5 shadow-sm transition-all duration-200 active:scale-95 whitespace-nowrap shrink-0 cursor-pointer
              ${activeFilterCount > 0
                ? "ev-bg-gradient text-white border-transparent shadow-emerald-200 shadow-md"
                : "bg-white text-gray-700 border-gray-200"
              }`}
          >
            <i className={`fa-solid fa-sliders text-[11px] leading-none ${activeFilterCount > 0 ? "ev-icon-css-white" : "ev-icon-css-gradient"}`} />
            <span>Filters</span>
            {activeFilterCount > 0 && (
              <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-white text-teal-500 text-[10px] font-bold inline-flex items-center justify-center leading-none">
                {activeFilterCount}
              </span>
            )}
          </button>

          {showMobileAvailable && (
            <button
              ref={mobileAvailableBtnRef}
              onClick={() => setAvailable((p) => !p)}
              className={`text-xs px-3 h-9 rounded-full border font-semibold inline-flex items-center gap-1.5 shadow-sm transition-all duration-200 active:scale-95 whitespace-nowrap shrink-0 leading-none cursor-pointer
                ${available
                  ? "ev-bg-gradient text-white border-transparent shadow-emerald-200 shadow-md"
                  : "bg-white text-gray-600 border-gray-200"
                }`}
            >
              <i className={`fa-solid fa-circle-check text-[11px] leading-none ${available ? "ev-icon-css-white" : "ev-icon-css-gradient"}`} />
              <span>Available Now</span>
            </button>
          )}

          <button
            ref={mobileLocationBtnRef}
            onClick={() => setShowLocationCard(true)}
            className="text-xs px-3 h-9 rounded-full border border-gray-200 bg-white text-gray-600 hover:border-emerald-300 hover:text-teal-500 font-semibold inline-flex items-center gap-1.5 shadow-sm transition-all active:scale-95 whitespace-nowrap min-w-0 shrink cursor-pointer"
          >
            <i className="fa-solid fa-location-crosshairs text-[11px] ev-icon-css-gradient leading-none shrink-0" />
            <span className="truncate max-w-[120px]">
              {locationStatus === "granted" && userLoc
                ? "Near You"
                : city
                  ? city
                  : "Set Location"}
            </span>
          </button>
        </div>

        {/* ── Horizontal Screen Toolbar (>= 640px): single row, dynamically fits as many filters as width allows ── */}
        <div
          ref={desktopBarRef}
          className="hidden sm:flex items-center justify-between flex-nowrap gap-4 mt-4 mb-5"
        >
          <div className="flex-1 flex items-center flex-nowrap gap-2 min-w-0 overflow-hidden py-2 -my-2 px-1 -mx-1">
            {/* Pinned Filters button (shows all 6 collectively in centered modal) */}
            <button
              ref={desktopFiltersBtnRef}
              onClick={() => setShowMobileFilters(true)}
              className={`text-xs px-4 h-9 rounded-full border font-semibold inline-flex items-center gap-1.5 shadow-sm transition-all duration-200 active:scale-95 whitespace-nowrap shrink-0 cursor-pointer
                ${activeFilterCount > 0
                  ? "ev-bg-gradient text-white border-transparent shadow-emerald-200 shadow-md"
                  : "bg-white text-gray-700 border-gray-200 hover:border-emerald-300 hover:shadow-md"
                }`}
            >
              <i className={`fa-solid fa-sliders text-[11px] leading-none ${activeFilterCount > 0 ? "ev-icon-css-white" : "ev-icon-css-gradient"}`} />
              <span>Filters</span>
              {activeFilterCount > 0 && (
                <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-white text-teal-500 text-[10px] font-bold inline-flex items-center justify-center leading-none">
                  {activeFilterCount}
                </span>
              )}
            </button>

            {visibleDesktopKeys.includes("available") && (
              <button
                onClick={() => setAvailable((p) => !p)}
                className={`text-xs px-3.5 h-9 rounded-full border font-semibold inline-flex items-center gap-1.5 shadow-sm transition-all duration-200 active:scale-95 whitespace-nowrap shrink-0 leading-none cursor-pointer
                  ${available
                    ? "ev-bg-gradient text-white border-transparent shadow-emerald-200 shadow-md"
                    : "bg-white text-gray-600 border-gray-200 hover:border-emerald-300 hover:shadow-md"
                  }`}
              >
                <i className={`fa-solid fa-circle-check text-[11px] leading-none ${available ? "ev-icon-css-white" : "ev-icon-css-gradient"}`} />
                <span>Available Now</span>
              </button>
            )}

            {visibleDesktopKeys.includes("verified") && (
              <button
                onClick={() => setVerified((p) => !p)}
                className={`text-xs px-3.5 h-9 rounded-full border font-semibold inline-flex items-center gap-1.5 shadow-sm transition-all duration-200 active:scale-95 whitespace-nowrap shrink-0 leading-none cursor-pointer
                  ${verified
                    ? "ev-bg-gradient text-white border-transparent shadow-emerald-200 shadow-md"
                    : "bg-white text-gray-600 border-gray-200 hover:border-emerald-300 hover:shadow-md"
                  }`}
              >
                <i className={`fa-solid fa-shield-halved text-[11px] leading-none ${verified ? "ev-icon-css-white" : "ev-icon-css-gradient"}`} />
                <span>Verified Only</span>
              </button>
            )}

            {visibleDesktopKeys.includes("chargerType") && (
              <div className="relative inline-flex items-center h-9 shrink-0">
                <select
                  value={chargerType}
                  onChange={(e) => setChargerType(e.target.value)}
                  className={`block h-9 text-xs pr-7 rounded-full border font-semibold cursor-pointer appearance-none transition-all duration-200 outline-none shadow-sm leading-none
                    ${chargerType
                      ? "pl-3.5 ev-bg-gradient text-white border-transparent shadow-emerald-200 shadow-md"
                      : "pl-8 bg-white text-gray-600 border-gray-200 hover:border-emerald-300 hover:shadow-md"
                    }`}
                >
                  <option value="">Charger Type</option>
                  <option value="CCS">CCS</option>
                  <option value="CHAdeMO">CHAdeMO</option>
                  <option value="Type 2">Type 2</option>
                  <option value="AC">AC</option>
                  <option value="DC">DC</option>
                </select>
                {!chargerType && (
                  <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center z-10">
                    <i className="fa-solid fa-bolt text-[11px] leading-none ev-icon-css-gradient" />
                  </span>
                )}
                <span className={`pointer-events-none absolute inset-y-0 right-2.5 flex items-center text-[10px] leading-none ${chargerType ? "text-white" : "text-gray-400"}`}>▾</span>
              </div>
            )}

            {visibleDesktopKeys.includes("minPower") && (
              <div className="relative inline-flex items-center h-9 shrink-0">
                <select
                  value={minPower}
                  onChange={(e) => setMinPower(e.target.value)}
                  className={`block h-9 text-xs pl-8 pr-7 rounded-full border font-semibold cursor-pointer appearance-none transition-all duration-200 outline-none shadow-sm leading-none
                    ${minPower
                      ? "ev-bg-gradient text-white border-transparent shadow-emerald-200 shadow-md"
                      : "bg-white text-gray-600 border-gray-200 hover:border-emerald-300 hover:shadow-md"
                    }`}
                >
                  <option value="">Any Power</option>
                  <option value="7.4">7.4 kW+</option>
                  <option value="22">22 kW+</option>
                  <option value="50">50 kW+</option>
                  <option value="100">100 kW+</option>
                </select>
                <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center z-10">
                  <i className={`fa-solid fa-plug text-[11px] leading-none ${minPower ? "ev-icon-css-white" : "ev-icon-css-gradient"}`} />
                </span>
                <span className={`pointer-events-none absolute inset-y-0 right-2.5 flex items-center text-[10px] leading-none ${minPower ? "text-white" : "text-gray-400"}`}>▾</span>
              </div>
            )}

            {visibleDesktopKeys.includes("minRating") && (
              <div className="relative inline-flex items-center h-9 shrink-0">
                <select
                  value={minRating}
                  onChange={(e) => setMinRating(e.target.value)}
                  className={`block h-9 text-xs pl-8 pr-7 rounded-full border font-semibold cursor-pointer appearance-none transition-all duration-200 outline-none shadow-sm leading-none
                    ${minRating
                      ? "ev-bg-gradient text-white border-transparent shadow-emerald-200 shadow-md"
                      : "bg-white text-gray-600 border-gray-200 hover:border-emerald-300 hover:shadow-md"
                    }`}
                >
                  <option value="">Any Rating</option>
                  <option value="3">3+ Stars</option>
                  <option value="4">4+ Stars</option>
                  <option value="4.5">4.5+ Stars</option>
                </select>
                <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center z-10">
                  <i className={`fa-solid fa-star text-[11px] leading-none ${minRating ? "ev-icon-css-white" : "ev-icon-css-gradient"}`} />
                </span>
                <span className={`pointer-events-none absolute inset-y-0 right-2.5 flex items-center text-[10px] leading-none ${minRating ? "text-white" : "text-gray-400"}`}>▾</span>
              </div>
            )}

            {visibleDesktopKeys.includes("sortBy") && (
              <div className="relative inline-flex items-center h-9 shrink-0">
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  className={`block h-9 text-xs pl-8 pr-7 rounded-full border font-semibold cursor-pointer appearance-none transition-all duration-200 outline-none shadow-sm leading-none
                    ${sortBy !== "rating"
                      ? "ev-bg-gradient text-white border-transparent shadow-emerald-200 shadow-md"
                      : "bg-white text-gray-600 border-gray-200 hover:border-emerald-300 hover:shadow-md"
                    }`}
                >
                  <option value="rating">Top Rated</option>
                  <option value="newest">Newest First</option>
                </select>
                <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center z-10">
                  <i className={`fa-solid fa-arrow-up-wide-short text-[11px] leading-none ${sortBy !== "rating" ? "ev-icon-css-white" : "ev-icon-css-gradient"}`} />
                </span>
                <span className={`pointer-events-none absolute inset-y-0 right-2.5 flex items-center text-[10px] leading-none ${sortBy !== "rating" ? "text-white" : "text-gray-400"}`}>▾</span>
              </div>
            )}
          </div>

          {/* Pinned Location pill on far right */}
          <button
            ref={desktopLocationBtnRef}
            onClick={() => setShowLocationCard(true)}
            className="text-xs px-3.5 h-9 rounded-full border border-gray-200 bg-white text-gray-600 hover:border-emerald-300 hover:text-teal-500 hover:shadow-md font-semibold inline-flex items-center gap-1.5 shadow-sm transition-all active:scale-95 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <i className="fa-solid fa-location-crosshairs text-[11px] ev-icon-css-gradient leading-none" />
            <span>
              {locationStatus === "granted" && userLoc
                ? "Near You"
                : city
                  ? city
                  : "Set Location"}
            </span>
          </button>
        </div>

        {/* Count row */}
        <div
          className="flex items-center justify-between flex-nowrap gap-2 mb-6 pt-1
                        animate-[fadeInUp_0.5s_ease_forwards]"
        >
          <p className="text-gray-400 text-sm truncate min-w-0">
            Showing{" "}
            <span className="ev-text-gradient font-semibold">
              {filteredStations.length}
            </span>
            {totalStations > filteredStations.length && (
              <>
                {" "}of{" "}
                <span className="text-gray-600 font-semibold">{totalStations}</span>
              </>
            )}{" "}
            stations
          </p>

          {activeFilterCount > 0 && (
            <button
              onClick={resetFilters}
              className="text-xs font-semibold text-rose-500 hover:text-rose-600 inline-flex items-center gap-1 shrink-0 whitespace-nowrap cursor-pointer"
            >
              <i className="fa-solid fa-xmark text-[11px] leading-none" />
              Clear filters
            </button>
          )}
        </div>

        {/* Fallback notice if location was declined */}
        {gpsError && (
          <div className="mb-5 flex items-center justify-between gap-3 bg-amber-50 border border-amber-200 text-amber-700 text-xs font-medium px-4 py-2.5 rounded-xl">
            <span>{gpsError}</span>
            <button
              onClick={() => setGpsError("")}
              aria-label="Dismiss message"
              className="text-amber-500 hover:text-amber-700 shrink-0"
            >
              <i className="fa-solid fa-xmark" />
            </button>
          </div>
        )}

        {/* Station Cards */}
        <div className="space-y-4 transition-opacity duration-200">
          {locationStatus === "checking" || locationStatus === "requesting" || (loading && page === 1 && filteredStations.length === 0) ? (
            <EVLoader label="Finding Nearby Stations..." className="py-20" />
          ) : filteredStations.length > 0 ? (
            <>
              {filteredStations.map((station, index) => (
                <div
                  key={station._id}
                  className="opacity-0 animate-[fadeInUp_0.4s_ease_forwards]
                             hover:-translate-y-0.5 transition-transform duration-200"
                  style={{ animationDelay: `${Math.min(index, 10) * 35}ms` }}
                >
                  <StationCard
                    station={station}
                    onClick={() => navigate(`/stations/${station._id}`)}
                  />
                </div>
              ))}

              {/* Show 10 more stations pagination */}
              {hasMore && (() => {
                const remaining = Math.max(totalStations - filteredStations.length, 0);
                const nextBatch = remaining > 0 ? Math.min(PAGE_SIZE, remaining) : PAGE_SIZE;
                return (
                  <div className="pt-4 flex justify-center">
                    <button
                      onClick={() => setPage((p) => p + 1)}
                      disabled={loadingMore}
                      className="px-6 py-3 rounded-xl text-sm font-semibold
                                 bg-white border border-gray-200 text-gray-700
                                 hover:border-emerald-400 hover:text-teal-500 hover:shadow-md
                                 active:scale-95 transition-all duration-200 disabled:opacity-60 cursor-pointer"
                    >
                      {loadingMore
                        ? "Loading more..."
                        : `Show ${nextBatch} More Station${nextBatch !== 1 ? "s" : ""}`}
                    </button>
                  </div>
                );
              })()}
            </>
          ) : (
            <div
              className="flex flex-col items-center justify-center py-24 text-center
                            animate-[fadeInUp_0.3s_ease_forwards]"
            >
              <div
                className="w-16 h-16 rounded-2xl bg-white border border-gray-200
                              shadow-sm flex items-center justify-center mb-4"
              >
                <svg
                  className="w-7 h-7 text-gray-300"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={1.5}
                    d="M21 21l-4.35-4.35M17 11A6 6 0 1 1 5 11a6 6 0 0 1 12 0z"
                  />
                </svg>
              </div>
              <p className="text-gray-600 font-semibold">No stations found</p>
              <p className="text-gray-400 text-sm mt-1">
                Try a different search term
              </p>
              <button
                onClick={() => setSearch("")}
                className="mt-4 px-4 py-2 rounded-xl text-sm font-medium
                           ev-bg-gradient
                           text-white shadow-sm
                           hover:shadow-md hover:scale-105 active:scale-95
                           transition-all duration-200"
              >
                Clear Search
              </button>
            </div>
          )}
        </div>
      </div>

      {/* ── Responsive Filter Sheet (bottom sheet on mobile, centered modal card on desktop) ── */}
      {showMobileFilters && (
        <div className="fixed inset-0 z-[10001] flex items-end sm:items-center sm:justify-center sm:p-4">
          {/* Backdrop */}
          <div
            onClick={() => setShowMobileFilters(false)}
            className="absolute inset-0 bg-slate-950/45 backdrop-blur-[2px]"
          />

          {/* Sheet / Modal Card */}
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Filter charging stations"
            className="sheet-slide-up sm:animate-[fadeInUp_0.22s_ease_forwards] relative w-full sm:max-w-lg max-h-[85vh] bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl flex flex-col overflow-hidden"
          >
            {/* Drag handle (mobile only) + header */}
            <div className="pt-3 sm:pt-5 pb-3 px-5 sm:px-6 border-b border-gray-100 shrink-0">
              <div className="sm:hidden w-10 h-1 rounded-full bg-gray-200 mx-auto mb-3" />
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <h2 className="text-base font-bold text-gray-900">Filters</h2>
                  {activeFilterCount > 0 && (
                    <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-teal-500 text-[11px] font-bold">
                      {activeFilterCount} active
                    </span>
                  )}
                </div>
                <button
                  onClick={() => setShowMobileFilters(false)}
                  aria-label="Close filters"
                  className="w-8 h-8 rounded-full bg-gray-100 text-gray-500 flex items-center justify-center active:scale-95 transition"
                >
                  <i className="fa-solid fa-xmark text-sm leading-none" />
                </button>
              </div>
            </div>

            {/* Scrollable filter sections */}
            <div className="overflow-y-auto px-5 py-5 space-y-6 flex-1">
              {/* Charger Type */}
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-gray-400 mb-2.5">
                  Charger Type
                </p>
                <div className="flex flex-wrap gap-2">
                  {[
                    { value: "", label: "All Types" },
                    { value: "CCS", label: "CCS" },
                    { value: "CHAdeMO", label: "CHAdeMO" },
                    { value: "Type 2", label: "Type 2" },
                    { value: "AC", label: "AC" },
                    { value: "DC", label: "DC" },
                  ].map((opt) => (
                    <button
                      key={opt.value || "all"}
                      onClick={() => setChargerType(opt.value)}
                      className={`px-3.5 h-9 rounded-full text-xs font-semibold border transition-all active:scale-95
                        ${chargerType === opt.value
                          ? "ev-bg-gradient text-white border-transparent shadow-sm"
                          : "bg-gray-50 text-gray-600 border-gray-200"
                        }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Minimum Power */}
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-gray-400 mb-2.5">
                  Minimum Power
                </p>
                <div className="flex flex-wrap gap-2">
                  {[
                    { value: "", label: "Any Power" },
                    { value: "7.4", label: "7.4 kW+" },
                    { value: "22", label: "22 kW+" },
                    { value: "50", label: "50 kW+" },
                    { value: "100", label: "100 kW+" },
                  ].map((opt) => (
                    <button
                      key={opt.value || "any"}
                      onClick={() => setMinPower(opt.value)}
                      className={`px-3.5 h-9 rounded-full text-xs font-semibold border transition-all active:scale-95
                        ${minPower === opt.value
                          ? "ev-bg-gradient text-white border-transparent shadow-sm"
                          : "bg-gray-50 text-gray-600 border-gray-200"
                        }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Minimum Rating */}
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-gray-400 mb-2.5">
                  Minimum Rating
                </p>
                <div className="flex flex-wrap gap-2">
                  {[
                    { value: "", label: "Any Rating" },
                    { value: "3", label: "3+" },
                    { value: "4", label: "4+" },
                    { value: "4.5", label: "4.5+" },
                  ].map((opt) => (
                    <button
                      key={opt.value || "any"}
                      onClick={() => setMinRating(opt.value)}
                      className={`px-3.5 h-9 rounded-full text-xs font-semibold border inline-flex items-center gap-1.5 transition-all active:scale-95
                        ${minRating === opt.value
                          ? "ev-bg-gradient text-white border-transparent shadow-sm"
                          : "bg-gray-50 text-gray-600 border-gray-200"
                        }`}
                    >
                      {opt.value && (
                        <i className={`fa-solid fa-star text-[10px] leading-none ${minRating === opt.value ? "text-white" : "text-amber-400"}`} />
                      )}
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Sort By */}
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-gray-400 mb-2.5">
                  Sort By
                </p>
                <div className="flex flex-wrap gap-2">
                  {[
                    { value: "rating", label: "Top Rated" },
                    { value: "newest", label: "Newest First" },
                  ].map((opt) => (
                    <button
                      key={opt.value}
                      onClick={() => setSortBy(opt.value)}
                      className={`px-3.5 h-9 rounded-full text-xs font-semibold border transition-all active:scale-95
                        ${sortBy === opt.value
                          ? "ev-bg-gradient text-white border-transparent shadow-sm"
                          : "bg-gray-50 text-gray-600 border-gray-200"
                        }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Quick Toggles */}
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-gray-400 mb-2.5">
                  Station Status
                </p>
                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={() => setAvailable((p) => !p)}
                    className={`px-3.5 h-9 rounded-full text-xs font-semibold border inline-flex items-center gap-1.5 transition-all active:scale-95
                      ${available
                        ? "ev-bg-gradient text-white border-transparent shadow-sm"
                        : "bg-gray-50 text-gray-600 border-gray-200"
                      }`}
                  >
                    <i className={`fa-solid fa-circle-check text-[11px] leading-none ${available ? "ev-icon-css-white" : "ev-icon-css-gradient"}`} />
                    Available Now
                  </button>
                  <button
                    onClick={() => setVerified((p) => !p)}
                    className={`px-3.5 h-9 rounded-full text-xs font-semibold border inline-flex items-center gap-1.5 transition-all active:scale-95
                      ${verified
                        ? "ev-bg-gradient text-white border-transparent shadow-sm"
                        : "bg-gray-50 text-gray-600 border-gray-200"
                      }`}
                  >
                    <i className={`fa-solid fa-shield-halved text-[11px] leading-none ${verified ? "ev-icon-css-white" : "ev-icon-css-gradient"}`} />
                    Verified Only
                  </button>
                </div>
              </div>
            </div>

            {/* Sticky Footer CTA (Airbnb pattern: Reset All + live result count) */}
            <div className="px-5 py-4 border-t border-gray-100 bg-white flex items-center gap-3 shrink-0">
              <button
                onClick={resetFilters}
                disabled={activeFilterCount === 0}
                className="px-4 py-3 rounded-xl text-sm font-semibold text-gray-600 border border-gray-200 disabled:opacity-40 active:scale-95 transition"
              >
                Reset All
              </button>
              <button
                onClick={() => setShowMobileFilters(false)}
                className="flex-1 py-3 rounded-xl text-sm font-semibold text-white ev-bg-gradient shadow-md active:scale-95 transition"
              >
                {loading
                  ? "Updating..."
                  : `Show ${filteredStations.length} station${filteredStations.length !== 1 ? "s" : ""}`}
              </button>
            </div>
          </div>
        </div>
      )}
      {/* ── Soft GPS Pre-Permission Card (shown in-context on /stations before Chrome's native prompt) ── */}
      {showLocationCard && (
        <div className="fixed inset-0 z-[10002] flex items-center justify-center px-4">
          <div
            onClick={() => {
              setShowLocationCard(false);
              if (locationStatus === "prompt") setLocationStatus("denied");
            }}
            className="absolute inset-0 bg-slate-950/50 backdrop-blur-[2px]"
          />

          <div
            role="dialog"
            aria-modal="true"
            aria-label="Enable location for nearby charging stations"
            className="relative w-full max-w-md bg-white rounded-3xl border border-gray-100 shadow-2xl p-6 sm:p-7 text-center animate-[fadeInUp_0.25s_ease_forwards]"
          >
            <div className="w-14 h-14 mx-auto mb-4 rounded-2xl ev-bg-gradient flex items-center justify-center shadow-lg shadow-emerald-200/70">
              <i className="fa-solid fa-location-crosshairs text-white text-xl leading-none" />
            </div>

            <h2 className="text-xl font-bold text-gray-900">
              Find Chargers Near You
            </h2>
            <p className="text-sm text-gray-500 mt-2 leading-relaxed">
              Share your location to load nearby stations faster without fetching all 1,295+ listings across India.
            </p>

            <button
              onClick={requestGPS}
              className="mt-6 w-full py-3.5 rounded-xl text-sm font-semibold text-white
                         ev-bg-gradient
                         shadow-md shadow-emerald-200/60
                         hover:brightness-105 active:scale-[0.98] transition-all cursor-pointer"
            >
              Use My Location
            </button>

            <div className="mt-5 pt-5 border-t border-gray-100">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-gray-400 mb-3">
                Or pick a city instead
              </p>
              <div className="flex flex-wrap justify-center gap-2">
                {FALLBACK_CITIES.map((c) => (
                  <button
                    key={c}
                    onClick={() => selectFallbackCity(c)}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-all cursor-pointer active:scale-95
                      ${city === c
                        ? "ev-bg-gradient text-white border-transparent"
                        : "bg-gray-50 text-gray-600 border-gray-200 hover:border-emerald-300 hover:text-teal-500"
                      }`}
                  >
                    {c}
                  </button>
                ))}
              </div>
            </div>

            <button
              onClick={() => {
                setShowLocationCard(false);
                if (locationStatus === "prompt") setLocationStatus("denied");
              }}
              className="mt-5 text-xs font-medium text-gray-400 hover:text-gray-600 transition cursor-pointer"
            >
              Skip for now
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default StationList;
