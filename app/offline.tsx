"use client";
import { useEffect } from "react";

export function OfflineSupport() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    let cancelled = false;
    void navigator.serviceWorker.register("/sw.js", { updateViaCache: "none" }).then(async registration => {
      await registration.update();
      await navigator.serviceWorker.ready;
      if (cancelled) return;
      const urls = performance.getEntriesByType("resource").map(entry => entry.name);
      (registration.active ?? registration.waiting)?.postMessage({type:"WARM_CACHE", urls});
    }).catch(() => { /* Local persistence still works without offline launch. */ });
    return () => { cancelled = true; };
  }, []);
  return null;
}
