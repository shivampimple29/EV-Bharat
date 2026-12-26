import { useState, useRef, useEffect } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faXmark } from "@fortawesome/free-solid-svg-icons";
import { ShowroomVehicle } from "./VehicleArt";
import { hslToHex, hexToHsl, DEFAULT_CUSTOM_PAINT } from "./evTripHelpers";

// Shortest angular distance on a 360° wheel
function angularDist(a, b) {
  const diff = Math.abs(a - b) % 360;
  return Math.min(diff, 360 - diff);
}

// Convert CSS conic angle (0deg = 12 o'clock, clockwise) to knob position in px
function knobCoords(deg, size, ringThickness) {
  const rad = (deg * Math.PI) / 180;
  const center = size / 2;
  const radius = center - ringThickness / 2;
  return {
    x: center + radius * Math.sin(rad),
    y: center - radius * Math.cos(rad),
  };
}

/**
 * Full-screen blurred floating 360° RGB Color Ring overlay.
 * Built for drivers: ZERO hex codes, ZERO text inputs — just drag around the ring
 * and watch your actual vehicle repaint live right in the center!
 */
export default function ColorRingPicker({
  open,
  silhouette = "suv",
  initialPaint = DEFAULT_CUSTOM_PAINT,
  onClose,
  onApply,
}) {
  if (!open) return null;
  return (
    <ColorRingStage
      silhouette={silhouette}
      initialPaint={initialPaint}
      onClose={onClose}
      onApply={onApply}
    />
  );
}

function ColorRingStage({ silhouette, initialPaint, onClose, onApply }) {
  const initA = hexToHsl(initialPaint?.colorA || DEFAULT_CUSTOM_PAINT.colorA);
  const initB = hexToHsl(initialPaint?.colorB || DEFAULT_CUSTOM_PAINT.colorB);

  const [mode, setMode] = useState(initialPaint?.mode === "solid" ? "solid" : "gradient");
  const [hueA, setHueA] = useState(initA.h);
  const [hueB, setHueB] = useState(initB.h);
  const [lightness, setLightness] = useState(Math.max(16, Math.min(86, initA.l || 48)));

  const ringRef = useRef(null);
  const activeKnobRef = useRef("a");
  const draggingRef = useRef(false);

  const colorA = hslToHex(hueA, 88, lightness);
  const colorB = hslToHex(hueB, 88, lightness);
  const livePaint = { mode, colorA, colorB };

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape") onClose?.();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const angleFromPointer = (clientX, clientY) => {
    const el = ringRef.current;
    if (!el) return null;
    const rect = el.getBoundingClientRect();
    const dx = clientX - (rect.left + rect.width / 2);
    const dy = clientY - (rect.top + rect.height / 2);
    if (Math.hypot(dx, dy) < 28) return null; // ignore center vehicle area
    return ((Math.atan2(dx, -dy) * 180) / Math.PI + 360) % 360;
  };

  const handlePointerDown = (e) => {
    const deg = angleFromPointer(e.clientX, e.clientY);
    if (deg === null) return;
    draggingRef.current = true;
    e.currentTarget.setPointerCapture?.(e.pointerId);

    if (mode === "gradient") {
      activeKnobRef.current =
        angularDist(deg, hueA) <= angularDist(deg, hueB) ? "a" : "b";
    } else {
      activeKnobRef.current = "a";
    }

    if (activeKnobRef.current === "a") setHueA(deg);
    else setHueB(deg);
  };

  const handlePointerMove = (e) => {
    if (!draggingRef.current) return;
    const deg = angleFromPointer(e.clientX, e.clientY);
    if (deg === null) return;
    if (activeKnobRef.current === "a") setHueA(deg);
    else setHueB(deg);
  };

  const handlePointerUp = () => {
    draggingRef.current = false;
  };

  const SIZE = 264;
  const THICKNESS = 28;
  const posA = knobCoords(hueA, SIZE, THICKNESS);
  const posB = knobCoords(hueB, SIZE, THICKNESS);

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-900/35 backdrop-blur-md p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose?.();
      }}
      role="dialog"
      aria-modal="true"
      aria-label="Pick vehicle color"
    >
      <div className="relative w-full max-w-[332px] rounded-3xl bg-white/95 backdrop-blur-xl shadow-[0_24px_64px_rgba(15,23,42,0.28)] border border-white/80 px-5 pt-4 pb-5 flex flex-col items-center gap-4">
        {/* Top close button + minimal mode switch */}
        <div className="w-full flex items-center justify-between">
          <div className="inline-flex p-0.5 rounded-full bg-slate-100 border border-slate-200/70">
            {[
              { id: "solid", label: "Solid" },
              { id: "gradient", label: "Gradient" },
            ].map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setMode(m.id)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all cursor-pointer ${
                  mode === m.id
                    ? "ev-bg-gradient text-white shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close color ring"
            className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 flex items-center justify-center transition-colors cursor-pointer"
          >
            <FontAwesomeIcon icon={faXmark} className="text-xs" />
          </button>
        </div>

        {/* 360° Full-Spectrum RGB Ring with Live Vehicle Preview inside the center */}
        <div
          ref={ringRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          style={{
            width: `${SIZE}px`,
            height: `${SIZE}px`,
            touchAction: "none",
          }}
          className="relative select-none cursor-crosshair shrink-0"
        >
          {/* Smooth conic RGB donut */}
          <div
            className="absolute inset-0 rounded-full shadow-[0_10px_28px_rgba(15,23,42,0.16)]"
            style={{
              background:
                "conic-gradient(from 0deg, #ff3b30, #ff9500, #ffcc00, #34c759, #00c7be, #007aff, #5856d6, #ff2d55, #ff3b30)",
              filter: `brightness(${0.55 + (lightness / 100) * 0.65})`,
            }}
          />

          {/* Clean white studio inner cutout hosting the live vehicle */}
          <div
            className="absolute rounded-full bg-white shadow-inner shadow-slate-900/10 flex flex-col items-center justify-center px-3 pointer-events-none"
            style={{
              inset: `${THICKNESS}px`,
              background: `radial-gradient(circle at 50% 42%, ${colorA}24 0%, #ffffff 70%)`,
            }}
          >
            <ShowroomVehicle
              silhouette={silhouette}
              colorId="custom"
              customPaint={livePaint}
              className="w-full h-28 drop-shadow-[0_10px_18px_rgba(15,23,42,0.16)]"
            />
          </div>

          {/* Draggable Knob A */}
          <span
            aria-hidden="true"
            className="absolute w-7 h-7 -ml-3.5 -mt-3.5 rounded-full border-[3.5px] border-white shadow-[0_4px_12px_rgba(15,23,42,0.34)] pointer-events-none"
            style={{
              left: `${posA.x}px`,
              top: `${posA.y}px`,
              backgroundColor: colorA,
            }}
          />

          {/* Draggable Knob B (Gradient mode only) */}
          {mode === "gradient" && (
            <span
              aria-hidden="true"
              className="absolute w-7 h-7 -ml-3.5 -mt-3.5 rounded-full border-[3.5px] border-white shadow-[0_4px_12px_rgba(15,23,42,0.34)] pointer-events-none flex items-center justify-center"
              style={{
                left: `${posB.x}px`,
                top: `${posB.y}px`,
                backgroundColor: colorB,
              }}
            >
              <span className="w-2 h-2 rounded-full bg-white/90" />
            </span>
          )}
        </div>

        {/* Single slim Dark <-> Bright shade bar (zero numbers, zero hex codes) */}
        <div className="w-full px-1 space-y-1.5">
          <div className="relative h-3.5 rounded-full overflow-hidden shadow-inner shadow-slate-900/15"
            style={{
              background: `linear-gradient(90deg, #0f172a 0%, ${hslToHex(hueA, 88, 50)} 50%, #f8fafc 100%)`,
            }}
          >
            <input
              type="range"
              min="16"
              max="86"
              value={lightness}
              onChange={(e) => setLightness(Number(e.target.value))}
              aria-label="Color brightness"
              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-5 h-5 rounded-full bg-white border-2 border-slate-300 shadow-md"
              style={{ left: `${((lightness - 16) / (86 - 16)) * 100}%` }}
            />
          </div>
          <div className="flex justify-between text-[10px] font-semibold text-slate-400">
            <span>Dark</span>
            <span>Bright</span>
          </div>
        </div>

        {/* One clean EV-Bharat gradient Done button */}
        <button
          type="button"
          onClick={() => {
            onApply?.(livePaint);
            onClose?.();
          }}
          className="w-full py-2.5 rounded-2xl ev-bg-gradient hover:brightness-110 text-white text-sm font-bold shadow-sm active:scale-[0.98] transition-all cursor-pointer"
        >
          Done
        </button>
      </div>
    </div>
  );
}
