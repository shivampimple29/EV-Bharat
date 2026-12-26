import { useEffect, useState } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faScroll,
  faShieldHalved,
  faBolt,
  faUserShield,
  faTriangleExclamation,
  faCircleCheck,
  faGavel,
  faEnvelope,
  faChevronDown,
} from "@fortawesome/free-solid-svg-icons";

const SECTIONS = [
  {
    icon: faCircleCheck,
    title: "Acceptance of Terms",
    short: "By using EV Bharat, you agree to these terms.",
    content: [
      "By accessing or using EV Bharat's platform or any associated services, you agree to be bound by these Terms of Service.",
      "If you do not agree, please discontinue use of the platform immediately.",
      "We reserve the right to update these terms at any time. Continued use after changes constitutes acceptance.",
      "Users must be at least 18 years of age or have parental/guardian consent.",
    ],
  },
  {
    icon: faBolt,
    title: "Use of the Platform",
    short: "Personal, non-commercial use only.",
    content: [
      "EV Bharat grants you a limited, non-exclusive, non-transferable license for personal, non-commercial use.",
      "You may not scrape data, upload malicious content, or attempt unauthorized access.",
      "Station data submitted must be accurate. Knowingly submitting false information is a violation.",
      "Map access is capped at 100 map loads per calendar month (UTC) for every account, regardless of role, to keep the platform sustainable; resets automatically on the 1st of each month (provider statistics may take up to 24 hours to reflect).",
      "Station listings may not be used for commercial resale without explicit written permission.",
    ],
  },
  {
    icon: faUserShield,
    title: "Account Responsibilities",
    short: "You are responsible for your account activity.",
    content: [
      "You are responsible for maintaining the confidentiality of your credentials and all account activity.",
      "Notify us at support@evbharat.com immediately if you suspect unauthorized account access.",
      "EV Bharat may suspend accounts that violate these terms or engage in fraudulent activity.",
      "One person may not maintain multiple accounts. Duplicates are subject to removal.",
    ],
  },
  {
    icon: faShieldHalved,
    title: "User-Generated Content",
    short: "You own your content; we can display it.",
    content: [
      "By submitting station listings, reviews, or photos, you grant EV Bharat a royalty-free license to display that content.",
      "You retain ownership but are responsible for ensuring it doesn't infringe third-party rights.",
      "We reserve the right to remove misleading or offensive content without prior notice.",
      "Reviews must reflect genuine first-hand experiences. Fake reviews are strictly prohibited.",
    ],
  },
  {
    icon: faTriangleExclamation,
    title: "Limitation of Liability",
    short: "Station data is provided as-is.",
    content: [
      "EV Bharat provides station data on an 'as-is' basis with no guarantee of accuracy or availability.",
      "We are not liable for any damage to your vehicle or property arising from use of a listed station.",
      "Charging costs displayed are indicative — actual costs are set by individual operators.",
      "Our total liability shall not exceed the amount paid by you in the 12 months preceding any claim.",
    ],
  },
  {
    icon: faScroll,
    title: "Privacy & Data",
    short: "We don't sell your data.",
    content: [
      "Your use of EV Bharat is governed by our Privacy Policy, incorporated here by reference.",
      "We collect usage data, location data (when permitted), and account information to improve the platform.",
      "We do not sell your personal data to third parties.",
      "You may request deletion of your account and data by contacting support@evbharat.com.",
    ],
  },
  {
    icon: faGavel,
    title: "Governing Law",
    short: "Indian law applies, courts in Mumbai.",
    content: [
      "These Terms are governed by the laws of India.",
      "Disputes shall be subject to the exclusive jurisdiction of courts in Mumbai, Maharashtra.",
      "If any provision is found unenforceable, remaining provisions continue in full effect.",
      "These Terms constitute the entire agreement between you and EV Bharat.",
    ],
  },
];

function TermsOfService() {
  const [visible, setVisible] = useState(false);
  const [openIdx, setOpenIdx] = useState(0);

  useEffect(() => {
    window.scrollTo(0, 0);
    const t = setTimeout(() => setVisible(true), 80);
    return () => clearTimeout(t);
  }, []);

  return (
    <div className="min-h-screen bg-[#f8fafc] pt-24 pb-28 md:pb-24 px-4 sm:px-6 relative overflow-hidden">
      {/* Subtle brand atmosphere */}
      <div className="absolute -top-24 left-1/4 w-[28rem] h-[28rem] bg-[#14b8a6]/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-0 right-1/4 w-[22rem] h-[22rem] bg-[#0f2557]/[0.06] rounded-full blur-3xl pointer-events-none" />

      <div className="relative max-w-3xl mx-auto">
        {/* ── Header ── */}
        <header className="text-center mb-10 md:mb-12">
          <h1
            className={`text-4xl sm:text-5xl font-bold text-[#0b1220] tracking-tight leading-tight transition-all duration-600 ease-out delay-75 ${
              visible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"
            }`}
          >
            Terms of{" "}
            <span className="ev-text-gradient whitespace-nowrap">Service</span>
          </h1>

          <div
            className={`h-[2px] w-20 mx-auto mt-3.5 mb-4 rounded-full ev-bg-gradient transition-all duration-700 ease-out delay-200 ${
              visible ? "opacity-100 scale-x-100" : "opacity-0 scale-x-0"
            }`}
          />

          <p
            className={`text-xs text-slate-500 transition-all duration-600 ease-out delay-150 ${
              visible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-3"
            }`}
          >
            Effective March 15, 2026 · {SECTIONS.length} Sections · Indian Law
          </p>
        </header>

        {/* ── 7-Section Accordion ── */}
        <section className="space-y-3 mb-8">
          {SECTIONS.map((section, i) => {
            const isOpen = openIdx === i;
            return (
              <div
                key={section.title}
                className={`bg-white rounded-2xl border overflow-hidden shadow-sm transition-colors duration-200 ${
                  isOpen
                    ? "border-[#14b8a6]/35"
                    : "border-[#14b8a6]/15 hover:border-[#14b8a6]/30"
                }`}
              >
                <div
                  className={`h-[2px] w-full ev-bg-gradient transition-opacity duration-200 ${
                    isOpen ? "opacity-100" : "opacity-0"
                  }`}
                />

                <button
                  type="button"
                  onClick={() => setOpenIdx(isOpen ? null : i)}
                  className="w-full flex items-center gap-3.5 px-5 py-4 text-left cursor-pointer"
                >
                  <FontAwesomeIcon
                    icon={section.icon}
                    className="ev-icon-gradient text-sm shrink-0"
                  />

                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-bold text-[#0b1220] leading-snug">
                      {section.title}
                    </p>
                    {!isOpen && (
                      <p className="text-xs text-slate-500 mt-0.5 truncate">
                        {section.short}
                      </p>
                    )}
                  </div>

                  <FontAwesomeIcon
                    icon={faChevronDown}
                    className={`ev-icon-gradient text-xs shrink-0 transition-transform duration-300 ${
                      isOpen ? "rotate-180" : ""
                    }`}
                  />
                </button>

                <div
                  className={`grid transition-all duration-300 ease-in-out ${
                    isOpen
                      ? "grid-rows-[1fr] opacity-100"
                      : "grid-rows-[0fr] opacity-0"
                  }`}
                >
                  <div className="overflow-hidden">
                    <div className="px-5 pb-5">
                      <div className="h-px bg-gradient-to-r from-[#14b8a6]/25 via-[#14b8a6]/10 to-transparent mb-4" />
                      <ul className="space-y-2.5 pl-[26px]">
                        {section.content.map((point) => (
                          <li key={point} className="flex items-start gap-2.5">
                            <span className="w-1.5 h-1.5 rounded-full bg-[#14b8a6] shrink-0 mt-2" />
                            <p className="text-slate-600 text-sm leading-relaxed">
                              {point}
                            </p>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </section>

        {/* ── Legal Contact Card ── */}
        <section className="bg-white rounded-2xl border border-[#14b8a6]/15 shadow-sm overflow-hidden">
          <div className="h-[3px] w-full ev-bg-gradient" />
          <div className="p-6 sm:p-8 text-center">
            <h2 className="text-lg sm:text-xl font-bold text-[#0b1220] mb-2">
              Questions about these terms?
            </h2>
            <p className="text-slate-600 text-sm mb-6 max-w-md mx-auto leading-relaxed">
              Our legal team will respond within 2 business days. We&apos;re
              here to help you understand your rights.
            </p>
            <a
              href="mailto:legal@evbharat.com"
              className="inline-flex items-center gap-2 ev-bg-gradient text-white px-6 py-3 rounded-xl text-sm font-semibold shadow-sm hover:brightness-110 transition-all duration-200"
            >
              <FontAwesomeIcon icon={faEnvelope} className="text-xs" />
              legal@evbharat.com
            </a>
          </div>
        </section>
      </div>
    </div>
  );
}

export default TermsOfService;
