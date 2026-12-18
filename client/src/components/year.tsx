"use client";

import { useEffect, useState } from "react";

/**
 * Renders the current year only after hydration, so server prerendering
 * never reads the current time.
 */
export function Year() {
  const [year, setYear] = useState<string>("");

  useEffect(() => {
    setYear(String(new Date().getFullYear()));
  }, []);

  return <>{year}</>;
}

/** Returns a value computed from the current time after the first client render. */
export function useToday(): string {
  const [today, setToday] = useState("");
  useEffect(() => {
    const d = new Date();
    const pad = (n: number) => String(n).padStart(2, "0");
    setToday(`${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`);
  }, []);
  return today;
}
