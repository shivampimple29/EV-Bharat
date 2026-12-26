import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faArrowsRotate, faLocationDot } from "@fortawesome/free-solid-svg-icons";
import EVLoader from "../../EVLoader";
import { evToast } from "../../EVToast";

const API_BASE = "https://ev-bharat-backend-j5s4.onrender.com";

const COMMON_REASONS = [
  "Incorrect or incomplete address",
  "Invalid charger specifications",
  "Missing or wrong operator details",
  "Duplicate station entry",
];

function RejectedStation() {
  const navigate = useNavigate();
  const token = localStorage.getItem("token");
  const [station, setStation] = useState(null);
  const [loading, setLoading] = useState(true);

  const handleStatusSync = useCallback(
    (s, showToast = false) => {
      if (!s) return;
      if (s.status === "approved" || s.isVerified) {
        if (showToast) evToast.success("Your station has been approved and is now live.");
        navigate("/station-approved", { replace: true });
      } else if (s.status === "pending") {
        navigate("/verification", { replace: true });
      }
    },
    [navigate],
  );

  const fetchMyStation = useCallback(async () => {
    try {
      const res = await fetch(`${API_BASE}/api/stations/my-station`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) return;
      const data = await res.json();
      const s = data.station || null;
      setStation(s);
      handleStatusSync(s, false);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [token, handleStatusSync]);

  useEffect(() => {
    window.scrollTo(0, 0);
    fetchMyStation();

    let es;
    if (token) {
      es = new EventSource(
        `${API_BASE}/api/stations/my-station/stream?token=${encodeURIComponent(token)}`,
      );
      es.addEventListener("station_update", (event) => {
        try {
          const payload = JSON.parse(event.data);
          if (payload?.station) {
            setStation(payload.station);
            handleStatusSync(payload.station, true);
          }
        } catch {
          fetchMyStation();
        }
      });
    }

    return () => {
      if (es) es.close();
    };
  }, [token, fetchMyStation, handleStatusSync]);

  if (loading) {
    return <EVLoader fullScreen label="Checking Status..." className="bg-[#f8fafc]" />;
  }

  return (
    <div className="min-h-screen bg-[#f8fafc] pt-24 pb-28 md:pb-20 px-4 flex items-center justify-center relative overflow-hidden">
      <div className="absolute -top-24 left-1/4 w-[24rem] h-[24rem] bg-rose-200/20 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-0 right-1/4 w-[20rem] h-[20rem] bg-[#0f2557]/[0.05] rounded-full blur-3xl pointer-events-none" />

      <div className="relative max-w-md w-full">
        <div className="bg-white border border-rose-200/70 rounded-2xl shadow-sm overflow-hidden">
          <div className="h-[3px] w-full bg-gradient-to-r from-red-400 to-rose-500" />

          <div className="p-6 sm:p-8 flex flex-col gap-6">
            <div className="text-center">
              <div className="inline-flex items-center px-3 py-1 rounded-full bg-gradient-to-r from-red-400 to-rose-500 text-white text-[11px] font-bold uppercase tracking-wider mb-4">
                Needs Revision
              </div>
              <h1 className="text-2xl font-bold tracking-tight bg-gradient-to-br from-red-400 to-rose-500 bg-clip-text text-transparent inline-block mb-1.5">
                Station Rejected
              </h1>
              <p className="text-sm text-slate-600 leading-relaxed">
                Your submission did not pass verification. Review the details
                below and resubmit with accurate information.
              </p>
            </div>

            {station && (
              <div className="rounded-2xl bg-rose-50/60 border border-rose-200/70 p-4 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-bold text-[#0b1220] truncate">
                    {station.name}
                  </p>
                  <p className="text-xs text-slate-500 mt-0.5 flex items-center gap-1.5 truncate">
                    <FontAwesomeIcon icon={faLocationDot} className="text-rose-500 text-[11px] shrink-0" />
                    <span className="truncate">
                      {[station.address?.city, station.address?.state].filter(Boolean).join(", ") || "—"}
                    </span>
                  </p>
                </div>
                <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-rose-100 text-rose-600 border border-rose-200 shrink-0">
                  Rejected
                </span>
              </div>
            )}

            <div className="rounded-2xl bg-[#f8fafc] border border-slate-200/70 p-4">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#0b1220] mb-2.5">
                Common Reasons
              </p>
              <ul className="space-y-2">
                {COMMON_REASONS.map((reason) => (
                  <li key={reason} className="flex items-start gap-2.5 text-xs text-slate-600">
                    <span className="w-1.5 h-1.5 rounded-full bg-rose-400 shrink-0 mt-1.5" />
                    <span>{reason}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="flex flex-col gap-2.5">
              <button
                type="button"
                onClick={() => navigate("/add-station")}
                className="w-full py-3 rounded-xl ev-bg-gradient text-white text-sm font-semibold shadow-sm hover:brightness-110 transition-all duration-200 flex items-center justify-center gap-2 cursor-pointer"
              >
                <FontAwesomeIcon icon={faArrowsRotate} className="text-xs" />
                Resubmit Station
              </button>
              <button
                type="button"
                onClick={() => navigate("/")}
                className="w-full py-3 rounded-xl bg-white border border-[#14b8a6]/25 text-sm font-semibold text-[#0f7a8a] hover:border-[#0f7a8a]/45 transition-colors cursor-pointer"
              >
                Back to Home
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default RejectedStation;
