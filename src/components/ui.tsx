import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode, SelectHTMLAttributes } from "react";
import { useI18n } from "../i18n/I18nContext";
import { useTheme } from "../context/ThemeContext";

type Cn = (string | false | null | undefined)[];
export const cn = (...c: Cn) => c.filter(Boolean).join(" ");

const chipBase =
  "inline-flex items-center justify-center gap-1.5 rounded-xl border border-[var(--color-border)] bg-[var(--color-hover)] px-3 py-1.5 text-xs font-medium text-[var(--color-muted)] transition hover:bg-[var(--color-hover-2)] hover:text-[var(--color-text)] cursor-pointer";

export function LangToggle({ className, compact }: { className?: string; compact?: boolean }) {
  const { toggleLocale, t } = useI18n();
  return (
    <button onClick={toggleLocale} className={cn(chipBase, className)} aria-label="Toggle language">
      <span aria-hidden>🌐</span>
      {!compact && t("common.language")}
    </button>
  );
}

export function ThemeToggle({ className, compact }: { className?: string; compact?: boolean }) {
  const { theme, toggleTheme } = useTheme();
  return (
    <button onClick={toggleTheme} className={cn(chipBase, className)} aria-label="Toggle theme">
      <span aria-hidden>{theme === "dark" ? "☀️" : "🌙"}</span>
      {!compact && (theme === "dark" ? "Light" : "Dark")}
    </button>
  );
}

export function Card({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <div
      className={cn(
        "rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)]/80 backdrop-blur-sm shadow-lg shadow-black/10",
        className
      )}
    >
      {children}
    </div>
  );
}

export function Button({
  variant = "primary",
  className,
  children,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "primary" | "ghost" | "danger" | "subtle" }) {
  const styles: Record<string, string> = {
    primary:
      "bg-gradient-to-r from-[var(--color-brand)] to-[var(--color-brand-2)] text-white hover:opacity-90 shadow-lg shadow-indigo-500/20",
    ghost: "bg-transparent text-[var(--color-muted)] hover:text-[var(--color-text)] hover:bg-[var(--color-hover)]",
    subtle:
      "bg-[var(--color-hover)] text-[var(--color-text)] hover:bg-[var(--color-hover-2)] border border-[var(--color-border)]",
    danger: "bg-red-500/10 text-red-500 hover:bg-red-500/20 border border-red-500/20",
  };
  return (
    <button
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2 text-sm font-medium transition disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer",
        styles[variant],
        className
      )}
      {...props}
    >
      {children}
    </button>
  );
}

const fieldBase =
  "w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-2)] px-3 py-2 text-sm text-[var(--color-text)] placeholder:text-[var(--color-muted)] outline-none focus:border-[var(--color-brand)] focus:ring-2 focus:ring-[var(--color-brand)]/30 transition";

export function Input(props: InputHTMLAttributes<HTMLInputElement>) {
  return <input {...props} className={cn(fieldBase, props.className)} />;
}

export function Select(props: SelectHTMLAttributes<HTMLSelectElement>) {
  return <select {...props} className={cn(fieldBase, "appearance-none", props.className)} />;
}

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block space-y-1.5">
      <span className="text-xs font-medium text-[var(--color-muted)]">{label}</span>
      {children}
    </label>
  );
}

export function Modal({
  open,
  onClose,
  title,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
}) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-[var(--color-overlay)] backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full max-w-md rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-6 shadow-2xl">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-lg font-semibold text-[var(--color-text)]">{title}</h3>
          <button
            onClick={onClose}
            className="rounded-lg p-1 text-[var(--color-muted)] hover:bg-[var(--color-hover)] hover:text-[var(--color-text)] cursor-pointer"
            aria-label="Close"
          >
            ✕
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function Spinner() {
  return (
    <div className="flex h-full w-full items-center justify-center py-20">
      <div className="h-8 w-8 animate-spin rounded-full border-2 border-[var(--color-border)] border-t-[var(--color-brand)]" />
    </div>
  );
}
