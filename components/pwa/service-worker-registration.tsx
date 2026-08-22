"use client";

import { useEffect } from "react";

export function ServiceWorkerRegistration() {
  useEffect(() => {
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {
        // Instalable igual sin service worker en navegadores que no lo exigen.
      });
    }
  }, []);

  return null;
}
