"use client";

/**
 * Time rendering that is safe to prerender.
 *
 * Relative time ("4 minutes ago") and "now" both read the wall clock, so a
 * server prerender and the first client render disagree and React reports a
 * hydration mismatch. Next 16 flags this at build time rather than letting it
 * ship.
 *
 * These components render a stable absolute string on the server and upgrade
 * to the live value after mount. The user still sees a sensible timestamp
 * with JavaScript disabled, which a `useEffect`-only version would not give.
 */

import { useEffect, useState } from "react";
import { format, formatDistanceToNow } from "date-fns";

export function RelativeTime({
  value,
  className,
}: {
  value: string;
  className?: string;
}) {
  const date = new Date(value);
  const [label, setLabel] = useState(() => format(date, "d MMM, h:mm a"));

  useEffect(() => {
    const update = () =>
      setLabel(formatDistanceToNow(date, { addSuffix: true }));
    update();
    // Re-render every half minute so "just now" does not go stale while the
    // owner is watching the dashboard.
    const id = setInterval(update, 30_000);
    return () => clearInterval(id);
    // The ISO string is the identity; `date` is derived from it.
  }, [value]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <time dateTime={value} className={className} suppressHydrationWarning>
      {label}
    </time>
  );
}

/**
 * Today's date. Rendered as "Today" on the server and replaced with the real
 * date once mounted, so the two renders agree.
 */
export function Today({ className }: { className?: string }) {
  const mounted = useMounted();
  return (
    <span className={className} suppressHydrationWarning>
      {mounted ? format(new Date(), "d MMM yyyy") : "Today"}
    </span>
  );
}

/** True once the component has mounted in the browser. */
function useMounted(): boolean {
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    // Not derived state — this is the one thing an effect is for: knowing
    // that we are now on the client.
    const id = requestAnimationFrame(() => setMounted(true));
    return () => cancelAnimationFrame(id);
  }, []);
  return mounted;
}
