import { useEffect, useState } from "react";
import { api } from "../lib/api";
import type { Budget, Category } from "../types";
import { Button, Card, Field, Input, Modal, Select, Spinner } from "../components/ui";
import { money } from "../lib/format";
import { useI18n } from "../i18n/I18nContext";
import { useCurrencies } from "../context/CurrencyContext";
import { useFeedback } from "../context/FeedbackContext";

export default function Budgets() {
  const { t } = useI18n();
  const { baseSymbol } = useCurrencies();
  const { confirm } = useFeedback();
  const [budgets, setBudgets] = useState<Budget[] | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Budget | null>(null);
  const [form, setForm] = useState({ category_id: "", amount: "" });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const load = () => api.get<Budget[]>("/budgets").then((res) => setBudgets(res.data));

  useEffect(() => {
    load();
    api.get<Category[]>("/categories").then((res) => setCategories(res.data));
  }, []);

  const openAdd = () => {
    setEditing(null);
    setForm({ category_id: "", amount: "" });
    setError("");
    setModalOpen(true);
  };

  const openEdit = (b: Budget) => {
    setEditing(b);
    setForm({ category_id: b.category_id ? String(b.category_id) : "", amount: String(b.amount) });
    setError("");
    setModalOpen(true);
  };

  const save = async (ev: React.FormEvent) => {
    ev.preventDefault();
    setSaving(true);
    setError("");
    const payload = {
      category_id: form.category_id ? Number(form.category_id) : null,
      amount: Number(form.amount),
    };
    try {
      if (editing) {
        await api.put(`/budgets/${editing.id}`, payload);
      } else {
        await api.post("/budgets", payload);
      }
      setModalOpen(false);
      load();
    } catch {
      setError(t("bud.exists"));
    } finally {
      setSaving(false);
    }
  };

  const remove = async (b: Budget) => {
    if (!(await confirm({ message: t("bud.confirmDelete"), danger: true, confirmLabel: t("common.delete") }))) return;
    await api.delete(`/budgets/${b.id}`);
    load();
  };

  if (!budgets) return <Spinner />;

  const barColor = (pct: number) =>
    pct >= 100 ? "#ef4444" : pct >= 80 ? "#f59e0b" : "#22c55e";

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-[var(--color-text)]">{t("bud.title")}</h1>
          <p className="text-sm text-[var(--color-muted)]">{t("bud.subtitle")}</p>
        </div>
        <Button onClick={openAdd}>{t("bud.add")}</Button>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {budgets.map((b) => {
          const pct = Math.min(b.percent, 100);
          const over = b.percent >= 100;
          return (
            <Card key={b.id} className="p-5">
              <div className="mb-3 flex items-start justify-between">
                <div className="flex items-center gap-2.5">
                  <span
                    className="h-3 w-3 rounded-full"
                    style={{ background: b.category?.color ?? "#94a3b8" }}
                  />
                  <span className="font-medium text-[var(--color-text)]">
                    {b.category?.name ?? t("bud.overall")}
                  </span>
                </div>
                <div className="flex gap-1">
                  <button
                    onClick={() => openEdit(b)}
                    className="rounded-lg px-2 py-1 text-xs text-[var(--color-muted)] hover:bg-[var(--color-hover)] hover:text-[var(--color-text)] cursor-pointer"
                  >
                    {t("common.edit")}
                  </button>
                  <button
                    onClick={() => remove(b)}
                    className="rounded-lg px-2 py-1 text-xs text-red-400 hover:bg-red-500/10 cursor-pointer"
                  >
                    {t("common.delete")}
                  </button>
                </div>
              </div>

              <div className="mb-2 flex items-end justify-between">
                <span className="text-2xl font-semibold text-[var(--color-text)]">{money(b.spent, baseSymbol)}</span>
                <span className="text-sm text-[var(--color-muted)]">
                  {t("bud.of", { amount: money(b.amount, baseSymbol) })}
                </span>
              </div>

              <div className="h-2.5 w-full overflow-hidden rounded-full bg-[var(--color-hover)]">
                <div
                  className="h-full rounded-full transition-all"
                  style={{ width: `${pct}%`, background: barColor(b.percent) }}
                />
              </div>

              <div className="mt-2 flex justify-between text-xs">
                <span style={{ color: barColor(b.percent) }}>
                  {t("bud.used", { percent: b.percent })}
                </span>
                <span className={over ? "text-red-400" : "text-[var(--color-muted)]"}>
                  {over
                    ? t("bud.over", { amount: money(Math.abs(b.remaining), baseSymbol) })
                    : t("bud.left", { amount: money(b.remaining, baseSymbol) })}
                </span>
              </div>
            </Card>
          );
        })}
        {budgets.length === 0 && (
          <Card className="p-10 text-center text-sm text-[var(--color-muted)] md:col-span-2">
            {t("bud.none")}
          </Card>
        )}
      </div>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? t("bud.editTitle") : t("bud.addTitle")}
      >
        <form onSubmit={save} className="space-y-4">
          {error && (
            <div className="rounded-xl border border-red-500/20 bg-red-500/10 px-3 py-2 text-sm text-red-400">
              {error}
            </div>
          )}
          <Field label={t("bud.fCategory")}>
            <Select
              value={form.category_id}
              onChange={(e) => setForm((f) => ({ ...f, category_id: e.target.value }))}
              disabled={!!editing}
            >
              <option value="">{t("bud.overallOption")}</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </Select>
          </Field>
          <Field label={t("bud.fLimit")}>
            <Input
              type="number"
              step="0.01"
              min="0.01"
              value={form.amount}
              onChange={(e) => setForm((f) => ({ ...f, amount: e.target.value }))}
              required
            />
          </Field>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="ghost" onClick={() => setModalOpen(false)}>
              {t("common.cancel")}
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? t("common.saving") : t("common.save")}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
