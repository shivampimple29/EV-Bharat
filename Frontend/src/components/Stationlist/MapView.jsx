import mapboxgl from "mapbox-gl";
import "mapbox-gl/dist/mapbox-gl.css";
import {
  useEffect,
  useRef,
  useState,
  useCallback,
  forwardRef,
  useImperativeHandle,
} from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faBolt,
  faMap,
  faSatellite,
  faLightbulb,
  faLocationCrosshairs,
  faPlus,
  faMinus,
} from "@fortawesome/free-solid-svg-icons";
import EVLoader from "../EVLoader";
import { evToast } from "../EVToast";
import {
  haversineMeters,
  calculateBearing,
  closestPointOnRoute,
  parseMapboxStep,
} from "./navHelpers";
import {
  findBufferPointOnRoute,
  matchesStationFilter,
  enrichRouteStations,
} from "./evTripHelpers";
import { getTopDownVehicleSvg } from "./vehicleSpriteSvg";

// Exact FontAwesome bolt geometry for map markers (100% consistent with Navbar/Hero logo)
const [BOLT_W, BOLT_H, , , BOLT_PATH] = faBolt.icon;
const BOLT_SVG = `<svg width="13" height="15" viewBox="0 0 ${BOLT_W} ${BOLT_H}" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="${BOLT_PATH}" fill="#ffffff"/></svg>`;

mapboxgl.accessToken = import.meta.env.VITE_MAPBOX_TOKEN;

const MAP_STYLES = [
  { key: "streets", label: "Streets", icon: faMap, url: "mapbox://styles/mapbox/streets-v11" },
  { key: "satellite", label: "Satellite", icon: faSatellite, url: "mapbox://styles/mapbox/satellite-streets-v12" },
  { key: "light", label: "Light", icon: faLightbulb, url: "mapbox://styles/mapbox/light-v11" },
];

// ─── Persistent live vehicle marker (replaces blue dot with chosen EV sprite) ──
// IMPORTANT: Never set `position: relative` on the root element passed to mapboxgl.Marker —
// Mapbox GL relies on `.mapboxgl-marker { position: absolute; top: 0; left: 0 }`!
const createUserVehicleEl = (profile, isNavigating = false, onTap = null) => {
  const el = document.createElement("div");
  el.title = "Tap to customize your EV in Virtual Garage";
  el.style.cssText =
    "width:54px;height:76px;display:flex;align-items:center;justify-content:center;cursor:pointer;pointer-events:auto;z-index:25;";
  const silhouette = profile?.avatarStyle === "arrow" ? "arrow" : profile?.silhouette || "suv";
  const colorId = profile?.colorId || "teal";
  const customPaint = profile?.customPaint || null;
  el.innerHTML = `
    <span style="position:relative;width:54px;height:76px;display:flex;align-items:center;justify-content:center;pointer-events:none;">
      <span data-role="pulse" class="animate-ping" style="position:absolute;top:50%;left:50%;width:38px;height:38px;margin-top:-13px;margin-left:-19px;border-radius:9999px;background:rgba(20,184,166,0.28);pointer-events:none;"></span>
      <span data-role="vehicle-sprite" style="position:relative;display:flex;align-items:center;justify-content:center;pointer-events:none;">
        ${getTopDownVehicleSvg(silhouette, colorId, { isNavigating, customPaint })}
      </span>
    </span>
  `;
  if (onTap) {
    el.addEventListener("click", (e) => {
      e.stopPropagation();
      onTap();
    });
  }
  return el;
};

const mkStationDot = () => {
  const wrapper = document.createElement("div");
  wrapper.style.cssText = "cursor:pointer;";
  const dot = document.createElement("div");
  dot.className = "ev-map-marker";
  dot.dataset.role = "marker-dot";
  dot.style.cssText =
    "width:32px;height:32px;background:linear-gradient(135deg,#14b8a6 0%,#2dd4a8 20%,#18a59b 40%,#0f7a8a 60%,#0e4e73 80%,#0f2557 100%);background-origin:border-box;background-repeat:no-repeat;border:2.5px solid white;border-radius:50%;display:flex;align-items:center;justify-content:center;box-shadow:0 3px 10px rgba(15,37,87,0.35);";
  dot.innerHTML = BOLT_SVG;
  wrapper.appendChild(dot);
  return wrapper;
};

const mkDestPin = () => {
  const el = document.createElement("div");
  el.style.cssText =
    "width:28px;height:28px;background:#ef4444;border:3px solid white;border-radius:50% 50% 50% 0;transform:rotate(-45deg);box-shadow:0 2px 8px rgba(0,0,0,0.3);";
  return el;
};

const mkSourcePin = () => {
  const el = document.createElement("div");
  el.style.cssText =
    "width:28px;height:28px;background:#14b8a6;border:3px solid white;border-radius:50% 50% 50% 0;transform:rotate(-45deg);box-shadow:0 2px 8px rgba(0,0,0,0.3);";
  return el;
};

const mkWaypointPin = (num) => {
  const el = document.createElement("div");
  el.style.cssText =
    "width:28px;height:28px;background:linear-gradient(135deg,#14b8a6 0%,#18a59b 45%,#0f7a8a 75%,#0f2557 100%);border:2.5px solid #ffffff;border-radius:9999px;display:flex;align-items:center;justify-content:center;color:#ffffff;font-size:12px;font-weight:800;box-shadow:0 4px 12px rgba(15,118,110,0.42);";
  el.textContent = String(num);
  return el;
};

const mkRangeBufferPin = (socPct) => {
  const el = document.createElement("div");
  el.style.cssText =
    "padding:4px 10px;border-radius:9999px;background:#ffffff;border:2px solid #0f7a8a;color:#0f2557;font-size:11px;font-weight:800;white-space:nowrap;box-shadow:0 4px 14px rgba(15,37,87,0.18);pointer-events:none;";
  el.textContent = `~${socPct}% left`;
  return el;
};

const geocode = async (query) => {
  const url = `https://api.mapbox.com/geocoding/v5/mapbox.places/${encodeURIComponent(
    query
  )}.json?country=IN&access_token=${mapboxgl.accessToken}`;
  const res = await fetch(url);
  const data = await res.json();
  if (!data.features?.length) {
    throw new Error(`Could not find "${query}". Try a more specific name.`);
  }
  const [lng, lat] = data.features[0].center;
  return { lat, lng, name: data.features[0].place_name };
};

/**
 * Full-bleed persistent Mapbox GL canvas with Google Maps-style floating controls.
 * Designed to stay mounted across station changes so Mapbox never reloads unnecessarily.
 */
const MapView = forwardRef(function MapView(
  {
    selectedStation = null,
    evProfile = null,
    mobileSheetOffset = 0,
    mobileSheetSnap = "half",
    onSelectStation,
    onStationsLoaded,
    onDirectionsUpdate,
    onPlannerUpdate,
    onOpenGarage,
  },
  ref
) {
  const mapContainer = useRef(null);
  const mapRef = useRef(null);

  const [mapLoaded, setMapLoaded] = useState(false);
  const [activeStyle, setActiveStyle] = useState("streets");
  const [showStylePicker, setShowStylePicker] = useState(false);
  const [userLocation, setUserLocation] = useState(null);
  const [isTrackingLive, setIsTrackingLive] = useState(false);
  const [followUser, setFollowUser] = useState(false);
  const [routeStationCount, setRouteStationCount] = useState(null);

  // Refs for persistent marker/layer control & latest callbacks
  const userMarkerRef = useRef(null);
  const watchIdRef = useRef(null);
  const followUserRef = useRef(false);
  const lastRerouteAtRef = useRef(0);
  const activeNavGeometryRef = useRef(null);
  const activeTripGeometryRef = useRef(null);
  const initialSpeedMpsRef = useRef(null);
  const navStepsRef = useRef([]);
  const currentStepIdxRef = useRef(0);
  const isNavigatingRef = useRef(false);
  const navOriginModeRef = useRef("directions"); // "directions" | "planner"
  const activeTripEndpointsRef = useRef(null); // { src: {lng,lat,name}, dst: {lng,lat,name}, waypoints: [...] }
  const plannerGpsOriginRef = useRef(null); // { lat, lng, label } exact GPS fix when user taps GPS in Plan Route
  const approachLineRef = useRef(null); // GeoJSON LineString connecting off-road car -> nearest road vertex
  const rangeMarkerRef = useRef(null);
  const waypointMarkersRef = useRef([]);
  const rawTripStationsRef = useRef([]);
  const offRouteStreakRef = useRef(0);
  const arrivedRef = useRef(false);
  const mobileStyleRef = useRef(null);
  const desktopStyleRef = useRef(null);
  const destMarkerRef = useRef(null);
  const sourcePinRef = useRef(null);
  const tripDestPinRef = useRef(null);
  const stationEntriesRef = useRef([]); // [{ id, marker, dot }]
  const routeStationEntriesRef = useRef([]); // [{ id, marker, dot }]
  const navActiveRef = useRef(false);
  const userLocationRef = useRef(null);
  const selectedStationRef = useRef(selectedStation);
  const onSelectStationRef = useRef(onSelectStation);
  const onStationsLoadedRef = useRef(onStationsLoaded);
  const onDirectionsUpdateRef = useRef(onDirectionsUpdate);
  const onPlannerUpdateRef = useRef(onPlannerUpdate);
  const onOpenGarageRef = useRef(onOpenGarage);
  const evProfileRef = useRef(evProfile);
  const lastCenteredIdRef = useRef(null);

  useEffect(() => {
    evProfileRef.current = evProfile;
  }, [evProfile]);
  useEffect(() => {
    onOpenGarageRef.current = onOpenGarage;
  }, [onOpenGarage]);

  useEffect(() => {
    selectedStationRef.current = selectedStation;
  }, [selectedStation]);
  useEffect(() => {
    onSelectStationRef.current = onSelectStation;
  }, [onSelectStation]);
  useEffect(() => {
    onStationsLoadedRef.current = onStationsLoaded;
  }, [onStationsLoaded]);
  useEffect(() => {
    onDirectionsUpdateRef.current = onDirectionsUpdate;
  }, [onDirectionsUpdate]);
  useEffect(() => {
    onPlannerUpdateRef.current = onPlannerUpdate;
  }, [onPlannerUpdate]);

  const getMapPadding = useCallback(() => {
    const isDesktop = window.innerWidth >= 1024;
    if (isDesktop) return { top: 80, bottom: 80, left: 430, right: 80 };
    return { top: 120, bottom: Math.min(mobileSheetOffset + 24, 340), left: 40, right: 40 };
  }, [mobileSheetOffset]);

  const highlightSelectedMarker = useCallback((stationId) => {
    stationEntriesRef.current.forEach(({ id, dot, marker }) => {
      if (id === stationId) {
        dot.classList.add("ev-map-marker-selected");
        marker.getElement().style.zIndex = "10";
      } else {
        dot.classList.remove("ev-map-marker-selected");
        marker.getElement().style.zIndex = "1";
      }
    });
    routeStationEntriesRef.current.forEach(({ id, dot, marker }) => {
      if (id === stationId) {
        dot.classList.add("ev-map-marker-selected");
        marker.getElement().style.zIndex = "10";
      } else {
        dot.classList.remove("ev-map-marker-selected");
        marker.getElement().style.zIndex = "2";
      }
    });
  }, []);

  const hideStationMarkers = useCallback(() => {
    stationEntriesRef.current.forEach(({ marker }) => {
      marker.getElement().style.display = "none";
    });
  }, []);

  const showStationMarkers = useCallback(() => {
    stationEntriesRef.current.forEach(({ marker }) => {
      marker.getElement().style.display = "";
    });
  }, []);

  const clearRouteStationMarkers = useCallback(() => {
    routeStationEntriesRef.current.forEach(({ marker }) => marker.remove());
    routeStationEntriesRef.current = [];
  }, []);

  const clearWaypointMarkers = useCallback(() => {
    waypointMarkersRef.current.forEach((m) => m.remove());
    waypointMarkersRef.current = [];
  }, []);

  const clearRangeMarker = useCallback(() => {
    if (rangeMarkerRef.current) {
      rangeMarkerRef.current.remove();
      rangeMarkerRef.current = null;
    }
  }, []);

  const updateRangeMarker = useCallback(
    (coords, profile) => {
      clearRangeMarker();
      const map = mapRef.current;
      if (!map || !coords?.length || !profile) return;
      const pt = findBufferPointOnRoute(coords, profile);
      if (!pt) return;
      rangeMarkerRef.current = new mapboxgl.Marker({ element: mkRangeBufferPin(pt.bufferSoc), anchor: "bottom" })
        .setLngLat(pt.lngLat)
        .addTo(map);
    },
    [clearRangeMarker]
  );

  const filterRouteStationMarkers = useCallback((filterKey) => {
    routeStationEntriesRef.current.forEach(({ marker, station }) => {
      const el = marker.getElement();
      const matched = matchesStationFilter(station, filterKey);
      el.style.opacity = matched ? "1" : "0.22";
      el.style.transform = matched ? "" : "scale(0.85)";
      el.style.pointerEvents = matched ? "auto" : "none";
      el.style.zIndex = matched ? "4" : "1";
    });
  }, []);

  const clearApproachLine = useCallback(() => {
    const map = mapRef.current;
    approachLineRef.current = null;
    if (!map) return;
    if (map.getLayer("approach-line")) map.removeLayer("approach-line");
    if (map.getSource("approach-line")) map.removeSource("approach-line");
  }, []);

  const drawApproachLine = useCallback((originLoc, roadStartCoord) => {
    const map = mapRef.current;
    if (!map || !originLoc || !roadStartCoord) return;
    const distM = haversineMeters(originLoc, { lng: roadStartCoord[0], lat: roadStartCoord[1] });
    // Skip connector if already directly on the road (<= 6m)
    if (distM <= 6) {
      clearApproachLine();
      return;
    }
    const geometry = {
      type: "LineString",
      coordinates: [
        [originLoc.lng, originLoc.lat],
        [roadStartCoord[0], roadStartCoord[1]],
      ],
    };
    approachLineRef.current = geometry;
    if (map.getLayer("approach-line")) map.removeLayer("approach-line");
    if (map.getSource("approach-line")) map.removeSource("approach-line");
    map.addSource("approach-line", {
      type: "geojson",
      data: { type: "Feature", geometry },
    });
    map.addLayer({
      id: "approach-line",
      type: "line",
      source: "approach-line",
      layout: { "line-join": "round", "line-cap": "round" },
      paint: {
        "line-color": "#0f7a8a",
        "line-width": 4,
        "line-dasharray": [0.6, 2],
        "line-opacity": 0.9,
      },
    });
  }, [clearApproachLine]);

  const clearTripRoute = useCallback(() => {
    const map = mapRef.current;
    activeTripGeometryRef.current = null;
    clearApproachLine();
    if (!map) return;
    ["trip-dash", "trip-route", "trip-casing", "trip-glow"].forEach((id) => {
      if (map.getLayer(id)) map.removeLayer(id);
    });
    if (map.getSource("trip-route")) map.removeSource("trip-route");
  }, [clearApproachLine]);

  const clearNavLayers = useCallback(() => {
    const map = mapRef.current;
    activeNavGeometryRef.current = null;
    clearApproachLine();
    if (!map) return;
    ["nav-dash", "nav-route", "nav-casing", "nav-glow"].forEach((id) => {
      if (map.getLayer(id)) map.removeLayer(id);
    });
    if (map.getSource("nav-route")) map.removeSource("nav-route");
  }, [clearApproachLine]);

  const addRouteLayers = useCallback((prefix, geometry) => {
    const map = mapRef.current;
    if (!map || !geometry) return;
    const ids = [`${prefix}-dash`, `${prefix}-route`, `${prefix}-casing`, `${prefix}-glow`];
    ids.forEach((id) => {
      if (map.getLayer(id)) map.removeLayer(id);
    });
    if (map.getSource(`${prefix}-route`)) map.removeSource(`${prefix}-route`);

    map.addSource(`${prefix}-route`, {
      type: "geojson",
      data: { type: "Feature", geometry },
    });
    map.addLayer({
      id: `${prefix}-glow`,
      type: "line",
      source: `${prefix}-route`,
      layout: { "line-join": "round", "line-cap": "round" },
      paint: { "line-color": "#3b82f6", "line-width": 20, "line-blur": 12, "line-opacity": 0.25 },
    });
    map.addLayer({
      id: `${prefix}-casing`,
      type: "line",
      source: `${prefix}-route`,
      layout: { "line-join": "round", "line-cap": "round" },
      paint: { "line-color": "#1d4ed8", "line-width": 11, "line-opacity": 0.9 },
    });
    map.addLayer({
      id: `${prefix}-route`,
      type: "line",
      source: `${prefix}-route`,
      layout: { "line-join": "round", "line-cap": "round" },
      paint: { "line-color": "#60a5fa", "line-width": 7 },
    });
    map.addLayer({
      id: `${prefix}-dash`,
      type: "line",
      source: `${prefix}-route`,
      layout: { "line-join": "round", "line-cap": "round" },
      paint: {
        "line-color": "#ffffff",
        "line-width": 2,
        "line-dasharray": [0, 3, 3],
        "line-opacity": 0.55,
      },
    });
  }, []);

  const getGPS = useCallback(
    () =>
      new Promise((resolve, reject) => {
        if (!navigator.geolocation) {
          reject(new Error("GPS not supported on this device."));
          return;
        }
        navigator.geolocation.getCurrentPosition(
          (pos) => resolve({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
          () => reject(new Error("Location access denied. Please allow GPS.")),
          { enableHighAccuracy: true, timeout: 10000 }
        );
      }),
    []
  );

  // Self-healing route layer check (restores nav/trip polyline if style reset or modal GPU drop happened)
  const ensureActiveRoutes = useCallback(() => {
    const map = mapRef.current;
    if (!map || !map.isStyleLoaded()) return;
    if (activeNavGeometryRef.current && !map.getLayer("nav-route")) {
      addRouteLayers("nav", activeNavGeometryRef.current);
    }
    if (activeTripGeometryRef.current && !map.getLayer("trip-route")) {
      addRouteLayers("trip", activeTripGeometryRef.current);
    }
    if (approachLineRef.current && !map.getLayer("approach-line")) {
      const coords = approachLineRef.current.coordinates;
      if (coords.length === 2) {
        drawApproachLine({ lng: coords[0][0], lat: coords[0][1] }, coords[1]);
      }
    }
  }, [addRouteLayers, drawApproachLine]);

  // Smoothly update ONE persistent vehicle marker in place — and auto-recreate if detached/missing!
  const placeUserMarker = useCallback((loc, heading = null) => {
    const map = mapRef.current;
    if (!map || !loc) return;
    const existing = userMarkerRef.current;
    const isAttached = Boolean(existing && existing.getElement()?.isConnected);

    if (!isAttached) {
      if (existing) {
        try {
          existing.remove();
        } catch {
          // ignore stale marker cleanup error
        }
      }
      const el = createUserVehicleEl(evProfileRef.current, isNavigatingRef.current, () => {
        onOpenGarageRef.current?.();
      });
      userMarkerRef.current = new mapboxgl.Marker({
        element: el,
        anchor: "center",
        rotationAlignment: "map",
      })
        .setLngLat([loc.lng, loc.lat])
        .addTo(map);
    } else {
      existing.setLngLat([loc.lng, loc.lat]);
      const el = existing.getElement();
      el.style.display = "flex";
      el.style.visibility = "visible";
      el.style.opacity = "1";
      el.style.zIndex = "25";
    }

    if (typeof heading === "number" && Number.isFinite(heading)) {
      userMarkerRef.current.setRotation(heading);
    }
  }, []);

  const updateUserVehicle = useCallback(
    (nextProfile = null, isNavigatingOverride = null) => {
      const profile = nextProfile || evProfileRef.current;
      if (nextProfile) evProfileRef.current = nextProfile;

      const existing = userMarkerRef.current;
      const isAttached = Boolean(existing && existing.getElement()?.isConnected);

      if (!isAttached) {
        if (userLocationRef.current) {
          placeUserMarker(userLocationRef.current);
        }
        ensureActiveRoutes();
        return;
      }

      const spriteHost = existing.getElement().querySelector("[data-role='vehicle-sprite']");
      if (!spriteHost) {
        if (userLocationRef.current) {
          existing.remove();
          userMarkerRef.current = null;
          placeUserMarker(userLocationRef.current);
        }
      } else {
        const silhouette = profile?.avatarStyle === "arrow" ? "arrow" : profile?.silhouette || "suv";
        const colorId = profile?.colorId || "teal";
        const customPaint = profile?.customPaint || null;
        const navigating = isNavigatingOverride ?? isNavigatingRef.current;
        spriteHost.innerHTML = getTopDownVehicleSvg(silhouette, colorId, {
          isNavigating: navigating,
          customPaint,
        });
      }
      ensureActiveRoutes();
    },
    [placeUserMarker, ensureActiveRoutes]
  );

  const getRoadAheadBearing = useCallback((loc, routeCoords, closestIdx = 0) => {
    if (!routeCoords?.length) return 0;
    const lookAheadIdx = Math.min(closestIdx + 3, routeCoords.length - 1);
    const nextPt = { lng: routeCoords[lookAheadIdx][0], lat: routeCoords[lookAheadIdx][1] };
    if (haversineMeters(loc, nextPt) < 4 && lookAheadIdx < routeCoords.length - 1) {
      const further = routeCoords[Math.min(lookAheadIdx + 4, routeCoords.length - 1)];
      return calculateBearing(loc, { lng: further[0], lat: further[1] });
    }
    return calculateBearing(loc, nextPt);
  }, []);

  const stopWatchingLocation = useCallback(() => {
    if (watchIdRef.current !== null && navigator.geolocation) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }
    followUserRef.current = false;
    setFollowUser(false);
    setIsTrackingLive(false);
    if (navOriginModeRef.current === "planner") {
      onPlannerUpdateRef.current?.({ isLiveTracking: false, followUser: false });
    } else {
      onDirectionsUpdateRef.current?.({ isLiveTracking: false, followUser: false });
    }
  }, []);

  // ── 4-layer blue traffic-aware route + turn-by-turn steps ──────────────────
  const drawRoute = useCallback(async (origin, dest, { isReroute = false } = {}) => {
    const map = mapRef.current;
    if (!map) return;

    if (isReroute) {
      onDirectionsUpdateRef.current?.({ rerouting: true, error: null });
    } else {
      onDirectionsUpdateRef.current?.({ loading: true, error: null });
    }

    try {
      const query = `geometries=geojson&overview=full&steps=true&access_token=${mapboxgl.accessToken}`;
      const trafficUrl = `https://api.mapbox.com/directions/v5/mapbox/driving-traffic/${origin.lng},${origin.lat};${dest.lng},${dest.lat}?${query}`;
      let data = await (await fetch(trafficUrl)).json();

      // Graceful fallback to standard driving profile if traffic returns empty
      if (!data?.routes?.length) {
        const fallbackUrl = `https://api.mapbox.com/directions/v5/mapbox/driving/${origin.lng},${origin.lat};${dest.lng},${dest.lat}?${query}`;
        data = await (await fetch(fallbackUrl)).json();
      }

      if (!data?.routes?.length) {
        onDirectionsUpdateRef.current?.({ error: "No route found to this station." });
        return;
      }

      const route = data.routes[0];
      activeNavGeometryRef.current = route.geometry;
      if (route.distance > 0 && route.duration > 0) {
        initialSpeedMpsRef.current = route.distance / route.duration;
      }
      lastRerouteAtRef.current = Date.now();
      offRouteStreakRef.current = 0;
      arrivedRef.current = false;

      const rawSteps = route.legs?.[0]?.steps || [];
      const parsedSteps = rawSteps.map(parseMapboxStep);
      navStepsRef.current = parsedSteps;
      // Skip initial "depart" step when a real turn instruction immediately follows
      const firstActiveIdx = parsedSteps.length > 1 && parsedSteps[0].type === "depart" ? 1 : 0;
      currentStepIdxRef.current = firstActiveIdx;

      const curStep = parsedSteps[firstActiveIdx] || null;
      const nxtStep = parsedSteps[firstActiveIdx + 1] || null;
      const distToTurn = curStep?.location
        ? haversineMeters(origin, curStep.location)
        : curStep?.distance ?? null;

      onDirectionsUpdateRef.current?.({
        routeInfo: {
          distance: (route.distance / 1000).toFixed(1),
          duration: Math.max(1, Math.round(route.duration / 60)),
        },
        steps: parsedSteps,
        currentStep: curStep,
        nextStep: nxtStep,
        distanceToTurn: distToTurn,
        arrived: false,
      });

      addRouteLayers("nav", route.geometry);
      if (route.geometry?.coordinates?.[0]) {
        drawApproachLine(origin, route.geometry.coordinates[0]);
      }
    } catch (err) {
      console.error("drawRoute error:", err);
      onDirectionsUpdateRef.current?.({ error: "Route calculation failed." });
    } finally {
      onDirectionsUpdateRef.current?.({ loading: false, rerouting: false });
    }
  }, [addRouteLayers, drawApproachLine]);

  const emitActiveNavUpdate = useCallback((patch) => {
    if (navOriginModeRef.current === "planner") {
      onPlannerUpdateRef.current?.(patch);
    } else {
      onDirectionsUpdateRef.current?.(patch);
    }
  }, []);

  // Continuous real-time GPS watch (heading-up alignment + polyline ETA + 2-tick reroute)
  // Shared seamlessly by both single-station Directions AND multi-stop Plan Route!
  const startWatchingLocation = useCallback(() => {
    if (!navigator.geolocation) return;
    if (watchIdRef.current !== null) return;

    setIsTrackingLive(true);
    emitActiveNavUpdate({ isLiveTracking: true });

    watchIdRef.current = navigator.geolocation.watchPosition(
      (pos) => {
        const nextLoc = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        const accuracy = typeof pos.coords.accuracy === "number" ? pos.coords.accuracy : 999;
        const prevLoc = userLocationRef.current;

        // Ignore tiny GPS jitter (<4m) unless we have no previous fix
        if (prevLoc && haversineMeters(prevLoc, nextLoc) < 4) return;

        userLocationRef.current = nextLoc;
        setUserLocation(nextLoc);

        const isPlannerMode = navOriginModeRef.current === "planner";
        const coords = isPlannerMode
          ? activeTripGeometryRef.current?.coordinates || []
          : activeNavGeometryRef.current?.coordinates || [];
        const { index: closestIdx, distanceToRouteM, remainingMeters } = closestPointOnRoute(
          nextLoc,
          coords,
        );

        // Use GPS heading if moving reliably; otherwise fall back to road-segment bearing
        const roadBearing = coords.length > 1 ? getRoadAheadBearing(nextLoc, coords, closestIdx) : 0;
        const hasGpsHeading =
          typeof pos.coords.heading === "number" &&
          !Number.isNaN(pos.coords.heading) &&
          pos.coords.speed > 1;
        const activeBearing = hasGpsHeading ? pos.coords.heading : roadBearing;

        placeUserMarker(nextLoc, isNavigatingRef.current ? activeBearing : pos.coords.heading);
        emitActiveNavUpdate({ userLocation: nextLoc, isLiveTracking: true });

        // Smooth camera follow (heading-up 3D pitch during active navigation!)
        if (followUserRef.current && mapRef.current) {
          if (isNavigatingRef.current) {
            mapRef.current.easeTo({
              center: [nextLoc.lng, nextLoc.lat],
              bearing: activeBearing,
              pitch: 50,
              zoom: Math.max(mapRef.current.getZoom(), 16.5),
              duration: 650,
            });
          } else {
            mapRef.current.easeTo({
              center: [nextLoc.lng, nextLoc.lat],
              duration: 600,
            });
          }
        }

        // Resolve active destination (final stop in planner OR selected station in directions)
        const plannerEp = activeTripEndpointsRef.current;
        const target = selectedStationRef.current;
        const destCoord = isPlannerMode
          ? plannerEp?.dst
          : target?.location?.coordinates
            ? { lng: target.location.coordinates[0], lat: target.location.coordinates[1] }
            : null;
        const destName = isPlannerMode
          ? plannerEp?.dst?.name || "your destination"
          : target?.name || "your station";

        if ((navActiveRef.current || isPlannerMode) && destCoord) {
          const distToDestM = haversineMeters(nextLoc, { lng: destCoord.lng, lat: destCoord.lat });

          // Arrival check (<= 35m)
          if (isNavigatingRef.current && distToDestM <= 35 && !arrivedRef.current) {
            arrivedRef.current = true;
            isNavigatingRef.current = false;
            evToast.success(`You have arrived at ${destName}.`);
            if (mapRef.current) {
              mapRef.current.easeTo({ pitch: 0, bearing: 0, zoom: 16, duration: 700 });
            }
            emitActiveNavUpdate({
              isNavigating: false,
              arrived: true,
              routeInfo: {
                ...(isPlannerMode ? { stationCount: rawTripStationsRef.current.length } : {}),
                distance: "0.0",
                duration: 0,
              },
              currentStep: {
                arrow: "arrive",
                instruction: `Arrived at ${destName}`,
                distance: 0,
              },
              nextStep: null,
              distanceToTurn: 0,
            });
            stopWatchingLocation();
            return;
          }

          const effectiveRemainingM = coords.length > 1 ? remainingMeters : distToDestM;
          const speedMps =
            pos.coords.speed && pos.coords.speed > 0.8
              ? pos.coords.speed
              : initialSpeedMpsRef.current || 8.3;

          // Advance turn-by-turn step cleanly
          const steps = navStepsRef.current;
          let stepIdx = currentStepIdxRef.current;
          if (steps.length > 0 && stepIdx < steps.length) {
            let stepLoc = steps[stepIdx]?.location;
            let distToTurn = stepLoc ? haversineMeters(nextLoc, stepLoc) : null;

            while (
              stepIdx < steps.length - 1 &&
              distToTurn !== null &&
              distToTurn <= 30
            ) {
              stepIdx += 1;
              stepLoc = steps[stepIdx]?.location;
              distToTurn = stepLoc ? haversineMeters(nextLoc, stepLoc) : null;
            }

            currentStepIdxRef.current = stepIdx;
            emitActiveNavUpdate({
              routeInfo: {
                ...(isPlannerMode ? { stationCount: rawTripStationsRef.current.length } : {}),
                distance: (effectiveRemainingM / 1000).toFixed(1),
                duration: Math.max(1, Math.round(effectiveRemainingM / speedMps / 60)),
              },
              currentStep: steps[stepIdx] || null,
              nextStep: steps[stepIdx + 1] || null,
              distanceToTurn: distToTurn,
            });
          } else {
            emitActiveNavUpdate({
              routeInfo: {
                ...(isPlannerMode ? { stationCount: rawTripStationsRef.current.length } : {}),
                distance: (effectiveRemainingM / 1000).toFixed(1),
                duration: Math.max(1, Math.round(effectiveRemainingM / speedMps / 60)),
              },
            });
          }

          // Two-tier accurate off-route auto-reroute (ignores noisy >80m accuracy spikes)
          if (accuracy <= 80 && coords.length > 1) {
            if (distanceToRouteM > 50) {
              offRouteStreakRef.current += 1;
              if (
                offRouteStreakRef.current >= 2 &&
                Date.now() - lastRerouteAtRef.current > 12000
              ) {
                offRouteStreakRef.current = 0;
                lastRerouteAtRef.current = Date.now();
                evToast.success("Rerouting to fastest path...");
                if (isPlannerMode && plannerEp?.dst) {
                  const wps = plannerEp.waypoints || [];
                  const coordStr = [
                    `${nextLoc.lng},${nextLoc.lat}`,
                    ...wps.map((w) => `${w.location.coordinates[0]},${w.location.coordinates[1]}`),
                    `${plannerEp.dst.lng},${plannerEp.dst.lat}`,
                  ].join(";");
                  emitActiveNavUpdate({ rerouting: true });
                  const tryFetch = async (profile) =>
                    (
                      await fetch(
                        `https://api.mapbox.com/directions/v5/mapbox/${profile}/${coordStr}?geometries=geojson&overview=full&steps=true&access_token=${mapboxgl.accessToken}`
                      )
                    ).json();
                  tryFetch("driving-traffic")
                    .then((d) => (d.routes?.length ? d : tryFetch("driving")))
                    .then((d) => {
                      const r = d.routes?.[0];
                      if (!r) return;
                      activeTripGeometryRef.current = r.geometry;
                      addRouteLayers("trip", r.geometry);
                      const mergedSteps = (r.legs || []).flatMap((l) => l.steps || []).map(parseMapboxStep);
                      navStepsRef.current = mergedSteps;
                      currentStepIdxRef.current =
                        mergedSteps.length > 1 && mergedSteps[0].type === "depart" ? 1 : 0;
                      const cur = mergedSteps[currentStepIdxRef.current] || null;
                      emitActiveNavUpdate({
                        steps: mergedSteps,
                        currentStep: cur,
                        nextStep: mergedSteps[currentStepIdxRef.current + 1] || null,
                        distanceToTurn: cur?.location
                          ? haversineMeters(nextLoc, cur.location)
                          : cur?.distance ?? null,
                        routeInfo: {
                          distance: (r.distance / 1000).toFixed(1),
                          duration: Math.max(1, Math.round(r.duration / 60)),
                          stationCount: rawTripStationsRef.current.length,
                        },
                      });
                    })
                    .catch(() => {})
                    .finally(() => emitActiveNavUpdate({ rerouting: false }));
                } else {
                  drawRoute(nextLoc, destCoord, { isReroute: true });
                }
              }
            } else {
              offRouteStreakRef.current = 0;
            }
          }
        }
      },
      () => {
        stopWatchingLocation();
      },
      { enableHighAccuracy: true, maximumAge: 2500, timeout: 15000 }
    );
  }, [emitActiveNavUpdate, placeUserMarker, drawRoute, stopWatchingLocation, getRoadAheadBearing, addRouteLayers]);

  const beginActiveNavigation = useCallback(
    (mode = "directions") => {
      const map = mapRef.current;
      if (!map) return;

      navOriginModeRef.current = mode;
      const isPlannerMode = mode === "planner";
      const coords = isPlannerMode
        ? activeTripGeometryRef.current?.coordinates || []
        : activeNavGeometryRef.current?.coordinates || [];

      const fallbackOrigin = coords.length > 0 ? { lng: coords[0][0], lat: coords[0][1] } : null;
      const loc = userLocationRef.current || fallbackOrigin;
      if (!loc) return;

      isNavigatingRef.current = true;
      followUserRef.current = true;
      arrivedRef.current = false;
      setFollowUser(true);

      const { index: closestIdx } = closestPointOnRoute(loc, coords);
      const roadBearing = coords.length > 1 ? getRoadAheadBearing(loc, coords, closestIdx) : 0;

      placeUserMarker(loc, roadBearing);
      updateUserVehicle(null, true);
      // Hide start pin during active navigation so the car leads cleanly down the route
      if (sourcePinRef.current) {
        sourcePinRef.current.getElement().style.display = "none";
      }
      map.easeTo({
        center: [loc.lng, loc.lat],
        zoom: 16.8,
        pitch: 50,
        bearing: roadBearing,
        duration: 850,
      });

      emitActiveNavUpdate({
        isNavigating: true,
        followUser: true,
        arrived: false,
      });
      startWatchingLocation();
    },
    [getRoadAheadBearing, placeUserMarker, updateUserVehicle, startWatchingLocation, emitActiveNavUpdate]
  );

  const exitActiveNavigation = useCallback(() => {
    const isPlannerMode = navOriginModeRef.current === "planner";
    isNavigatingRef.current = false;
    followUserRef.current = false;
    setFollowUser(false);
    updateUserVehicle(null, false);
    if (sourcePinRef.current) {
      sourcePinRef.current.getElement().style.display = "";
    }
    stopWatchingLocation();

    const map = mapRef.current;
    if (map) {
      map.easeTo({ pitch: 0, bearing: 0, duration: 550 });
      if (isPlannerMode && activeTripGeometryRef.current?.coordinates?.length) {
        const bounds = new mapboxgl.LngLatBounds();
        activeTripGeometryRef.current.coordinates.forEach(([lng, lat]) => bounds.extend([lng, lat]));
        setTimeout(() => {
          map.fitBounds(bounds, { padding: getMapPadding(), duration: 750 });
        }, 120);
      } else {
        const target = selectedStationRef.current;
        const loc = userLocationRef.current;
        if (loc && target?.location?.coordinates) {
          const [dLng, dLat] = target.location.coordinates;
          const bounds = new mapboxgl.LngLatBounds();
          bounds.extend([loc.lng, loc.lat]);
          bounds.extend([dLng, dLat]);
          setTimeout(() => {
            map.fitBounds(bounds, { padding: getMapPadding(), duration: 750 });
          }, 120);
        }
      }
    }

    emitActiveNavUpdate({
      isNavigating: false,
      followUser: false,
    });
  }, [stopWatchingLocation, updateUserVehicle, getMapPadding, emitActiveNavUpdate]);

  const clearNavigation = useCallback(() => {
    isNavigatingRef.current = false;
    navStepsRef.current = [];
    currentStepIdxRef.current = 0;
    offRouteStreakRef.current = 0;
    arrivedRef.current = false;
    stopWatchingLocation();
    clearNavLayers();
    if (destMarkerRef.current) {
      destMarkerRef.current.remove();
      destMarkerRef.current = null;
    }
    if (mapRef.current) {
      mapRef.current.easeTo({ pitch: 0, bearing: 0, duration: 500 });
    }
    navActiveRef.current = false;
    showStationMarkers();
    onDirectionsUpdateRef.current?.({
      loading: false,
      gpsLoading: false,
      rerouting: false,
      error: null,
      routeInfo: null,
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
  }, [stopWatchingLocation, clearNavLayers, showStationMarkers]);

  const startNavigation = useCallback(
    async (stationOverride = null) => {
      const target = stationOverride || selectedStationRef.current;
      if (!target?.location?.coordinates) return;
      navOriginModeRef.current = "directions";

      onDirectionsUpdateRef.current?.({ gpsLoading: true, error: null });
      try {
        const loc = await getGPS();
        userLocationRef.current = loc;
        setUserLocation(loc);
        navActiveRef.current = true;
        onDirectionsUpdateRef.current?.({ userLocation: loc, navActive: true });

        const map = mapRef.current;
        if (!map) return;

        // Clear any trip-planner route first
        clearTripRoute();
        clearRouteStationMarkers();
        clearWaypointMarkers();
        clearRangeMarker();
        if (sourcePinRef.current) {
          sourcePinRef.current.remove();
          sourcePinRef.current = null;
        }
        if (tripDestPinRef.current) {
          tripDestPinRef.current.remove();
          tripDestPinRef.current = null;
        }
        setRouteStationCount(null);

        hideStationMarkers();
        placeUserMarker(loc);

        const [dLng, dLat] = target.location.coordinates;
        if (destMarkerRef.current) destMarkerRef.current.remove();
        destMarkerRef.current = new mapboxgl.Marker({ element: mkDestPin() })
          .setLngLat([dLng, dLat])
          .addTo(map);

        const bounds = new mapboxgl.LngLatBounds();
        bounds.extend([loc.lng, loc.lat]);
        bounds.extend([dLng, dLat]);
        map.fitBounds(bounds, { padding: getMapPadding(), duration: 1000 });

        await drawRoute(loc, { lng: dLng, lat: dLat });
        // Keep preview north-up cleanly until user taps "Start Navigation"
        isNavigatingRef.current = false;
        followUserRef.current = false;
        setFollowUser(false);
        onDirectionsUpdateRef.current?.({ isNavigating: false, followUser: false });
      } catch (err) {
        onDirectionsUpdateRef.current?.({ error: err.message || "Could not get GPS." });
      } finally {
        onDirectionsUpdateRef.current?.({ gpsLoading: false });
      }
    },
    [
      getGPS,
      placeUserMarker,
      hideStationMarkers,
      drawRoute,
      getMapPadding,
      clearTripRoute,
      clearRouteStationMarkers,
      clearWaypointMarkers,
      clearRangeMarker,
    ]
  );

  const clearRoutePlanner = useCallback(() => {
    if (navOriginModeRef.current === "planner") {
      isNavigatingRef.current = false;
      arrivedRef.current = false;
      stopWatchingLocation();
      if (mapRef.current) {
        mapRef.current.easeTo({ pitch: 0, bearing: 0, duration: 450 });
      }
    }
    clearTripRoute();
    clearRouteStationMarkers();
    clearWaypointMarkers();
    clearRangeMarker();
    activeTripEndpointsRef.current = null;
    rawTripStationsRef.current = [];
    if (sourcePinRef.current) {
      sourcePinRef.current.remove();
      sourcePinRef.current = null;
    }
    if (tripDestPinRef.current) {
      tripDestPinRef.current.remove();
      tripDestPinRef.current = null;
    }
    setRouteStationCount(null);
    showStationMarkers();
    onPlannerUpdateRef.current?.({
      loading: false,
      gpsLoading: false,
      rerouting: false,
      error: null,
      routeInfo: null,
      stations: [],
      waypoints: [],
      steps: [],
      currentStep: null,
      nextStep: null,
      distanceToTurn: null,
      isNavigating: false,
      isLiveTracking: false,
      followUser: false,
      arrived: false,
      navActive: false,
    });
  }, [stopWatchingLocation, clearTripRoute, clearRouteStationMarkers, clearWaypointMarkers, clearRangeMarker, showStationMarkers]);

  const useGPSForSource = useCallback(async () => {
    onPlannerUpdateRef.current?.({ loading: true, error: null });
    try {
      const loc = await getGPS();
      userLocationRef.current = loc;
      setUserLocation(loc);
      placeUserMarker(loc);
      const url = `https://api.mapbox.com/geocoding/v5/mapbox.places/${loc.lng},${loc.lat}.json?access_token=${mapboxgl.accessToken}`;
      const data = await (await fetch(url)).json();
      const name = data.features?.[0]?.place_name || `${loc.lat.toFixed(4)}, ${loc.lng.toFixed(4)}`;
      plannerGpsOriginRef.current = { lat: loc.lat, lng: loc.lng, label: name.trim() };
      onPlannerUpdateRef.current?.({ sourceInput: name });
    } catch (err) {
      onPlannerUpdateRef.current?.({ error: err.message });
    } finally {
      onPlannerUpdateRef.current?.({ loading: false });
    }
  }, [getGPS, placeUserMarker]);

  const searchAlongRoute = useCallback(
    async (srcText, dstText, waypoints = [], evProfile = null, activeFilter = "all") => {
      if (!srcText?.trim() || !dstText?.trim()) {
        onPlannerUpdateRef.current?.({ error: "Please enter both source and destination." });
        return;
      }
      onPlannerUpdateRef.current?.({ loading: true, error: null, arrived: false });
      const map = mapRef.current;
      if (!map) return;

      try {
        stopWatchingLocation();
        clearNavLayers();
        if (destMarkerRef.current) {
          destMarkerRef.current.remove();
          destMarkerRef.current = null;
        }
        navActiveRef.current = false;
        navOriginModeRef.current = "planner";
        isNavigatingRef.current = false;
        arrivedRef.current = false;

        const trimmedSrc = srcText.trim();
        const cachedGps = plannerGpsOriginRef.current;
        const isUsingExactGps =
          cachedGps &&
          (trimmedSrc.toLowerCase() === cachedGps.label.toLowerCase() ||
            trimmedSrc.toLowerCase() === "current location");

        // Keep exact GPS fix inside campus/parking instead of re-geocoding the street name to the main road!
        const [src, dst] = await Promise.all([
          isUsingExactGps
            ? Promise.resolve({
                lat: userLocationRef.current?.lat ?? cachedGps.lat,
                lng: userLocationRef.current?.lng ?? cachedGps.lng,
                name: cachedGps.label,
              })
            : geocode(trimmedSrc),
          geocode(dstText.trim()),
        ]);
        const validWaypoints = (waypoints || [])
          .filter((w) => w?.location?.coordinates?.length === 2)
          .slice(0, 3);

        activeTripEndpointsRef.current = { src, dst, waypoints: validWaypoints };

        const coordParts = [
          `${src.lng},${src.lat}`,
          ...validWaypoints.map((w) => `${w.location.coordinates[0]},${w.location.coordinates[1]}`),
          `${dst.lng},${dst.lat}`,
        ].join(";");

        const fetchDir = async (profileName) =>
          (
            await fetch(
              `https://api.mapbox.com/directions/v5/mapbox/${profileName}/${coordParts}?geometries=geojson&overview=full&steps=true&access_token=${mapboxgl.accessToken}`
            )
          ).json();

        let dirData = await fetchDir("driving-traffic");
        if (!dirData.routes?.length) {
          dirData = await fetchDir("driving");
        }
        if (!dirData.routes?.length) {
          throw new Error("No route found between these locations.");
        }
        const route = dirData.routes[0];
        const coordinates = route.geometry.coordinates;
        if (route.duration > 0) {
          initialSpeedMpsRef.current = route.distance / route.duration;
        }

        const mergedRawSteps = (route.legs || []).flatMap((leg) => leg.steps || []);
        const parsedSteps = mergedRawSteps.map(parseMapboxStep);
        navStepsRef.current = parsedSteps;
        const firstActiveIdx =
          parsedSteps.length > 1 && parsedSteps[0].type === "depart" ? 1 : 0;
        currentStepIdxRef.current = firstActiveIdx;
        const curStep = parsedSteps[firstActiveIdx] || null;
        const nxtStep = parsedSteps[firstActiveIdx + 1] || null;
        const distToTurn = curStep?.location
          ? haversineMeters({ lng: src.lng, lat: src.lat }, curStep.location)
          : curStep?.distance ?? null;

        clearTripRoute();
        activeTripGeometryRef.current = route.geometry;
        addRouteLayers("trip", route.geometry);
        if (coordinates[0]) {
          drawApproachLine(src, coordinates[0]);
        }

        if (sourcePinRef.current) sourcePinRef.current.remove();
        if (tripDestPinRef.current) tripDestPinRef.current.remove();
        clearWaypointMarkers();

        sourcePinRef.current = new mapboxgl.Marker({ element: mkSourcePin() })
          .setLngLat([src.lng, src.lat])
          .addTo(map);
        tripDestPinRef.current = new mapboxgl.Marker({ element: mkDestPin() })
          .setLngLat([dst.lng, dst.lat])
          .addTo(map);

        validWaypoints.forEach((wp, idx) => {
          const [wLng, wLat] = wp.location.coordinates;
          const m = new mapboxgl.Marker({ element: mkWaypointPin(idx + 1) })
            .setLngLat([wLng, wLat])
            .addTo(map);
          waypointMarkersRef.current.push(m);
        });

        updateRangeMarker(coordinates, evProfile);

        const bounds = new mapboxgl.LngLatBounds();
        coordinates.forEach(([lng, lat]) => bounds.extend([lng, lat]));
        map.fitBounds(bounds, { padding: getMapPadding(), duration: 1100 });

        hideStationMarkers();
        clearRouteStationMarkers();

        const MAX_SEND = 150;
        const sendStep = Math.max(1, Math.floor(coordinates.length / MAX_SEND));
        const sampledCoords = coordinates.filter((_, i) => i % sendStep === 0);
        if (sampledCoords[sampledCoords.length - 1] !== coordinates[coordinates.length - 1]) {
          sampledCoords.push(coordinates[coordinates.length - 1]);
        }

        const routeDistanceKm = route.distance / 1000;
        const bufferKm = Math.max(10, Math.ceil(routeDistanceKm / 100));
        const token = localStorage.getItem("token");

        const stRes = await fetch(
          "https://ev-bharat-backend-j5s4.onrender.com/api/stations/along-route",
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              ...(token ? { Authorization: `Bearer ${token}` } : {}),
            },
            body: JSON.stringify({ coordinates: sampledCoords, bufferKm }),
          }
        );

        if (!stRes.ok) {
          const errData = await stRes.json().catch(() => ({}));
          throw new Error(errData.message || `Server error: ${stRes.status}`);
        }

        const stData = await stRes.json();
        const routeStations = stData.stations || [];
        rawTripStationsRef.current = routeStations;

        const enriched = enrichRouteStations(routeStations, coordinates, evProfile);

        enriched.forEach((station) => {
          const [sLng, sLat] = station.location.coordinates;
          const el = mkStationDot();
          const dot = el.querySelector("[data-role='marker-dot']");
          el.addEventListener("click", (e) => {
            e.stopPropagation();
            onSelectStationRef.current?.(station);
          });
          const marker = new mapboxgl.Marker({ element: el }).setLngLat([sLng, sLat]).addTo(map);
          routeStationEntriesRef.current.push({ id: station._id, marker, dot, station });
        });

        filterRouteStationMarkers(activeFilter);
        setRouteStationCount(enriched.length);
        onPlannerUpdateRef.current?.({
          navActive: true,
          isNavigating: false,
          followUser: false,
          arrived: false,
          steps: parsedSteps,
          currentStep: curStep,
          nextStep: nxtStep,
          distanceToTurn: distToTurn,
          stations: enriched,
          routeInfo: {
            distance: (route.distance / 1000).toFixed(1),
            duration: Math.max(1, Math.round(route.duration / 60)),
            stationCount: enriched.length,
          },
        });
      } catch (err) {
        console.error("searchAlongRoute failed:", err);
        onPlannerUpdateRef.current?.({ error: err.message || "Something went wrong. Try again." });
      } finally {
        onPlannerUpdateRef.current?.({ loading: false });
      }
    },
    [
      stopWatchingLocation,
      clearNavLayers,
      clearTripRoute,
      addRouteLayers,
      drawApproachLine,
      clearWaypointMarkers,
      updateRangeMarker,
      clearRouteStationMarkers,
      hideStationMarkers,
      filterRouteStationMarkers,
      getMapPadding,
    ]
  );

  const recenter = useCallback(async () => {
    const map = mapRef.current;
    if (!map) return;
    ensureActiveRoutes();

    if (userLocationRef.current) {
      const loc = userLocationRef.current;
      followUserRef.current = true;
      setFollowUser(true);
      emitActiveNavUpdate({ followUser: true });

      if (isNavigatingRef.current) {
        const coords =
          navOriginModeRef.current === "planner"
            ? activeTripGeometryRef.current?.coordinates || []
            : activeNavGeometryRef.current?.coordinates || [];
        const { index: closestIdx } = closestPointOnRoute(loc, coords);
        const roadBearing = coords.length > 1 ? getRoadAheadBearing(loc, coords, closestIdx) : 0;
        const safeBearing = Number.isFinite(roadBearing) ? roadBearing : 0;
        placeUserMarker(loc, safeBearing);
        updateUserVehicle(null, true);
        map.easeTo({
          center: [loc.lng, loc.lat],
          zoom: Math.max(map.getZoom(), 16.5),
          pitch: 50,
          bearing: safeBearing,
          duration: 600,
        });
        startWatchingLocation();
      } else {
        placeUserMarker(loc);
        map.flyTo({
          center: [loc.lng, loc.lat],
          zoom: Math.max(map.getZoom(), 14),
          duration: 600,
        });
      }
      return;
    }
    try {
      const loc = await getGPS();
      userLocationRef.current = loc;
      setUserLocation(loc);
      placeUserMarker(loc);
      followUserRef.current = true;
      setFollowUser(true);
      emitActiveNavUpdate({ followUser: true, userLocation: loc });
      map.flyTo({ center: [loc.lng, loc.lat], zoom: 14, duration: 600 });
    } catch {
      const coords = selectedStationRef.current?.location?.coordinates;
      if (coords) map.flyTo({ center: coords, zoom: 13 });
    }
  }, [getGPS, placeUserMarker, updateUserVehicle, ensureActiveRoutes, startWatchingLocation, getRoadAheadBearing, emitActiveNavUpdate]);

  const flyToStation = useCallback(
    (station) => {
      const map = mapRef.current;
      const coords = station?.location?.coordinates;
      if (!map || !coords) return;
      map.flyTo({
        center: coords,
        zoom: Math.max(map.getZoom(), 13),
        padding: window.innerWidth >= 1024 ? { left: 420, top: 40, right: 40, bottom: 40 } : { top: 80, bottom: 200, left: 20, right: 20 },
        duration: 850,
      });
    },
    []
  );

  useImperativeHandle(ref, () => ({
    startNavigation,
    beginActiveNavigation,
    exitActiveNavigation,
    clearNavigation,
    useGPSForSource,
    searchAlongRoute,
    clearRoutePlanner,
    filterRouteStationMarkers,
    updateUserVehicle,
    updateTripRangeMarker: (profile) =>
      updateRangeMarker(activeTripGeometryRef.current?.coordinates || [], profile),
    recenter,
    flyToStation,
  }));

  // ── Init persistent Mapbox instance ONCE ──────────────────────────────────
  useEffect(() => {
    const initialCoords = selectedStationRef.current?.location?.coordinates || [72.8777, 19.076];
    const map = new mapboxgl.Map({
      container: mapContainer.current,
      style: "mapbox://styles/mapbox/streets-v11",
      center: initialCoords,
      zoom: 12,
    });
    mapRef.current = map;

    // Pause auto-follow immediately when user drags the map manually
    map.on("dragstart", () => {
      if (followUserRef.current) {
        followUserRef.current = false;
        setFollowUser(false);
        emitActiveNavUpdate({ followUser: false });
      }
    });

    map.on("load", async () => {
      setMapLoaded(true);

      const addMarkers = (list) => {
        stationEntriesRef.current.forEach(({ marker }) => marker.remove());
        stationEntriesRef.current = [];

        list.forEach((station) => {
          if (!station?.location?.coordinates) return;
          const [sLng, sLat] = station.location.coordinates;
          const el = mkStationDot();
          const dot = el.querySelector("[data-role='marker-dot']");

          el.addEventListener("click", (e) => {
            e.stopPropagation();
            onSelectStationRef.current?.(station);
          });

          const marker = new mapboxgl.Marker({ element: el }).setLngLat([sLng, sLat]).addTo(map);
          stationEntriesRef.current.push({ id: station._id, marker, dot });
        });

        if (selectedStationRef.current?._id) {
          highlightSelectedMarker(selectedStationRef.current._id);
        }
      };

      const fetchAndPlotStations = async (loc = null) => {
        try {
          const url = loc
            ? `https://ev-bharat-backend-j5s4.onrender.com/api/stations/map?lat=${loc.lat}&lng=${loc.lng}&radius=200000`
            : "https://ev-bharat-backend-j5s4.onrender.com/api/stations/map";
          const res = await fetch(url);
          const data = await res.json();
          const list = data.stations || [];
          onStationsLoadedRef.current?.(list);
          addMarkers(list);
        } catch (err) {
          console.error("Stations load failed:", err);
        }
      };

      // Resolve GPS once for nearby stations; always center cleanly on selected station first
      const fallbackCoords = selectedStationRef.current?.location?.coordinates;
      if (fallbackCoords) {
        lastCenteredIdRef.current = selectedStationRef.current._id;
      }

      if (!navigator.geolocation) {
        await fetchAndPlotStations(
          fallbackCoords ? { lat: fallbackCoords[1], lng: fallbackCoords[0] } : null
        );
        return;
      }

      navigator.geolocation.getCurrentPosition(
        async (pos) => {
          const loc = { lat: pos.coords.latitude, lng: pos.coords.longitude };
          userLocationRef.current = loc;
          setUserLocation(loc);
          placeUserMarker(loc);
          await fetchAndPlotStations(
            fallbackCoords ? { lat: fallbackCoords[1], lng: fallbackCoords[0] } : loc
          );
        },
        async () => {
          await fetchAndPlotStations(
            fallbackCoords ? { lat: fallbackCoords[1], lng: fallbackCoords[0] } : null
          );
        },
        { enableHighAccuracy: false, timeout: 4000, maximumAge: 60000 }
      );
    });

    return () => {
      if (watchIdRef.current !== null && navigator.geolocation) {
        navigator.geolocation.clearWatch(watchIdRef.current);
        watchIdRef.current = null;
      }
      // Clear ALL marker refs so any remount (StrictMode / HMR / navigation) recreates live attached markers
      userMarkerRef.current = null;
      destMarkerRef.current = null;
      sourcePinRef.current = null;
      tripDestPinRef.current = null;
      rangeMarkerRef.current = null;
      waypointMarkersRef.current = [];
      stationEntriesRef.current = [];
      routeStationEntriesRef.current = [];
      map.remove();
      mapRef.current = null;
    };
  }, [placeUserMarker, highlightSelectedMarker, emitActiveNavUpdate]);

  // ── Smoothly highlight + fly to selected station on the SAME Mapbox instance ──
  useEffect(() => {
    if (!mapLoaded || !selectedStation?._id) return;
    highlightSelectedMarker(selectedStation._id);
    if (lastCenteredIdRef.current !== selectedStation._id) {
      lastCenteredIdRef.current = selectedStation._id;
      flyToStation(selectedStation);
    }
  }, [mapLoaded, selectedStation, highlightSelectedMarker, flyToStation]);

  // ── Keep Mapbox canvas perfectly sized on resize/orientation/panel collapse ──
  useEffect(() => {
    const el = mapContainer.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(() => {
      mapRef.current?.resize();
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const handleStyleChange = useCallback(
    (styleObj) => {
      const map = mapRef.current;
      if (!map) return;
      map.setStyle(styleObj.url);
      setActiveStyle(styleObj.key);
      setShowStylePicker(false);
      map.once("style.load", () => {
        // Restore active navigation route, trip route, AND ensure live vehicle marker stays attached
        if (activeNavGeometryRef.current) {
          addRouteLayers("nav", activeNavGeometryRef.current);
        }
        if (activeTripGeometryRef.current) {
          addRouteLayers("trip", activeTripGeometryRef.current);
        }
        if (approachLineRef.current?.coordinates?.length === 2) {
          const c = approachLineRef.current.coordinates;
          drawApproachLine({ lng: c[0][0], lat: c[0][1] }, c[1]);
        }
        if (userLocationRef.current) {
          placeUserMarker(userLocationRef.current);
        }
      });
    },
    [addRouteLayers, drawApproachLine, placeUserMarker]
  );

  const currentStyleObj = MAP_STYLES.find((s) => s.key === activeStyle) || MAP_STYLES[0];

  // Close style picker on outside tap/click or Escape
  useEffect(() => {
    if (!showStylePicker) return;
    const onOutside = (e) => {
      const inMobile = mobileStyleRef.current?.contains(e.target);
      const inDesktop = desktopStyleRef.current?.contains(e.target);
      if (!inMobile && !inDesktop) setShowStylePicker(false);
    };
    const onKey = (e) => {
      if (e.key === "Escape") setShowStylePicker(false);
    };
    document.addEventListener("mousedown", onOutside);
    document.addEventListener("touchstart", onOutside);
    window.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onOutside);
      document.removeEventListener("touchstart", onOutside);
      window.removeEventListener("keydown", onKey);
    };
  }, [showStylePicker]);

  // Mobile floating utility stack glides right above the bottom sheet
  const hideMobileControls = mobileSheetSnap === "expanded";
  const mobileBottomPx = Math.max(118, mobileSheetOffset + 14);

  return (
    <div
      className="relative w-full h-full overflow-hidden bg-slate-100"
      style={{
        "--ev-sheet-offset": `${hideMobileControls ? 0 : mobileSheetOffset}px`,
      }}
    >
      {/* Live full-bleed map canvas */}
      <div ref={mapContainer} className="w-full h-full" />

      {/* Initial loading overlay */}
      {!mapLoaded && (
        <div className="absolute inset-0 bg-slate-100 flex items-center justify-center z-20">
          <EVLoader label="Loading Map..." />
        </div>
      )}

      {/* ── DESKTOP Top-Right Floating Pill Cluster (Style + Route Stops) ── */}
      {mapLoaded && (
        <div className="hidden lg:flex items-start gap-2 absolute top-4 right-4 z-20">
          {routeStationCount !== null && (
            <div className="h-10 pl-2 pr-3.5 rounded-full bg-white/95 backdrop-blur-md shadow-[0_4px_16px_rgba(15,23,42,0.12)] border border-slate-200/70 flex items-center gap-2 text-xs font-semibold text-slate-700">
              <span className="w-6 h-6 rounded-full ev-bg-gradient flex items-center justify-center shrink-0">
                <FontAwesomeIcon icon={faBolt} className="text-white text-[10px]" />
              </span>
              <span>{routeStationCount} stops along route</span>
            </div>
          )}

          <div ref={desktopStyleRef} className="relative">
            <button
              type="button"
              onClick={() => setShowStylePicker((p) => !p)}
              title={`Map style: ${currentStyleObj.label}`}
              aria-label={`Map style: ${currentStyleObj.label}`}
              aria-expanded={showStylePicker}
              className="h-10 px-3.5 rounded-full bg-white/95 backdrop-blur-md shadow-[0_4px_16px_rgba(15,23,42,0.12)] border border-slate-200/70 flex items-center gap-2 text-xs font-semibold text-slate-700 hover:bg-white transition cursor-pointer"
            >
              <FontAwesomeIcon icon={currentStyleObj.icon} className="ev-icon-gradient text-xs" />
              <span>{currentStyleObj.label}</span>
            </button>
            {showStylePicker && (
              <div className="absolute right-0 mt-2 w-40 bg-white rounded-2xl shadow-xl border border-slate-100 overflow-hidden z-30 divide-y divide-slate-50">
                {MAP_STYLES.map((s) => (
                  <button
                    key={s.key}
                    type="button"
                    onClick={() => handleStyleChange(s)}
                    className={`w-full text-left px-3.5 py-2.5 text-xs font-semibold flex items-center gap-2.5 transition cursor-pointer
                      ${
                        activeStyle === s.key
                          ? "bg-[#14b8a6]/10 text-[#0f7a8a]"
                          : "text-slate-600 hover:bg-slate-50"
                      }`}
                  >
                    <FontAwesomeIcon
                      icon={s.icon}
                      className={`text-xs w-3.5 ${activeStyle === s.key ? "ev-icon-gradient" : "text-slate-400"}`}
                    />
                    <span>{s.label}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ── DESKTOP Bottom-Right Utility Stack (Recenter + Zoom + / -) with hover tooltips ── */}
      {mapLoaded && (
        <div className="hidden lg:flex flex-col items-center gap-2 absolute bottom-8 right-4 z-20">
          <div className="relative group">
            <span
              role="tooltip"
              className="pointer-events-none absolute right-12 top-1/2 -translate-y-1/2 whitespace-nowrap
                         rounded-lg bg-slate-900/90 px-2.5 py-1 text-[11px] font-medium text-white shadow-md
                         opacity-0 group-hover:opacity-100 transition-opacity duration-150"
            >
              My location
            </span>
            <button
              type="button"
              onClick={recenter}
              title="My location"
              aria-label="Center map on my location"
              className={`w-10 h-10 rounded-full flex items-center justify-center active:scale-95 transition cursor-pointer ${
                followUser && isTrackingLive
                  ? "ev-bg-gradient text-white shadow-[0_4px_16px_rgba(20,184,166,0.45)]"
                  : "bg-white/95 backdrop-blur-md shadow-[0_4px_16px_rgba(15,23,42,0.12)] border border-slate-200/70 hover:bg-white"
              }`}
            >
              <FontAwesomeIcon
                icon={faLocationCrosshairs}
                className={`text-sm ${
                  followUser && isTrackingLive
                    ? "text-white"
                    : userLocation
                      ? "ev-icon-gradient"
                      : "text-slate-600"
                }`}
              />
            </button>
          </div>

          <div className="flex flex-col rounded-2xl bg-white/95 backdrop-blur-md shadow-[0_4px_16px_rgba(15,23,42,0.12)] border border-slate-200/70 divide-y divide-slate-100">
            <div className="relative group">
              <span
                role="tooltip"
                className="pointer-events-none absolute right-12 top-1/2 -translate-y-1/2 whitespace-nowrap
                           rounded-lg bg-slate-900/90 px-2.5 py-1 text-[11px] font-medium text-white shadow-md
                           opacity-0 group-hover:opacity-100 transition-opacity duration-150"
              >
                Zoom in
              </span>
              <button
                type="button"
                onClick={() => mapRef.current?.zoomIn()}
                title="Zoom in"
                aria-label="Zoom in"
                className="w-10 h-10 rounded-t-2xl flex items-center justify-center text-slate-700 hover:bg-slate-50 active:bg-slate-100 transition cursor-pointer"
              >
                <FontAwesomeIcon icon={faPlus} className="text-xs" />
              </button>
            </div>
            <div className="relative group">
              <span
                role="tooltip"
                className="pointer-events-none absolute right-12 top-1/2 -translate-y-1/2 whitespace-nowrap
                           rounded-lg bg-slate-900/90 px-2.5 py-1 text-[11px] font-medium text-white shadow-md
                           opacity-0 group-hover:opacity-100 transition-opacity duration-150"
              >
                Zoom out
              </span>
              <button
                type="button"
                onClick={() => mapRef.current?.zoomOut()}
                title="Zoom out"
                aria-label="Zoom out"
                className="w-10 h-10 rounded-b-2xl flex items-center justify-center text-slate-700 hover:bg-slate-50 active:bg-slate-100 transition cursor-pointer"
              >
                <FontAwesomeIcon icon={faMinus} className="text-xs" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── MOBILE Bottom-Right Floating Stack (My Location + Map Style/Layers) ── */}
      {mapLoaded && !hideMobileControls && (
        <div
          style={{
            bottom: `${mobileBottomPx}px`,
            transition: "bottom 0.34s cubic-bezier(0.22, 1, 0.36, 1)",
          }}
          className="lg:hidden fixed right-3 z-20 flex flex-col items-center gap-2.5"
        >
          <div className="relative group">
            <span
              role="tooltip"
              className="pointer-events-none absolute right-12 top-1/2 -translate-y-1/2 whitespace-nowrap
                         rounded-lg bg-slate-900/90 px-2.5 py-1 text-[11px] font-medium text-white shadow-md
                         opacity-0 group-hover:opacity-100 transition-opacity duration-150"
            >
              My location
            </span>
            <button
              type="button"
              onClick={recenter}
              title="My location"
              aria-label="Center map on my location"
              className={`w-10 h-10 rounded-full flex items-center justify-center active:scale-95 transition ${
                followUser && isTrackingLive
                  ? "ev-bg-gradient text-white shadow-[0_4px_14px_rgba(20,184,166,0.45)]"
                  : "bg-white/95 backdrop-blur-md shadow-[0_4px_14px_rgba(15,23,42,0.16)] border border-slate-200/60"
              }`}
            >
              <FontAwesomeIcon
                icon={faLocationCrosshairs}
                className={`text-sm ${
                  followUser && isTrackingLive
                    ? "text-white"
                    : userLocation
                      ? "ev-icon-gradient"
                      : "text-slate-600"
                }`}
              />
            </button>
          </div>

          <div ref={mobileStyleRef} className="relative group">
            <span
              role="tooltip"
              className={`pointer-events-none absolute right-12 top-1/2 -translate-y-1/2 whitespace-nowrap
                         rounded-lg bg-slate-900/90 px-2.5 py-1 text-[11px] font-medium text-white shadow-md
                         transition-opacity duration-150
                         ${showStylePicker ? "opacity-0" : "opacity-0 group-hover:opacity-100"}`}
            >
              Map: {currentStyleObj.label}
            </span>
            <button
              type="button"
              onClick={() => setShowStylePicker((p) => !p)}
              title={`Map style: ${currentStyleObj.label}`}
              aria-label={`Map style: ${currentStyleObj.label}`}
              aria-expanded={showStylePicker}
              className={`w-10 h-10 rounded-full flex items-center justify-center active:scale-95 transition
                ${
                  showStylePicker
                    ? "ev-bg-gradient text-white shadow-[0_4px_14px_rgba(20,184,166,0.4)]"
                    : "bg-white/95 backdrop-blur-md shadow-[0_4px_14px_rgba(15,23,42,0.16)] border border-slate-200/60"
                }`}
            >
              <FontAwesomeIcon
                icon={currentStyleObj.icon}
                className={`text-sm ${showStylePicker ? "text-white" : "ev-icon-gradient"}`}
              />
            </button>

            {/* Other 2 style options fan out left (total 3 icons visible — zero duplicate of active mode) */}
            {showStylePicker && (
              <div className="absolute right-12 top-1/2 -translate-y-1/2 flex items-center gap-2 z-30">
                {MAP_STYLES.filter((s) => s.key !== activeStyle).map((s) => (
                  <div key={s.key} className="relative group/opt">
                    <span
                      role="tooltip"
                      className="pointer-events-none absolute bottom-12 left-1/2 -translate-x-1/2 whitespace-nowrap
                                 rounded-lg bg-slate-900/90 px-2 py-1 text-[10px] font-medium text-white shadow-md
                                 opacity-0 group-hover/opt:opacity-100 transition-opacity duration-150"
                    >
                      {s.label}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleStyleChange(s)}
                      title={s.label}
                      aria-label={`${s.label} map`}
                      className="w-10 h-10 rounded-full flex items-center justify-center active:scale-90 transition-all duration-150 shadow-[0_4px_14px_rgba(15,23,42,0.16)] bg-white/95 backdrop-blur-md border border-slate-200/70 hover:bg-white"
                    >
                      <FontAwesomeIcon icon={s.icon} className="text-sm ev-icon-gradient" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
});

export default MapView;
