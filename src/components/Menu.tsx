"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { useDrawer } from "@/lib/motion";
import { APP_NAME } from "@/lib/brand";
import { isUnder, NAV_LINKS, SIDEBAR_LINKS } from "@/lib/nav";

const DRAWER_ID = "menu-drawer";
const MenuContext = createContext<{ open: boolean; show: () => void }>({ open: false, show: () => {} });

/** The menu button of the screen being shown. Earlier screens stay mounted but hidden (cacheComponents). */
const visibleMenuButton = () =>
  [...document.querySelectorAll<HTMLElement>("[data-menu-button]")].find((b) => b.offsetParent !== null);

/**
 * Holds the drawer, once for the whole app, outside the page column: the column is transformed while a screen slides in,
 * which would drag a fixed drawer along. The page is inert while the drawer is open, and usable the moment it starts to close.
 */
export function MenuProvider({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const panel = useRef<HTMLDivElement>(null);
  const backdrop = useRef<HTMLDivElement>(null);
  const wasOpen = useRef(false);
  const leftByMenu = useRef(false);
  const show = useCallback(() => setOpen(true), []);
  const close = () => setOpen(false);
  useDrawer(panel, backdrop, open);

  // Runs after the page stops being inert, so the button can take focus again.
  useEffect(() => {
    if (open) panel.current?.querySelector<HTMLElement>("button")?.focus({ preventScroll: true });
    else if (wasOpen.current) visibleMenuButton()?.focus({ preventScroll: true });
    wasOpen.current = open;
  }, [open]);

  // A drawer link replaced the screen, and the focused button with it: move to the new screen's button.
  useEffect(() => {
    if (leftByMenu.current) visibleMenuButton()?.focus({ preventScroll: true });
    leftByMenu.current = false;
  }, [pathname]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        setOpen(false);
      } else if (e.key === "Tab") {
        // Moved by hand, not only wrapped at the ends: Safari's Tab skips links by default.
        const stops = [...panel.current!.querySelectorAll<HTMLElement>("a, button")];
        const at = stops.indexOf(document.activeElement as HTMLElement);
        const next = e.shiftKey ? (at <= 0 ? stops.length - 1 : at - 1) : (at + 1) % stops.length;
        e.preventDefault();
        stops[next].focus();
      }
    };
    const onBack = () => setOpen(false);
    document.addEventListener("keydown", onKey);
    window.addEventListener("popstate", onBack);
    return () => {
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("popstate", onBack);
    };
  }, [open]);

  return (
    <MenuContext value={{ open, show }}>
      <div className="flex flex-1 flex-col lg:flex-row" inert={open} data-menu-open={open || undefined}>
        <Sidebar pathname={pathname} />
        <div className="flex min-w-0 flex-1 flex-col">{children}</div>
      </div>
      <div ref={backdrop} data-open={open || undefined} onClick={close} aria-hidden className="drawer-backdrop fixed inset-0 z-[60] touch-none bg-canvas/80" />
      <div
        ref={panel}
        id={DRAWER_ID}
        role="dialog"
        aria-modal="true"
        aria-label="Menu"
        inert={!open}
        data-open={open || undefined}
        className="drawer-panel fixed inset-y-0 left-0 z-[60] w-72 max-w-[85vw] overflow-y-auto overscroll-contain border-r border-line bg-surface pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)] pl-[env(safe-area-inset-left)]"
      >
        <div className="flex flex-col gap-2 px-2 pt-2 pb-4">
          <button type="button" onClick={close} aria-label="Close menu" className="press flex h-11 w-11 items-center justify-center rounded-control text-ink active:bg-raised">
            <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
          <nav aria-label="Main">
            <ul className="flex flex-col gap-1">
              {NAV_LINKS.map((l) => {
                const here = pathname === l.href;
                return (
                  <li key={l.href}>
                    <Link
                      href={l.href}
                      onClick={() => {
                        leftByMenu.current = !here;
                        close();
                      }}
                      aria-current={here ? "page" : undefined}
                      className={`press relative flex min-h-12 items-center rounded-control px-3 text-lg font-medium active:bg-raised ${
                        here ? "bg-raised text-ink" : "text-muted"
                      }`}
                    >
                      {l.label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>
        </div>
      </div>
    </MenuContext>
  );
}

/** From 1024px: every screen in one column at the left, in place of the menu button and the drawer. */
function Sidebar({ pathname }: { pathname: string }) {
  return (
    <aside className="sticky top-0 hidden h-dvh w-56 shrink-0 flex-col gap-6 overflow-y-auto border-r border-line px-3 py-6 lg:flex">
      <Link href="/" className="press rounded-control px-3 py-1 text-xl font-bold">
        {APP_NAME}
      </Link>
      <nav aria-label="Main" className="flex flex-1 flex-col justify-between gap-6">
        {SIDEBAR_LINKS.map((group, i) => (
          <ul key={i} className="flex flex-col gap-1">
            {group.map((l) => {
              const here = isUnder(pathname, l.href);
              return (
                <li key={l.href}>
                  <Link
                    href={l.href}
                    aria-current={pathname === l.href ? "page" : here || undefined}
                    className={`press flex min-h-11 items-center rounded-control px-3 font-medium ${here ? "bg-raised text-ink" : "text-muted hover:text-ink"}`}
                  >
                    {l.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        ))}
      </nav>
    </aside>
  );
}

/** Top bar of the drawer's own screens: menu button at the left, then `children`. Empty on desktop, where the sidebar does its job. */
export function TopBar({ children }: { children?: React.ReactNode }) {
  const { open, show } = useContext(MenuContext);
  return (
    <div className="-ml-2.5 flex min-h-11 items-center gap-2 lg:hidden">
      <button
        type="button"
        data-menu-button
        onClick={show}
        aria-label="Open menu"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={DRAWER_ID}
        className="press flex h-11 w-11 shrink-0 items-center justify-center rounded-control text-ink active:bg-raised"
      >
        <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
          <path d="M4 6h16M4 12h16M4 18h16" />
        </svg>
      </button>
      {children}
    </div>
  );
}
