import { useEffect, useState } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faBolt,
  faChevronDown,
  faUserShield,
  faEye,
  faLock,
  faShareNodes,
  faCookieBite,
  faChild,
  faEnvelope,
  faGavel,
} from "@fortawesome/free-solid-svg-icons";

const SECTIONS = [
  {
    icon: faEye,
    title: "Information We Collect",
    short: "What data EV Bharat collects from you.",
    content: [
      "Account information: name, email address, phone number, and role (user, station owner, or admin) provided during registration.",
      "Location data: GPS coordinates or city-level location when you search for nearby charging stations — only when you grant permission.",
      "Usage data: pages visited, search queries, station views, and interaction patterns to improve platform performance.",
      "User-submitted content: station listings, reviews, photos, and ratings you voluntarily contribute to the platform.",
      "Device information: browser type, operating system, IP address, and device identifiers for security and analytics purposes.",
    ],
  },
  {
    icon: faBolt,
    title: "How We Use Your Data",
    short: "Why we collect and how we process it.",
    content: [
      "To provide and improve the EV Bharat platform — including station search, map display, and availability updates.",
      "To personalise your experience by remembering preferences, recently viewed stations, and frequently visited areas.",
      "To send service-related communications such as booking confirmations, station updates, and security alerts.",
      "To analyse usage trends and fix bugs — helping us build a faster, more reliable platform for all EV drivers.",
      "To verify station submissions from community contributors before they go live on the platform.",
    ],
  },
  {
    icon: faShareNodes,
    title: "Data Sharing",
    short: "We don't sell your data — ever.",
    content: [
      "We do not sell, rent, or trade your personal data to any third party for marketing or commercial purposes.",
      "We may share data with trusted service providers (e.g., cloud hosting, analytics) who process it solely on our behalf under strict confidentiality agreements.",
      "Station operators may see aggregated, anonymised usage statistics for their listed stations — never individual user data.",
      "We may disclose data if required by Indian law, court order, or to protect the safety and rights of our users.",
      "In the event of a merger or acquisition, user data may be transferred — you will be notified in advance.",
    ],
  },
  {
    icon: faLock,
    title: "Data Security",
    short: "How we protect your information.",
    content: [
      "All data is transmitted over HTTPS with TLS encryption. Passwords are hashed using industry-standard algorithms.",
      "We conduct periodic security audits and vulnerability assessments of our infrastructure.",
      "Access to personal data is restricted to authorised personnel only, on a need-to-know basis.",
      "While we implement strong safeguards, no system is 100% secure. We encourage using strong, unique passwords.",
      "In the event of a data breach, we will notify affected users within 72 hours as required under applicable law.",
    ],
  },
  {
    icon: faCookieBite,
    title: "Cookies & Tracking",
    short: "How we use cookies on EV Bharat.",
    content: [
      "We use essential cookies to keep you logged in and maintain session state across pages.",
      "Analytics cookies (e.g., via Google Analytics) help us understand how users interact with EV Bharat — this data is aggregated.",
      "Preference cookies remember your search filters, map zoom level, and language settings.",
      "You can disable non-essential cookies via your browser settings. Essential cookies cannot be turned off without affecting functionality.",
      "We do not use third-party advertising cookies or tracking pixels of any kind.",
    ],
  },
  {
    icon: faUserShield,
    title: "Your Rights",
    short: "Control over your personal data.",
    content: [
      "Right to access: you can request a copy of all personal data we hold about you at any time.",
      "Right to correction: you can update your account information directly from your profile settings.",
      "Right to deletion: you can request full deletion of your account and associated data by emailing privacy@evbharat.com.",
      "Right to portability: we can provide your data in a machine-readable format (JSON or CSV) upon request.",
      "Right to object: you can opt out of analytics tracking and non-essential communications at any time.",
    ],
  },
  {
    icon: faChild,
    title: "Children's Privacy",
    short: "EV Bharat is not for users under 13.",
    content: [
      "EV Bharat is not directed at children under the age of 13. We do not knowingly collect data from minors.",
      "If we discover that a child under 13 has provided personal data, we will delete it immediately.",
      "Users between 13 and 18 must have parental or guardian consent before using the platform.",
      "Parents or guardians who believe their child's data has been collected should contact us at privacy@evbharat.com.",
    ],
  },
  {
    icon: faGavel,
    title: "Policy Updates & Law",
    short: "Governed by Indian law, Mumbai courts.",
    content: [
      "This Privacy Policy is governed by the Information Technology Act, 2000 and the Digital Personal Data Protection Act, 2023 of India.",
      "We may update this policy periodically. The 'Last Updated' date at the top reflects the most recent revision.",
      "Significant changes will be communicated via email or an in-app notification before taking effect.",
      "Disputes arising from this policy shall be subject to the exclusive jurisdiction of courts in Mumbai, Maharashtra.",
    ],
  },
];

function PrivacyPolicy() {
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
            Privacy{" "}
            <span className="ev-text-gradient whitespace-nowrap">Policy</span>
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
            Effective March 15, 2026 · {SECTIONS.length} Sections · DPDP Act
            2023
          </p>
        </header>

        {/* ── Intro Summary Card ── */}
        <section
          className={`bg-white rounded-2xl border border-[#14b8a6]/15 shadow-sm overflow-hidden mb-6 transition-all duration-600 ease-out delay-200 ${
            visible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"
          }`}
        >
          <div className="h-[3px] w-full ev-bg-gradient" />
          <div className="p-6">
            <h2 className="font-bold text-[#0b1220] text-base mb-1.5">
              Your privacy matters to us
            </h2>
            <p className="text-slate-600 text-sm leading-relaxed">
              EV Bharat is committed to protecting your personal data. This
              policy explains what we collect, why we collect it, and how you
              can control it — in plain language, no legalese. We comply with
              India&apos;s{" "}
              <span className="text-[#0b1220] font-semibold">
                Digital Personal Data Protection Act, 2023
              </span>
              .
            </p>
          </div>
        </section>

        {/* ── 8-Section Accordion ── */}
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

        {/* ── Privacy Contact Card ── */}
        <section className="bg-white rounded-2xl border border-[#14b8a6]/15 shadow-sm overflow-hidden">
          <div className="h-[3px] w-full ev-bg-gradient" />
          <div className="p-6 sm:p-8 text-center">
            <h2 className="text-lg sm:text-xl font-bold text-[#0b1220] mb-2">
              Privacy questions or data requests?
            </h2>
            <p className="text-slate-600 text-sm mb-6 max-w-md mx-auto leading-relaxed">
              Contact our Data Protection Officer. We respond to all privacy
              requests within{" "}
              <span className="ev-text-gradient font-semibold whitespace-nowrap">
                30 days
              </span>{" "}
              as required under DPDP Act 2023.
            </p>
            <a
              href="mailto:privacy@evbharat.com"
              className="inline-flex items-center gap-2 ev-bg-gradient text-white px-6 py-3 rounded-xl text-sm font-semibold shadow-sm hover:brightness-110 transition-all duration-200"
            >
              <FontAwesomeIcon icon={faEnvelope} className="text-xs" />
              privacy@evbharat.com
            </a>
          </div>
        </section>
      </div>
    </div>
  );
}

export default PrivacyPolicy;
