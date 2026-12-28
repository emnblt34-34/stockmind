"use client";

import { type ReactNode, useEffect, useRef } from "react";

/**
 * Filter and page links lead here by hash. Next.js scrolls to the hash but
 * leaves the focus on a control that is gone, so a changed list takes it.
 */
export function ListHeading({
  id,
  list,
  children,
}: {
  id: string;
  /** Identifies the filters and the page; a new value moves the focus. */
  list: string;
  children: ReactNode;
}) {
  const heading = useRef<HTMLHeadingElement>(null);
  const shown = useRef(list);
  useEffect(() => {
    if (shown.current === list) return;
    shown.current = list;
    heading.current?.focus({ preventScroll: true });
  }, [list]);
  return (
    <h2 id={id} ref={heading} tabIndex={-1} className="list-heading">
      {children}
    </h2>
  );
}
