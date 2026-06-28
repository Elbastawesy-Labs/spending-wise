import { useState } from "react";
import { api } from "../lib/api";
import type { Currency } from "../types";
import { Button, Card, Field, Input, Modal } from "../components/ui";
import { useI18n } from "../i18n/I18nContext";
import { useCurrencies } from "../context/CurrencyContext";
import { useFeedback } from "../context/FeedbackContext";
import { AxiosError } from "axios";

const emptyForm = { code: "", name: "", symbol: "" };

export default function Currencies() {
  const { t } = useI18n();
  const { currencies, reload } = useCurrencies();
  const { confirm, toast } = useFeedback();
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Currency | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const openAdd = () => {
    setEditing(null);
    setForm(emptyForm);
    setError("");
    setModalOpen(true);
  };

  const openEdit = (c: Currency) => {
    setEditing(c);
    setForm({ code: c.code, name: c.name, symbol: c.symbol });
    setError("");
    setModalOpen(true);
  };

  const save = async (ev: React.FormEvent) => {
    ev.preventDefault();
    setSaving(true);
    setError("");
    try {
      if (editing) await api.put(`/currencies/${editing.id}`, form);
      else await api.post("/currencies", form);
      setModalOpen(false);
      await reload();
    } catch (err) {
      const ax = err as AxiosError<{ message?: string }>;
      setError(ax.response?.data?.message ?? "Error");
    } finally {
      setSaving(false);
    }
  };

  const remove = async (c: Currency) => {
    if (!(await confirm({ message: t("cur.confirmDelete", { code: c.code }), danger: true, confirmLabel: t("common.delete") }))) return;
    try {
      await api.delete(`/currencies/${c.id}`);
      await reload();
    } catch {
      toast(t("cur.inUse"), "error");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-[var(--color-text)]">{t("cur.title")}</h1>
          <p className="text-sm text-[var(--color-muted)]">{t("cur.subtitle")}</p>
        </div>
        <Button onClick={openAdd}>{t("cur.add")}</Button>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {currencies.map((c) => (
          <Card key={c.id} className="flex items-center justify-between p-5">
            <div className="flex items-center gap-3">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[var(--color-hover-2)] text-base font-bold text-[var(--color-text)]">
                {c.symbol}
              </span>
              <div>
                <div className="font-medium text-[var(--color-text)]">
                  {c.code} <span className="text-[var(--color-muted)]">· {c.name}</span>
                </div>
                <div className="text-xs text-[var(--color-muted)]">
                  {t("cur.usage", { accounts: c.accounts_count ?? 0, safes: c.gold_safes_count ?? 0 })}
                </div>
              </div>
            </div>
            <div className="flex gap-1">
              <button
                onClick={() => openEdit(c)}
                className="rounded-lg px-2 py-1 text-xs text-[var(--color-muted)] hover:bg-[var(--color-hover)] hover:text-[var(--color-text)] cursor-pointer"
              >
                {t("common.edit")}
              </button>
              <button
                onClick={() => remove(c)}
                className="rounded-lg px-2 py-1 text-xs text-red-400 hover:bg-red-500/10 cursor-pointer"
              >
                {t("common.delete")}
              </button>
            </div>
          </Card>
        ))}
        {currencies.length === 0 && (
          <Card className="p-10 text-center text-sm text-[var(--color-muted)] sm:col-span-2 lg:col-span-3">
            {t("cur.none")}
          </Card>
        )}
      </div>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? t("cur.editTitle") : t("cur.addTitle")}
      >
        <form onSubmit={save} className="space-y-4">
          {error && (
            <div className="rounded-xl border border-red-500/20 bg-red-500/10 px-3 py-2 text-sm text-red-400">
              {error}
            </div>
          )}
          <div className="grid grid-cols-2 gap-3">
            <Field label={t("cur.fCode")}>
              <Input
                value={form.code}
                onChange={(e) => setForm((f) => ({ ...f, code: e.target.value.toUpperCase() }))}
                maxLength={8}
                required
              />
            </Field>
            <Field label={t("cur.fSymbol")}>
              <Input
                value={form.symbol}
                onChange={(e) => setForm((f) => ({ ...f, symbol: e.target.value }))}
                maxLength={8}
                required
              />
            </Field>
          </div>
          <Field label={t("cur.fName")}>
            <Input
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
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
