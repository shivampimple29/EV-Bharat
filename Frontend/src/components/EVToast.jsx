import { useEffect, useState, useCallback, useRef } from "react";
import { createPortal } from "react-dom";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faXmark } from "@fortawesome/free-solid-svg-icons";

const AUTO_DISMISS_MS = 3500;
const EXIT_ANIMATION_MS = 260;

// Lightweight global pub/sub so any component or handler can trigger the
// single unified EV Bharat toaster without duplicating state or markup.
const listeners = new Set();
let nextId = 1;
let lastExplicitCopyAt = 0;

function emit(type, message) {
  const cleanMessage = typeof message === "string" ? message.trim() : String(message || "");
  if (!cleanMessage) return;
  const resolvedType = type === "success" || type === "warning" ? type : "error";
  const event = { id: nextId++, type: resolvedType, message: cleanMessage };
  listeners.forEach((fn) => fn(event));
}

export const evToast = {
  success: (message) => emit("success", message),
  warning: (message) => emit("warning", message),
  error: (message) => emit("error", message),
  copied: (label = "Content") => {
    lastExplicitCopyAt = Date.now();
    emit("success", `${label} copied to clipboard.`);
  },
};

export default function EVToastContainer() {
  const [toasts, setToasts] = useState([]);
  const timersRef = useRef(new Map());

  const removeNow = useCallback((id) => {
    const entry = timersRef.current.get(id);
    if (entry) {
      clearTimeout(entry.auto);
      clearTimeout(entry.exit);
      timersRef.current.delete(id);
    }
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const dismiss = useCallback(
    (id) => {
      const entry = timersRef.current.get(id);
      if (entry) {
        clearTimeout(entry.auto);
        if (entry.exit) return; // already exiting
      }
      setToasts((prev) => prev.map((t) => (t.id === id ? { ...t, exiting: true } : t)));
      const exitTimer = setTimeout(() => removeNow(id), EXIT_ANIMATION_MS);
      timersRef.current.set(id, { ...(entry || {}), auto: null, exit: exitTimer });
    },
    [removeNow]
  );

  useEffect(() => {
    const handleEvent = (event) => {
      setToasts((prev) => {
        // Prevent duplicate simultaneous identical banners
        if (prev.some((t) => !t.exiting && t.type === event.type && t.message === event.message)) {
          return prev;
        }
        return [...prev.slice(-2), { ...event, exiting: false }];
      });

      const autoTimer = setTimeout(() => dismiss(event.id), AUTO_DISMISS_MS);
      timersRef.current.set(event.id, { auto: autoTimer, exit: null });
    };

    listeners.add(handleEvent);

    // Global copy detection — shows green toaster whenever user copies anything across the app
    const onCopy = () => {
      if (Date.now() - lastExplicitCopyAt < 500) return; // button already showed specific toast
      const selected = window.getSelection?.()?.toString().trim();
      if (selected) {
        emit("success", "Copied to clipboard.");
      }
    };

    // Global desktop screenshot shortcut detection (PrintScreen / macOS Cmd+Shift+3/4/5)
    // Wait 2s so the toast never appears inside the captured screenshot, then show in green.
    let lastScreenshotAt = 0;
    const screenshotTimers = new Set();
    const notifyScreenshot = () => {
      if (Date.now() - lastScreenshotAt < 2500) return;
      lastScreenshotAt = Date.now();
      const t = setTimeout(() => {
        screenshotTimers.delete(t);
        emit("success", "Screenshot detected by EV Bharat.");
      }, 2000);
      screenshotTimers.add(t);
    };
    const onKeyUp = (e) => {
      if (e.key === "PrintScreen") notifyScreenshot();
    };
    const onKeyDown = (e) => {
      if (e.metaKey && e.shiftKey && ["3", "4", "5"].includes(e.key)) {
        notifyScreenshot();
      }
    };

    document.addEventListener("copy", onCopy);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("keydown", onKeyDown);

    return () => {
      listeners.delete(handleEvent);
      document.removeEventListener("copy", onCopy);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("keydown", onKeyDown);
      screenshotTimers.forEach((t) => clearTimeout(t));
      screenshotTimers.clear();
      timersRef.current.forEach((entry) => {
        clearTimeout(entry.auto);
        clearTimeout(entry.exit);
      });
      timersRef.current.clear();
    };
  }, [dismiss]);

  if (toasts.length === 0) return null;

  return createPortal(
    <div
      aria-live="polite"
      aria-relevant="additions text"
      className="fixed top-5 inset-x-0 flex flex-col items-center sm:items-end sm:right-6 sm:left-auto px-4 sm:px-0 gap-2.5 z-[10005] pointer-events-none"
    >
      {toasts.map((item) => {
        const isSuccess = item.type === "success";
        const isWarning = item.type === "warning";
        return (
          <div
            key={item.id}
            role={isSuccess ? "status" : "alert"}
            className={`pointer-events-auto flex items-center gap-3 px-4 py-3.5 rounded-xl text-white text-sm font-medium shadow-lg max-w-sm w-full sm:w-auto sm:min-w-[280px]
              ${isSuccess
                ? "ev-bg-gradient shadow-emerald-500/25"
                : isWarning
                  ? "bg-gradient-to-br from-amber-400 to-orange-500 shadow-amber-500/25"
                  : "bg-gradient-to-br from-red-400 to-rose-500 shadow-rose-500/25"
              }
              ${item.exiting ? "ev-toast-exit" : "ev-toast-enter"}`}
          >
            <span className="flex-1 leading-snug">{item.message}</span>
            <button
              type="button"
              onClick={() => dismiss(item.id)}
              aria-label="Dismiss notification"
              className="text-white/80 hover:text-white transition-colors shrink-0 cursor-pointer"
            >
              <FontAwesomeIcon icon={faXmark} className="text-sm" />
            </button>
          </div>
        );
      })}
    </div>,
    document.body
  );
}
