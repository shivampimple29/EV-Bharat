import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faArrowUp } from "@fortawesome/free-solid-svg-icons";

function ScrollToTop() {
  const [showTop, setShowTop] = useState(false);
  const { pathname } = useLocation();
  const isStationList = pathname === "/stations";

  useEffect(() => {
    const onScroll = () => setShowTop(window.scrollY > 400);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [pathname]);

  return (
    <button
      onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
      aria-label="Scroll to top"
      className={`fixed bottom-8 left-8 z-50
                  w-11 h-11 rounded-full
                  bg-gradient-to-br from-teal-500 to-emerald-400
                  text-white
                  ${isStationList ? "flex" : "hidden md:flex"}
                  items-center justify-center
                  hover:scale-110 active:scale-95
                  transition-all duration-300
                  ${showTop
                    ? "opacity-100 translate-y-0"
                    : "opacity-0 translate-y-4 pointer-events-none"
                  }`}
    >
      <FontAwesomeIcon icon={faArrowUp} className="text-xs" />
    </button>
  );
}

export default ScrollToTop;
