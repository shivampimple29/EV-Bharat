import { useEffect, useState } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faPaperPlane, faCheck } from "@fortawesome/free-solid-svg-icons";

const CONTACT_INFO = [
  {
    label: "Our Office",
    value: "Mumbai, India",
    sub: "Maharashtra headquarters",
  },
  {
    label: "Phone",
    value: "+91 98765 43210",
    sub: "Mon – Sat, 9 AM – 7 PM IST",
  },
  {
    label: "Email",
    value: "support@evbharat.com",
    sub: "Replies within 24 hours",
    href: "mailto:support@evbharat.com",
  },
  {
    label: "Support Hours",
    value: "24 / 7",
    sub: "Emergency charging support",
  },
];

const INPUT_CLASS =
  "w-full bg-[#f8fafc] border border-[#14b8a6]/20 rounded-xl px-4 py-3 text-sm text-[#0b1220] placeholder-slate-400 outline-none focus:bg-white focus:border-[#0f7a8a]/50 focus:ring-2 focus:ring-[#14b8a6]/15 transition-all duration-200";

function Contact() {
  const [visible, setVisible] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    window.scrollTo(0, 0);
    const t = setTimeout(() => setVisible(true), 80);
    return () => clearTimeout(t);
  }, []);

  const handleSubmit = (e) => {
    e.preventDefault();
    setLoading(true);
    setTimeout(() => {
      setLoading(false);
      setSubmitted(true);
    }, 1200);
  };

  return (
    <div className="min-h-screen bg-[#f8fafc] pt-24 pb-28 md:pb-24 px-4 sm:px-6 relative overflow-hidden">
      {/* Subtle brand atmosphere */}
      <div className="absolute -top-24 left-1/4 w-[28rem] h-[28rem] bg-[#14b8a6]/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-0 right-1/4 w-[22rem] h-[22rem] bg-[#0f2557]/[0.06] rounded-full blur-3xl pointer-events-none" />

      <div className="relative max-w-4xl mx-auto">
        {/* ── Header ── */}
        <header className="text-center max-w-2xl mx-auto mb-12 md:mb-14">
          <h1
            className={`text-4xl sm:text-5xl font-bold text-[#0b1220] tracking-tight leading-tight transition-all duration-600 ease-out delay-75 ${
              visible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"
            }`}
          >
            Contact{" "}
            <span className="ev-text-gradient whitespace-nowrap">Us</span>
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
            Have questions about charging stations or need technical support?
            Our team is{" "}
            <span className="ev-text-gradient font-semibold whitespace-nowrap">
              always plugged in
            </span>
            .
          </p>
        </header>

        {/* ── Unified Contact Info Strip ── */}
        <section
          className={`bg-white rounded-2xl border border-[#14b8a6]/15 shadow-sm overflow-hidden mb-6 transition-all duration-600 ease-out delay-200 ${
            visible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-5"
          }`}
        >
          <div className="flex flex-col sm:grid sm:grid-cols-2 lg:grid-cols-4">
            {CONTACT_INFO.map((item, idx) => (
              <div
                key={item.label}
                className={`px-5 py-4 sm:p-5 flex items-center justify-between gap-4 sm:flex-col sm:items-start sm:justify-start sm:gap-1 border-[#14b8a6]/12 ${
                  idx > 0 ? "border-t sm:border-t-0" : ""
                } ${idx >= 2 ? "sm:border-t lg:border-t-0" : ""} ${
                  idx % 2 === 1 ? "sm:border-l" : ""
                } ${idx > 0 ? "lg:border-l" : ""}`}
              >
                <div className="min-w-0">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-[#0f7a8a]/80">
                    {item.label}
                  </p>
                  <p className="text-xs text-slate-500 mt-0.5 sm:hidden">
                    {item.sub}
                  </p>
                </div>
                <div className="text-right sm:text-left shrink-0 sm:shrink">
                  {item.href ? (
                    <a
                      href={item.href}
                      className="text-sm font-bold text-[#0b1220] hover:text-[#0f7a8a] transition-colors break-all"
                    >
                      {item.value}
                    </a>
                  ) : (
                    <p className="text-sm font-bold text-[#0b1220] whitespace-nowrap">
                      {item.value}
                    </p>
                  )}
                  <p className="hidden sm:block text-xs text-slate-500 mt-0.5">
                    {item.sub}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* ── Send a Message Form ── */}
        <section
          className={`bg-white rounded-2xl border border-[#14b8a6]/15 shadow-sm overflow-hidden transition-all duration-700 ease-out delay-300 ${
            visible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-6"
          }`}
        >
          <div className="h-[3px] w-full ev-bg-gradient" />

          <div className="p-6 sm:p-8">
            <div className="mb-6">
              <h2 className="text-xl sm:text-2xl font-bold tracking-tight ev-text-gradient inline-block">
                Send a Message
              </h2>
              <p className="text-xs text-slate-500 mt-1">
                We&apos;ll get back to you within 24 hours
              </p>
            </div>

            {submitted ? (
              <div className="py-10 text-center">
                <div className="w-12 h-12 rounded-full ev-bg-gradient flex items-center justify-center mx-auto mb-4">
                  <FontAwesomeIcon icon={faCheck} className="text-white text-base" />
                </div>
                <h3 className="text-base font-bold text-[#0b1220] mb-1.5">
                  Message Sent!
                </h3>
                <p className="text-xs text-slate-600 leading-relaxed max-w-xs mx-auto">
                  Thanks for reaching out. Our team will get back to you within
                  24 hours.
                </p>
                <button
                  type="button"
                  onClick={() => setSubmitted(false)}
                  className="mt-5 px-5 py-2.5 rounded-xl text-xs font-semibold bg-white border border-[#14b8a6]/25 text-[#0f7a8a] hover:border-[#0f7a8a]/45 transition-colors cursor-pointer"
                >
                  Send Another
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-[#0b1220] mb-1.5">
                      Your Name
                    </label>
                    <input
                      type="text"
                      placeholder="Enter your name"
                      className={INPUT_CLASS}
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#0b1220] mb-1.5">
                      Phone{" "}
                      <span className="text-slate-400 font-normal">(optional)</span>
                    </label>
                    <input
                      type="tel"
                      placeholder="+91 98765 43210"
                      className={INPUT_CLASS}
                    />
                  </div>
                </div>

                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-[#0b1220] mb-1.5">
                      Email
                    </label>
                    <input
                      type="email"
                      placeholder="you@example.com"
                      className={INPUT_CLASS}
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#0b1220] mb-1.5">
                      Topic
                    </label>
                    <select
                      className={`${INPUT_CLASS} cursor-pointer`}
                      defaultValue=""
                    >
                      <option value="" disabled>
                        Select a topic
                      </option>
                      <option>Station not working</option>
                      <option>Add a new station</option>
                      <option>Technical support</option>
                      <option>Other</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#0b1220] mb-1.5">
                    Message
                  </label>
                  <textarea
                    placeholder="Tell us how we can help..."
                    rows={4}
                    className={`${INPUT_CLASS} resize-none`}
                    required
                  />
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 ev-bg-gradient text-white px-7 py-3 rounded-xl text-sm font-semibold shadow-sm hover:brightness-110 disabled:opacity-60 disabled:cursor-not-allowed transition-all duration-200 cursor-pointer"
                >
                  {loading ? (
                    <>
                      <span className="w-4 h-4 rounded-full border-2 border-white/30 border-t-white animate-spin" />
                      Sending...
                    </>
                  ) : (
                    <>
                      <FontAwesomeIcon icon={faPaperPlane} className="text-xs" />
                      Send Message
                    </>
                  )}
                </button>
              </form>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}

export default Contact;
