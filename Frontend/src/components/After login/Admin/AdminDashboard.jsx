import { useCallback, useContext, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faUsers,
  faChevronRight,
  faListCheck,
  faCircleCheck,
  faCircleXmark,
  faSpinner,
  faShield,
  faLocationDot,
} from "@fortawesome/free-solid-svg-icons";
import { AuthContext } from "../../../context/AuthContext";
import EVLoader from "../../EVLoader";
import { evToast } from "../../EVToast";

const API_BASE = "https://ev-bharat-backend-j5s4.onrender.com";

function AdminDashboard() {
  const { user } = useContext(AuthContext);
  const navigate = useNavigate();
  const token = localStorage.getItem("token");

  const [stats, setStats] = useState({
    totalStations: 0,
    pendingStations: 0,
    verifiedStations: 0,
    totalUsers: 0,
  });
  const [pendingList, setPendingList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(null);
  const [isLive, setIsLive] = useState(false);

  const fetchDashboardData = useCallback(async () => {
    try {
      const headers = { Authorization: `Bearer ${token}` };

      const [statsRes, pendingRes] = await Promise.all([
        fetch(`${API_BASE}/api/stations/admin/stats`, { headers }),
        fetch(`${API_BASE}/api/stations?status=pending&limit=8&sortBy=newest`, { headers }),
      ]);

      if (statsRes.ok) {
        const statsData = await statsRes.json();
        if (statsData.stats) {
          setStats({
            totalStations: statsData.stats.totalStations || 0,
            pendingStations: statsData.stats.pendingStations || 0,
            verifiedStations: statsData.stats.verifiedStations || 0,
            totalUsers: statsData.stats.totalUsers || 0,
          });
        }
      } else {
        // Graceful fallback before backend redeploy
        const [stationsRes, usersRes] = await Promise.all([
          fetch(`${API_BASE}/api/stations?page=1&limit=100`, { headers }),
          fetch(`${API_BASE}/api/users?page=1`, { headers }),
        ]);
        const stationsData = stationsRes.ok ? await stationsRes.json() : {};
        const usersData = usersRes.ok ? await usersRes.json() : {};
        const list = stationsData.stations || [];
        setStats({
          totalStations: stationsData.total || 0,
          pendingStations: list.filter((s) => s.status === "pending").length,
          verifiedStations: list.filter((s) => s.isVerified || s.status === "approved").length,
          totalUsers: usersData.total || 0,
        });
      }

      if (pendingRes.ok) {
        const pendingData = await pendingRes.json();
        setPendingList(
          (pendingData.stations || []).filter((s) => s.status === "pending").slice(0, 8),
        );
      }
    } catch (err) {
      console.error("Dashboard fetch error:", err.message);
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    window.scrollTo(0, 0);
    fetchDashboardData();

    // Real-time SSE stream so newly submitted stations & cross-admin actions sync live
    let es;
    if (token) {
      es = new EventSource(
        `${API_BASE}/api/stations/admin/stream?token=${encodeURIComponent(token)}`,
      );
      es.addEventListener("connected", () => setIsLive(true));
      es.addEventListener("station_update", (event) => {
        try {
          const payload = JSON.parse(event.data);
          const s = payload?.station;
          if (!s) return;

          if (payload.action === "submitted") {
            evToast.success(`New station submitted: ${s.name}`);
            setPendingList((prev) =>
              prev.some((x) => x._id === s._id) ? prev : [s, ...prev].slice(0, 8),
            );
          } else {
            setPendingList((prev) => prev.filter((x) => x._id !== s._id));
          }
          // Refresh true DB counts from backend
          fetchDashboardData();
        } catch {
          fetchDashboardData();
        }
      });
      es.onerror = () => setIsLive(false);
    }

    return () => {
      if (es) es.close();
    };
  }, [token, fetchDashboardData]);

  const handleApprove = async (station) => {
    setActionLoading(station._id);
    try {
      const res = await fetch(`${API_BASE}/api/stations/${station._id}/approve`, {
        method: "PATCH",
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) {
        evToast.error("Failed to approve station.");
        return;
      }
      setPendingList((prev) => prev.filter((s) => s._id !== station._id));
      evToast.success(`${station.name} approved and live.`);
      fetchDashboardData();
    } catch {
      evToast.error("Server error. Please try again.");
    } finally {
      setActionLoading(null);
    }
  };

  const handleReject = async (station) => {
    setActionLoading(station._id);
    try {
      const res = await fetch(`${API_BASE}/api/stations/${station._id}/reject`, {
        method: "PATCH",
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) {
        evToast.error("Failed to reject station.");
        return;
      }
      setPendingList((prev) => prev.filter((s) => s._id !== station._id));
      evToast.error(`${station.name} rejected.`);
      fetchDashboardData();
    } catch {
      evToast.error("Server error. Please try again.");
    } finally {
      setActionLoading(null);
    }
  };

  const avatar = user?.name?.charAt(0).toUpperCase() || "A";

  const statItems = [
    { label: "Total Stations", value: stats.totalStations },
    { label: "Pending", value: stats.pendingStations },
    { label: "Verified", value: stats.verifiedStations },
    { label: "Users", value: stats.totalUsers },
  ];

  const quickActions = [
    {
      title: "Manage Stations",
      subtitle: "Approve, reject & filter",
      icon: faListCheck,
      path: "/manage-stations",
    },
    {
      title: "Manage Users",
      subtitle: "Roles & account status",
      icon: faUsers,
      path: "/manage-users",
    },
  ];

  if (loading) {
    return <EVLoader fullScreen label="Loading Dashboard..." className="bg-[#f8fafc]" />;
  }

  return (
    <div className="min-h-screen bg-[#f8fafc] pt-24 pb-28 md:pb-20 px-4">
      <div className="max-w-3xl mx-auto space-y-4">
        {/* ── 1. Inverted Hero Identity Card (Matches UserProfile.jsx) ── */}
        <section className="relative rounded-3xl px-5 pt-5 pb-4 sm:px-6 sm:pt-6 sm:pb-4 bg-white border border-slate-200/80 overflow-hidden shadow-[0_10px_30px_rgba(15,37,87,0.07)]">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-4 min-w-0">
              <div className="w-14 h-14 rounded-full ev-bg-gradient flex items-center justify-center text-white text-2xl font-bold tracking-tight shadow-md shadow-[#0f2557]/20 shrink-0">
                {avatar}
              </div>

              <div className="min-w-0">
                <h1 className="text-xl font-bold leading-tight tracking-tight truncate text-[#0f7a8a]">
                  Admin Dashboard
                </h1>
                <p className="text-xs text-slate-500 truncate mt-0.5">
                  {user?.name || "Administrator"}
                  {user?.email ? ` · ${user.email}` : ""}
                </p>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between gap-3 mt-4 pt-3.5 border-t border-slate-100">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold tracking-wide px-2.5 py-1 rounded-full border border-slate-200/80 bg-white shadow-[0_2px_6px_rgba(15,37,87,0.05)] shrink-0">
              <FontAwesomeIcon icon={faShield} className="ev-icon-gradient text-[10px]" />
              <span className="text-[#0f7a8a]">Admin</span>
            </span>

            <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-500">
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  isLive ? "bg-[#14b8a6] animate-pulse" : "bg-slate-300"
                }`}
              />
              {isLive ? "Live sync active" : "Syncing"}
            </span>
          </div>
        </section>

        {/* ── 2. Uniform 4-Stat Strip (True DB Counts) ── */}
        <section className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          {statItems.map((stat) => (
            <div
              key={stat.label}
              className="bg-white rounded-2xl border border-[#14b8a6]/15 shadow-sm px-4 py-3.5"
            >
              <p className="text-[10px] font-semibold uppercase tracking-[0.1em] text-slate-500 truncate">
                {stat.label}
              </p>
              <p className="text-2xl font-bold text-[#0b1220] mt-1 tabular-nums leading-none">
                {stat.value.toLocaleString("en-IN")}
              </p>
            </div>
          ))}
        </section>

        {/* ── 3. Quick Access Grid (Matches UserProfile.jsx) ── */}
        <section className="space-y-2">
          <p className="px-1 text-[11px] font-bold uppercase tracking-[0.14em] text-slate-500">
            Quick Access
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {quickActions.map((item) => (
              <button
                key={item.title}
                type="button"
                onClick={() => navigate(item.path)}
                className="bg-white rounded-2xl border border-[#14b8a6]/15 shadow-sm p-3.5 text-left flex items-center gap-3 hover:border-[#14b8a6]/35 active:scale-[0.985] transition-all cursor-pointer"
              >
                <div className="w-10 h-10 rounded-xl ev-bg-gradient flex items-center justify-center shrink-0 shadow-sm shadow-[#0f7a8a]/20">
                  <FontAwesomeIcon icon={item.icon} className="text-sm text-white" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-[13px] font-semibold text-[#0b1220] truncate leading-tight">
                    {item.title}
                  </p>
                  <p className="text-[11px] text-slate-500 truncate mt-0.5">
                    {item.subtitle}
                  </p>
                </div>
                <FontAwesomeIcon icon={faChevronRight} className="text-slate-300 text-xs shrink-0" />
              </button>
            ))}
          </div>
        </section>

        {/* ── 4. Live Pending Station Approvals ── */}
        <section className="bg-white border border-[#14b8a6]/15 rounded-2xl shadow-sm overflow-hidden">
          <div className="h-[3px] w-full ev-bg-gradient" />

          <div className="flex items-center justify-between gap-2 px-5 py-4 border-b border-slate-100">
            <div className="flex items-center gap-2 min-w-0">
              <h2 className="text-sm font-bold text-[#0b1220] truncate">
                Pending Approvals
              </h2>
              {stats.pendingStations > 0 && (
                <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200 shrink-0">
                  {stats.pendingStations}
                </span>
              )}
            </div>
            <button
              type="button"
              onClick={() => navigate("/manage-stations")}
              className="text-xs font-semibold text-[#0f7a8a] hover:underline inline-flex items-center gap-1 shrink-0 cursor-pointer"
            >
              View all
              <FontAwesomeIcon icon={faChevronRight} className="text-[10px]" />
            </button>
          </div>

          {pendingList.length === 0 ? (
            <div className="py-12 px-5 text-center">
              <p className="text-sm font-semibold text-[#0b1220]">
                All caught up
              </p>
              <p className="text-xs text-slate-500 mt-1">
                No pending station submissions right now. New submissions appear
                here automatically.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {pendingList.map((station) => (
                <div
                  key={station._id}
                  className="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-[#0b1220] truncate">
                      {station.name}
                    </p>
                    <p className="text-xs text-slate-500 mt-0.5 flex items-center gap-1.5 truncate">
                      <FontAwesomeIcon icon={faLocationDot} className="ev-icon-gradient text-[11px] shrink-0" />
                      <span className="truncate">
                        {[station.address?.city, station.address?.state].filter(Boolean).join(", ") || "—"}
                      </span>
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleApprove(station)}
                      disabled={actionLoading === station._id}
                      className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold ev-bg-gradient text-white hover:brightness-110 disabled:opacity-50 transition-all cursor-pointer"
                    >
                      {actionLoading === station._id ? (
                        <FontAwesomeIcon icon={faSpinner} className="animate-spin text-[11px]" />
                      ) : (
                        <FontAwesomeIcon icon={faCircleCheck} className="text-[11px]" />
                      )}
                      Approve
                    </button>
                    <button
                      type="button"
                      onClick={() => handleReject(station)}
                      disabled={actionLoading === station._id}
                      className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-rose-50 text-rose-600 border border-rose-200 hover:bg-rose-500 hover:text-white hover:border-rose-500 disabled:opacity-50 transition-all cursor-pointer"
                    >
                      <FontAwesomeIcon icon={faCircleXmark} className="text-[11px]" />
                      Reject
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

export default AdminDashboard;
