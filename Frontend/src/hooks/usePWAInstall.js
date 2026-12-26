import { useEffect, useState, useCallback } from "react";
import { evToast } from "../components/EVToast";

function checkIsStandalone() {
  if (typeof window === "undefined") return false;
  return (
    window.matchMedia?.("(display-mode: standalone)").matches ||
    window.navigator.standalone === true
  );
}

function checkIsIOS() {
  if (typeof navigator === "undefined") return false;
  return /iphone|ipad|ipod/i.test(navigator.userAgent);
}

/**
 * Captures the browser's `beforeinstallprompt` event so we can offer a clean,
 * non-intrusive "Install App" button and automatically hide it once installed.
 */
export function usePWAInstall() {
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [isInstalled, setIsInstalled] = useState(() => checkIsStandalone());

  useEffect(() => {
    const onBeforeInstall = (e) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };
    const onInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
      evToast.success("EV Bharat installed on your home screen!");
    };

    window.addEventListener("beforeinstallprompt", onBeforeInstall);
    window.addEventListener("appinstalled", onInstalled);

    return () => {
      window.removeEventListener("beforeinstallprompt", onBeforeInstall);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  const canShowInstall = !isInstalled && (Boolean(deferredPrompt) || checkIsIOS());

  const promptInstall = useCallback(async () => {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice.catch(() => ({ outcome: "dismissed" }));
      if (outcome === "accepted") {
        setDeferredPrompt(null);
      }
      return;
    }
    if (checkIsIOS()) {
      evToast.success("Tap Share, then 'Add to Home Screen' to install EV Bharat.");
    }
  }, [deferredPrompt]);

  return { canShowInstall, isInstalled, promptInstall };
}
