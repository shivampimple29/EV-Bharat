import { useEffect, useState, useRef } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import StationCard from "./StationCard";
import EVLoader from "../EVLoader";

function StationList() {
  const navigate = useNavigate();

  const [filteredStations, setFilteredStations] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [searchFocused, setSearchFocused] = useState(false);
  const [userLoc, setUserLoc] = useState(null);
  const [searchParams] = useSearchParams();
  const query = searchParams.get("q") || "";
  const debounceRef = useRef(null);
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

  const activeFilterCount =
    (chargerType ? 1 : 0) +
    (minPower ? 1 : 0) +
    (minRating ? 1 : 0) +
    (available ? 1 : 0) +
    (verified ? 1 : 0) +
    (sortBy !== "rating" ? 1 : 0);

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

  // ── Get GPS once on mount ─────────────────────────────────────────
  useEffect(() => {
    navigator.geolocation?.getCurrentPosition(
      (pos) => setUserLoc({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
      () => setUserLoc(null)
    );
  }, []);

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);

    debounceRef.current = setTimeout(async () => {
      setLoading(true);
      try {
        const token = localStorage.getItem("token");

        // ── Build params — filters always sent regardless of mode ─────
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

        // ── GPS coords injected into same endpoint ────────────────────
        if (userLoc && !search.trim()) {
          params.set("lat", userLoc.lat);
          params.set("lng", userLoc.lng);
          params.set("radius", "200000");
        }

        const response = await fetch(
          `https://ev-bharat-backend-j5s4.onrender.com/api/stations?${params}`,
          { headers: { Authorization: `Bearer ${token}` } }
        );
        const data = await response.json();
        if (data && data.stations) {
          setFilteredStations(data.stations);
        }
      } catch (error) {
        console.error("Error fetching stations:", error);
      } finally {
        setLoading(false);
        setHasLoadedOnce(true);
      }
    }, search.trim() ? 400 : 0);

    return () => clearTimeout(debounceRef.current);
  }, [search, userLoc, chargerType, minPower, available, verified, minRating, city, state, sortBy]);
  if (loading && !hasLoadedOnce) {
    return <EVLoader fullScreen label="Loading Charging Stations..." />;
  }

  return (
    <div className="min-h-screen bg-gray-50 py-14 px-6">
      <div className="max-w-5xl mx-auto">
        {/* Heading — stays on a single line across every screen size (including narrow phones) */}
        <div className="mb-8 animate-[fadeInUp_0.4s_ease_forwards]">
          <h1 className="text-[clamp(1.3rem,6.2vw,1.875rem)] sm:text-3xl font-bold text-gray-900 whitespace-nowrap leading-tight">
            EV Charging{" "}
            <span
              className="bg-gradient-to-br from-teal-500 to-emerald-400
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
                          bg-gradient-to-br from-teal-500 to-emerald-400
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
                            ${searchFocused ? "text-emerald-500 scale-110" : "text-gray-400"}`}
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

        {/* ── Mobile Filter Trigger + Quick Chips (Airbnb/Zomato pattern — zero hidden filters!) ── */}
        <div className="flex sm:hidden items-center flex-wrap gap-2 my-2">
          <button
            onClick={() => setShowMobileFilters(true)}
            className={`text-xs px-3.5 h-9 rounded-full border font-semibold inline-flex items-center gap-2 shadow-sm transition-all duration-200 active:scale-95
              ${activeFilterCount > 0
                ? "bg-gradient-to-br from-teal-500 to-emerald-400 text-white border-transparent shadow-emerald-200 shadow-md"
                : "bg-white text-gray-700 border-gray-200"
              }`}
          >
            <i className={`fa-solid fa-sliders text-[11px] leading-none ${activeFilterCount > 0 ? "text-white" : "text-teal-500"}`} />
            <span>Filters</span>
            {activeFilterCount > 0 && (
              <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-white text-emerald-600 text-[10px] font-bold inline-flex items-center justify-center leading-none">
                {activeFilterCount}
              </span>
            )}
          </button>

          <button
            onClick={() => setAvailable((p) => !p)}
            className={`text-xs px-3 h-9 rounded-full border font-semibold inline-flex items-center gap-1.5 shadow-sm transition-all duration-200 active:scale-95 leading-none
              ${available
                ? "bg-gradient-to-br from-teal-500 to-emerald-400 text-white border-transparent shadow-emerald-200 shadow-md"
                : "bg-white text-gray-500 border-gray-200"
              }`}
          >
            <i className={`fa-solid fa-circle-check text-[11px] leading-none ${available ? "text-white" : "text-teal-500"}`} />
            <span>Available</span>
          </button>

          <button
            onClick={() => setVerified((p) => !p)}
            className={`text-xs px-3 h-9 rounded-full border font-semibold inline-flex items-center gap-1.5 shadow-sm transition-all duration-200 active:scale-95 leading-none
              ${verified
                ? "bg-gradient-to-br from-teal-500 to-emerald-400 text-white border-transparent shadow-emerald-200 shadow-md"
                : "bg-white text-gray-500 border-gray-200"
              }`}
          >
            <i className={`fa-solid fa-shield-halved text-[11px] leading-none ${verified ? "text-white" : "text-teal-500"}`} />
            <span>Verified</span>
          </button>

          {activeFilterCount > 0 && (
            <button
              onClick={resetFilters}
              className="text-xs px-3 h-9 rounded-full border border-rose-200 text-rose-500 bg-white font-semibold inline-flex items-center gap-1 shadow-sm active:scale-95 transition-all"
            >
              <i className="fa-solid fa-xmark text-[11px] leading-none" />
              <span>Reset</span>
            </button>
          )}
        </div>

        {/* ── Desktop & Tablet Filter Bar ───────────────────────────────────────────── */}
        <div className="hidden sm:flex items-center flex-wrap gap-2 my-2">

          {/* Charger Type */}
          <div className="relative inline-flex items-center h-9">
            <select
              value={chargerType}
              onChange={(e) => setChargerType(e.target.value)}
              className={`block h-9 text-xs pr-7 rounded-full border font-semibold cursor-pointer appearance-none
        transition-all duration-200 outline-none shadow-sm leading-none
        ${chargerType
                  ? "pl-3.5 bg-gradient-to-br from-teal-500 to-emerald-400 text-white border-transparent shadow-emerald-200 shadow-md"
                  : "pl-8 bg-white text-gray-500 border-gray-200 hover:border-emerald-400 hover:shadow-md"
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
                <i className="fa-solid fa-bolt text-[11px] leading-none text-teal-500" />
              </span>
            )}
            <span className={`pointer-events-none absolute inset-y-0 right-2.5 flex items-center text-[10px] leading-none
      ${chargerType ? "text-white" : "text-gray-400"}`}>▾</span>
          </div>

          {/* Min Power */}
          <div className="relative inline-flex items-center h-9">
            <select
              value={minPower}
              onChange={(e) => setMinPower(e.target.value)}
              className={`block h-9 text-xs pl-8 pr-7 rounded-full border font-semibold cursor-pointer appearance-none
        transition-all duration-200 outline-none shadow-sm leading-none
        ${minPower
                  ? "bg-gradient-to-br from-teal-500 to-emerald-400 text-white border-transparent shadow-emerald-200 shadow-md"
                  : "bg-white text-gray-500 border-gray-200 hover:border-emerald-400 hover:shadow-md"
                }`}
            >
              <option value="">Any Power</option>
              <option value="7.4">7.4 kW+</option>
              <option value="22">22 kW+</option>
              <option value="50">50 kW+ (Fast)</option>
              <option value="100">100 kW+ (Ultra Fast)</option>
            </select>
            <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center z-10">
              <i className={`fa-solid fa-plug text-[11px] leading-none ${minPower ? "text-white" : "text-teal-500"}`} />
            </span>
            <span className={`pointer-events-none absolute inset-y-0 right-2.5 flex items-center text-[10px] leading-none
      ${minPower ? "text-white" : "text-gray-400"}`}>▾</span>
          </div>

          {/* Min Rating */}
          <div className="relative inline-flex items-center h-9">
            <select
              value={minRating}
              onChange={(e) => setMinRating(e.target.value)}
              className={`block h-9 text-xs pl-8 pr-7 rounded-full border font-semibold cursor-pointer appearance-none
        transition-all duration-200 outline-none shadow-sm leading-none
        ${minRating
                  ? "bg-gradient-to-br from-teal-500 to-emerald-400 text-white border-transparent shadow-emerald-200 shadow-md"
                  : "bg-white text-gray-500 border-gray-200 hover:border-emerald-400 hover:shadow-md"
                }`}
            >
              <option value="">Any Rating</option>
              <option value="3">3⭐ & above</option>
              <option value="4">4⭐ & above</option>
              <option value="4.5">4.5⭐ & above</option>
            </select>
            <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center z-10">
              <i className={`fa-solid fa-star text-[11px] leading-none ${minRating ? "text-white" : "text-teal-500"}`} />
            </span>
            <span className={`pointer-events-none absolute inset-y-0 right-2.5 flex items-center text-[10px] leading-none
      ${minRating ? "text-white" : "text-gray-400"}`}>▾</span>
          </div>

          {/* Sort By */}
          <div className="relative inline-flex items-center h-9">
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className={`block h-9 text-xs pl-8 pr-7 rounded-full border font-semibold cursor-pointer appearance-none
        transition-all duration-200 outline-none shadow-sm leading-none
        ${sortBy !== "rating"
                  ? "bg-gradient-to-br from-teal-500 to-emerald-400 text-white border-transparent shadow-emerald-200 shadow-md"
                  : "bg-white text-gray-500 border-gray-200 hover:border-emerald-400 hover:shadow-md"
                }`}
            >
              <option value="rating">Top Rated</option>
              <option value="newest">Newest First</option>
            </select>
            <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center z-10">
              <i className={`fa-solid fa-arrow-up-wide-short text-[11px] leading-none ${sortBy !== "rating" ? "text-white" : "text-teal-500"}`} />
            </span>
            <span className={`pointer-events-none absolute inset-y-0 right-2.5 flex items-center text-[10px] leading-none
      ${sortBy !== "rating" ? "text-white" : "text-gray-400"}`}>▾</span>
          </div>

          {/* Available Now */}
          <button
            onClick={() => setAvailable((p) => !p)}
            className={`text-xs px-3.5 h-9 rounded-full border font-semibold
      transition-all duration-200 inline-flex items-center justify-center gap-1.5 shadow-sm leading-none
      ${available
                ? "bg-gradient-to-br from-teal-500 to-emerald-400 text-white border-transparent shadow-emerald-200 shadow-md scale-[1.04]"
                : "bg-white text-gray-500 border-gray-200 hover:border-emerald-400 hover:shadow-md"
              }`}
          >
            <i className={`fa-solid fa-circle-check text-[12px] leading-none ${available ? "text-white" : "text-teal-500"}`} />
            <span>Available Now</span>
          </button>

          {/* Verified Only */}
          <button
            onClick={() => setVerified((p) => !p)}
            className={`text-xs px-3.5 h-9 rounded-full border font-semibold
      transition-all duration-200 inline-flex items-center justify-center gap-1.5 shadow-sm leading-none
      ${verified
                ? "bg-gradient-to-br from-teal-500 to-emerald-400 text-white border-transparent shadow-emerald-200 shadow-md scale-[1.04]"
                : "bg-white text-gray-500 border-gray-200 hover:border-emerald-400 hover:shadow-md"
              }`}
          >
            <i className={`fa-solid fa-shield-halved text-[12px] leading-none ${verified ? "text-white" : "text-teal-500"}`} />
            <span>Verified Only</span>
          </button>

          {/* Reset — only visible when any filter is active */}
          {activeFilterCount > 0 && (
            <button
              onClick={resetFilters}
              className="text-xs px-3.5 h-9 rounded-full border border-rose-300 text-rose-400
        bg-white hover:bg-rose-50 hover:text-rose-500 font-semibold
        transition-all duration-200 inline-flex items-center gap-1.5 shadow-sm"
            >
              <i className="fa-solid fa-xmark text-[11px] leading-none" />
              <span>Reset</span>
            </button>
          )}

        </div>


        {/* Count */}
        <div
          className="flex items-center justify-between mb-6
                        animate-[fadeInUp_0.5s_ease_forwards]"
        >
          <p className="text-gray-400 text-sm">
            Showing{" "}
            <span className="text-emerald-600 font-semibold">
              {filteredStations.length}
            </span>{" "}
            stations
          </p>
        </div>

        {/* Station Cards */}
        <div
          className={`space-y-4 transition-all duration-300
                     "opacity-100 translate-y-0"
            }`}
        >
          {filteredStations.length > 0 ? (
            filteredStations.map((station, index) => (
              <div
                key={station._id}
                className="opacity-0 animate-[fadeInUp_0.4s_ease_forwards]
                           hover:-translate-y-0.5 transition-transform duration-200"
                style={{ animationDelay: `${index * 35}ms` }}
              >
                <StationCard
                  station={station}
                  onClick={() => navigate(`/stations/${station._id}`)}
                />
              </div>
            ))
          ) : (
            <div
              className="flex flex-col items-center justify-center py-24 text-center
                            animate-[fadeInUp_0.3s_ease_forwards]"
            >
              <div
                className="w-16 h-16 rounded-2xl bg-white border border-gray-200
                              shadow-sm flex items-center justify-center mb-4
                              animate-pulse"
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
                           bg-gradient-to-br from-teal-500 to-emerald-400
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

      {/* ── Mobile Filter Bottom Sheet (all 6 filters visible & thumb-friendly) ── */}
      {showMobileFilters && (
        <div className="sm:hidden fixed inset-0 z-[10001] flex items-end">
          {/* Backdrop */}
          <div
            onClick={() => setShowMobileFilters(false)}
            className="absolute inset-0 bg-slate-950/45 backdrop-blur-[2px]"
          />

          {/* Sheet */}
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Filter charging stations"
            className="sheet-slide-up relative w-full max-h-[85vh] bg-white rounded-t-3xl shadow-2xl flex flex-col overflow-hidden"
          >
            {/* Drag handle + header */}
            <div className="pt-3 pb-3 px-5 border-b border-gray-100 shrink-0">
              <div className="w-10 h-1 rounded-full bg-gray-200 mx-auto mb-3" />
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <h2 className="text-base font-bold text-gray-900">Filters</h2>
                  {activeFilterCount > 0 && (
                    <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-600 text-[11px] font-bold">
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
                          ? "bg-gradient-to-br from-teal-500 to-emerald-400 text-white border-transparent shadow-sm"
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
                          ? "bg-gradient-to-br from-teal-500 to-emerald-400 text-white border-transparent shadow-sm"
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
                          ? "bg-gradient-to-br from-teal-500 to-emerald-400 text-white border-transparent shadow-sm"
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
                          ? "bg-gradient-to-br from-teal-500 to-emerald-400 text-white border-transparent shadow-sm"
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
                        ? "bg-gradient-to-br from-teal-500 to-emerald-400 text-white border-transparent shadow-sm"
                        : "bg-gray-50 text-gray-600 border-gray-200"
                      }`}
                  >
                    <i className={`fa-solid fa-circle-check text-[11px] leading-none ${available ? "text-white" : "text-teal-500"}`} />
                    Available Now
                  </button>
                  <button
                    onClick={() => setVerified((p) => !p)}
                    className={`px-3.5 h-9 rounded-full text-xs font-semibold border inline-flex items-center gap-1.5 transition-all active:scale-95
                      ${verified
                        ? "bg-gradient-to-br from-teal-500 to-emerald-400 text-white border-transparent shadow-sm"
                        : "bg-gray-50 text-gray-600 border-gray-200"
                      }`}
                  >
                    <i className={`fa-solid fa-shield-halved text-[11px] leading-none ${verified ? "text-white" : "text-teal-500"}`} />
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
                className="flex-1 py-3 rounded-xl text-sm font-semibold text-white bg-gradient-to-br from-teal-500 to-emerald-400 shadow-md active:scale-95 transition"
              >
                {loading
                  ? "Updating..."
                  : `Show ${filteredStations.length} station${filteredStations.length !== 1 ? "s" : ""}`}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default StationList;
