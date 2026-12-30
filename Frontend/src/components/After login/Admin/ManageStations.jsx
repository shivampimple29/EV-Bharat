import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faSearch,
  faCircleCheck,
  faCircleXmark,
  faChevronLeft,
  faChevronRight,
  faArrowLeft,
  faSpinner,
  faLocationDot,
} from "@fortawesome/free-solid-svg-icons";
import EVLoader from "../../EVLoader";
import { evToast } from "../../EVToast";

const API_BASE = "https://ev-bharat-backend-j5s4.onrender.com";

const STATUS_TABS = [
  { key: "", label: "All" },
  { key: "pending", label: "Pending" },
  { key: "approved", label: "Approved" },
  { key: "rejected", label: "Rejected" },
];

const STATUS_BADGE = {
  pending: "bg-amber-50 text-amber-700 border-amber-200",
  approved: "ev-bg-gradient text-white border-transparent",
  rejected: "bg-rose-50 text-rose-600 border-rose-200",
};

function ManageStations() {
  const navigate = useNavigate();
  const token = localStorage.getItem("token");

  const [stations, setStations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [actionLoading, setActionLoading] = useState(null);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  const fetchStations = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: "10",
        search,
        sortBy: "newest",
      });
      if (statusFilter) params.set("status", statusFilter);

      const res = await fetch(`${API_BASE}/api/stations?${params}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      const results = data.stations || [];

      setStations(results);
      setTotal(data.total || 0);
      setTotalPages(data.totalPages || Math.max(1, Math.ceil((data.total || 0) / 10)));
    } catch (err) {
      console.error(err);
      evToast.error("Failed to load stations.");
    } finally {
      setLoading(false);
    }
  }, [page, search, statusFilter, token]);

  useEffect(() => {
    fetchStations();
  }, [fetchStations]);

  useEffect(() => {
    if (!token) return;
    const es = new EventSource(
      `${API_BASE}/api/stations/admin/stream?token=${encodeURIComponent(token)}`,
    );
    es.addEventListener("station_update", () => {
      fetchStations();
    });
    return () => es.close();
  }, [token, fetchStations]);

  const handleApprove = async (station) => {
    setActionLoading(`${station._id}_approve`);
    try {
      const res = await fetch(`${API_BASE}/api/stations/${station._id}/approve`, {
        method: "PATCH",
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) {
        evToast.error("Failed to approve station.");
        return;
      }
      evToast.success(`${station.name} approved and live.`);
      fetchStations();
    } catch {
      evToast.error("Something went wrong.");
    } finally {
      setActionLoading(null);
    }
  };

  const handleReject = async (station) => {
    setActionLoading(`${station._id}_reject`);
    try {
      const res = await fetch(`${API_BASE}/api/stations/${station._id}/reject`, {
        method: "PATCH",
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) {
        evToast.error("Failed to reject station.");
        return;
      }
      evToast.error(`${station.name} rejected.`);
      fetchStations();
    } catch {
      evToast.error("Something went wrong.");
    } finally {
      setActionLoading(null);
    }
  };

  return (
    <div className="min-h-screen bg-[#f8fafc] pt-24 pb-28 md:pb-20 px-4">
      <div className="max-w-5xl mx-auto">
        {/* ── Header ── */}
        <div className="flex items-center gap-3 mb-6">
          <button
            type="button"
            onClick={() => navigate("/admin")}
            aria-label="Back to Admin Dashboard"
            className="w-10 h-10 rounded-xl bg-white border border-[#14b8a6]/20 shadow-sm flex items-center justify-center hover:border-[#0f7a8a]/40 transition-colors cursor-pointer shrink-0"
          >
            <FontAwesomeIcon icon={faArrowLeft} className="ev-icon-gradient text-sm" />
          </button>
          <div>
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight ev-text-gradient inline-block">
              Manage Stations
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              {total.toLocaleString("en-IN")} matching stations
            </p>
          </div>
        </div>

        {/* ── Search + Segmented Status Filter ── */}
        <div className="space-y-3 mb-5">
          <div className="relative flex items-center gap-3 bg-white border border-[#14b8a6]/20 focus-within:border-[#0f7a8a]/50 focus-within:shadow-[0_0_0_4px_rgba(20,184,166,0.1)] rounded-2xl px-4 py-3 shadow-sm transition-all">
            <FontAwesomeIcon icon={faSearch} className="ev-icon-gradient text-sm shrink-0" />
            <input
              type="text"
              placeholder="Search by name, city, operator..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              className="flex-1 bg-transparent outline-none text-sm text-[#0b1220] placeholder-slate-400"
            />
          </div>

          <div className="grid grid-cols-4 gap-1 sm:gap-1.5 bg-white p-1 sm:p-1.5 rounded-2xl border border-[#14b8a6]/15 shadow-sm">
            {STATUS_TABS.map((tab) => {
              const active = statusFilter === tab.key;
              return (
                <button
                  key={tab.label}
                  type="button"
                  onClick={() => {
                    setStatusFilter(tab.key);
                    setPage(1);
                  }}
                  className={`py-2 px-1 sm:px-2 rounded-xl text-[11px] sm:text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                    active
                      ? "ev-bg-gradient text-white shadow-sm"
                      : "text-[#0f7a8a] hover:bg-[#14b8a6]/10"
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* ── Table / Cards ── */}
        <div className="bg-white border border-[#14b8a6]/15 rounded-2xl shadow-sm overflow-hidden">
          <div className="h-[3px] w-full ev-bg-gradient" />

          {loading ? (
            <EVLoader label="Loading Stations..." className="py-20" />
          ) : stations.length === 0 ? (
            <div className="py-16 px-5 text-center">
              <p className="text-sm font-semibold text-[#0b1220]">No stations found</p>
              <p className="text-xs text-slate-500 mt-1">
                Try clearing your search or switching status filters.
              </p>
            </div>
          ) : (
            <>
              {/* Desktop Table */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="bg-[#f8fafc] border-b border-slate-100">
                      <th className="text-left px-5 py-3 text-[11px] font-bold text-slate-500 uppercase tracking-wider">Station</th>
                      <th className="text-left px-5 py-3 text-[11px] font-bold text-slate-500 uppercase tracking-wider">Location</th>
                      <th className="text-left px-5 py-3 text-[11px] font-bold text-slate-500 uppercase tracking-wider">Status</th>
                      <th className="text-right px-5 py-3 text-[11px] font-bold text-slate-500 uppercase tracking-wider">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {stations.map((station) => (
                      <tr key={station._id} className="hover:bg-[#f8fafc]/60 transition-colors">
                        <td className="px-5 py-4">
                          <p className="font-bold text-[#0b1220]">{station.name}</p>
                          <p className="text-xs text-slate-500 mt-0.5">{station.operator || "—"}</p>
                        </td>
                        <td className="px-5 py-4 text-xs text-slate-600">
                          <span className="inline-flex items-center gap-1.5">
                            <FontAwesomeIcon icon={faLocationDot} className="ev-icon-gradient text-xs" />
                            {[station.address?.city, station.address?.state].filter(Boolean).join(", ") || "—"}
                          </span>
                        </td>
                        <td className="px-5 py-4">
                          <span className={`text-[11px] font-bold px-2.5 py-1 rounded-full border capitalize ${STATUS_BADGE[station.status] || "bg-slate-50 text-slate-600 border-slate-200"}`}>
                            {station.status || "pending"}
                          </span>
                        </td>
                        <td className="px-5 py-4">
                          <div className="flex items-center justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => handleApprove(station)}
                              disabled={!!actionLoading || station.status === "approved"}
                              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-semibold ev-bg-gradient text-white hover:brightness-110 disabled:opacity-40 transition-all cursor-pointer"
                            >
                              {actionLoading === `${station._id}_approve` ? (
                                <FontAwesomeIcon icon={faSpinner} className="animate-spin text-[11px]" />
                              ) : (
                                <FontAwesomeIcon icon={faCircleCheck} className="text-[11px]" />
                              )}
                              Approve
                            </button>
                            <button
                              type="button"
                              onClick={() => handleReject(station)}
                              disabled={!!actionLoading || station.status === "rejected"}
                              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-semibold bg-rose-50 text-rose-600 border border-rose-200 hover:bg-rose-500 hover:text-white hover:border-rose-500 disabled:opacity-40 transition-all cursor-pointer"
                            >
                              {actionLoading === `${station._id}_reject` ? (
                                <FontAwesomeIcon icon={faSpinner} className="animate-spin text-[11px]" />
                              ) : (
                                <FontAwesomeIcon icon={faCircleXmark} className="text-[11px]" />
                              )}
                              Reject
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Mobile Cards */}
              <div className="md:hidden divide-y divide-slate-100">
                {stations.map((station) => (
                  <div key={station._id} className="p-4 space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-[#0b1220] truncate">{station.name}</p>
                        <p className="text-xs text-slate-500 mt-0.5 truncate">
                          {[station.address?.city, station.address?.state].filter(Boolean).join(", ") || "—"}
                        </p>
                      </div>
                      <span className={`text-[11px] font-bold px-2.5 py-1 rounded-full border capitalize shrink-0 ${STATUS_BADGE[station.status] || "bg-slate-50 text-slate-600 border-slate-200"}`}>
                        {station.status || "pending"}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => handleApprove(station)}
                        disabled={!!actionLoading || station.status === "approved"}
                        className="py-2 rounded-xl text-xs font-semibold ev-bg-gradient text-white disabled:opacity-40 transition-all cursor-pointer"
                      >
                        Approve
                      </button>
                      <button
                        type="button"
                        onClick={() => handleReject(station)}
                        disabled={!!actionLoading || station.status === "rejected"}
                        className="py-2 rounded-xl text-xs font-semibold bg-rose-50 text-rose-600 border border-rose-200 hover:bg-rose-500 hover:text-white disabled:opacity-40 transition-all cursor-pointer"
                      >
                        Reject
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>

        {/* ── Pagination ── */}
        {totalPages > 1 && (
          <div className="flex items-center justify-center gap-3 mt-6">
            <button
              type="button"
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page === 1}
              className="w-9 h-9 rounded-xl border border-[#14b8a6]/20 bg-white flex items-center justify-center hover:border-[#0f7a8a]/40 disabled:opacity-40 transition-colors cursor-pointer"
            >
              <FontAwesomeIcon icon={faChevronLeft} className="text-[#0f7a8a] text-xs" />
            </button>
            <span className="text-xs font-semibold text-slate-600 tabular-nums">
              Page {page} of {totalPages}
            </span>
            <button
              type="button"
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={page === totalPages}
              className="w-9 h-9 rounded-xl border border-[#14b8a6]/20 bg-white flex items-center justify-center hover:border-[#0f7a8a]/40 disabled:opacity-40 transition-colors cursor-pointer"
            >
              <FontAwesomeIcon icon={faChevronRight} className="text-[#0f7a8a] text-xs" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

export default ManageStations;
