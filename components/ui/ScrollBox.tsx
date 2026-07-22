"use client";

import { useEffect, useRef, useState } from "react";

/**
 * A scroll region with the native scrollbar hidden and floating up/down
 * arrow buttons instead, so long lists (search results, etc.) stay reachable
 * without a visible scrollbar cluttering the card.
 */
export function ScrollBox({ className = "", children }: { className?: string; children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [canUp, setCanUp] = useState(false);
  const [canDown, setCanDown] = useState(false);

  const update = () => {
    const el = ref.current;
    if (!el) return;
    setCanUp(el.scrollTop > 4);
    setCanDown(el.scrollTop + el.clientHeight < el.scrollHeight - 4);
  };

  // Re-check on every render (content like search results changes often) —
  // cheap since it's just a scrollTop/scrollHeight read.
  useEffect(() => { update(); });

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const scrollBy = (dy: number) => ref.current?.scrollBy({ top: dy, behavior: "smooth" });

  return (
    <div className={`bb-scrollbox ${className}`}>
      <div className="bb-scrollbox-inner" ref={ref} onScroll={update}>
        {children}
      </div>
      {canUp && (
        <button type="button" className="bb-scroll-arrow up" onClick={() => scrollBy(-180)} aria-label="Scroll up">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
            <path d="m18 15-6-6-6 6" />
          </svg>
        </button>
      )}
      {canDown && (
        <button type="button" className="bb-scroll-arrow down" onClick={() => scrollBy(180)} aria-label="Scroll down">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
            <path d="m6 9 6 6 6-6" />
          </svg>
        </button>
      )}
    </div>
  );
}
