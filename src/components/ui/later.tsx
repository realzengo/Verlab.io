"use client";

import { useEffect, useState, type ComponentType } from "react";

/** A popup whose code comes after the page, not with it: fetched in a quiet
 * moment, or at once when it is opened. From then on it stays, so it can close
 * with its own animation. */
export function later<P extends { isOpen: boolean }>(load: () => Promise<ComponentType<P>>) {
  let ready: Promise<ComponentType<P>> | null = null;
  const get = () =>
    (ready ??= load().catch((error) => {
      ready = null; // The next press tries again.
      throw error;
    }));

  return function Later(props: P) {
    const [Popup, setPopup] = useState<ComponentType<P> | null>(null);
    const { isOpen } = props;

    useEffect(() => {
      const fetchQuietly = () => void get().catch(() => {});
      if (!window.requestIdleCallback) {
        const timer = setTimeout(fetchQuietly, 4000);
        return () => clearTimeout(timer);
      }
      const idle = window.requestIdleCallback(fetchQuietly, { timeout: 8000 });
      return () => window.cancelIdleCallback(idle);
    }, []);

    useEffect(() => {
      if (!isOpen || Popup) return;
      let gone = false;
      get().then(
        (found) => !gone && setPopup(() => found),
        () => {}
      );
      return () => {
        gone = true;
      };
    }, [isOpen, Popup]);

    return Popup ? <Popup {...props} /> : null;
  };
}
