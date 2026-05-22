import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { useAuth } from "@/lib/auth";
import { isChatFloatingColumnVisible, isChatWidgetDisabled } from "@/lib/floating-action-visibility";
import { ScrollToTopButton } from "@/components/scroll-to-top-button";

/**
 * Scroll-to-top when the ChatWidget column is hidden (ERP work pages).
 * Does not change dashboard / landing visibility rules.
 */
export default function StandaloneScrollToTop() {
  const { user } = useAuth();
  const [location] = useLocation();
  const [pastHero, setPastHero] = useState(false);

  useEffect(() => {
    const onScroll = () => setPastHero(window.scrollY > window.innerHeight * 0.6);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  if (isChatWidgetDisabled(location)) return null;

  const columnVisible = isChatFloatingColumnVisible(location, !!user, pastHero);
  if (columnVisible) return null;

  return (
    <div className="fixed bottom-4 right-4 z-40 print:!hidden">
      <ScrollToTopButton />
    </div>
  );
}
