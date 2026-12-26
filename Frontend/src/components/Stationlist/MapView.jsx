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

// Exact FontAwesome bolt geometry for map markers (100% consistent with Navbar/Hero logo)
const [BOLT_W, BOLT_H, , , BOLT_PATH] = faBolt.icon;
const BOLT_SVG = `<svg width="13" height="15" viewBox="0 0 ${BOLT_W} ${BOLT_H}" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="${BOLT_PATH}" fill="#ffffff"/></svg>`;

mapboxgl.accessToken = import.meta.env.VITE_MAPBOX_TOKEN;

const MAP_STYLES = [
  { key: "streets", label: "Streets", icon: faMap, url: "mapbox://styles/mapbox/streets-v11" },
  { key: "satellite", label: "Satellite", icon: faSatellite, url: "mapbox://styles/mapbox/satellite-streets-v12" },
  { key: "light", label: "Light", icon: faLightbulb, url: "mapbox://styles/mapbox/light-v11" },
];

// ─── Marker creators (inner dot keeps transform independent from Mapbox translate) ──
const mkUserDot = () => {
  const el = document.createElement("div");
  el.style.cssText =
    "width:20px;height:20px;background:#3b82f6;border:3px solid white;border-radius:50%;box-shadow:0 0 0 6px rgba(59,130,246,0.22);";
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
    mobileSheetOffset = 0,
    mobileSheetSnap = "half",
    onSelectStation,
    onStationsLoaded,
    onDirectionsUpdate,
    onPlannerUpdate,
  },
  ref
) {
  const mapContainer = useRef(null);
  const mapRef = useRef(null);

  const [mapLoaded, setMapLoaded] = useState(false);
  const [activeStyle, setActiveStyle] = useState("streets");
  const [showStylePicker, setShowStylePicker] = useState(false);
  const [userLocation, setUserLocation] = useState(null);
  const [routeStationCount, setRouteStationCount] = useState(null);

  // Refs for persistent marker/layer control & latest callbacks
  const userMarkerRef = useRef(null);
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
  const lastCenteredIdRef = useRef(null);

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

  const clearTripRoute = useCallback(() => {
    const map = mapRef.current;
    if (!map) return;
    ["trip-dash", "trip-route", "trip-casing", "trip-glow"].forEach((id) => {
      if (map.getLayer(id)) map.removeLayer(id);
    });
    if (map.getSource("trip-route")) map.removeSource("trip-route");
  }, []);

  const clearNavLayers = useCallback(() => {
    const map = mapRef.current;
    if (!map) return;
    ["nav-dash", "nav-route", "nav-casing", "nav-glow"].forEach((id) => {
      if (map.getLayer(id)) map.removeLayer(id);
    });
    if (map.getSource("nav-route")) map.removeSource("nav-route");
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

  const placeUserMarker = useCallback((loc) => {
    if (!mapRef.current) return;
    if (userMarkerRef.current) userMarkerRef.current.remove();
    userMarkerRef.current = new mapboxgl.Marker({ element: mkUserDot() })
      .setLngLat([loc.lng, loc.lat])
      .addTo(mapRef.current);
  }, []);

  // ── 4-layer blue navigation route ──────────────────────────────────────────
  const drawRoute = useCallback(async (origin, dest) => {
    const map = mapRef.current;
    if (!map) return;
    onDirectionsUpdateRef.current?.({ loading: true, error: null });
    try {
      const url = `https://api.mapbox.com/directions/v5/mapbox/driving/${origin.lng},${origin.lat};${dest.lng},${dest.lat}?geometries=geojson&access_token=${mapboxgl.accessToken}`;
      const data = await (await fetch(url)).json();
      if (!data.routes?.length) {
        onDirectionsUpdateRef.current?.({ error: "No route found to this station." });
        return;
      }
      const route = data.routes[0];
      onDirectionsUpdateRef.current?.({
        routeInfo: {
          distance: (route.distance / 1000).toFixed(1),
          duration: Math.round(route.duration / 60),
        },
      });

      ["nav-dash", "nav-route", "nav-casing", "nav-glow"].forEach((id) => {
        if (map.getLayer(id)) map.removeLayer(id);
      });
      if (map.getSource("nav-route")) map.removeSource("nav-route");

      map.addSource("nav-route", {
        type: "geojson",
        data: { type: "Feature", geometry: route.geometry },
      });
      map.addLayer({
        id: "nav-glow",
        type: "line",
        source: "nav-route",
        layout: { "line-join": "round", "line-cap": "round" },
        paint: { "line-color": "#3b82f6", "line-width": 20, "line-blur": 12, "line-opacity": 0.25 },
      });
      map.addLayer({
        id: "nav-casing",
        type: "line",
        source: "nav-route",
        layout: { "line-join": "round", "line-cap": "round" },
        paint: { "line-color": "#1d4ed8", "line-width": 11, "line-opacity": 0.9 },
      });
      map.addLayer({
        id: "nav-route",
        type: "line",
        source: "nav-route",
        layout: { "line-join": "round", "line-cap": "round" },
        paint: { "line-color": "#60a5fa", "line-width": 7 },
      });
      map.addLayer({
        id: "nav-dash",
        type: "line",
        source: "nav-route",
        layout: { "line-join": "round", "line-cap": "round" },
        paint: {
          "line-color": "#ffffff",
          "line-width": 2,
          "line-dasharray": [0, 3, 3],
          "line-opacity": 0.55,
        },
      });
    } catch (err) {
      console.error("drawRoute error:", err);
      onDirectionsUpdateRef.current?.({ error: "Route calculation failed." });
    } finally {
      onDirectionsUpdateRef.current?.({ loading: false });
    }
  }, []);

  const clearNavigation = useCallback(() => {
    clearNavLayers();
    if (destMarkerRef.current) {
      destMarkerRef.current.remove();
      destMarkerRef.current = null;
    }
    navActiveRef.current = false;
    showStationMarkers();
    onDirectionsUpdateRef.current?.({
      loading: false,
      gpsLoading: false,
      error: null,
      routeInfo: null,
      navActive: false,
    });
  }, [clearNavLayers, showStationMarkers]);

  const startNavigation = useCallback(
    async (stationOverride = null) => {
      const target = stationOverride || selectedStationRef.current;
      if (!target?.location?.coordinates) return;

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
    ]
  );

  const clearRoutePlanner = useCallback(() => {
    clearTripRoute();
    clearRouteStationMarkers();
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
    onPlannerUpdateRef.current?.({ loading: false, error: null, routeInfo: null });
  }, [clearTripRoute, clearRouteStationMarkers, showStationMarkers]);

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
      onPlannerUpdateRef.current?.({ sourceInput: name });
    } catch (err) {
      onPlannerUpdateRef.current?.({ error: err.message });
    } finally {
      onPlannerUpdateRef.current?.({ loading: false });
    }
  }, [getGPS, placeUserMarker]);

  const searchAlongRoute = useCallback(
    async (srcText, dstText) => {
      if (!srcText?.trim() || !dstText?.trim()) {
        onPlannerUpdateRef.current?.({ error: "Please enter both source and destination." });
        return;
      }
      onPlannerUpdateRef.current?.({ loading: true, error: null, routeInfo: null });
      const map = mapRef.current;
      if (!map) return;

      try {
        // Clear any active single-station nav line
        clearNavLayers();
        if (destMarkerRef.current) {
          destMarkerRef.current.remove();
          destMarkerRef.current = null;
        }
        navActiveRef.current = false;

        const [src, dst] = await Promise.all([geocode(srcText.trim()), geocode(dstText.trim())]);
        const dirUrl = `https://api.mapbox.com/directions/v5/mapbox/driving/${src.lng},${src.lat};${dst.lng},${dst.lat}?geometries=geojson&overview=full&access_token=${mapboxgl.accessToken}`;
        const dirData = await (await fetch(dirUrl)).json();
        if (!dirData.routes?.length) {
          throw new Error("No route found between these locations.");
        }
        const route = dirData.routes[0];
        const coordinates = route.geometry.coordinates;

        // Draw 4-layer navigation-blue trip route (unified with Directions)
        clearTripRoute();
        map.addSource("trip-route", {
          type: "geojson",
          data: { type: "Feature", geometry: route.geometry },
        });
        map.addLayer({
          id: "trip-glow",
          type: "line",
          source: "trip-route",
          layout: { "line-join": "round", "line-cap": "round" },
          paint: { "line-color": "#3b82f6", "line-width": 20, "line-blur": 12, "line-opacity": 0.25 },
        });
        map.addLayer({
          id: "trip-casing",
          type: "line",
          source: "trip-route",
          layout: { "line-join": "round", "line-cap": "round" },
          paint: { "line-color": "#1d4ed8", "line-width": 11, "line-opacity": 0.9 },
        });
        map.addLayer({
          id: "trip-route",
          type: "line",
          source: "trip-route",
          layout: { "line-join": "round", "line-cap": "round" },
          paint: { "line-color": "#60a5fa", "line-width": 7 },
        });
        map.addLayer({
          id: "trip-dash",
          type: "line",
          source: "trip-route",
          layout: { "line-join": "round", "line-cap": "round" },
          paint: {
            "line-color": "#ffffff",
            "line-width": 2,
            "line-dasharray": [0, 3, 3],
            "line-opacity": 0.55,
          },
        });

        if (sourcePinRef.current) sourcePinRef.current.remove();
        if (tripDestPinRef.current) tripDestPinRef.current.remove();

        sourcePinRef.current = new mapboxgl.Marker({ element: mkSourcePin() })
          .setLngLat([src.lng, src.lat])
          .addTo(map);
        tripDestPinRef.current = new mapboxgl.Marker({ element: mkDestPin() })
          .setLngLat([dst.lng, dst.lat])
          .addTo(map);

        const bounds = new mapboxgl.LngLatBounds();
        coordinates.forEach(([lng, lat]) => bounds.extend([lng, lat]));
        map.fitBounds(bounds, { padding: getMapPadding(), duration: 1100 });

        hideStationMarkers();
        clearRouteStationMarkers();

        // Sample coords before POST — prevents 413 payload limit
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

        routeStations.forEach((station) => {
          const [sLng, sLat] = station.location.coordinates;
          const el = mkStationDot();
          const dot = el.querySelector("[data-role='marker-dot']");
          el.addEventListener("click", (e) => {
            e.stopPropagation();
            onSelectStationRef.current?.(station);
          });
          const marker = new mapboxgl.Marker({ element: el }).setLngLat([sLng, sLat]).addTo(map);
          routeStationEntriesRef.current.push({ id: station._id, marker, dot });
        });

        setRouteStationCount(routeStations.length);
        onPlannerUpdateRef.current?.({
          routeInfo: {
            distance: (route.distance / 1000).toFixed(1),
            duration: Math.round(route.duration / 60),
            stationCount: routeStations.length,
          },
        });
      } catch (err) {
        console.error("searchAlongRoute failed:", err);
        onPlannerUpdateRef.current?.({ error: err.message || "Something went wrong. Try again." });
      } finally {
        onPlannerUpdateRef.current?.({ loading: false });
      }
    },
    [clearNavLayers, clearTripRoute, clearRouteStationMarkers, hideStationMarkers, getMapPadding]
  );

  const recenter = useCallback(async () => {
    const map = mapRef.current;
    if (!map) return;
    if (userLocationRef.current) {
      map.flyTo({ center: [userLocationRef.current.lng, userLocationRef.current.lat], zoom: 13 });
      return;
    }
    try {
      const loc = await getGPS();
      userLocationRef.current = loc;
      setUserLocation(loc);
      placeUserMarker(loc);
      map.flyTo({ center: [loc.lng, loc.lat], zoom: 13 });
    } catch {
      // Fallback to currently selected station if GPS denied
      const coords = selectedStationRef.current?.location?.coordinates;
      if (coords) map.flyTo({ center: coords, zoom: 13 });
    }
  }, [getGPS, placeUserMarker]);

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
    clearNavigation,
    useGPSForSource,
    searchAlongRoute,
    clearRoutePlanner,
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
      map.remove();
      mapRef.current = null;
    };
  }, [placeUserMarker, highlightSelectedMarker]);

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
        if (navActiveRef.current && userLocationRef.current && selectedStationRef.current) {
          const [dLng, dLat] = selectedStationRef.current.location.coordinates;
          drawRoute(userLocationRef.current, { lng: dLng, lat: dLat });
        }
      });
    },
    [drawRoute]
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
                          ? "bg-emerald-50 text-teal-600"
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
              className="w-10 h-10 rounded-full bg-white/95 backdrop-blur-md shadow-[0_4px_16px_rgba(15,23,42,0.12)] border border-slate-200/70 flex items-center justify-center hover:bg-white active:scale-95 transition cursor-pointer"
            >
              <FontAwesomeIcon
                icon={faLocationCrosshairs}
                className={`text-sm ${userLocation ? "ev-icon-gradient" : "text-slate-600"}`}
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
              className="w-10 h-10 rounded-full bg-white/95 backdrop-blur-md shadow-[0_4px_14px_rgba(15,23,42,0.16)] border border-slate-200/60 flex items-center justify-center active:scale-95 transition"
            >
              <FontAwesomeIcon
                icon={faLocationCrosshairs}
                className={`text-sm ${userLocation ? "ev-icon-gradient" : "text-slate-600"}`}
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
