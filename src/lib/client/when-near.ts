/** Runs `start` the first time `el` is about to be seen, and what it returned
 * when the returned function is called. For scenes too heavy to set up before
 * anybody looks at them. */
export function whenNear(el: Element, start: () => void | (() => void), margin = "500px") {
  let stop: void | (() => void);
  const observer = new IntersectionObserver(
    (entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      observer.disconnect();
      stop = start();
    },
    { rootMargin: margin }
  );
  observer.observe(el);
  return () => {
    observer.disconnect();
    stop?.();
  };
}
