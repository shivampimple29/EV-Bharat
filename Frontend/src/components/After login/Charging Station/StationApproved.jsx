import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faLocationDot,
  faPlugCircleBolt,
  faChevronRight,
} from "@fortawesome/free-solid-svg-icons";
import EVLoader from "../../EVLoader";
import { evToast } from "../../EVToast";

const API_BASE = "https://ev-bharat-backend-j5s4.onrender.com";

function StationApproved() {
  const navigate = useNavigate();
  const token = localStorage.getItem("token");
  const [station, setStation] = useState(null);
  const [loading, setLoading] = useState(true);

  const handleStatusSync = useCallback(
    (s, showToast = false) => {
      if (!s) return;
      if (s.status === "rejected") {
        if (showToast) evToast.error("Station status changed to rejected.");
        navigate("/station-rejected", { replace: true });
      } else if (s.status === "pending" && !s.isVerified) {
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
      <div className="absolute -top-24 left-1/4 w-[24rem] h-[24rem] bg-[#14b8a6]/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-0 right-1/4 w-[20rem] h-[20rem] bg-[#0f2557]/[0.06] rounded-full blur-3xl pointer-events-none" />

      <div className="relative max-w-md w-full">
        <div className="bg-white border border-[#14b8a6]/15 rounded-2xl shadow-sm overflow-hidden">
          <div className="h-[3px] w-full ev-bg-gradient" />

          <div className="p-6 sm:p-8 flex flex-col gap-6">
            <div className="text-center">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full ev-bg-gradient text-white text-[11px] font-bold uppercase tracking-wider mb-4">
                Live on EV Bharat
              </div>
              <h1 className="text-2xl font-bold tracking-tight ev-text-gradient inline-block mb-1.5">
                Station Approved
              </h1>
              <p className="text-sm text-slate-600 leading-relaxed">
                Your station is now live on EV Bharat. Drivers across your area
                can discover, navigate to, and book slots immediately.
              </p>
            </div>

            {station && (
              <div className="rounded-2xl bg-[#f8fafc] border border-[#14b8a6]/15 p-4 space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-[#0b1220] truncate">
                      {station.name}
                    </p>
                    <p className="text-xs text-slate-500 mt-0.5 truncate">
                      {station.operator || "EV Bharat Network"}
                    </p>
                  </div>
                  <span className="text-[11px] font-bold px-2.5 py-1 rounded-full ev-bg-gradient text-white shrink-0">
                    Live
                  </span>
                </div>

                <div className="pt-3 border-t border-[#14b8a6]/12 flex flex-col gap-1.5 text-xs text-slate-600">
                  <div className="flex items-center gap-2">
                    <FontAwesomeIcon icon={faLocationDot} className="ev-icon-gradient text-xs shrink-0" />
                    <span>
                      {[station.address?.city, station.address?.state].filter(Boolean).join(", ") || "—"}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <FontAwesomeIcon icon={faPlugCircleBolt} className="ev-icon-gradient text-xs shrink-0" />
                    <span>
                      {station.chargers?.length || 0} charger{station.chargers?.length !== 1 ? "s" : ""} available
                    </span>
                  </div>
                </div>
              </div>
            )}

            <div className="flex flex-col gap-2.5">
              <button
                type="button"
                onClick={() => navigate("/stations")}
                className="w-full py-3 rounded-xl ev-bg-gradient text-white text-sm font-semibold shadow-sm hover:brightness-110 transition-all duration-200 flex items-center justify-center gap-2 cursor-pointer"
              >
                View on Station Map
                <FontAwesomeIcon icon={faChevronRight} className="text-xs" />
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

export default StationApproved;
