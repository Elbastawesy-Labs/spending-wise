import { useState } from "react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useI18n } from "../i18n/I18nContext";
import { CurrencyProvider } from "../context/CurrencyContext";
import { cn, LangToggle, ThemeToggle } from "./ui";

const nav = [
  { to: "/", key: "nav.dashboard", icon: "▦", end: true },
  { to: "/expenses", key: "nav.expenses", icon: "≣" },
  { to: "/income", key: "nav.income", icon: "⊕" },
  { to: "/installments", key: "nav.installments", icon: "◷" },
  { to: "/wishlist", key: "nav.wishlist", icon: "♡" },
  { to: "/accounts", key: "nav.accounts", icon: "▤" },
  { to: "/categories", key: "nav.categories", icon: "◈" },
  { to: "/budgets", key: "nav.budgets", icon: "◉" },
  { to: "/currencies", key: "nav.currencies", icon: "¤" },
];

export default function Layout() {
  const { user, logout } = useAuth();
  const { t } = useI18n();
  const navigate = useNavigate();

  const [collapsed, setCollapsed] = useState(() => localStorage.getItem("sidebar") === "collapsed");

  const toggleSidebar = () => {
    setCollapsed((c) => {
      const next = !c;
      localStorage.setItem("sidebar", next ? "collapsed" : "open");
      return next;
    });
  };

  const handleLogout = async () => {
    await logout();
    navigate("/login");
  };

  return (
    <CurrencyProvider>
    <div className="flex min-h-screen">
      {/* Sidebar */}
      <aside
        className={cn(
          "sticky top-0 hidden h-screen shrink-0 flex-col border-e border-[var(--color-border)] bg-[var(--color-surface)]/50 p-3 transition-all duration-200 md:flex",
          collapsed ? "w-20" : "w-64"
        )}
      >
        {/* Header */}
        <div className={cn("mb-6 flex items-center gap-2 px-1", collapsed ? "justify-center" : "justify-between")}>
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[var(--color-brand)] to-[var(--color-brand-2)] text-lg font-bold text-white">
              ₿
            </div>
            {!collapsed && (
              <div>
                <div className="text-sm font-semibold text-[var(--color-text)]">{t("app.name")}</div>
                <div className="text-xs text-[var(--color-muted)]">{t("app.tagline")}</div>
              </div>
            )}
          </div>
          {!collapsed && (
            <button
              onClick={toggleSidebar}
              className="rounded-lg p-1.5 text-[var(--color-muted)] hover:bg-[var(--color-hover)] hover:text-[var(--color-text)] cursor-pointer"
              aria-label="Collapse sidebar"
            >
              ⟨
            </button>
          )}
        </div>

        {collapsed && (
          <button
            onClick={toggleSidebar}
            className="mx-auto mb-4 rounded-lg p-1.5 text-[var(--color-muted)] hover:bg-[var(--color-hover)] hover:text-[var(--color-text)] cursor-pointer"
            aria-label="Expand sidebar"
          >
            ⟩
          </button>
        )}

        <nav className="flex flex-1 flex-col gap-1">
          {nav.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              title={t(item.key)}
              className={({ isActive }) =>
                cn(
                  "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition",
                  collapsed && "justify-center px-0",
                  isActive
                    ? "bg-gradient-to-r from-[var(--color-brand)]/20 to-[var(--color-brand-2)]/10 text-[var(--color-text)] border border-[var(--color-brand)]/30"
                    : "text-[var(--color-muted)] hover:bg-[var(--color-hover)] hover:text-[var(--color-text)]"
                )
              }
            >
              <span className="text-base">{item.icon}</span>
              {!collapsed && t(item.key)}
            </NavLink>
          ))}
        </nav>

        <div className={cn("mt-4 flex gap-2", collapsed ? "flex-col items-center" : "flex-col")}>
          <ThemeToggle compact={collapsed} className={collapsed ? "" : "w-full"} />
          <LangToggle compact={collapsed} className={collapsed ? "" : "w-full"} />
        </div>

        <div className="mt-4 border-t border-[var(--color-border)] pt-4">
          <div className={cn("mb-3 flex items-center gap-3 px-1", collapsed && "justify-center")}>
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--color-hover-2)] text-sm font-semibold text-[var(--color-text)]">
              {user?.name?.[0]?.toUpperCase() ?? "U"}
            </div>
            {!collapsed && (
              <div className="min-w-0">
                <div className="truncate text-sm font-medium text-[var(--color-text)]">{user?.name}</div>
                <div className="truncate text-xs text-[var(--color-muted)]">{user?.email}</div>
              </div>
            )}
          </div>
          <button
            onClick={handleLogout}
            title={t("nav.signout")}
            className={cn(
              "w-full rounded-xl px-3 py-2 text-sm text-[var(--color-muted)] hover:bg-[var(--color-hover)] hover:text-[var(--color-text)] cursor-pointer",
              collapsed ? "text-center" : "text-start"
            )}
          >
            {collapsed ? "⤶" : `⤶ ${t("nav.signout")}`}
          </button>
        </div>
      </aside>

      {/* Main */}
      <main className="flex-1 overflow-x-hidden">
        {/* Mobile top nav */}
        <div className="flex items-center justify-between gap-2 overflow-x-auto border-b border-[var(--color-border)] bg-[var(--color-surface)]/50 px-4 py-3 md:hidden">
          <span className="font-semibold text-[var(--color-text)]">{t("app.name")}</span>
          <div className="flex items-center gap-1">
            {nav.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  cn(
                    "rounded-lg px-2.5 py-1.5 text-xs",
                    isActive ? "bg-[var(--color-hover-2)] text-[var(--color-text)]" : "text-[var(--color-muted)]"
                  )
                }
              >
                {t(item.key)}
              </NavLink>
            ))}
            <ThemeToggle compact />
            <LangToggle compact />
          </div>
        </div>

        <div className="w-full px-4 py-6 md:px-8 md:py-8">
          <Outlet />
        </div>
      </main>
    </div>
    </CurrencyProvider>
  );
}
