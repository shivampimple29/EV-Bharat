import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faBolt,
  faShieldHalved,
  faCircleCheck,
  faLeaf,
  faPlugCircleBolt,
  faTriangleExclamation,
} from "@fortawesome/free-solid-svg-icons";
import { useEffect, useRef, useState } from "react";

const TIPS = [
  {
    title: "Use DC Fast Chargers Wisely",
    desc: "DC fast chargers are great for highway stops, but frequent charging above 80% accelerates battery degradation. Reserve them for long trips.",
    stat: { value: "80%", label: "Max recommended SOC" },
  },
  {
    title: "Stay in the Sweet Spot",
    desc: "The 20–80% charge window is your battery's ideal range. It reduces heat stress and significantly extends overall pack lifespan.",
    stat: { value: "3×", label: "Longer battery life" },
  },
  {
    title: "Beat the Heat",
    desc: "Lithium batteries degrade faster above 35°C. Pre-condition your vehicle in shade before charging during Indian summers.",
    stat: { value: "35°C", label: "Critical threshold" },
  },
  {
    title: "Charge at Off-Peak Hours",
    desc: "Charging between 11 PM – 6 AM costs up to 30% less on time-of-use tariffs and reduces strain on the local grid.",
    stat: { value: "30%", label: "Potential cost savings" },
  },
];

const QUICK_FACTS = [
  {
    title: "Range per Hour",
    value: "25–40 km",
    sub: "on a typical AC home charger",
  },
  {
    title: "Full Charge Time",
    value: "6–8 hrs",
    sub: "for most EVs on 7.4kW AC",
  },
  {
    title: "DC Fast Top-up",
    value: "~30 min",
    sub: "for 20–80% on 50kW+ charger",
  },
  {
    title: "CO₂ Saved / yr",
    value: "1.5 T",
    sub: "vs equivalent petrol vehicle",
  },
];

const SAFETY_TIPS = [
  {
    icon: faPlugCircleBolt,
    text: "Always use BIS-certified EV charging stations and cables.",
  },
  {
    icon: faShieldHalved,
    text: "Inspect the charging cable for frays or damage before every use.",
  },
  {
    icon: faTriangleExclamation,
    text: "Never charge in waterlogged, flooded, or wet areas.",
  },
  {
    icon: faCircleCheck,
    text: "Follow your vehicle manufacturer's recommended charging profile.",
  },
  {
    icon: faBolt,
    text: "Unplug by pressing the release button — never yank the cable.",
  },
  {
    icon: faLeaf,
    text: "Enable scheduled charging to align with renewable energy peaks.",
  },
];

function ChargingTips() {
  const [visible, setVisible] = useState(false);
  const [factsVis, setFactsVis] = useState(false);
  const [safetyVis, setSafetyVis] = useState(false);
  const factsRef = useRef(null);
  const safetyRef = useRef(null);

  useEffect(() => {
    window.scrollTo(0, 0);
    const t = setTimeout(() => setVisible(true), 80);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    const makeObserver = (setter) =>
      new IntersectionObserver(
        ([entry]) => {
          if (entry.isIntersecting) setter(true);
        },
        { threshold: 0.12 },
      );

    const o1 = makeObserver(setFactsVis);
    const o2 = makeObserver(setSafetyVis);
    if (factsRef.current) o1.observe(factsRef.current);
    if (safetyRef.current) o2.observe(safetyRef.current);
    return () => {
      o1.disconnect();
      o2.disconnect();
    };
  }, []);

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
            Smarter EV{" "}
            <span className="ev-text-gradient whitespace-nowrap">
              Charging Tips
            </span>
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
            Maximize your EV&apos;s battery life, cut charging costs, and charge
            safely with these{" "}
            <span className="ev-text-gradient font-semibold whitespace-nowrap">
              expert-backed tips
            </span>{" "}
            built for Indian conditions.
          </p>
        </header>

        {/* ── Core Tips Grid ── */}
        <section className="grid md:grid-cols-2 lg:grid-cols-4 gap-5 mb-14 md:mb-16">
          {TIPS.map((tip, i) => (
            <div
              key={tip.title}
              className={`bg-white rounded-2xl p-6 border border-[#14b8a6]/15 shadow-sm hover:border-[#14b8a6]/30 transition-all duration-300 flex flex-col justify-between ${
                visible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-6"
              }`}
              style={{
                transitionDelay: visible ? `${200 + i * 90}ms` : "0ms",
                transitionDuration: "550ms",
              }}
            >
              <div>
                <h2 className="text-base font-bold ev-text-gradient leading-snug mb-2.5 inline-block">
                  {tip.title}
                </h2>
                <p className="text-xs text-slate-600 leading-relaxed mb-5">
                  {tip.desc}
                </p>
              </div>

              <div className="flex items-center gap-2 pt-4 border-t border-[#14b8a6]/12">
                <span className="text-xs font-bold ev-text-gradient whitespace-nowrap tabular-nums">
                  {tip.stat.value}
                </span>
                <span className="text-slate-500 text-xs leading-tight">
                  {tip.stat.label}
                </span>
              </div>
            </div>
          ))}
        </section>

        {/* ── Quick Charging Facts ── */}
        <section
          ref={factsRef}
          className={`mb-14 md:mb-16 transition-all duration-700 ease-out ${
            factsVis ? "opacity-100 translate-y-0" : "opacity-0 translate-y-8"
          }`}
        >
          <div className="mb-5">
            <h2 className="text-xl sm:text-2xl font-bold tracking-tight ev-text-gradient inline-block">
              Quick Charging Facts
            </h2>
            <p className="text-slate-500 text-xs mt-1">
              Know your numbers at a glance
            </p>
          </div>

          <div className="bg-white rounded-2xl border border-[#14b8a6]/15 shadow-sm overflow-hidden">
            <div className="flex flex-col sm:grid sm:grid-cols-2 lg:grid-cols-4">
              {QUICK_FACTS.map((fact, idx) => (
                <div
                  key={fact.title}
                  className={`px-5 py-4 sm:p-6 flex items-center justify-between gap-4 sm:flex-col sm:items-start sm:justify-start sm:gap-0 border-[#14b8a6]/12 ${
                    idx > 0 ? "border-t sm:border-t-0" : ""
                  } ${idx >= 2 ? "sm:border-t lg:border-t-0" : ""} ${
                    idx % 2 === 1 ? "sm:border-l" : ""
                  } ${idx > 0 ? "lg:border-l" : ""}`}
                >
                  <div className="sm:order-2 min-w-0">
                    <p className="text-sm font-bold text-[#0b1220] leading-snug">
                      {fact.title}
                    </p>
                    <p className="text-slate-600 text-xs leading-snug mt-0.5">
                      {fact.sub}
                    </p>
                  </div>
                  <p className="sm:order-1 text-xl sm:text-2xl font-bold ev-text-gradient leading-none whitespace-nowrap tabular-nums shrink-0 sm:mb-2">
                    {fact.value}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ── Safety First Card ── */}
        <section
          ref={safetyRef}
          className={`bg-white rounded-2xl border border-[#14b8a6]/15 shadow-sm overflow-hidden transition-all duration-700 ease-out ${
            safetyVis ? "opacity-100 translate-y-0" : "opacity-0 translate-y-8"
          }`}
        >
          <div className="h-[3px] w-full ev-bg-gradient" />

          <div className="p-6 sm:p-8">
            <div className="mb-2">
              <h2 className="text-xl sm:text-2xl font-bold tracking-tight ev-text-gradient inline-block">
                Safety First
              </h2>
              <p className="text-slate-500 text-xs mt-1">
                Protect yourself, your vehicle, and your battery
              </p>
            </div>

            <div className="h-px bg-gradient-to-r from-[#14b8a6]/25 via-[#14b8a6]/10 to-transparent my-6" />

            <ul className="grid sm:grid-cols-2 gap-4">
              {SAFETY_TIPS.map((tip, i) => (
                <li
                  key={tip.text}
                  className="flex items-start gap-3.5 p-4 rounded-xl bg-[#f8fafc] border border-[#14b8a6]/12 transition-all duration-300"
                  style={{
                    transitionDelay: safetyVis ? `${i * 60}ms` : "0ms",
                    opacity: safetyVis ? 1 : 0,
                    transform: safetyVis ? "translateY(0)" : "translateY(12px)",
                  }}
                >
                  <FontAwesomeIcon
                    icon={tip.icon}
                    className="text-lg ev-icon-gradient shrink-0 mt-0.5"
                  />
                  <p className="text-slate-600 text-sm leading-relaxed">
                    {tip.text}
                  </p>
                </li>
              ))}
            </ul>
          </div>
        </section>
      </div>
    </div>
  );
}

export default ChargingTips;
