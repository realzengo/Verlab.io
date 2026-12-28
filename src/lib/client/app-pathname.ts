import { usePathname } from "next/navigation";

/** "/app/scripts" and "/scripts" are the same screen: the clean one. */
export function cleanAppPath(path: string) {
  return path.replace(/^\/app(?=\/|$)/, "") || "/";
}

/**
 * The address the visitor sees. proxy.ts rewrites /scripts to /app/scripts, and
 * plain usePathname() gives the second on the server and the first in the
 * browser, so React threw the server's page away and drew everything again.
 */
export function useAppPathname() {
  return cleanAppPath(usePathname() ?? "/");
}
