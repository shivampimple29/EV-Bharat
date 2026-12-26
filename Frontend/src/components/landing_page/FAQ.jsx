import { useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faSearch,
  faXmark,
  faChevronDown,
  faLocationDot,
  faRoute,
  faPlugCircleBolt,
  faSignal,
  faClock,
  faCreditCard,
  faQrcode,
  faCalendarCheck,
  faIndianRupeeSign,
  faUserPlus,
  faUser,
  faTicket,
  faCirclePlus,
  faBolt,
  faShieldHalved,
  faCircleExclamation,
} from "@fortawesome/free-solid-svg-icons";

const CATEGORIES = [
  "Finding Stations",
  "Booking & Charging",
  "Account",
  "Stations & Owners",
];

const FAQS = [
  // 0: Finding Stations (4)
  {
    cat: 0,
    icon: faLocationDot,
    question: "How do I find EV charging stations near me?",
    answer:
      "Use the search bar on the home page to search by city, area, or station name. On the Stations page, tap 'Near You' with location access enabled to immediately surface the closest hubs.",
  },
  {
    cat: 0,
    icon: faRoute,
    question: "How do I switch map views and get directions?",
    answer:
      "Open any station to launch the full-screen map view. Switching between Streets, Satellite, and Light maps, tapping other pins, and using Directions or Plan Route on the same open map uses just 1 of your 100 monthly map credits. Official map provider stats may take up to 24 hours to reflect.",
  },
  {
    cat: 0,
    icon: faPlugCircleBolt,
    question: "Which connector types are supported?",
    answer:
      "We list all major connector types including CCS2, CHAdeMO, Type 2, Bharat AC, Bharat DC, and GB/T standards — filterable directly from the Stations page.",
  },
  {
    cat: 0,
    icon: faSignal,
    question: "How accurate is the station availability?",
    answer:
      "We update availability data regularly through our network partners and community reports. Real-time data may vary slightly depending on network sync.",
  },

  // 1: Booking & Charging (4)
  {
    cat: 1,
    icon: faClock,
    question: "How far in advance can I book a charging slot?",
    answer:
      "EV Bharat stations operate 24/7 and support slot booking for Today and Tomorrow (up to 1 day in advance). Past hours are automatically hidden based on the live clock.",
  },
  {
    cat: 1,
    icon: faCreditCard,
    question: "What payment methods are supported?",
    answer:
      "You can pay securely inside the checkout modal via UPI (Google Pay, PhonePe, Paytm, BHIM UPI, Amazon Pay), Credit/Debit Cards, RuPay, or Net Banking.",
  },
  {
    cat: 1,
    icon: faQrcode,
    question: "Where do I find my booking pass and Entry QR?",
    answer:
      "After payment, open 'My Tickets' from your profile menu. Every confirmed pass includes a toggle between 'Pass Details' and your scannable 'Entry QR', plus one-tap Ticket ID copy.",
  },
  {
    cat: 1,
    icon: faCalendarCheck,
    question: "Why don't I see past time slots when booking?",
    answer:
      "To prevent booking hours that have already passed, EV Bharat compares every slot against your current local time and only shows upcoming available slots.",
  },

  // 2: Account (4)
  {
    cat: 2,
    icon: faIndianRupeeSign,
    question: "Is the app free to use?",
    answer:
      "Absolutely! EV Bharat is completely free for all users. Charging costs are set by individual station operators.",
  },
  {
    cat: 2,
    icon: faUserPlus,
    question: "How do I create an account?",
    answer:
      "Tap 'Login' in the navigation bar and switch to the Register tab. Enter your name, email, and password, and choose your role — User or Station Owner.",
  },
  {
    cat: 2,
    icon: faUser,
    question: "Where can I check my profile and stats?",
    answer:
      "Open 'Profile' from the top navigation menu to view your account details, total spent, booked hours, stations visited, Monthly Map Credits (100 loads/month across all accounts), and quick access to 'My Tickets'.",
  },
  {
    cat: 2,
    icon: faTicket,
    question: "Can I view confirmed, pending, and cancelled bookings?",
    answer:
      "Yes! Open 'My Tickets' to filter your bookings across All, Confirmed, Pending, and Cancelled, complete pending payments, or open any pass.",
  },

  // 3: Stations & Owners (4)
  {
    cat: 3,
    icon: faCirclePlus,
    question: "Can I add a new charging station?",
    answer:
      'Yes! Sign in as a Station Owner or Admin and click "Add Station" to submit a new location. Our team verifies submissions within 24 hours.',
  },
  {
    cat: 3,
    icon: faBolt,
    question: "What details do I need to submit a station?",
    answer:
      "Provide the station name, exact location, operator details, pricing, and supported connector types so drivers can find and book accurately.",
  },
  {
    cat: 3,
    icon: faShieldHalved,
    question: "How long does station verification take?",
    answer:
      "Our review team checks submitted station details within 24 hours to verify accuracy and prevent duplicates before making the station live on the map.",
  },
  {
    cat: 3,
    icon: faCircleExclamation,
    question: "Why might a station submission be rejected?",
    answer:
      "Submissions may be rejected if the station is a duplicate, the address cannot be verified, or key connector details are missing or inaccurate.",
  },
];

function FAQ() {
  const { hash } = useLocation();
  const [visible, setVisible] = useState(false);
  const [activeTab, setActiveTab] = useState(0);
  const [searchVal, setSearchVal] = useState("");
  const [openKey, setOpenKey] = useState(null);
  const sectionRef = useRef(null);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.12 },
    );
    if (sectionRef.current) observer.observe(sectionRef.current);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (hash === "#faq") {
      setVisible(true);
      const t = setTimeout(() => {
        sectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 100);
      return () => clearTimeout(t);
    }
  }, [hash]);

  const query = searchVal.trim().toLowerCase();
  const isSearching = query.length > 0;

  const filteredFaqs = FAQS.filter((f) => {
    if (isSearching) {
      return (
        f.question.toLowerCase().includes(query) ||
        f.answer.toLowerCase().includes(query) ||
        CATEGORIES[f.cat].toLowerCase().includes(query)
      );
    }
    return f.cat === activeTab;
  });

  return (
    <section
      ref={sectionRef}
      id="faq"
      className="scroll-mt-16 bg-[#f8fafc] py-20 sm:py-24 px-4 sm:px-6 relative overflow-hidden"
    >
      {/* Subtle brand atmosphere */}
      <div className="absolute top-0 right-1/4 w-80 h-80 bg-[#14b8a6]/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-0 left-1/4 w-64 h-64 bg-[#0f2557]/[0.06] rounded-full blur-3xl pointer-events-none" />

      <div className="relative max-w-3xl mx-auto">
        {/* Heading */}
        <h2
          className={`text-3xl md:text-4xl font-bold text-center text-[#0b1220] tracking-tight mb-2.5 transition-all duration-600 ease-out ${
            visible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"
          }`}
        >
          Frequently Asked{" "}
          <span className="ev-text-gradient whitespace-nowrap">Questions</span>
        </h2>

        {/* Subtitle */}
        <p
          className={`text-center text-slate-500 text-sm mb-8 transition-all duration-600 ease-out delay-100 ${
            visible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-3"
          }`}
        >
          Everything you need to know about EV Bharat
        </p>

        {/* Global Search Bar */}
        <div
          className={`mb-5 transition-all duration-600 ease-out delay-150 ${
            visible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-3"
          }`}
        >
          <div className="relative flex items-center gap-3 bg-white border border-[#14b8a6]/20 focus-within:border-[#0f7a8a]/50 focus-within:shadow-[0_0_0_4px_rgba(20,184,166,0.1)] rounded-2xl px-4 py-3 shadow-sm transition-all duration-200">
            <FontAwesomeIcon
              icon={faSearch}
              className="ev-icon-gradient text-sm shrink-0"
            />
            <input
              type="text"
              value={searchVal}
              onChange={(e) => {
                setSearchVal(e.target.value);
                setOpenKey(null);
              }}
              placeholder="Search questions (e.g. QR, slot, CCS2, owner)..."
              className="flex-1 bg-transparent outline-none text-sm text-[#0b1220] placeholder-slate-400"
            />
            {searchVal && (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => {
                  setSearchVal("");
                  setOpenKey(null);
                }}
                className="text-slate-400 hover:text-[#0b1220] p-1 transition-colors cursor-pointer"
              >
                <FontAwesomeIcon icon={faXmark} className="text-sm" />
              </button>
            )}
          </div>
        </div>

        {/* Search result count / Category Tabs */}
        {isSearching ? (
          <div className="flex items-center justify-between gap-2 mb-4 px-1">
            <p className="text-xs text-slate-500">
              Showing {filteredFaqs.length}{" "}
              {filteredFaqs.length === 1 ? "result" : "results"} across all
              topics
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchVal("");
                setOpenKey(null);
              }}
              className="text-xs font-semibold text-[#0f7a8a] hover:underline cursor-pointer"
            >
              Clear search
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 bg-white p-1.5 rounded-2xl border border-[#14b8a6]/15 shadow-sm mb-6">
            {CATEGORIES.map((label, idx) => {
              const active = activeTab === idx;
              return (
                <button
                  key={label}
                  type="button"
                  onClick={() => {
                    setActiveTab(idx);
                    setOpenKey(null);
                  }}
                  className={`px-3 py-2.5 rounded-xl text-xs font-bold transition-all duration-200 cursor-pointer text-center ${
                    active
                      ? "ev-bg-gradient text-white shadow-sm"
                      : "text-[#0f7a8a] hover:bg-[#14b8a6]/10"
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>
        )}

        {/* Accordion */}
        <div className="space-y-3">
          {filteredFaqs.length === 0 ? (
            <div className="text-center py-12 px-6 bg-white rounded-2xl border border-[#14b8a6]/15 shadow-sm">
              <p className="text-sm font-bold text-[#0b1220]">
                No results for &ldquo;{searchVal}&rdquo;
              </p>
              <p className="text-xs text-slate-500 mt-1 mb-4">
                Try a different keyword like QR, slot, CCS2, or station.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearchVal("");
                  setOpenKey(null);
                }}
                className="ev-bg-gradient text-white text-xs font-semibold px-4 py-2 rounded-xl cursor-pointer hover:brightness-110 transition"
              >
                Clear search
              </button>
            </div>
          ) : (
            filteredFaqs.map((faq) => {
              const key = faq.question;
              const isOpen = openKey === key;
              return (
                <div
                  key={key}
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
                    onClick={() => setOpenKey(isOpen ? null : key)}
                    className="w-full flex items-center gap-3.5 px-5 py-4 text-left cursor-pointer"
                  >
                    <FontAwesomeIcon
                      icon={faq.icon}
                      className="ev-icon-gradient text-sm shrink-0"
                    />

                    <div className="flex-1 min-w-0">
                      {isSearching && (
                        <span className="block text-[10px] font-bold uppercase tracking-wider text-[#0f7a8a]/80 mb-0.5">
                          {CATEGORIES[faq.cat]}
                        </span>
                      )}
                      <span className="text-sm font-semibold leading-snug text-[#0b1220]">
                        {faq.question}
                      </span>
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
                        <div className="h-px bg-gradient-to-r from-[#14b8a6]/25 via-[#14b8a6]/10 to-transparent mb-3.5" />
                        <p className="text-slate-600 text-sm leading-relaxed pl-[26px]">
                          {faq.answer}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </section>
  );
}

export default FAQ;
