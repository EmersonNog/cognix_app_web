"use client";

import { useEffect, useRef, useState } from "react";
import { faqIndexFromSearch } from "@/src/modules/support/model/support-faq";

/** One FAQ open at a time; `?faq=<key>` opens that one and scrolls to it, like the app's `initialFaqKey`. */
export function useSupportFaq() {
  const [initialIndex] = useState(() => faqIndexFromSearch(window.location.search));
  const [expandedIndex, setExpandedIndex] = useState<number | null>(initialIndex);
  const initialCardRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const card = initialCardRef.current;
    if (!card) return;
    // App: Scrollable.ensureVisible(alignment: 0.30).
    const top = card.getBoundingClientRect().top + window.scrollY - window.innerHeight * 0.3;
    window.scrollTo({ top: Math.max(0, top), behavior: "smooth" });
  }, []);

  function toggle(index: number) {
    setExpandedIndex((current) => (current === index ? null : index));
  }

  return { expandedIndex, toggle, initialIndex, initialCardRef };
}
