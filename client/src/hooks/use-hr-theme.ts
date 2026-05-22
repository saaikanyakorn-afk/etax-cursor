import { useEffect } from "react";
import { applyHrDocumentTheme } from "@/lib/hr-theme";

function getStoredMode(): "light" | "dark" {
  try {
    const stored = localStorage.getItem("etax-theme-mode");
    if (stored === "light" || stored === "dark") return stored;
  } catch {}
  return "light";
}

function restoreAccountingTheme() {
  try {
    const theme = localStorage.getItem("etax-theme-color");
    const mode = getStoredMode();
    const isOrange = theme !== "aqua";
    const t = isOrange
      ? {
          primary: "#fb9678",
          primaryHover: "#e8876a",
          primaryLight: mode === "dark" ? "rgba(251, 150, 120, 0.15)" : "#fff3ef",
          gradientEnd: "#e8856a",
          tableHeader: "#fb9678",
          tableHeaderDark: "#e8876a",
          tableHeaderDarker: "#d4785c",
          tableStripe: mode === "dark" ? "rgba(251, 150, 120, 0.06)" : "#fff8f5",
          tableHover: mode === "dark" ? "rgba(251, 150, 120, 0.12)" : "#fff3ef",
        }
      : {
          primary: "#03c9d7",
          primaryHover: "#02a8b3",
          primaryLight: mode === "dark" ? "rgba(3, 201, 215, 0.15)" : "#e5f9fa",
          gradientEnd: "#02a8b3",
          tableHeader: "#03c9d7",
          tableHeaderDark: "#02b0bc",
          tableHeaderDarker: "#0299a3",
          tableStripe: mode === "dark" ? "rgba(3, 201, 215, 0.06)" : "#f0fbfc",
          tableHover: mode === "dark" ? "rgba(3, 201, 215, 0.12)" : "#e5f9fa",
        };
    const root = document.documentElement;
    root.removeAttribute("data-module-theme");
    root.setAttribute("data-theme", isOrange ? "orange" : "aqua");
    if (mode === "dark") root.classList.add("dark");
    else root.classList.remove("dark");
    root.style.setProperty("--theme-primary", t.primary);
    root.style.setProperty("--theme-primary-hover", t.primaryHover);
    root.style.setProperty("--theme-primary-light", t.primaryLight);
    root.style.setProperty("--theme-gradient-end", t.gradientEnd);
    root.style.setProperty("--theme-table-header", t.tableHeader);
    root.style.setProperty("--theme-table-header-dark", t.tableHeaderDark);
    root.style.setProperty("--theme-table-header-darker", t.tableHeaderDarker);
    root.style.setProperty("--theme-table-stripe", t.tableStripe);
    root.style.setProperty("--theme-table-hover", t.tableHover);
  } catch {
    document.documentElement.removeAttribute("data-module-theme");
  }
}

/** ล็อก CSS variables เป็นพาเลต HR ตลอดที่อยู่ใน HRLayout */
export function useHrTheme() {
  useEffect(() => {
    applyHrDocumentTheme(getStoredMode());
    return () => restoreAccountingTheme();
  }, []);
}
