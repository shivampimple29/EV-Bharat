import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faBolt } from "@fortawesome/free-solid-svg-icons";

export default function EVLoader({
  label = "Loading...",
  sublabel = "",
  fullScreen = false,
  className = "",
}) {
  return (
    <div
      className={`flex flex-col items-center justify-center ${
        fullScreen ? "min-h-screen bg-gray-50" : "w-full h-full"
      } ${className}`}
    >
      {/* Clean EV Bharat logo with Hero liquid bottom-to-top charge animation */}
      <div className="relative w-12 h-12 mb-5 rounded-full overflow-hidden shrink-0
                      bg-gradient-to-br from-teal-700 to-emerald-800
                      flex items-center justify-center
                      shadow-[0_4px_18px_rgba(20,184,166,0.35)]">
        {/* Rising liquid charge fill (teal-500 -> emerald-400) */}
        <span className="ev-badge-liquid absolute inset-0 bg-gradient-to-br from-teal-500 to-emerald-400" />
        {/* Crisp upward light-sweep energy beam */}
        <span className="ev-badge-beam absolute -inset-x-4 h-5 bg-gradient-to-r from-transparent via-white/75 to-transparent blur-[1px]" />
        {/* Solid white original FontAwesome bolt icon */}
        <FontAwesomeIcon
          icon={faBolt}
          className="relative z-10 text-white text-xl"
        />
      </div>

      {label && (
        <p className="text-xs font-bold tracking-[0.2em] uppercase
                      bg-gradient-to-br from-teal-500 to-emerald-400
                      bg-clip-text text-transparent">
          {label}
        </p>
      )}

      {sublabel && (
        <p className="text-gray-400 text-xs mt-1.5 tracking-wide">
          {sublabel}
        </p>
      )}
    </div>
  );
}
