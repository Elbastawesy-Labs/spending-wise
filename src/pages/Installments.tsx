import { useCallback, useEffect, useState } from "react";
import { api } from "../lib/api";
import type { Account, Installment } from "../types";
import { Button, Card, Field, Input, Modal, Select, Spinner } from "../components/ui";
import { useI18n } from "../i18n/I18nContext";
import { useFeedback } from "../context/FeedbackContext";
import { money, formatDate, todayISO } from "../lib/format";

const emptyForm = {
  name: "",
  account_id: "",
  total_amount: "",
  months_count: "12",
  paid_count: "0",
  start_date: todayISO(),
};

export default function Installments() {
  const { t } = useI18n();
  const { confirm, toast } = useFeedback();
  const [items, setItems] = useState<Installment[]>([]);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [loading, setLoading] = useState(true);

  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Installment | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [paying, setPaying] = useState<number | null>(null);

  const load = useCallback(async () => {
    const [i, a] = await Promise.all([
      api.get<Installment[]>("/installments"),
      api.get<Account[]>("/accounts"),
    ]);
    setItems(i.data);
    setAccounts(a.data);
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const openAdd = () => {
    if (accounts.length === 0) return toast(t("acc.needAccount"), "info");
    setEditing(null);
    setForm({ ...emptyForm, account_id: String(accounts[0].id) });
    setOpen(true);
  };
  const openEdit = (i: Installment) => {
    setEditing(i);
    setForm({
      name: i.name,
      account_id: String(i.account_id),
      total_amount: String(i.total_amount),
      months_count: String(i.months_count),
      paid_count: String(i.paid_count),
      start_date: i.start_date.slice(0, 10),
    });
    setOpen(true);
  };
  const save = async (ev: React.FormEvent) => {
    ev.preventDefault();
    setSaving(true);
    const payload = {
      name: form.name,
      account_id: Number(form.account_id),
      total_amount: Number(form.total_amount),
      months_count: Number(form.months_count),
      paid_count: Number(form.paid_count),
      start_date: form.start_date,
    };
    try {
      if (editing) await api.put(`/installments/${editing.id}`, payload);
      else await api.post("/installments", payload);
      setOpen(false);
      await load();
    } finally {
      setSaving(false);
    }
  };
  const pay = async (i: Installment) => {
    setPaying(i.id);
    try {
      await api.post(`/installments/${i.id}/pay`);
      await load();
    } catch {
      toast(t("common.error"), "error");
    } finally {
      setPaying(null);
    }
  };
  const remove = async (i: Installment) => {
    if (!(await confirm({ message: t("ins.confirmDelete", { name: i.name }), danger: true, confirmLabel: t("common.delete") }))) return;
    await api.delete(`/installments/${i.id}`);
    await load();
  };

  if (loading) return <Spinner />;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-[var(--color-text)]">{t("ins.title")}</h1>
          <p className="text-sm text-[var(--color-muted)]">{t("ins.subtitle")}</p>
        </div>
        <Button onClick={openAdd}>{t("ins.add")}</Button>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {items.map((i) => {
          const sym = i.account?.currency?.symbol;
          const pct = Math.min(i.percent, 100);
          return (
            <Card key={i.id} className="p-5">
              <div className="mb-3 flex items-start justify-between">
                <div>
                  <div className="font-medium text-[var(--color-text)]">{i.name}</div>
                  <div className="text-xs text-[var(--color-muted)]">
                    {t("ins.monthly", { amount: money(i.monthly_amount, sym) })} · {i.account?.name}
                  </div>
                </div>
                <div className="flex gap-1">
                  <button
                    onClick={() => openEdit(i)}
                    className="rounded-lg px-2 py-1 text-xs text-[var(--color-muted)] hover:bg-[var(--color-hover)] hover:text-[var(--color-text)] cursor-pointer"
                  >
                    {t("common.edit")}
                  </button>
                  <button
                    onClick={() => remove(i)}
                    className="rounded-lg px-2 py-1 text-xs text-red-400 hover:bg-red-500/10 cursor-pointer"
                  >
                    {t("common.delete")}
                  </button>
                </div>
              </div>

              <div className="mb-2 flex items-end justify-between">
                <span className="text-2xl font-semibold text-[var(--color-text)]">
                  {money(i.remaining_amount, sym)}
                </span>
                <span className="text-sm text-[var(--color-muted)]">
                  {t("bud.of", { amount: money(i.total_amount, sym) })}
                </span>
              </div>

              <div className="h-2.5 w-full overflow-hidden rounded-full bg-[var(--color-hover)]">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[var(--color-brand)] to-[var(--color-brand-2)] transition-all"
                  style={{ width: `${pct}%` }}
                />
              </div>

              <div className="mt-2 flex items-center justify-between text-xs text-[var(--color-muted)]">
                <span>{t("ins.progress", { paid: i.paid_count, total: i.months_count })}</span>
                {i.next_due_date && <span>{t("ins.nextDue", { date: formatDate(i.next_due_date) })}</span>}
              </div>

              <div className="mt-4">
                {i.is_complete ? (
                  <div className="rounded-xl bg-emerald-500/10 py-2 text-center text-sm font-medium text-emerald-400">
                    ✓ {t("ins.paidOff")}
                  </div>
                ) : (
                  <Button onClick={() => pay(i)} disabled={paying === i.id} className="w-full">
                    {paying === i.id ? t("common.saving") : t("ins.pay", { amount: money(i.monthly_amount, sym) })}
                  </Button>
                )}
              </div>
            </Card>
          );
        })}
        {items.length === 0 && (
          <Card className="p-10 text-center text-sm text-[var(--color-muted)] md:col-span-2">
            {t("ins.none")}
          </Card>
        )}
      </div>

      <Modal open={open} onClose={() => setOpen(false)} title={editing ? t("ins.editTitle") : t("ins.addTitle")}>
        <form onSubmit={save} className="space-y-4">
          <Field label={t("ins.fName")}>
            <Input value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} required />
          </Field>
          <Field label={t("ins.fAccount")}>
            <Select value={form.account_id} onChange={(e) => setForm((f) => ({ ...f, account_id: e.target.value }))} required>
              {accounts.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name} ({a.currency?.code})
                </option>
              ))}
            </Select>
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label={t("ins.fTotal")}>
              <Input
                type="number"
                step="0.01"
                min="0.01"
                value={form.total_amount}
                onChange={(e) => setForm((f) => ({ ...f, total_amount: e.target.value }))}
                required
              />
            </Field>
            <Field label={t("ins.fMonths")}>
              <Input
                type="number"
                min="1"
                value={form.months_count}
                onChange={(e) => setForm((f) => ({ ...f, months_count: e.target.value }))}
                required
              />
            </Field>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Field label={t("ins.fPaid")}>
              <Input
                type="number"
                min="0"
                value={form.paid_count}
                onChange={(e) => setForm((f) => ({ ...f, paid_count: e.target.value }))}
              />
            </Field>
            <Field label={t("ins.fStart")}>
              <Input
                type="date"
                value={form.start_date}
                onChange={(e) => setForm((f) => ({ ...f, start_date: e.target.value }))}
                required
              />
            </Field>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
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
