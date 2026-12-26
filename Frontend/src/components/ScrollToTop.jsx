import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faArrowUp } from "@fortawesome/free-solid-svg-icons";

function ScrollToTop() {
  const [showTop, setShowTop] = useState(false);
  const [hideOverFooterMobile, setHideOverFooterMobile] = useState(false);
  const { pathname } = useLocation();
  const isStationList = pathname === "/stations";

  useEffect(() => {
    let rafId = null;

    const evaluate = () => {
      rafId = null;
      setShowTop(window.scrollY > 400);

      // On mobile screens (< 768px), hide scroll-to-top once it collides with the footer
      const isMobile = window.innerWidth < 768;
      if (!isMobile) {
        setHideOverFooterMobile(false);
        return;
      }
      const footer = document.querySelector("footer");
      if (!footer) {
        setHideOverFooterMobile(false);
        return;
      }
      const bottomOffset = window.innerWidth <= 420 ? 16 : 24;
      const buttonBottomEdge = window.innerHeight - bottomOffset;
      setHideOverFooterMobile(footer.getBoundingClientRect().top < buttonBottomEdge);
    };

    const scheduleEvaluate = () => {
      if (rafId === null) {
        rafId = requestAnimationFrame(evaluate);
      }
    };

    evaluate();
    window.addEventListener("scroll", scheduleEvaluate, { passive: true });
    window.addEventListener("resize", scheduleEvaluate);
    const mo = new MutationObserver(scheduleEvaluate);
    mo.observe(document.body, { childList: true, subtree: true });

    return () => {
      window.removeEventListener("scroll", scheduleEvaluate);
      window.removeEventListener("resize", scheduleEvaluate);
      mo.disconnect();
      if (rafId !== null) cancelAnimationFrame(rafId);
    };
  }, [pathname]);

  const isVisible = showTop && !hideOverFooterMobile;

  return (
    <button
      onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
      aria-label="Scroll to top"
      className={`ev-scroll-top fixed bottom-4 left-4 min-[421px]:bottom-6 min-[421px]:left-6 z-50
                  w-11 h-11 rounded-full
                  ev-bg-gradient
                  text-white shadow-[0_4px_20px_rgba(0,184,148,0.45)]
                  hover:shadow-[0_6px_28px_rgba(0,184,148,0.55)]
                  ${isStationList ? "flex" : "hidden md:flex"}
                  items-center justify-center
                  hover:scale-[1.08] active:scale-[0.96]
                  transition-[transform,box-shadow] duration-[250ms] ease-[cubic-bezier(.34,1.56,.64,1)]
                  ${isVisible
                    ? "opacity-100 translate-y-0"
                    : "opacity-0 translate-y-4 pointer-events-none"
                  }`}
    >
      <FontAwesomeIcon icon={faArrowUp} className="text-xs" />
    </button>
  );
}

export default ScrollToTop;
