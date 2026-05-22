/** พาเลต HR คงที่ — ไม่ผูกธีมส้ม/ทีลของแพ็กบัญชี */

export const HR_THEME = {
  primary: "#05b187",
  primaryHover: "#048a6d",
  primaryLight: "#e8f8f4",
  gradientEnd: "#04a078",
  tableHeader: "#05b187",
  tableHeaderDark: "#048a6d",
  tableHeaderDarker: "#037a5f",
  tableStripe: "#f4fcfa",
  tableHover: "#e8f8f4",
} as const;

export function applyHrDocumentTheme(mode: "light" | "dark" = "light") {
  const t = HR_THEME;
  const root = document.documentElement;
  root.setAttribute("data-module-theme", "hr");

  if (mode === "dark") {
    root.classList.add("dark");
    root.style.setProperty("--theme-primary", t.primary);
    root.style.setProperty("--theme-primary-hover", t.primaryHover);
    root.style.setProperty("--theme-primary-light", "rgba(5, 177, 135, 0.15)");
    root.style.setProperty("--theme-gradient-end", t.gradientEnd);
    root.style.setProperty("--theme-table-header", t.tableHeader);
    root.style.setProperty("--theme-table-header-dark", t.tableHeaderDark);
    root.style.setProperty("--theme-table-header-darker", t.tableHeaderDarker);
    root.style.setProperty("--theme-table-stripe", "rgba(5, 177, 135, 0.06)");
    root.style.setProperty("--theme-table-hover", "rgba(5, 177, 135, 0.12)");
  } else {
    root.classList.remove("dark");
    root.style.setProperty("--theme-primary", t.primary);
    root.style.setProperty("--theme-primary-hover", t.primaryHover);
    root.style.setProperty("--theme-primary-light", t.primaryLight);
    root.style.setProperty("--theme-gradient-end", t.gradientEnd);
    root.style.setProperty("--theme-table-header", t.tableHeader);
    root.style.setProperty("--theme-table-header-dark", t.tableHeaderDark);
    root.style.setProperty("--theme-table-header-darker", t.tableHeaderDarker);
    root.style.setProperty("--theme-table-stripe", t.tableStripe);
    root.style.setProperty("--theme-table-hover", t.tableHover);
  }
}
