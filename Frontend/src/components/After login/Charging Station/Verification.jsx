import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faClock,
  faCircleCheck,
  faLocationDot,
} from "@fortawesome/free-solid-svg-icons";
import EVLoader from "../../EVLoader";
import { evToast } from "../../EVToast";

const API_BASE = "https://ev-bharat-backend-j5s4.onrender.com";

function Verification() {
  const navigate = useNavigate();
  const token = localStorage.getItem("token");
  const [station, setStation] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isLive, setIsLive] = useState(false);

  const handleStatusTransition = useCallback(
    (s, showToast = false) => {
      if (!s) return;
      if (s.status === "approved" || s.isVerified) {
        if (showToast) evToast.success("Your station has been approved and is now live.");
        navigate("/station-approved", { replace: true });
      } else if (s.status === "rejected") {
        if (showToast) evToast.error("Your station submission was rejected. Please review and resubmit.");
        navigate("/station-rejected", { replace: true });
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
      handleStatusTransition(s, false);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [token, handleStatusTransition]);

  useEffect(() => {
    window.scrollTo(0, 0);
    fetchMyStation();

    // Real-time SSE listener for instant cross-device admin approval/rejection
    let es;
    if (token) {
      es = new EventSource(
        `${API_BASE}/api/stations/my-station/stream?token=${encodeURIComponent(token)}`,
      );
      es.addEventListener("connected", () => setIsLive(true));
      es.addEventListener("station_update", (event) => {
        try {
          const payload = JSON.parse(event.data);
          if (payload?.station) {
            setStation(payload.station);
            handleStatusTransition(payload.station, true);
          }
        } catch {
          fetchMyStation();
        }
      });
      es.onerror = () => setIsLive(false);
    }

    // Quiet fallback poll in case an intermediate proxy buffers SSE
    const interval = setInterval(fetchMyStation, 15000);

    return () => {
      if (es) es.close();
      clearInterval(interval);
    };
  }, [token, fetchMyStation, handleStatusTransition]);

  if (loading) {
    return <EVLoader fullScreen label="Checking Status..." className="bg-[#f8fafc]" />;
  }

  return (
    <div className="min-h-screen bg-[#f8fafc] pt-24 pb-28 md:pb-20 px-4 flex items-center justify-center relative overflow-hidden">
      <div className="absolute -top-24 left-1/4 w-[24rem] h-[24rem] bg-[#14b8a6]/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-0 right-1/4 w-[20rem] h-[20rem] bg-[#0f2557]/[0.06] rounded-full blur-3xl pointer-events-none" />

      <div className="relative max-w-md w-full">
        <div className="bg-white border border-[#14b8a6]/15 rounded-2xl shadow-sm overflow-hidden">
          <div className="h-[3px] w-full bg-gradient-to-r from-amber-300 via-amber-400 to-orange-400" />

          <div className="p-6 sm:p-8 flex flex-col gap-6">
            {/* Status header */}
            <div className="text-center">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-50 border border-amber-200/80 text-amber-700 text-[11px] font-bold uppercase tracking-wider mb-4">
                <span className={`w-1.5 h-1.5 rounded-full ${isLive ? "bg-amber-500 animate-pulse" : "bg-amber-400"}`} />
                {isLive ? "Pending · Live Updates" : "Pending Review"}
              </div>
              <h1 className="text-2xl font-bold text-[#0b1220] tracking-tight mb-1.5">
                Under Review
              </h1>
              <p className="text-sm text-slate-600 leading-relaxed">
                Your station is submitted and waiting for admin approval. This
                page updates automatically the moment a decision is made.
              </p>
            </div>

            {/* Station summary */}
            {station && (
              <div className="rounded-2xl bg-[#f8fafc] border border-[#14b8a6]/15 p-4 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-bold text-[#0b1220] truncate">
                    {station.name}
                  </p>
                  <p className="text-xs text-slate-500 mt-0.5 flex items-center gap-1.5 truncate">
                    <FontAwesomeIcon icon={faLocationDot} className="ev-icon-gradient text-[11px] shrink-0" />
                    <span className="truncate">
                      {[station.address?.city, station.address?.state].filter(Boolean).join(", ") || "Location submitted"}
                    </span>
                  </p>
                </div>
                <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-amber-50 text-amber-700 border border-amber-200 shrink-0">
                  Pending
                </span>
              </div>
            )}

            {/* 3-step checklist */}
            <div className="space-y-3 pt-1">
              {[
                { label: "Station submitted", done: true },
                { label: "Admin review in progress", done: false },
                { label: "Approval & go live", done: false },
              ].map((step) => (
                <div key={step.label} className="flex items-center gap-3">
                  <FontAwesomeIcon
                    icon={step.done ? faCircleCheck : faClock}
                    className={`text-sm shrink-0 ${step.done ? "ev-icon-gradient" : "text-slate-300"}`}
                  />
                  <p className={`text-sm ${step.done ? "text-[#0b1220] font-semibold" : "text-slate-500"}`}>
                    {step.label}
                  </p>
                </div>
              ))}
            </div>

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
  );
}

export default Verification;
