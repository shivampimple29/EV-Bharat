import { useContext, useEffect, useState, useRef, useMemo } from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "react-router-dom";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faUser, faEnvelope, faPhone, faPen,
  faCheck, faXmark, faShield, faUserTie,
  faBolt, faArrowRightFromBracket, faTicket,
  faMapLocationDot, faCircleQuestion, faHeadset,
  faChevronRight, faCopy, faLock, faFileLines,
} from "@fortawesome/free-solid-svg-icons";
import { AuthContext } from "../../../context/AuthContext";
import { evToast } from "../../EVToast";

// Centralized single-page palette referencing the global EV Bharat gradient (var(--ev-gradient))
const SMOOTH_TEAL_NAVY = "var(--ev-gradient)";

const PROFILE_THEME = {
  heroBg:
    `radial-gradient(circle at 18% 12%, rgba(52, 211, 153, 0.28), transparent 55%), ${SMOOTH_TEAL_NAVY}`,
  tileStyle: {
    background: SMOOTH_TEAL_NAVY,
  },
  obsidianTile:
    "text-white shadow-sm shadow-[#0f2557]/25",
  whiteIconTile:
    "bg-white border border-slate-200/80 text-[#0f2557] shadow-[0_2px_8px_rgba(15,37,87,0.07)]",
  card:
    "bg-white rounded-2xl border border-slate-200/80 shadow-[0_2px_10px_rgba(15,37,87,0.05)]",
  inkPrimary: "text-[#0f7a8a]",
  inkSecondary: "text-[#0e6b7a]",
  inkMuted: "text-[#5b6b84]",
  rolePill: "bg-white/18 text-white border-white/25",
  inputClass:
    "w-full mt-1 text-sm bg-white border border-slate-200 rounded-xl px-3 py-2 text-[#0f2557] placeholder:text-[#94a3b8] outline-none focus:border-[#0f2557] focus:ring-2 focus:ring-[#14b8a6]/20 transition-all",
};

function UserProfile() {
  const { user, logout, updateUser } = useContext(AuthContext);
  const navigate = useNavigate();
  const detailsRef = useRef(null);
  const nameInputRef = useRef(null);

  const [editMode, setEditMode] = useState(false);
  const [form, setForm] = useState({
    name: user?.name || "",
    phone: user?.phoneNumber || user?.phone || "",
  });
  const [saving, setSaving] = useState(false);
  const [copiedField, setCopiedField] = useState(null);
  const [confirmLogout, setConfirmLogout] = useState(false);

  // Real lifetime driver metrics (distinct from MyTickets' status counts)
  const [bookings, setBookings] = useState([]);
  const [statsLoading, setStatsLoading] = useState(true);

  // Strict monthly Mapbox load quota (100/month across ALL roles)
  const [mapQuota, setMapQuota] = useState(null);
  const [quotaLoading, setQuotaLoading] = useState(true);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  useEffect(() => {
    setForm({
      name: user?.name || "",
      phone: user?.phoneNumber || user?.phone || "",
    });
  }, [user]);

  useEffect(() => {
    const fetchDriverStats = async () => {
      const token = localStorage.getItem("token");
      if (!token) {
        setStatsLoading(false);
        return;
      }
      try {
        const res = await fetch("https://ev-bharat-backend-j5s4.onrender.com/api/bookings/my", {
          headers: { Authorization: `Bearer ${token}` },
        });
        const data = await res.json();
        if (res.ok && Array.isArray(data.bookings)) {
          setBookings(data.bookings);
        }
      } catch {
        // Keep stats graceful on transient network failure
      } finally {
        setStatsLoading(false);
      }
    };

    const fetchMapQuota = async () => {
      const token = localStorage.getItem("token");
      if (!token) {
        setQuotaLoading(false);
        return;
      }
      try {
        const res = await fetch("https://ev-bharat-backend-j5s4.onrender.com/api/users/map-quota", {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (res.ok) {
          const data = await res.json();
          if (data.quota) setMapQuota(data.quota);
        }
      } catch {
        // Keep quota card graceful on transient network failure
      } finally {
        setQuotaLoading(false);
      }
    };

    fetchDriverStats();
    fetchMapQuota();
  }, []);

  // Close logout modal with Escape
  useEffect(() => {
    if (!confirmLogout) return;
    const onKey = (e) => {
      if (e.key === "Escape") setConfirmLogout(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [confirmLogout]);

  const driverStats = useMemo(() => {
    const paidBookings = bookings.filter((b) => b.paymentStatus === "paid");
    const totalSpent = paidBookings.reduce((sum, b) => sum + (Number(b.amount) || 0), 0);
    const totalHours = paidBookings.reduce((sum, b) => sum + (Number(b.duration) || 0), 0);
    const uniqueStations = new Set(paidBookings.map((b) => b.stationId).filter(Boolean)).size;
    return { totalSpent, totalHours, uniqueStations };
  }, [bookings]);

  const handleEditJump = () => {
    setEditMode(true);
    setTimeout(() => {
      detailsRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
      nameInputRef.current?.focus();
    }, 60);
  };

  const handleSave = async () => {
    const cleanName = form.name.trim();
    const cleanPhone = form.phone.trim();

    if (cleanName.length < 2) {
      evToast.error("Name must be at least 2 characters.");
      return;
    }

    const token = localStorage.getItem("token");
    if (!token) {
      evToast.error("Please log in again to update your profile.");
      return;
    }

    setSaving(true);
    try {
      const res = await fetch("https://ev-bharat-backend-j5s4.onrender.com/api/users/me", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          name: cleanName,
          phoneNumber: cleanPhone,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        evToast.error(data.error || data.message || "Failed to update profile.");
        return;
      }
      if (data.user) {
        updateUser(data.user);
      } else {
        updateUser({ name: cleanName, phoneNumber: cleanPhone });
      }
      evToast.success("Profile updated.");
      setEditMode(false);
    } catch {
      evToast.error("Failed to update profile. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  const handleCopy = async (value, label, key) => {
    if (!value) return;
    try {
      await navigator.clipboard.writeText(value);
      setCopiedField(key);
      evToast.copied(label);
      setTimeout(() => setCopiedField((prev) => (prev === key ? null : prev)), 2000);
    } catch {
      evToast.error(`Could not copy ${label.toLowerCase()}.`);
    }
  };

  const handleConfirmLogout = () => {
    setConfirmLogout(false);
    logout();
    navigate("/");
  };

  const avatar = (user?.name || "U").charAt(0).toUpperCase();
  const memberSince = user?.createdAt
    ? new Date(user.createdAt).toLocaleDateString("en-IN", { year: "numeric", month: "long" })
    : "EV Bharat Member";

  const roleMeta = {
    admin: { label: "Admin", icon: faShield },
    station_owner: { label: "Station Owner", icon: faUserTie },
    user: { label: "EV User", icon: faUser },
  };
  const role = roleMeta[user?.role] || roleMeta.user;

  const fourthTile =
    user?.role === "admin"
      ? { title: "Admin Panel", subtitle: "Manage network", icon: faShield, path: "/admin" }
      : user?.role === "station_owner"
        ? { title: "Add Station", subtitle: "List a charger", icon: faBolt, path: "/add-station" }
        : { title: "Support", subtitle: "Get in touch", icon: faHeadset, path: "/contact" };

  const quickActions = [
    { title: "My Tickets", subtitle: "Passes & QR", icon: faTicket, path: "/my-tickets" },
    { title: "Find Stations", subtitle: "Explore map", icon: faMapLocationDot, path: "/stations" },
    { title: "FAQs", subtitle: "Common questions", icon: faCircleQuestion, path: "/#faq" },
    fourthTile,
  ];

  return (
    <div className="min-h-screen bg-slate-50 pt-6 pb-28 px-4">
      {/* Page-scoped SVG gradient matching SMOOTH_TEAL_NAVY for FontAwesome icons */}
      <svg width="0" height="0" className="absolute pointer-events-none" aria-hidden="true">
        <defs>
          <linearGradient id="ev-profile-gradient" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#14b8a6" />
            <stop offset="20%" stopColor="#2dd4a8" />
            <stop offset="40%" stopColor="#18a59b" />
            <stop offset="60%" stopColor="#0f7a8a" />
            <stop offset="80%" stopColor="#0e4e73" />
            <stop offset="100%" stopColor="#0f2557" />
          </linearGradient>
        </defs>
      </svg>
      <div className="max-w-xl mx-auto space-y-4">
        {/* ── 1. Inverted Hero Identity Card (Crisp White surface + Smooth Teal->Navy gradient elements) ── */}
        <section
          className="relative rounded-3xl px-5 pt-5 pb-4 sm:px-6 sm:pt-6 sm:pb-4 bg-white border border-slate-200/80 overflow-hidden shadow-[0_10px_30px_rgba(15,37,87,0.07)]"
        >
          {/* Band 1: Identity */}
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-4 min-w-0">
              <div
                className="w-15 h-15 rounded-full flex items-center justify-center text-white text-2xl font-bold tracking-tight shadow-md shadow-[#0f2557]/20 shrink-0"
                style={{ background: SMOOTH_TEAL_NAVY }}
              >
                {avatar}
              </div>

              <div className="min-w-0">
                <h1 className="text-xl font-bold leading-tight tracking-tight truncate text-[#0f7a8a]">
                  {user?.name || "EV Driver"}
                </h1>
                <p className={`text-xs ${PROFILE_THEME.inkMuted} truncate mt-0.5`}>
                  {user?.email || "—"}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleEditJump}
              aria-label="Edit profile"
              className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 hover:border-slate-300 active:scale-95 transition-all cursor-pointer ${PROFILE_THEME.whiteIconTile}`}
            >
              <FontAwesomeIcon icon={faPen} className="ev-profile-icon-gradient text-xs" />
            </button>
          </div>

          {/* Band 2: Membership Footer */}
          <div className="flex items-center justify-between gap-3 mt-4 pt-3.5 border-t border-slate-100">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold tracking-wide px-2.5 py-1 rounded-full border border-slate-200/80 bg-white shadow-[0_2px_6px_rgba(15,37,87,0.05)] shrink-0">
              <FontAwesomeIcon icon={role.icon} className="ev-profile-icon-gradient text-[10px]" />
              <span className="text-[#0f7a8a]">{role.label}</span>
            </span>
            <span className={`text-[11px] font-medium ${PROFILE_THEME.inkMuted} truncate`}>
              Since {memberSince}
            </span>
          </div>
        </section>

        {/* ── 2. Uniform Lifetime Driver Stats Strip ── */}
        <section className="grid grid-cols-3 gap-2.5">
          {[
            { label: "Total Spent", value: `₹${driverStats.totalSpent.toLocaleString("en-IN")}`, skel: "w-14" },
            { label: "Hours", value: `${driverStats.totalHours}h`, skel: "w-12" },
            { label: "Stations", value: `${driverStats.uniqueStations}`, skel: "w-10" },
          ].map((stat) => (
            <div key={stat.label} className={`${PROFILE_THEME.card} px-2.5 sm:px-3.5 py-3 sm:py-3.5`}>
              <p className={`text-[10px] font-semibold uppercase tracking-[0.08em] sm:tracking-[0.1em] ${PROFILE_THEME.inkMuted} truncate`}>
                {stat.label}
              </p>
              {statsLoading ? (
                <div className={`h-6 ${stat.skel} rounded-md bg-slate-100 animate-pulse mt-1.5`} />
              ) : (
                <p className={`text-base sm:text-lg font-bold ${PROFILE_THEME.inkPrimary} mt-1 tabular-nums leading-none`}>
                  {stat.value}
                </p>
              )}
            </div>
          ))}
        </section>

        {/* ── 2b. Monthly Map Usage Quota Card (100/month, uniform across ALL roles) ── */}
        {(() => {
          const used = mapQuota?.used ?? 0;
          const limit = mapQuota?.limit ?? 100;
          const remaining = Math.max(0, mapQuota?.remaining ?? limit - used);
          const percent = Math.min(100, Math.round((used / limit) * 100));
          const resetLabel = mapQuota?.resetAt
            ? new Date(mapQuota.resetAt).toLocaleDateString("en-IN", {
                day: "numeric",
                month: "short",
                year: "numeric",
              })
            : "1st of next month";

          const isDanger = percent >= 90;
          const isWarn = percent >= 50 && percent < 90;
          const barClass = isDanger
            ? "bg-gradient-to-r from-red-400 to-rose-500"
            : isWarn
              ? "bg-gradient-to-r from-amber-400 to-orange-500"
              : "ev-bg-gradient";
          const badgeClass = isDanger
            ? "bg-gradient-to-br from-red-400 to-rose-500 shadow-sm shadow-rose-500/20"
            : isWarn
              ? "bg-gradient-to-br from-amber-400 to-orange-500 shadow-sm shadow-amber-500/20"
              : "ev-bg-gradient shadow-sm shadow-[#0f2557]/20";

          return (
            <section className={`${PROFILE_THEME.card} p-5`}>
              {/* Band 1: Clean single-line header + crisp rounded-lg badge */}
              <div className="flex items-center justify-between gap-3">
                <h2 className={`text-sm font-semibold ${PROFILE_THEME.inkPrimary}`}>
                  Monthly Map Credits
                </h2>
                {quotaLoading ? (
                  <div className="h-7 w-16 rounded-lg bg-slate-100 animate-pulse shrink-0" />
                ) : (
                  <span className={`inline-flex items-center justify-center px-2.5 py-1 rounded-lg text-xs font-bold text-white tabular-nums shrink-0 ${badgeClass}`}>
                    {used}
                    <span className="text-white/60 mx-1 font-medium">/</span>
                    {limit}
                  </span>
                )}
              </div>

              {/* Band 2: Spacious progress track + crisp remaining / reset row */}
              <div className="mt-4">
                <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${barClass}`}
                    style={{ width: quotaLoading ? "0%" : `${percent}%` }}
                  />
                </div>

                <div className="flex items-center justify-between gap-2 mt-2.5 text-xs tabular-nums">
                  <span className={isDanger ? "font-semibold text-rose-600" : isWarn ? "font-semibold text-amber-700" : `font-medium ${PROFILE_THEME.inkPrimary}`}>
                    {quotaLoading
                      ? "Checking..."
                      : remaining === 0
                        ? "Limit reached"
                        : `${remaining} remaining`}
                  </span>
                  <span className={PROFILE_THEME.inkMuted}>
                    Resets {resetLabel}
                  </span>
                </div>
              </div>

              {/* Band 3: Calm separated footnote */}
              <p className={`mt-3.5 pt-3.5 border-t border-slate-100 text-[11px] ${PROFILE_THEME.inkMuted} leading-relaxed`}>
                Shared 100-load monthly cap across all accounts. Official map provider stats may take up to 24 hours to reflect.
              </p>
            </section>
          );
        })()}

        {/* ── 3. Uniform Quick Access 2×2 Grid (all Obsidian bg + crisp white icons) ── */}
        <section className="space-y-2">
          <p className={`px-1 text-[11px] font-bold uppercase tracking-[0.14em] ${PROFILE_THEME.inkMuted}`}>
            Quick Access
          </p>
          <div className="grid grid-cols-2 gap-2.5">
            {quickActions.map((item) => (
              <button
                key={item.title}
                type="button"
                onClick={() => navigate(item.path)}
                className={`${PROFILE_THEME.card} p-3.5 text-left flex items-center gap-3 hover:border-slate-300 hover:shadow-[0_4px_14px_rgba(11,18,32,0.08)] active:scale-[0.98] transition-all cursor-pointer`}
              >
                <div
                  className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${PROFILE_THEME.obsidianTile}`}
                  style={PROFILE_THEME.tileStyle}
                >
                  <FontAwesomeIcon icon={item.icon} className="text-sm text-white" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className={`text-[13px] font-semibold ${PROFILE_THEME.inkPrimary} truncate leading-tight`}>
                    {item.title}
                  </p>
                  <p className={`text-[11px] ${PROFILE_THEME.inkMuted} truncate mt-0.5`}>
                    {item.subtitle}
                  </p>
                </div>
              </button>
            ))}
          </div>
        </section>

        {/* ── 4. Uniform Personal Details Card (centralized midnight-navy icons) ── */}
        <section ref={detailsRef} className={`${PROFILE_THEME.card} overflow-hidden`}>
          <div className="flex items-center justify-between gap-2 px-5 py-3.5 border-b border-slate-100">
            <h2 className={`text-sm font-semibold ${PROFILE_THEME.inkPrimary}`}>Personal Details</h2>
            {!editMode ? (
              <button
                type="button"
                onClick={() => setEditMode(true)}
                className={`inline-flex items-center gap-1.5 text-xs font-semibold ${PROFILE_THEME.inkPrimary} bg-white border border-slate-200/90 shadow-[0_2px_6px_rgba(11,18,32,0.05)] hover:border-slate-300 px-3 py-1.5 rounded-lg active:scale-95 transition-all cursor-pointer`}
              >
                <FontAwesomeIcon icon={faPen} className="ev-profile-icon-gradient text-[10px]" />
                Edit
              </button>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setEditMode(false);
                    setForm({ name: user?.name || "", phone: user?.phoneNumber || user?.phone || "" });
                  }}
                  className={`inline-flex items-center gap-1 text-xs font-medium ${PROFILE_THEME.inkMuted} bg-white border border-slate-200/90 hover:border-slate-300 px-2.5 py-1.5 rounded-lg transition-all cursor-pointer`}
                >
                  <FontAwesomeIcon icon={faXmark} className="text-[11px]" />
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleSave}
                  disabled={saving}
                  style={PROFILE_THEME.tileStyle}
                  className={`inline-flex items-center gap-1.5 text-xs font-semibold px-3.5 py-1.5 rounded-lg hover:brightness-110 active:scale-95 transition-all disabled:opacity-60 cursor-pointer ${PROFILE_THEME.obsidianTile}`}
                >
                  {saving ? (
                    <span className="w-3 h-3 rounded-full border-2 border-white border-t-transparent animate-spin" />
                  ) : (
                    <FontAwesomeIcon icon={faCheck} className="text-[10px]" />
                  )}
                  Save
                </button>
              </div>
            )}
          </div>

          <div className="divide-y divide-slate-100">
            {/* Full Name */}
            <div className="flex items-center gap-3.5 px-5 py-3.5">
              <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${PROFILE_THEME.whiteIconTile}`}>
                <FontAwesomeIcon icon={faUser} className="ev-profile-icon-gradient text-xs" />
              </div>
              <div className="flex-1 min-w-0">
                <p className={`text-[11px] font-medium ${PROFILE_THEME.inkMuted}`}>Full Name</p>
                {editMode ? (
                  <input
                    ref={nameInputRef}
                    type="text"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    className={PROFILE_THEME.inputClass}
                  />
                ) : (
                  <p className={`text-sm font-medium ${PROFILE_THEME.inkPrimary} truncate mt-0.5`}>
                    {user?.name || "—"}
                  </p>
                )}
              </div>
            </div>

            {/* Email (read-only + copy) */}
            <div className="flex items-center gap-3.5 px-5 py-3.5">
              <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${PROFILE_THEME.whiteIconTile}`}>
                <FontAwesomeIcon icon={faEnvelope} className="ev-profile-icon-gradient text-xs" />
              </div>
              <div className="flex-1 min-w-0">
                <p className={`text-[11px] font-medium ${PROFILE_THEME.inkMuted} flex items-center gap-1.5`}>
                  Email
                  <FontAwesomeIcon icon={faLock} className="text-[9px] text-[#94a3b8]" />
                </p>
                <p className={`text-sm font-medium ${PROFILE_THEME.inkPrimary} truncate mt-0.5`}>
                  {user?.email || "—"}
                </p>
              </div>
              {user?.email && (
                <button
                  type="button"
                  onClick={() => handleCopy(user.email, "Email", "email")}
                  aria-label="Copy email"
                  title="Copy email"
                  className={`w-8 h-8 rounded-lg ${PROFILE_THEME.inkMuted} hover:text-[#0b1220] hover:bg-slate-50 flex items-center justify-center shrink-0 transition-colors cursor-pointer`}
                >
                  <FontAwesomeIcon
                    icon={copiedField === "email" ? faCheck : faCopy}
                    className={`text-xs ${copiedField === "email" ? "text-teal-500" : "ev-profile-icon-gradient"}`}
                  />
                </button>
              )}
            </div>

            {/* Phone (editable + copy) */}
            <div className="flex items-center gap-3.5 px-5 py-3.5">
              <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${PROFILE_THEME.whiteIconTile}`}>
                <FontAwesomeIcon icon={faPhone} className="ev-profile-icon-gradient text-xs" />
              </div>
              <div className="flex-1 min-w-0">
                <p className={`text-[11px] font-medium ${PROFILE_THEME.inkMuted}`}>Phone</p>
                {editMode ? (
                  <input
                    type="tel"
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    placeholder="Enter phone number"
                    className={PROFILE_THEME.inputClass}
                  />
                ) : (
                  <p className={`text-sm font-medium truncate mt-0.5 ${(user?.phoneNumber || user?.phone) ? PROFILE_THEME.inkPrimary : PROFILE_THEME.inkMuted}`}>
                    {user?.phoneNumber || user?.phone || "Not added"}
                  </p>
                )}
              </div>
              {!editMode && (user?.phoneNumber || user?.phone) && (
                <button
                  type="button"
                  onClick={() => handleCopy(user.phoneNumber || user.phone, "Phone number", "phone")}
                  aria-label="Copy phone number"
                  title="Copy phone number"
                  className={`w-8 h-8 rounded-lg ${PROFILE_THEME.inkMuted} hover:text-[#0b1220] hover:bg-slate-50 flex items-center justify-center shrink-0 transition-colors cursor-pointer`}
                >
                  <FontAwesomeIcon
                    icon={copiedField === "phone" ? faCheck : faCopy}
                    className={`text-xs ${copiedField === "phone" ? "text-teal-500" : "ev-profile-icon-gradient"}`}
                  />
                </button>
              )}
            </div>
          </div>
        </section>

        {/* ── 5. Minimal Legal & Policies Card ── */}
        <section className={`${PROFILE_THEME.card} overflow-hidden divide-y divide-slate-100`}>
          <button
            type="button"
            onClick={() => navigate("/privacy")}
            className="w-full flex items-center justify-between gap-3 px-5 py-3.5 text-left hover:bg-slate-50/70 transition-colors cursor-pointer"
          >
            <div className="flex items-center gap-3">
              <span className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${PROFILE_THEME.whiteIconTile}`}>
                <FontAwesomeIcon icon={faLock} className="ev-profile-icon-gradient text-[11px]" />
              </span>
              <span className={`text-sm font-medium ${PROFILE_THEME.inkSecondary}`}>Privacy Policy</span>
            </div>
            <FontAwesomeIcon icon={faChevronRight} className="text-[11px] text-[#94a3b8]" />
          </button>
          <button
            type="button"
            onClick={() => navigate("/terms")}
            className="w-full flex items-center justify-between gap-3 px-5 py-3.5 text-left hover:bg-slate-50/70 transition-colors cursor-pointer"
          >
            <div className="flex items-center gap-3">
              <span className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${PROFILE_THEME.whiteIconTile}`}>
                <FontAwesomeIcon icon={faFileLines} className="ev-profile-icon-gradient text-[11px]" />
              </span>
              <span className={`text-sm font-medium ${PROFILE_THEME.inkSecondary}`}>Terms of Service</span>
            </div>
            <FontAwesomeIcon icon={faChevronRight} className="text-[11px] text-[#94a3b8]" />
          </button>
        </section>

        {/* ── 6. Dignified Logout Button (Rose strictly here) ── */}
        <button
          type="button"
          onClick={() => setConfirmLogout(true)}
          className={`${PROFILE_THEME.card} w-full flex items-center justify-center gap-2 py-3.5 text-rose-500 text-sm font-semibold hover:bg-rose-50 hover:border-rose-200 active:scale-[0.98] transition-all cursor-pointer`}
        >
          <FontAwesomeIcon icon={faArrowRightFromBracket} className="text-xs" />
          Log out
        </button>
      </div>

      {/* ── Logout Confirmation Modal ── */}
      {confirmLogout &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="logout-dialog-title"
            onClick={() => setConfirmLogout(false)}
            className="fixed inset-0 z-[10002] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-xs rounded-3xl bg-white p-6 shadow-2xl text-center animate-[fadeInUp_0.22s_ease_forwards]"
            >
              <div className="w-12 h-12 rounded-2xl bg-rose-50 border border-rose-100 flex items-center justify-center mx-auto mb-4">
                <FontAwesomeIcon icon={faArrowRightFromBracket} className="text-rose-500 text-lg" />
              </div>
              <h3
                id="logout-dialog-title"
                className="text-base font-bold whitespace-nowrap bg-gradient-to-br from-red-400 to-rose-500 bg-clip-text text-transparent"
              >
                Log out of EV Bharat?
              </h3>
              <p className={`text-xs ${PROFILE_THEME.inkMuted} mt-1.5 leading-relaxed`}>
                You&apos;ll need to sign in again to access your passes and bookings.
              </p>

              <div className="grid grid-cols-2 gap-2.5 mt-5">
                <button
                  type="button"
                  onClick={() => setConfirmLogout(false)}
                  className={`py-2.5 px-3 rounded-xl bg-white border border-slate-200/90 ${PROFILE_THEME.inkPrimary} text-xs font-semibold shadow-[0_2px_6px_rgba(11,18,32,0.04)] hover:border-slate-300 active:scale-95 transition-all cursor-pointer`}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleConfirmLogout}
                  className="py-2.5 px-3 rounded-xl bg-gradient-to-br from-red-400 to-rose-500 text-white text-xs font-bold shadow-md shadow-rose-200/70 hover:brightness-105 active:scale-95 transition-all cursor-pointer"
                >
                  Log out
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}

export default UserProfile;
