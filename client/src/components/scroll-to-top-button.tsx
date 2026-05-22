import { useState, useEffect, useCallback } from "react";
import { ChevronUp } from "lucide-react";
import { cn } from "@/lib/utils";

const SCROLL_THRESHOLD = 400;

export type ScrollToTopButtonProps = {
  /** Custom scroll position check (default: window.scrollY) */
  getScrollTop?: () => number;
  /** Custom scroll action (default: window scroll to top) */
  onScrollToTop?: () => void;
  /** Scroll container to listen on (default: window) */
  scrollElement?: HTMLElement | null;
  className?: string;
  threshold?: number;
};

/**
 * Standard scroll-to-top control (dashboard / ChatWidget prototype).
 */
export function ScrollToTopButton({
  getScrollTop,
  onScrollToTop,
  scrollElement,
  className,
  threshold = SCROLL_THRESHOLD,
}: ScrollToTopButtonProps) {
  const readScrollTop = useCallback(() => {
    if (getScrollTop) return getScrollTop();
    if (scrollElement) return scrollElement.scrollTop;
    return window.scrollY;
  }, [getScrollTop, scrollElement]);

  const [show, setShow] = useState(false);

  useEffect(() => {
    const onScroll = () => setShow(readScrollTop() > threshold);
    onScroll();
    const target: EventTarget = scrollElement ?? window;
    target.addEventListener("scroll", onScroll, { passive: true });
    return () => target.removeEventListener("scroll", onScroll);
  }, [readScrollTop, scrollElement, threshold]);

  if (!show) return null;

  return (
    <button
      type="button"
      onClick={() => {
        if (onScrollToTop) {
          onScrollToTop();
          return;
        }
        if (scrollElement) {
          scrollElement.scrollTo({ top: 0, behavior: "smooth" });
          return;
        }
        window.scrollTo({ top: 0, behavior: "smooth" });
      }}
      className={cn(
        "w-10 h-10 rounded-full text-white shadow-lg hover:shadow-xl hover:scale-110 transition-all flex items-center justify-center opacity-90 hover:opacity-100",
        className,
      )}
      style={{ background: "#fb9678" }}
      data-testid="btn-scroll-to-top"
      title="กลับไปด้านบน"
    >
      <ChevronUp className="w-5 h-5" />
    </button>
  );
}
