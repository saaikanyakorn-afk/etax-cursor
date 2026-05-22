/** Visibility rules for ChatWidget floating column (must stay in sync with product intent). */

export function isChatFloatingColumnVisible(pathname: string, hasUser: boolean, pastHero: boolean): boolean {
  const isLanding = pathname === "/" || pathname === "/landing";
  const isPosTerminal = pathname === "/pos/terminal" || pathname === "/restaurant-pos";
  const isDashboard = pathname === "/dashboard" || pathname.startsWith("/dashboard/");
  if (hasUser) return isDashboard && !isPosTerminal;
  return isLanding ? pastHero : !isPosTerminal;
}

export function isChatWidgetDisabled(pathname: string): boolean {
  return pathname.startsWith("/sys-k7x9");
}
