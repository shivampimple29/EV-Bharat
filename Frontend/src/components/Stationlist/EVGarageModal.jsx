import { useState, useEffect, useRef } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faXmark,
  faBatteryThreeQuarters,
  faBolt,
  faRoad,
  faPlug,
  faLocationArrow,
  faCheck,
  faPalette,
} from "@fortawesome/free-solid-svg-icons";
import { ShowroomVehicle } from "./VehicleArt";
import ColorRingPicker from "./ColorRingPicker";
import {
  EV_CATEGORIES,
  EV_PRESETS,
  EV_PAINT_COLORS,
  CUSTOM_SILHOUETTES,
  DEFAULT_CUSTOM_PAINT,
  getPaintColor,
  isLightHex,
} from "./evTripHelpers";

/**
 * Interactive EV-Bharat Virtual Garage Lobby.
 * Replaces the native <select> dropdown with a 3D-shaded showroom for Cars, Scooters, Bikes & Custom EVs.
 * Changes preview live on the tilted stage and update the real Mapbox tracking avatar on confirm.
 */
export default function EVGarageModal({ open, profile, onClose, onConfirm }) {
  if (!open || !profile) return null;
  return <EVGarageLobby profile={profile} onClose={onClose} onConfirm={onConfirm} />;
}

function EVGarageLobby({ profile, onClose, onConfirm }) {
  const [draft, setDraft] = useState(profile);
  const [activeCategory, setActiveCategory] = useState(profile?.category || "car");
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });
  const [ringOpen, setRingOpen] = useState(false);
  const stageRef = useRef(null);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape") onClose?.();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const customPaint = draft.customPaint || DEFAULT_CUSTOM_PAINT;
  const paint = getPaintColor(draft.colorId, customPaint);
  const categoryPresets = EV_PRESETS.filter((p) => p.category === activeCategory);
  const selectedPreset = EV_PRESETS.find((p) => p.id === draft.presetId) || EV_PRESETS[0];

  const handleStageMove = (clientX, clientY) => {
    const el = stageRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const nx = ((clientX - rect.left) / rect.width - 0.5) * 2; // -1..1
    const ny = ((clientY - rect.top) / rect.height - 0.5) * 2;
    setTilt({ rx: -ny * 7, ry: nx * 10 });
  };

  const handleSelectPreset = (preset) => {
    setDraft((d) => ({
      ...d,
      presetId: preset.id,
      category: preset.category,
      silhouette: preset.id === "custom" ? d.silhouette : preset.silhouette,
      batteryKwh: preset.id === "custom" ? d.batteryKwh : preset.batteryKwh,
      realRangeKm: preset.id === "custom" ? d.realRangeKm : preset.realRangeKm,
      avatarStyle: "vehicle",
    }));
  };

  const displaySilhouette = draft.avatarStyle === "arrow" ? "arrow" : draft.silhouette;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/45 backdrop-blur-sm p-0 sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose?.();
      }}
      role="dialog"
      aria-modal="true"
      aria-label="EV Bharat Virtual Garage"
    >
      <div className="w-full sm:max-w-[500px] max-h-[92vh] flex flex-col bg-white rounded-t-3xl sm:rounded-3xl shadow-[0_24px_64px_rgba(15,23,42,0.28)] border border-slate-200/80 overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-5 pt-4 pb-3 border-b border-slate-100 shrink-0">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.16em] ev-text-gradient">
              EV Bharat Garage
            </p>
            <h2 className="text-lg font-bold text-slate-900 leading-tight">
              Choose Your Vehicle
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close garage"
            className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 flex items-center justify-center transition-colors cursor-pointer"
          >
            <FontAwesomeIcon icon={faXmark} className="text-xs" />
          </button>
        </div>

        {/* Scrollable body */}
        <div className="overflow-y-auto px-5 py-4 space-y-4">
          {/* Category Segmented Tabs: Cars | Scooters | Bikes | Custom */}
          <div className="grid grid-cols-4 gap-1 p-1 rounded-2xl bg-slate-100">
            {EV_CATEGORIES.map((cat) => {
              const active = activeCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => {
                    setActiveCategory(cat.id);
                    const first = EV_PRESETS.find((p) => p.category === cat.id);
                    if (first && draft.category !== cat.id) {
                      handleSelectPreset(first);
                    }
                  }}
                  className={`py-2 px-1 rounded-xl text-[11px] sm:text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
                    active
                      ? "ev-bg-gradient text-white shadow-sm"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  {cat.label}
                </button>
              );
            })}
          </div>

          {/* Interactive 3D Showroom Stage */}
          <div
            ref={stageRef}
            onMouseMove={(e) => handleStageMove(e.clientX, e.clientY)}
            onMouseLeave={() => setTilt({ rx: 0, ry: 0 })}
            onTouchMove={(e) => {
              if (e.touches[0]) handleStageMove(e.touches[0].clientX, e.touches[0].clientY);
            }}
            onTouchEnd={() => setTilt({ rx: 0, ry: 0 })}
            className="relative rounded-2xl border border-[#14b8a6]/20 overflow-hidden px-4 pt-5 pb-4 select-none"
            style={{
              background: `radial-gradient(ellipse at 50% 35%, ${paint.glow} 0%, #f0fdfa 45%, #f8fafc 100%)`,
            }}
          >
            {/* Top floating vehicle badge */}
            <div className="flex items-center justify-between gap-2 mb-1">
              <div className="min-w-0">
                <p className="text-sm font-bold text-slate-900 truncate leading-tight">
                  {selectedPreset.label}
                </p>
                <p className="text-[11px] font-medium text-slate-500">
                  {draft.avatarStyle === "arrow"
                    ? "Classic Nav Arrow"
                    : `${selectedPreset.bodyStyle} · ${paint.label}`}
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  setDraft((d) => ({
                    ...d,
                    avatarStyle: d.avatarStyle === "arrow" ? "vehicle" : "arrow",
                  }))
                }
                className={`shrink-0 px-2.5 py-1 rounded-full text-[10px] font-semibold flex items-center gap-1 border transition-all cursor-pointer ${
                  draft.avatarStyle === "arrow"
                    ? "ev-bg-gradient text-white border-transparent"
                    : "bg-white/90 text-slate-600 border-slate-200 hover:bg-white"
                }`}
              >
                <FontAwesomeIcon icon={faLocationArrow} className="text-[9px]" />
                Arrow
              </button>
            </div>

            {/* Tilted 3D Vehicle Preview */}
            <div
              className="w-full h-36 sm:h-40 flex items-center justify-center transition-transform duration-150 ease-out"
              style={{
                transform: `perspective(820px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
              }}
            >
              <ShowroomVehicle
                silhouette={displaySilhouette}
                colorId={draft.colorId}
                customPaint={customPaint}
                className="w-full max-w-[260px] h-full drop-shadow-[0_12px_20px_rgba(15,37,87,0.16)]"
              />
            </div>

            {/* Spec Chips */}
            <div className="grid grid-cols-3 gap-2 mt-1">
              <div className="rounded-xl bg-white/85 border border-white px-2 py-1.5 text-center shadow-xs">
                <FontAwesomeIcon icon={faBolt} className="ev-icon-gradient text-[10px]" />
                <p className="text-xs font-bold text-slate-900 tabular-nums leading-tight mt-0.5">
                  {draft.batteryKwh} kWh
                </p>
              </div>
              <div className="rounded-xl bg-white/85 border border-white px-2 py-1.5 text-center shadow-xs">
                <FontAwesomeIcon icon={faRoad} className="ev-icon-gradient text-[10px]" />
                <p className="text-xs font-bold text-slate-900 tabular-nums leading-tight mt-0.5">
                  ~{draft.realRangeKm} km
                </p>
              </div>
              <div className="rounded-xl bg-white/85 border border-white px-2 py-1.5 text-center shadow-xs">
                <FontAwesomeIcon icon={faPlug} className="ev-icon-gradient text-[10px]" />
                <p className="text-[11px] font-bold text-slate-900 truncate leading-tight mt-0.5">
                  {selectedPreset.plug}
                </p>
              </div>
            </div>
          </div>

          {/* Clean Single-Row Paint Swatches + Rainbow Ring Trigger (never overflows screen) */}
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 shrink-0">
              Paint
            </span>
            <div className="flex items-center gap-2 flex-nowrap">
              {EV_PAINT_COLORS.slice(0, 5).map((swatch) => {
                const active = draft.colorId === swatch.id;
                return (
                  <button
                    key={swatch.id}
                    type="button"
                    title={swatch.label}
                    aria-label={`Paint finish ${swatch.label}`}
                    onClick={() => setDraft((d) => ({ ...d, colorId: swatch.id }))}
                    className={`w-7 h-7 rounded-full flex items-center justify-center transition-transform cursor-pointer border shrink-0 ${
                      active
                        ? "scale-110 ring-2 ring-[#14b8a6] ring-offset-2 border-white"
                        : "border-slate-200 hover:scale-105"
                    }`}
                    style={{
                      background: `linear-gradient(135deg, ${swatch.light} 0%, ${swatch.mid} 55%, ${swatch.dark} 100%)`,
                    }}
                  >
                    {active && (
                      <FontAwesomeIcon
                        icon={faCheck}
                        className={`text-[10px] ${swatch.id === "white" ? "text-slate-700" : "text-white"}`}
                      />
                    )}
                  </button>
                );
              })}

              {/* Opens blurred full-screen 360° Color Ring (zero hex codes!) */}
              <button
                type="button"
                title="Open Color Ring"
                aria-label="Open full-spectrum color ring"
                onClick={() => setRingOpen(true)}
                className={`w-7 h-7 rounded-full flex items-center justify-center transition-transform cursor-pointer border shrink-0 ${
                  draft.colorId === "custom"
                    ? "scale-110 ring-2 ring-[#14b8a6] ring-offset-2 border-white"
                    : "border-slate-200 hover:scale-105"
                }`}
                style={{
                  background:
                    draft.colorId === "custom"
                      ? customPaint.mode === "gradient"
                        ? `linear-gradient(135deg, ${customPaint.colorA} 0%, ${customPaint.colorB} 100%)`
                        : customPaint.colorA
                      : "conic-gradient(from 0deg, #ff3b30, #ff9500, #ffcc00, #34c759, #00c7be, #007aff, #5856d6, #ff2d55, #ff3b30)",
                }}
              >
                <FontAwesomeIcon
                  icon={draft.colorId === "custom" ? faCheck : faPalette}
                  className={`text-[10px] ${
                    draft.colorId === "custom" && isLightHex(customPaint.colorA)
                      ? "text-slate-800"
                      : "text-white drop-shadow"
                  }`}
                />
              </button>
            </div>
          </div>

          {/* Horizontal Scrollable Vehicle Cards (or Custom EV Builder) */}
          {activeCategory === "custom" ? (
            <div className="space-y-3 rounded-2xl bg-slate-50 border border-slate-100 p-3.5">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 mb-2">
                  Body Silhouette
                </p>
                <div className="grid grid-cols-3 gap-1.5">
                  {CUSTOM_SILHOUETTES.map((s) => {
                    const active = draft.silhouette === s.id;
                    return (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() =>
                          setDraft((d) => ({ ...d, presetId: "custom", category: "custom", silhouette: s.id, avatarStyle: "vehicle" }))
                        }
                        className={`rounded-xl p-1.5 border text-center transition-all cursor-pointer ${
                          active
                            ? "bg-teal-50/80 border-[#14b8a6] shadow-xs"
                            : "bg-white border-slate-200 hover:border-slate-300"
                        }`}
                      >
                        <ShowroomVehicle silhouette={s.id} colorId={draft.colorId} customPaint={customPaint} className="w-full h-10" />
                        <span className="text-[10px] font-semibold text-slate-700">{s.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <label className="block">
                  <span className="text-[10px] font-semibold text-slate-500">Battery (kWh)</span>
                  <input
                    type="number"
                    min="2"
                    max="200"
                    value={draft.batteryKwh}
                    onChange={(e) =>
                      setDraft((d) => ({
                        ...d,
                        presetId: "custom",
                        batteryKwh: Math.max(2, Math.min(200, Number(e.target.value) || 40)),
                      }))
                    }
                    className="w-full mt-1 px-3 py-2 text-xs font-semibold bg-white border border-slate-200 rounded-xl outline-none focus:border-teal-400 tabular-nums"
                  />
                </label>
                <label className="block">
                  <span className="text-[10px] font-semibold text-slate-500">Real Range (km)</span>
                  <input
                    type="number"
                    min="30"
                    max="1000"
                    value={draft.realRangeKm}
                    onChange={(e) =>
                      setDraft((d) => ({
                        ...d,
                        presetId: "custom",
                        realRangeKm: Math.max(30, Math.min(1000, Number(e.target.value) || 300)),
                      }))
                    }
                    className="w-full mt-1 px-3 py-2 text-xs font-semibold bg-white border border-slate-200 rounded-xl outline-none focus:border-teal-400 tabular-nums"
                  />
                </label>
              </div>
            </div>
          ) : (
            <div className="flex gap-2.5 overflow-x-auto pb-1 -mx-1 px-1">
              {categoryPresets.map((preset) => {
                const active = draft.presetId === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => handleSelectPreset(preset)}
                    className={`shrink-0 w-[132px] rounded-2xl p-2.5 border text-left transition-all cursor-pointer ${
                      active
                        ? "bg-teal-50/75 border-[#14b8a6] shadow-sm"
                        : "bg-slate-50/80 border-slate-200/80 hover:border-slate-300"
                    }`}
                  >
                    <div className="w-full h-16 flex items-center justify-center">
                      <ShowroomVehicle
                        silhouette={preset.silhouette}
                        colorId={draft.colorId}
                        customPaint={customPaint}
                        className="w-full h-full"
                      />
                    </div>
                    <p className="text-xs font-bold text-slate-900 truncate mt-1">
                      {preset.shortLabel}
                    </p>
                    <p className="text-[10px] font-medium text-slate-500 tabular-nums">
                      {preset.batteryKwh} kWh · ~{preset.realRangeKm} km
                    </p>
                  </button>
                );
              })}
            </div>
          )}

          {/* Starting Battery Slider */}
          <div className="rounded-2xl bg-slate-50 border border-slate-100 px-3.5 py-3">
            <div className="flex items-center justify-between text-xs mb-1.5">
              <span className="inline-flex items-center gap-1.5 font-semibold text-slate-700">
                <FontAwesomeIcon icon={faBatteryThreeQuarters} className="ev-icon-gradient text-sm" />
                Starting Battery Level
              </span>
              <span className="font-bold tabular-nums ev-text-gradient">{draft.startSoc}%</span>
            </div>
            <input
              type="range"
              min="10"
              max="100"
              step="5"
              value={draft.startSoc}
              onChange={(e) => setDraft((d) => ({ ...d, startSoc: Number(e.target.value) }))}
              className="w-full accent-teal-600 cursor-pointer"
            />
          </div>
        </div>

        {/* Sticky Footer CTA */}
        <div className="px-5 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))] border-t border-slate-100 bg-white shrink-0">
          <button
            type="button"
            onClick={() => {
              onConfirm?.(draft);
              onClose?.();
            }}
            className="w-full py-3 rounded-2xl ev-bg-gradient hover:brightness-110 text-white text-sm font-bold shadow-md shadow-emerald-900/15 active:scale-[0.98] transition-all cursor-pointer"
          >
            Select {draft.avatarStyle === "arrow" ? "Classic Arrow" : selectedPreset.shortLabel}
          </button>
        </div>
      </div>

      {/* Blurred Floating Full-Spectrum 360° Color Ring */}
      <ColorRingPicker
        open={ringOpen}
        silhouette={displaySilhouette}
        initialPaint={customPaint}
        onClose={() => setRingOpen(false)}
        onApply={(nextPaint) =>
          setDraft((d) => ({ ...d, colorId: "custom", customPaint: nextPaint }))
        }
      />
    </div>
  );
}
