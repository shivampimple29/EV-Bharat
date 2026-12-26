import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faSearch,
  faMapLocationDot,
  faRoute,
  faClock,
  faQrcode,
  faTicket,
  faPlugCircleBolt,
  faUsers,
  faShieldHalved,
} from "@fortawesome/free-solid-svg-icons";
import { useEffect, useRef, useState } from "react";

const STEPS = [
  {
    id: "search",
    step: "01",
    icon: faSearch,
    title: "Search a Location",
    desc: "Enter your city, area, or station name to surface nearby EV chargers with live status at a glance.",
  },
  {
    id: "explore",
    step: "02",
    icon: faMapLocationDot,
    title: "Explore, Filter & Route",
    desc: "Switch between Streets, Satellite, and Light maps, filter connectors, and run Directions or Plan Route on one open map — using just 1 of your 100 monthly map credits (tracked in Profile).",
  },
  {
    id: "book",
    step: "03",
    icon: faClock,
    title: "Book a 24/7 Slot",
    desc: "Reserve a charging hour for Today or Tomorrow. Live clock filtering automatically hides past hours.",
  },
  {
    id: "pass",
    step: "04",
    icon: faQrcode,
    title: "Scan Entry QR & Charge",
    desc: "Open your confirmed pass in My Tickets, switch to Entry QR at the station, and copy your Ticket ID in one tap.",
  },
];

const CONNECTORS = [
  {
    name: "CCS2",
    type: "DC Fast",
    power: "30 – 350 kW",
    bestFor: "Highway stops & rapid top-ups",
    vehicles: "Tata Nexon EV, MG ZS EV, Mahindra BE 6, Hyundai Ioniq 5",
    icon: faPlugCircleBolt,
  },
  {
    name: "Type 2",
    type: "AC",
    power: "7 – 22 kW",
    bestFor: "Homes, offices, malls & overnight stays",
    vehicles: "Most modern 4-wheeler EVs across India",
    icon: faPlugCircleBolt,
  },
  {
    name: "Bharat DC-001",
    type: "DC Fast",
    power: "15 – 20 kW",
    bestFor: "City fast-charging hubs & commercial fleets",
    vehicles: "Select Tata Tigor EV, Mahindra eVerito & fleet EVs",
    icon: faPlugCircleBolt,
  },
  {
    name: "Bharat AC-001",
    type: "AC",
    power: "3.3 kW",
    bestFor: "2-wheelers, 3-wheelers & compact urban EVs",
    vehicles: "E-scooters, e-rickshaws & light city EVs",
    icon: faPlugCircleBolt,
  },
  {
    name: "CHAdeMO",
    type: "DC Fast",
    power: "50 kW",
    bestFor: "Legacy & select imported EV fast charging",
    vehicles: "Select Nissan, Mitsubishi & imported EV models",
    icon: faPlugCircleBolt,
  },
];

const WHY_ITEMS = [
  {
    icon: faMapLocationDot,
    title: "Pan-India Coverage",
    desc: "Stations mapped across 500+ cities from metros to highway corridors and tier-3 towns.",
  },
  {
    icon: faClock,
    title: "24/7 Live Slot Filtering",
    desc: "Real-time clock checks keep every Today and Tomorrow booking slot accurate to the hour.",
  },
  {
    icon: faRoute,
    title: "Unified Map Experience",
    desc: "Directions, route planning, and booking stay inside one sliding panel over the same live map.",
  },
  {
    icon: faShieldHalved,
    title: "Verified Stations",
    desc: "All submissions are reviewed within 24 hours before going live for drivers.",
  },
  {
    icon: faTicket,
    title: "Digital EV Pass",
    desc: "Confirmed bookings store your Entry QR, charger specs, and one-tap copyable Ticket ID.",
  },
  {
    icon: faUsers,
    title: "Community Driven",
    desc: "Drivers and station owners keep availability, pricing, and new hubs up to date.",
  },
];

function Guide() {
  const [visible, setVisible] = useState(false);
  const [connectorFilter, setConnectorFilter] = useState("All");
  const [whyVis, setWhyVis] = useState(false);
  const whyRef = useRef(null);

  useEffect(() => {
    window.scrollTo(0, 0);
    const t = setTimeout(() => setVisible(true), 80);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) setWhyVis(true);
      },
      { threshold: 0.12 },
    );
    if (whyRef.current) observer.observe(whyRef.current);
    return () => observer.disconnect();
  }, []);

  const filteredConnectors =
    connectorFilter === "All"
      ? CONNECTORS
      : CONNECTORS.filter((c) => c.type === connectorFilter);

  return (
    <div className="min-h-screen bg-[#f8fafc] pt-24 pb-28 md:pb-24 px-4 sm:px-6 relative overflow-hidden">
      {/* Subtle brand atmosphere */}
      <div className="absolute -top-24 left-1/4 w-[28rem] h-[28rem] bg-[#14b8a6]/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-0 right-1/4 w-[22rem] h-[22rem] bg-[#0f2557]/[0.06] rounded-full blur-3xl pointer-events-none" />

      <div className="relative max-w-6xl mx-auto">
        {/* ── Header ── */}
        <header className="text-center max-w-2xl mx-auto mb-14">
          <h1
            className={`text-4xl sm:text-5xl font-bold text-[#0b1220] tracking-tight leading-tight transition-all duration-600 ease-out delay-75 ${
              visible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"
            }`}
          >
            How to Use{" "}
            <span className="ev-text-gradient whitespace-nowrap">EV Bharat</span>
          </h1>

          <div
            className={`h-[2px] w-20 mx-auto mt-3.5 mb-5 rounded-full ev-bg-gradient transition-all duration-700 ease-out delay-200 ${
              visible ? "opacity-100 scale-x-100" : "opacity-0 scale-x-0"
            }`}
          />

          <p
            className={`text-slate-600 text-base leading-relaxed transition-all duration-600 ease-out delay-150 ${
              visible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-3"
            }`}
          >
            Get from search to fully charged in four simple steps. Finding,
            booking, and powering your EV across India has never been{" "}
            <span className="ev-text-gradient font-semibold whitespace-nowrap">
              this easy.
            </span>
          </p>
        </header>

        {/* ── 4-Step Journey (lines anchored at exact card centers) ── */}
        <section className="mb-14 md:mb-16">
          {/* Desktop: Full-opacity horizontal gradient rail running straight through the vertical center of all 4 cards */}
          <div className="hidden lg:block relative">
            <div
              className="absolute top-1/2 -translate-y-1/2 left-[12.5%] right-[12.5%] h-[2.5px] bg-gradient-to-r from-[#14b8a6] via-[#0f7a8a] to-[#0f2557] rounded-full pointer-events-none z-0"
              aria-hidden="true"
            />
            <div className="relative z-10 grid grid-cols-4 gap-5 items-stretch">
              {STEPS.map((s, i) => (
                <div
                  key={s.id}
                  className={`relative bg-white rounded-2xl p-6 border border-[#14b8a6]/15 shadow-sm transition-all duration-300 flex flex-col ${
                    visible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-6"
                  }`}
                  style={{
                    transitionDelay: visible ? `${200 + i * 90}ms` : "0ms",
                    transitionDuration: "550ms",
                  }}
                >
                  <div className="flex items-center justify-between mb-4">
                    <FontAwesomeIcon
                      icon={s.icon}
                      className="text-xl ev-icon-gradient shrink-0"
                    />
                    <span className="text-2xl font-black text-[#0f7a8a]/20 select-none">
                      {s.step}
                    </span>
                  </div>

                  <h2 className="text-sm font-bold text-[#0b1220] mb-2 leading-snug">
                    {s.title}
                  </h2>
                  <p className="text-xs text-slate-600 leading-relaxed">{s.desc}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Mobile & Tablet: Continuous full-opacity top-to-bottom EV Bharat gradient rail anchored at exact card centers */}
          <div className="lg:hidden flex flex-col">
            {STEPS.map((s, idx) => {
              const isFirst = idx === 0;
              const isLast = idx === STEPS.length - 1;
              const topGradients = [
                "",
                "from-[#2dd4a8] to-[#18a59b]",
                "from-[#0f7a8a] to-[#0e4e73]",
                "from-[#0e4e73] to-[#0f2557]",
              ];
              const bottomGradients = [
                "from-[#14b8a6] to-[#2dd4a8]",
                "from-[#18a59b] to-[#0f7a8a]",
                "from-[#0e4e73] to-[#0e4e73]",
                "",
              ];
              return (
                <div key={s.id} className="relative flex items-center gap-4 py-2.5">
                  {/* Top half of center-to-center rail (hidden on first card) */}
                  {!isFirst && (
                    <div
                      className={`absolute left-[18px] top-0 bottom-1/2 w-[2.5px] -translate-x-1/2 bg-gradient-to-b ${topGradients[idx]} pointer-events-none`}
                      aria-hidden="true"
                    />
                  )}
                  {/* Bottom half of center-to-center rail (hidden on last card) */}
                  {!isLast && (
                    <div
                      className={`absolute left-[18px] top-1/2 bottom-0 w-[2.5px] -translate-x-1/2 bg-gradient-to-b ${bottomGradients[idx]} pointer-events-none`}
                      aria-hidden="true"
                    />
                  )}

                  {/* Unboxed icon vertically centered to the card (clean canvas break behind strokes) */}
                  <div className="relative z-10 w-9 h-9 rounded-full bg-[#f8fafc] flex items-center justify-center shrink-0">
                    <FontAwesomeIcon icon={s.icon} className="text-lg ev-icon-gradient" />
                  </div>

                  {/* Card */}
                  <div className="flex-1 bg-white rounded-2xl border border-[#14b8a6]/15 shadow-sm p-5">
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <h2 className="text-sm font-bold text-[#0b1220]">{s.title}</h2>
                      <span className="text-xs font-black text-[#0f7a8a]/40 shrink-0">
                        {s.step}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 leading-relaxed">{s.desc}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* ── Connector Reference ── */}
        <section className="mb-14 md:mb-16">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
            <div>
              <h2 className="text-xl sm:text-2xl font-bold tracking-tight ev-text-gradient inline-block">
                Connector Guide
              </h2>
              <p className="text-slate-500 text-xs mt-1">
                Pick the right plug for your EV
              </p>
            </div>

            <div className="inline-flex items-center gap-1.5 bg-white p-1.5 rounded-2xl border border-[#14b8a6]/15 shadow-sm self-start sm:self-auto">
              {["All", "DC Fast", "AC"].map((tab) => {
                const active = connectorFilter === tab;
                return (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setConnectorFilter(tab)}
                    className={`px-4 py-1.5 rounded-xl text-xs font-bold transition-all duration-200 cursor-pointer whitespace-nowrap ${
                      active
                        ? "ev-bg-gradient text-white shadow-sm"
                        : "text-[#0f7a8a] hover:bg-[#14b8a6]/10"
                    }`}
                  >
                    {tab}
                  </button>
                );
              })}
            </div>
          </div>

          <div
            className={`grid gap-4 ${
              connectorFilter === "AC"
                ? "sm:grid-cols-2"
                : "sm:grid-cols-2 lg:grid-cols-3"
            }`}
          >
            {filteredConnectors.map((conn) => (
              <div
                key={conn.name}
                className="bg-white rounded-2xl border border-[#14b8a6]/15 p-5 shadow-sm hover:border-[#14b8a6]/30 transition-colors duration-200 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between gap-3 mb-4">
                    <FontAwesomeIcon
                      icon={conn.icon}
                      className="text-xl ev-icon-gradient shrink-0"
                    />
                    <span className="inline-flex items-center px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider shrink-0 ev-bg-gradient text-white">
                      {conn.type}
                    </span>
                  </div>

                  <div className="flex items-baseline justify-between gap-2 mb-1.5">
                    <h3 className="text-base font-bold text-[#0b1220]">{conn.name}</h3>
                    <span className="text-xs font-bold text-[#0f7a8a] whitespace-nowrap">
                      {conn.power}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed mb-3.5">
                    {conn.bestFor}
                  </p>
                </div>

                <div className="pt-3 border-t border-[#14b8a6]/12">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-[#0f7a8a]/80 mb-1">
                    Common EVs
                  </p>
                  <p className="text-xs text-slate-600 leading-relaxed">{conn.vehicles}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* ── Why Use EV Bharat? (Clean Light Surface Matching Brand System) ── */}
        <section
          ref={whyRef}
          className={`bg-white rounded-2xl border border-[#14b8a6]/15 shadow-sm overflow-hidden transition-all duration-700 ease-out ${
            whyVis ? "opacity-100 translate-y-0" : "opacity-0 translate-y-8"
          }`}
        >
          <div className="h-[3px] w-full ev-bg-gradient" />

          <div className="p-6 sm:p-8">
            <div className="mb-2">
              <h2 className="text-xl sm:text-2xl font-bold tracking-tight ev-text-gradient inline-block">
                Why Use EV Bharat?
              </h2>
              <p className="text-slate-500 text-xs mt-1">
                Built for India&apos;s electric future
              </p>
            </div>

            <div className="h-px bg-gradient-to-r from-[#14b8a6]/25 via-[#14b8a6]/10 to-transparent my-6" />

            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {WHY_ITEMS.map((item, i) => (
                <div
                  key={item.title}
                  className="flex items-start gap-3.5 p-4 rounded-xl bg-[#f8fafc] border border-[#14b8a6]/12 transition-all duration-300"
                  style={{
                    transitionDelay: whyVis ? `${i * 60}ms` : "0ms",
                    opacity: whyVis ? 1 : 0,
                    transform: whyVis ? "translateY(0)" : "translateY(12px)",
                  }}
                >
                  <FontAwesomeIcon
                    icon={item.icon}
                    className="text-lg ev-icon-gradient shrink-0 mt-0.5"
                  />
                  <div>
                    <p className="text-sm font-bold text-[#0b1220] mb-0.5">
                      {item.title}
                    </p>
                    <p className="text-xs text-slate-600 leading-relaxed">
                      {item.desc}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}

export default Guide;
