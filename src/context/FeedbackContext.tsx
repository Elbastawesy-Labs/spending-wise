import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from "react";
import { Button, Modal } from "../components/ui";
import { useI18n } from "../i18n/I18nContext";

type ToastType = "success" | "error" | "info";
interface Toast {
  id: number;
  message: string;
  type: ToastType;
}

interface ConfirmOptions {
  title?: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  danger?: boolean;
}

interface FeedbackValue {
  toast: (message: string, type?: ToastType) => void;
  confirm: (opts: ConfirmOptions) => Promise<boolean>;
}

const FeedbackContext = createContext<FeedbackValue | null>(null);

const accent: Record<ToastType, string> = {
  success: "#22c55e",
  error: "#ef4444",
  info: "#6366f1",
};
const icon: Record<ToastType, string> = { success: "✓", error: "!", info: "i" };

export function FeedbackProvider({ children }: { children: ReactNode }) {
  const { t } = useI18n();
  const [toasts, setToasts] = useState<Toast[]>([]);
  const idRef = useRef(0);

  const [confirmState, setConfirmState] = useState<(ConfirmOptions & { open: boolean }) | null>(null);
  const resolverRef = useRef<((v: boolean) => void) | null>(null);

  const toast = useCallback((message: string, type: ToastType = "info") => {
    const id = ++idRef.current;
    setToasts((list) => [...list, { id, message, type }]);
    setTimeout(() => setToasts((list) => list.filter((x) => x.id !== id)), 3800);
  }, []);

  const confirm = useCallback((opts: ConfirmOptions) => {
    setConfirmState({ ...opts, open: true });
    return new Promise<boolean>((resolve) => {
      resolverRef.current = resolve;
    });
  }, []);

  const settle = (value: boolean) => {
    resolverRef.current?.(value);
    resolverRef.current = null;
    setConfirmState(null);
  };

  return (
    <FeedbackContext.Provider value={{ toast, confirm }}>
      {children}

      {/* Toasts */}
      <div className="pointer-events-none fixed bottom-4 end-4 z-[60] flex max-w-sm flex-col gap-2">
        {toasts.map((toastItem) => (
          <div
            key={toastItem.id}
            className="pointer-events-auto flex items-center gap-3 rounded-xl border border-s-4 border-[var(--color-border)] bg-[var(--color-surface)] px-4 py-3 text-sm text-[var(--color-text)] shadow-lg shadow-black/20"
            style={{ borderInlineStartColor: accent[toastItem.type] }}
          >
            <span
              className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white"
              style={{ background: accent[toastItem.type] }}
            >
              {icon[toastItem.type]}
            </span>
            <span>{toastItem.message}</span>
          </div>
        ))}
      </div>

      {/* Confirm dialog */}
      <Modal
        open={!!confirmState?.open}
        onClose={() => settle(false)}
        title={confirmState?.title ?? t("common.confirm")}
      >
        <p className="text-sm text-[var(--color-muted)]">{confirmState?.message}</p>
        <div className="mt-6 flex justify-end gap-2">
          <Button variant="ghost" onClick={() => settle(false)}>
            {confirmState?.cancelLabel ?? t("common.cancel")}
          </Button>
          <Button variant={confirmState?.danger ? "danger" : "primary"} onClick={() => settle(true)}>
            {confirmState?.confirmLabel ?? t("common.confirm")}
          </Button>
        </div>
      </Modal>
    </FeedbackContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useFeedback() {
  const ctx = useContext(FeedbackContext);
  if (!ctx) throw new Error("useFeedback must be used within FeedbackProvider");
  return ctx;
}
