"use client";

import { useEffect } from "react";
import { watchPower } from "@/lib/client/power";

/** Turns the page light when the device cannot keep up (lib/client/power). */
export function PowerWatch() {
  useEffect(() => watchPower(), []);
  return null;
}
