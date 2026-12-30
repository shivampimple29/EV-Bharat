import { useState, useContext, useRef, useEffect } from "react";
import { createPortal } from "react-dom";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faBolt, faUser, faRightFromBracket,
  faChevronDown, faGauge, faPlus, faTicket, faDownload
} from "@fortawesome/free-solid-svg-icons";
import { AuthContext } from "../context/AuthContext";
import { usePWAInstall } from "../hooks/usePWAInstall";
import navStationsImg from "../assets/nav-stations.png";
import navAboutImg from "../assets/nav-about.png";
import navFaqImg from "../assets/nav-faq.png";

function Navbar() {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
  const [activeHash, setActiveHash] = useState("");
  const [revealOrigin, setRevealOrigin] = useState({ x: "calc(100% - 36px)", y: "32px" });
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useContext(AuthContext);
  const { canShowInstall, promptInstall } = usePWAInstall();
  const dropdownRef = useRef(null);
  const triggerRef = useRef(null);
  const clickLockRef = useRef(0);

  const handleLogoClick = (e) => {
    setActiveHash("");
    clickLockRef.current = Date.now() + 800;
    if (location.pathname === "/") {
      e.preventDefault();
      if (location.hash) navigate("/", { replace: true });
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const handleNavClick = (e, link) => {
    if (link.href.startsWith("/#")) {
      e.preventDefault();
      const id = link.href.replace("/#", "");
      setActiveHash(id);
      clickLockRef.current = Date.now() + 850;
      const el = document.getElementById(id);
      if (el) {
        if (location.hash !== `#${id}`) {
          window.history.replaceState(null, "", `/#${id}`);
        }
        el.scrollIntoView({ behavior: "smooth" });
      } else {
        // Not on home page yet — navigate with hash then scroll
        navigate(link.href);
        setTimeout(() => {
          document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
        }, 300);
      }
    } else {
      setActiveHash("");
      clickLockRef.current = 0;
    }
  };

  // Sync active section with URL hash and live scroll-spy on the landing page
  useEffect(() => {
    if (location.pathname !== "/") {
      setActiveHash("");
      return;
    }

    if (location.hash) {
      const id = location.hash.replace("#", "");
      if (id === "about" || id === "faq") {
        setActiveHash(id);
        clickLockRef.current = Date.now() + 700;
      }
    }

    let rafId = null;

    const detectSection = () => {
      rafId = null;
      if (Date.now() < clickLockRef.current) return;

      const aboutEl = document.getElementById("about");
      const faqEl = document.getElementById("faq");
      const triggerY = Math.max(140, Math.min(240, window.innerHeight * 0.28));

      const atBottom =
        window.innerHeight + window.scrollY >=
        document.documentElement.scrollHeight - 4;

      let next = "";
      if (faqEl && (faqEl.getBoundingClientRect().top <= triggerY || atBottom)) {
        next = "faq";
      } else if (aboutEl && aboutEl.getBoundingClientRect().top <= triggerY) {
        next = "about";
      }

      setActiveHash((prev) => (prev === next ? prev : next));
    };

    const scheduleDetect = () => {
      if (rafId === null) rafId = requestAnimationFrame(detectSection);
    };

    // Initial check on mount (unless a click/hash lock is active)
    scheduleDetect();
    window.addEventListener("scroll", scheduleDetect, { passive: true });
    window.addEventListener("resize", scheduleDetect);

    return () => {
      window.removeEventListener("scroll", scheduleDetect);
      window.removeEventListener("resize", scheduleDetect);
      if (rafId !== null) cancelAnimationFrame(rafId);
    };
  }, [location.pathname, location.hash]);

  // Close dropdown on outside click
  useEffect(() => {
    const handler = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setIsUserMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  // Lock body scroll, hide floating widgets, and handle Escape/resize for mobile radial menu
  useEffect(() => {
    document.body.classList.toggle("ev-menu-open", isMenuOpen);
    if (!isMenuOpen) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const onKeyDown = (e) => {
      if (e.key === "Escape") setIsMenuOpen(false);
    };
    const onResize = () => {
      if (window.innerWidth >= 768) setIsMenuOpen(false);
    };

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("resize", onResize);
    return () => {
      document.body.style.overflow = prevOverflow;
      document.body.classList.remove("ev-menu-open");
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("resize", onResize);
    };
  }, [isMenuOpen]);

  // Close mobile menu automatically on route navigation
  useEffect(() => {
    setIsMenuOpen(false);
  }, [location.pathname]);

  const toggleMobileMenu = () => {
    if (!isMenuOpen && triggerRef.current) {
      const rect = triggerRef.current.getBoundingClientRect();
      setRevealOrigin({
        x: `${Math.round(rect.left + rect.width / 2)}px`,
        y: `${Math.round(rect.top + rect.height / 2)}px`,
      });
    }
    setIsMenuOpen((prev) => !prev);
  };

  const navLinks = [
    { label: "Find Stations", href: "/stations" },
    { label: "About", href: "/#about" },
    { label: "FAQ", href: "/#faq" },
  ];

  const visualNavCards = [
    {
      label: "Find Stations",
      subtitle: "Chargers nearby across India",
      href: "/stations",
      image: navStationsImg,
      position: "object-[78%_60%]",
    },
    {
      label: "About",
      subtitle: "Powering India's electric future",
      href: "/#about",
      image: navAboutImg,
      position: "object-[72%_66%]",
    },
    {
      label: "FAQ",
      subtitle: "Everything you need to know",
      href: "/#faq",
      image: navFaqImg,
      position: "object-[76%_32%]",
    },
  ];

  const roleLabel = user?.role === "station_owner"
    ? "Station Owner"
    : user?.role
      ? user.role.charAt(0).toUpperCase() + user.role.slice(1)
      : "";

  const handleLogout = () => {
    logout();
    setIsUserMenuOpen(false);
    setIsMenuOpen(false);
    navigate("/");
  };

  // First letter avatar
  const avatar = user?.name?.charAt(0).toUpperCase() || "U";

  return (
    <nav className="sticky top-0 z-50 bg-white/90 backdrop-blur-md border-b border-gray-100 shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">

          {/* ── Logo ── */}
          <Link to="/" onClick={handleLogoClick} className="flex items-center gap-2.5 group">
            <div className="relative">
              <div className="absolute inset-0 rounded-full bg-emerald-300/30 blur-md group-hover:blur-lg transition-all duration-300" />
              <div className="relative w-9 h-9 rounded-full ev-bg-gradient flex items-center justify-center shadow-md">
                <FontAwesomeIcon icon={faBolt} className="text-white text-sm" />
              </div>
            </div>
            <div>
              <p className="text-sm font-bold text-gray-900 leading-tight">EV Bharat</p>
              <p className="text-[10px] ev-text-gradient font-medium leading-tight">Charging India</p>
            </div>
          </Link>

          {/* ── Desktop Links ── */}
          <div className="hidden md:flex items-center gap-1.5">
            {navLinks.map((link) => {
              const isHashLink = link.href.startsWith("/#");
              const isActive = isHashLink
                ? location.pathname === "/" && activeHash === link.href.replace("/#", "")
                : location.pathname === link.href;

              return (
                <Link
                  key={link.label}
                  to={link.href}
                  onClick={(e) => handleNavClick(e, link)}
                  className={`relative overflow-hidden px-4 py-2 rounded-xl text-sm font-semibold ${
                    isActive
                      ? "text-white shadow-sm"
                      : "text-gray-600 hover:text-gray-900"
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className={`absolute inset-0 ev-bg-gradient origin-left transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                      isActive ? "scale-x-100" : "scale-x-0"
                    }`}
                  />
                  <span className="relative z-10">{link.label}</span>
                </Link>
              );
            })}
          </div>

          {/* ── Desktop CTA ── */}
          <div className="hidden md:flex items-center gap-3">
            {user ? (
              <div className="relative" ref={dropdownRef}>
                {/* User button */}
                <button
                  onClick={() => setIsUserMenuOpen(!isUserMenuOpen)}
                  className="flex items-center gap-2 px-3 py-2 rounded-xl border border-gray-200
                             bg-gray-50 hover:bg-emerald-50 hover:border-emerald-200
                             transition-all duration-200"
                >
                  {/* Avatar circle */}
                  <div className="w-7 h-7 rounded-full ev-bg-gradient
                                  flex items-center justify-center text-white text-xs font-bold">
                    {avatar}
                  </div>
                  <span className="text-sm font-medium text-gray-700 max-w-[100px] truncate">
                    {user.name}
                  </span>
                  <FontAwesomeIcon
                    icon={faChevronDown}
                    className={`text-gray-400 text-xs transition-transform duration-200
                                ${isUserMenuOpen ? "rotate-180" : ""}`}
                  />
                </button>

                {/* Dropdown */}
                {isUserMenuOpen && (
                  <div className="absolute right-0 mt-2 w-52 bg-white rounded-xl border border-gray-100
                                  shadow-lg shadow-gray-100/50 py-1.5 z-50
                                  animate-[fadeInUp_0.15s_ease_forwards]">
                    {/* User info header */}
                    <div className="px-4 py-2.5 border-b border-gray-50">
                      <p className="text-xs text-gray-400 mb-0.5">Signed in as</p>
                      <p className="text-sm font-semibold text-gray-800 truncate">{user.name}</p>
                      <span className={`inline-block text-xs px-2 py-0.5 rounded-full font-medium mt-1
                        ${user.role === "admin"
                          ? "bg-[#0f2557]/5 text-[#0f2557]"
                          : user.role === "station_owner"
                            ? "bg-teal-50 text-[#0f7a8a]"
                            : "bg-emerald-50 text-teal-500"
                        }`}>
                        {user.role === "station_owner" ? "Station Owner" : user.role.charAt(0).toUpperCase() + user.role.slice(1)}
                      </span>
                    </div>

                    {/* Profile */}
                    <Link
                      to="/profile"
                      onClick={() => setIsUserMenuOpen(false)}
                      className="flex items-center gap-2.5 px-4 py-2.5 text-sm text-gray-600
                                 hover:bg-emerald-50 hover:text-teal-500 transition-colors"
                    >
                      <FontAwesomeIcon icon={faUser} className="text-xs w-3" />
                      My Profile
                    </Link>

                    {/* My-tickets */}

                    <Link to="/my-tickets" onClick={() => setIsUserMenuOpen(false)}
                      className="flex items-center gap-2.5 px-4 py-2.5 text-sm text-gray-600
             hover:bg-emerald-50 hover:text-teal-500 transition-colors">
                      <FontAwesomeIcon icon={faTicket} className="text-xs w-3" />
                      My Tickets
                    </Link>

                    {/* Admin dashboard — admin only */}
                    {user.role === "admin" && (
                      <Link
                        to="/admin"
                        onClick={() => setIsUserMenuOpen(false)}
                        className="flex items-center gap-2.5 px-4 py-2.5 text-sm text-gray-600
                                   hover:bg-purple-50 hover:text-purple-600 transition-colors"
                      >
                        <FontAwesomeIcon icon={faGauge} className="text-xs w-3" />
                        Admin Dashboard
                      </Link>
                    )}

                    {/* Add station — station_owner only */}
                    {user.role === "station_owner" && (
                      <Link
                        to="/add-station"
                        onClick={() => setIsUserMenuOpen(false)}
                        className="flex items-center gap-2.5 px-4 py-2.5 text-sm text-gray-600
                                   hover:bg-blue-50 hover:text-blue-600 transition-colors"
                      >
                        <FontAwesomeIcon icon={faPlus} className="text-xs w-3" />
                        Add Station
                      </Link>
                    )}

                    <div className="border-t border-gray-50 mt-1" />

                    {/* Logout */}
                    <button
                      onClick={handleLogout}
                      className="flex items-center gap-2.5 w-full px-4 py-2.5 text-sm
                                 text-red-500 hover:bg-red-50 transition-colors"
                    >
                      <FontAwesomeIcon icon={faRightFromBracket} className="text-xs w-3" />
                      Logout
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <Link
                to="/auth"
                className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold
                           ev-bg-gradient text-white
                           shadow-md shadow-emerald-200 hover:shadow-lg hover:scale-[1.02]
                           active:scale-95 transition-all duration-200"
              >
                Login / Register
              </Link>
            )}
          </div>

          {/* ── Mobile hamburger ── */}
          <button
            ref={triggerRef}
            onClick={toggleMobileMenu}
            aria-label={isMenuOpen ? "Close menu" : "Open menu"}
            aria-expanded={isMenuOpen}
            className="md:hidden w-10 h-10 flex items-center justify-center
                       hover:scale-105 active:scale-95
                       transition-transform duration-200"
          >
            <div className="space-y-1.5">
              <span className={`block w-5 h-[3px] rounded-full ev-bg-gradient transition-all duration-200
                                ${isMenuOpen ? "rotate-45 translate-y-[9px]" : ""}`} />
              <span className={`block w-5 h-[3px] rounded-full ev-bg-gradient transition-all duration-200
                                ${isMenuOpen ? "opacity-0" : ""}`} />
              <span className={`block w-5 h-[3px] rounded-full ev-bg-gradient transition-all duration-200
                                ${isMenuOpen ? "-rotate-45 -translate-y-[9px]" : ""}`} />
            </div>
          </button>
        </div>
      </div>

      {/* ── Mobile Full-Screen Circular Radial Reveal Menu ── */}
      {createPortal(
        <div
          aria-hidden={!isMenuOpen}
          style={{ "--ev-rx": revealOrigin.x, "--ev-ry": revealOrigin.y }}
          className={`ev-radial-menu md:hidden fixed inset-0 z-[10001]
                      h-[100dvh] flex flex-col bg-white
                      overflow-y-auto
                      ${isMenuOpen ? "is-open pointer-events-auto" : "pointer-events-none"}`}
        >
          {/* Top bar mirrored to navbar exact coordinates */}
          <div className="bg-white border-b border-gray-100 shrink-0">
            <div className="max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8">
              <div className="flex items-center justify-between h-16">
                <Link
                  to="/"
                  tabIndex={isMenuOpen ? 0 : -1}
                  onClick={(e) => {
                    handleLogoClick(e);
                    setIsMenuOpen(false);
                  }}
                  className="flex items-center gap-2.5 group"
                >
                  <div className="relative">
                    <div className="absolute inset-0 rounded-full bg-emerald-300/30 blur-md group-hover:blur-lg transition-all duration-300" />
                    <div className="relative w-9 h-9 rounded-full ev-bg-gradient flex items-center justify-center shadow-md">
                      <FontAwesomeIcon icon={faBolt} className="text-white text-sm" />
                    </div>
                  </div>
                  <div>
                    <p className="text-sm font-bold text-gray-900 leading-tight">EV Bharat</p>
                    <p className="text-[10px] ev-text-gradient font-medium leading-tight">Charging India</p>
                  </div>
                </Link>

                <button
                  onClick={() => setIsMenuOpen(false)}
                  aria-label="Close menu"
                  tabIndex={isMenuOpen ? 0 : -1}
                  className="w-10 h-10 flex items-center justify-center
                             hover:scale-105 active:scale-95
                             transition-transform duration-200"
                >
                  <div className="space-y-1.5">
                    <span className={`block w-5 h-[3px] rounded-full ev-bg-gradient transition-transform duration-300
                                      ${isMenuOpen ? "rotate-45 translate-y-[9px]" : ""}`} />
                    <span className={`block w-5 h-[3px] rounded-full ev-bg-gradient transition-opacity duration-200
                                      ${isMenuOpen ? "opacity-0" : ""}`} />
                    <span className={`block w-5 h-[3px] rounded-full ev-bg-gradient transition-transform duration-300
                                      ${isMenuOpen ? "-rotate-45 -translate-y-[9px]" : ""}`} />
                  </div>
                </button>
              </div>
            </div>
          </div>

          {/* Main visual menu canvas */}
          <div className="flex-1 flex flex-col gap-3.5 px-4 pt-4 pb-5 min-h-0">
            {/* 1. Three HD Image-Backed Navigation Cards */}
            <div className="flex-1 grid grid-rows-3 gap-3 min-h-[348px]">
              {visualNavCards.map((card, i) => {
                const isActive = location.pathname === card.href;
                return (
                  <Link
                    key={card.label}
                    to={card.href}
                    tabIndex={isMenuOpen ? 0 : -1}
                    onClick={(e) => { handleNavClick(e, card); setIsMenuOpen(false); }}
                    style={{ "--ev-delay": `${90 + i * 65}ms` }}
                    className={`ev-radial-item group relative overflow-hidden rounded-2xl
                                bg-white flex items-center px-5 py-4 min-h-[110px]
                                active:scale-[0.985] transition-transform duration-200
                                shadow-[0_8px_24px_-14px_rgba(15,122,138,0.22)]
                                ${isActive
                                  ? "border border-transparent ring-2 ring-[#0f7a8a]/65 ring-offset-2 ring-offset-white"
                                  : "border border-[#14b8a6]/15"
                                }`}
                  >
                    <img
                      src={card.image}
                      alt=""
                      aria-hidden="true"
                      className={`absolute inset-0 w-full h-full object-cover ${card.position}
                                  transition-transform duration-700 ease-out group-hover:scale-105`}
                    />
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0"
                      style={{
                        background:
                          "linear-gradient(90deg, rgba(255, 255, 255, 0.97) 0%, rgba(248, 250, 252, 0.93) 38%, rgba(248, 250, 252, 0.56) 56%, rgba(255, 255, 255, 0) 78%)",
                      }}
                    />
                    {isActive && (
                      <div
                        aria-hidden="true"
                        className="absolute inset-x-0 bottom-0 h-[3px] ev-bg-gradient"
                      />
                    )}
                    <div className="relative z-10 max-w-[66%]">
                      <p className="text-[21px] font-bold tracking-tight leading-tight ev-text-gradient whitespace-nowrap inline-block">
                        {card.label}
                      </p>
                      <p className="text-xs font-medium text-slate-600 mt-1 leading-snug">
                        {card.subtitle}
                      </p>
                    </div>
                  </Link>
                );
              })}
            </div>

            {/* 2. Single Unified Account Card (Matches card system above) */}
            <div
              className="ev-radial-item shrink-0"
              style={{ "--ev-delay": "300ms" }}
            >
              {user ? (
                <div className="rounded-2xl bg-white border border-[#14b8a6]/15 shadow-[0_8px_24px_-14px_rgba(15,122,138,0.22)] overflow-hidden">
                  <div className="h-[3px] w-full ev-bg-gradient" />

                  {/* Top row — user identity and logout */}
                  <div className="flex items-center justify-between gap-3 px-4 py-3.5">
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      <div
                        className="w-10 h-10 rounded-full ev-bg-gradient flex items-center justify-center
                                   text-white text-[15px] font-bold shrink-0"
                        style={{
                          boxShadow: "0 3px 10px rgba(15, 122, 138, 0.24)",
                        }}
                      >
                        {avatar}
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-[#0b1220] truncate leading-tight">
                          {user.name}
                        </p>
                        <p className="text-[11px] font-medium text-slate-500 mt-0.5 leading-tight truncate">
                          {roleLabel}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={handleLogout}
                      tabIndex={isMenuOpen ? 0 : -1}
                      className="flex items-center gap-1.5 px-2.5 py-2 -mr-1.5 rounded-lg
                                 bg-transparent border-0 text-xs font-semibold text-rose-500
                                 active:bg-rose-50 active:scale-[0.98] transition-all duration-[180ms]
                                 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500/35
                                 shrink-0 cursor-pointer"
                    >
                      <svg
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.9"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        className="w-[14px] h-[14px] shrink-0"
                        aria-hidden="true"
                      >
                        <path d="M12 2v10" />
                        <path d="M18.36 6.64a9 9 0 1 1-12.73 0" />
                      </svg>
                      <span>Logout</span>
                    </button>
                  </div>

                  {/* Role-specific quick action (Admin / Station Owner) */}
                  {user.role === "admin" && (
                    <Link
                      to="/admin"
                      tabIndex={isMenuOpen ? 0 : -1}
                      onClick={() => setIsMenuOpen(false)}
                      className="flex items-center justify-center gap-2 w-full h-11 px-4
                                 border-t border-[#14b8a6]/12 text-[13px] font-semibold text-[#0b1220]
                                 active:bg-[#f8fafc] transition-colors duration-150
                                 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#0f7a8a]/40"
                    >
                      <svg
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="url(#ev-brand-gradient)"
                        strokeWidth="1.8"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        className="w-4 h-4 shrink-0"
                        aria-hidden="true"
                      >
                        <path d="m12 14 4-4" />
                        <path d="M3.34 19a10 10 0 1 1 17.32 0" />
                      </svg>
                      <span>Admin Dashboard</span>
                    </Link>
                  )}

                  {user.role === "station_owner" && (
                    <Link
                      to="/add-station"
                      tabIndex={isMenuOpen ? 0 : -1}
                      onClick={() => setIsMenuOpen(false)}
                      className="flex items-center justify-center gap-2 w-full h-11 px-4
                                 border-t border-[#14b8a6]/12 text-[13px] font-semibold text-[#0b1220]
                                 active:bg-[#f8fafc] transition-colors duration-150
                                 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#0f7a8a]/40"
                    >
                      <svg
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="url(#ev-brand-gradient)"
                        strokeWidth="1.9"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        className="w-4 h-4 shrink-0"
                        aria-hidden="true"
                      >
                        <path d="M12 5v14" />
                        <path d="M5 12h14" />
                      </svg>
                      <span>Add Station</span>
                    </Link>
                  )}

                  {/* Bottom split row — seamless hairline-divided actions */}
                  <div className="grid grid-cols-2 border-t border-[#14b8a6]/12 divide-x divide-[#14b8a6]/12">
                    <Link
                      to="/profile"
                      tabIndex={isMenuOpen ? 0 : -1}
                      onClick={() => setIsMenuOpen(false)}
                      className="flex items-center justify-center gap-2 h-12 px-3
                                 text-[13px] font-semibold text-[#0b1220]
                                 active:bg-[#f8fafc] transition-colors duration-150
                                 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#0f7a8a]/40
                                 whitespace-nowrap"
                    >
                      <svg
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="url(#ev-brand-gradient)"
                        strokeWidth="1.8"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        className="w-4 h-4 shrink-0"
                        aria-hidden="true"
                      >
                        <circle cx="12" cy="8" r="4" />
                        <path d="M4 20c0-4 3.6-6.5 8-6.5s8 2.5 8 6.5" />
                      </svg>
                      <span>My Profile</span>
                    </Link>

                    <Link
                      to="/my-tickets"
                      tabIndex={isMenuOpen ? 0 : -1}
                      onClick={() => setIsMenuOpen(false)}
                      className="flex items-center justify-center gap-2 h-12 px-3
                                 text-[13px] font-semibold text-[#0b1220]
                                 active:bg-[#f8fafc] transition-colors duration-150
                                 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#0f7a8a]/40
                                 whitespace-nowrap"
                    >
                      <svg
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="url(#ev-brand-gradient)"
                        strokeWidth="1.8"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        className="w-4 h-4 shrink-0"
                        aria-hidden="true"
                      >
                        <path d="M3 9a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v1a2 2 0 0 0 0 4v1a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-1a2 2 0 0 0 0-4V9z" />
                        <path d="M13 7v10" strokeDasharray="2 2.2" />
                      </svg>
                      <span>My Tickets</span>
                    </Link>
                  </div>
                </div>
              ) : (
                <div className="rounded-2xl bg-white border border-[#14b8a6]/15 shadow-[0_8px_24px_-14px_rgba(15,122,138,0.22)] overflow-hidden">
                  <div className="h-[3px] w-full ev-bg-gradient" />
                  <div className="p-3.5">
                    <Link
                      to="/auth"
                      tabIndex={isMenuOpen ? 0 : -1}
                      onClick={() => setIsMenuOpen(false)}
                      className="flex items-center justify-center w-full py-3.5 rounded-xl
                                 text-sm font-semibold ev-bg-gradient
                                 text-white shadow-sm
                                 active:scale-[0.98] transition-transform"
                    >
                      Login / Register
                    </Link>
                  </div>
                </div>
              )}

              {/* Subtle PWA Install App row (auto-hidden once installed in standalone mode) */}
              {canShowInstall && (
                <button
                  type="button"
                  tabIndex={isMenuOpen ? 0 : -1}
                  onClick={() => {
                    promptInstall();
                    setIsMenuOpen(false);
                  }}
                  className="mt-2.5 w-full h-11 rounded-2xl bg-white border border-[#14b8a6]/25
                             shadow-[0_6px_18px_-12px_rgba(15,122,138,0.22)]
                             flex items-center justify-center gap-2 text-[13px] font-semibold
                             active:scale-[0.985] transition-transform cursor-pointer"
                >
                  <FontAwesomeIcon icon={faDownload} className="ev-icon-gradient text-xs" />
                  <span className="ev-text-gradient">Install App</span>
                </button>
              )}
            </div>
          </div>
        </div>,
        document.body
      )}
    </nav>
  );
}

export default Navbar;