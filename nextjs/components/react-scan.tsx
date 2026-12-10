"use client";

// react-scan must be imported before react
import { scan } from "react-scan";
import { useEffect } from "react";

export function ReactScan() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "development") return;
    scan({
      enabled: true,
    });
  }, []);

  return null;
}
