import { useCallback, useEffect, useState } from "react";
import { api } from "../lib/api";
import type { Account, Income as IncomeT, Paginated, Salary } from "../types";
import { Button, Card, Field, Input, Modal, Select, Spinner } from "../components/ui";
import { useI18n } from "../i18n/I18nContext";
import { useCurrencies } from "../context/CurrencyContext";
import { useFeedback } from "../context/FeedbackContext";
import { money, formatDate, todayISO } from "../lib/format";

const emptySalary = { name: "", account_id: "", amount: "", day_of_month: "25", start_date: todayISO(), active: true };
const emptyIncome = { account_id: "", amount: "", description: "", date: todayISO() };

export default function Income() {
  const { t } = useI18n();
  const { baseSymbol } = useCurrencies();
  const { confirm, toast } = useFeedback();

  const [salaries, setSalaries] = useState<Salary[]>([]);
  const [incomes, setIncomes] = useState<IncomeT[]>([]);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [loading, setLoading] = useState(true);

  const [salOpen, setSalOpen] = useState(false);
  const [editSal, setEditSal] = useState<Salary | null>(null);
  const [salForm, setSalForm] = useState(emptySalary);

  const [incOpen, setIncOpen] = useState(false);
  const [incForm, setIncForm] = useState(emptyIncome);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    const [s, i, a] = await Promise.all([
      api.get<Salary[]>("/salaries"),
      api.get<Paginated<IncomeT>>("/incomes", { params: { per_page: 100 } }),
      api.get<Account[]>("/accounts"),
    ]);
    setSalaries(s.data);
    setIncomes(i.data.data);
    setAccounts(a.data);
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const acctSymbol = (accountId: number | null) =>
    accounts.find((a) => a.id === accountId)?.currency?.symbol ?? baseSymbol;

  // --- Salaries ---
  const openAddSal = () => {
    if (accounts.length === 0) return toast(t("acc.needAccount"), "info");
    setEditSal(null);
    setSalForm({ ...emptySalary, account_id: String(accounts[0].id) });
    setSalOpen(true);
  };
  const openEditSal = (s: Salary) => {
    setEditSal(s);
    setSalForm({
      name: s.name,
      account_id: String(s.account_id),
      amount: String(s.amount),
      day_of_month: String(s.day_of_month),
      start_date: s.start_date.slice(0, 10),
      active: s.active,
    });
    setSalOpen(true);
  };
  const saveSal = async (ev: React.FormEvent) => {
    ev.preventDefault();
    setSaving(true);
    const payload = {
      name: salForm.name,
      account_id: Number(salForm.account_id),
      amount: Number(salForm.amount),
      day_of_month: Number(salForm.day_of_month),
      start_date: salForm.start_date,
      active: salForm.active,
    };
    try {
      if (editSal) await api.put(`/salaries/${editSal.id}`, payload);
      else await api.post("/salaries", payload);
      setSalOpen(false);
      await load();
    } finally {
      setSaving(false);
    }
  };
  const removeSal = async (s: Salary) => {
    if (!(await confirm({ message: t("inc.confirmDeleteSalary", { name: s.name }), danger: true, confirmLabel: t("common.delete") }))) return;
    await api.delete(`/salaries/${s.id}`);
    await load();
  };

  // --- Manual income ---
  const openAddIncome = () => {
    if (accounts.length === 0) return toast(t("acc.needAccount"), "info");
    setIncForm({ ...emptyIncome, account_id: String(accounts[0].id) });
    setIncOpen(true);
  };
  const saveIncome = async (ev: React.FormEvent) => {
    ev.preventDefault();
    setSaving(true);
    try {
      await api.post("/incomes", {
        account_id: Number(incForm.account_id),
        amount: Number(incForm.amount),
        description: incForm.description,
        date: incForm.date,
      });
      setIncOpen(false);
      await load();
    } finally {
      setSaving(false);
    }
  };
  const removeIncome = async (i: IncomeT) => {
    if (!(await confirm({ message: t("inc.confirmDeleteIncome"), danger: true, confirmLabel: t("common.delete") }))) return;
    await api.delete(`/incomes/${i.id}`);
    await load();
  };

  if (loading) return <Spinner />;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold text-[var(--color-text)]">{t("inc.title")}</h1>
        <p className="text-sm text-[var(--color-muted)]">{t("inc.subtitle")}</p>
      </div>

      {/* Salaries */}
      <div className="space-y-4">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-lg font-semibold text-[var(--color-text)]">{t("inc.salaries")}</h2>
          <Button onClick={openAddSal}>{t("inc.addSalary")}</Button>
        </div>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {salaries.map((s) => (
            <Card key={s.id} className="p-5">
              <div className="mb-2 flex items-start justify-between">
                <div className="flex items-center gap-2.5">
                  <span className="text-lg text-emerald-400">⊕</span>
                  <div>
                    <div className="font-medium text-[var(--color-text)]">{s.name}</div>
                    <div className="text-xs text-[var(--color-muted)]">
                      {t("inc.monthlyOn", { day: s.day_of_month })} · {s.account?.currency?.code}
                    </div>
                  </div>
                </div>
                <div className="flex gap-1">
                  <button
                    onClick={() => openEditSal(s)}
                    className="rounded-lg px-2 py-1 text-xs text-[var(--color-muted)] hover:bg-[var(--color-hover)] hover:text-[var(--color-text)] cursor-pointer"
                  >
                    {t("common.edit")}
                  </button>
                  <button
                    onClick={() => removeSal(s)}
                    className="rounded-lg px-2 py-1 text-xs text-red-400 hover:bg-red-500/10 cursor-pointer"
                  >
                    {t("common.delete")}
                  </button>
                </div>
              </div>
              <div className="flex items-end justify-between">
                <span className="text-2xl font-semibold text-emerald-400">
                  +{money(s.amount, s.account?.currency?.symbol)}
                </span>
                {!s.active && (
                  <span className="rounded-full bg-[var(--color-hover-2)] px-2 py-0.5 text-xs text-[var(--color-muted)]">
                    {t("inc.paused")}
                  </span>
                )}
              </div>
            </Card>
          ))}
          {salaries.length === 0 && (
            <Card className="p-10 text-center text-sm text-[var(--color-muted)] md:col-span-2 lg:col-span-3">
              {t("inc.noSalaries")}
            </Card>
          )}
        </div>
      </div>

      {/* Income history */}
      <div className="space-y-4">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-lg font-semibold text-[var(--color-text)]">{t("inc.history")}</h2>
          <Button onClick={openAddIncome}>{t("inc.addIncome")}</Button>
        </div>
        <Card className="overflow-hidden">
          {incomes.length === 0 ? (
            <p className="py-12 text-center text-sm text-[var(--color-muted)]">{t("inc.noIncome")}</p>
          ) : (
            <div className="divide-y divide-[var(--color-border)]/60">
              {incomes.map((i) => (
                <div key={i.id} className="flex items-center justify-between gap-3 px-5 py-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="truncate font-medium text-[var(--color-text)]">{i.description}</span>
                      {i.salary_id && (
                        <span className="rounded-full bg-emerald-500/10 px-1.5 py-0.5 text-[10px] text-emerald-400">
                          {t("inc.auto")}
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-[var(--color-muted)]">
                      {formatDate(i.date)} · {i.account?.name ?? "—"}
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-semibold text-emerald-400">
                      +{money(i.amount, acctSymbol(i.account_id))}
                    </span>
                    <button
                      onClick={() => removeIncome(i)}
                      className="rounded-lg px-2 py-1 text-xs text-red-400 hover:bg-red-500/10 cursor-pointer"
                    >
                      {t("common.delete")}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      {/* Salary modal */}
      <Modal open={salOpen} onClose={() => setSalOpen(false)} title={editSal ? t("inc.editSalaryTitle") : t("inc.addSalaryTitle")}>
        <form onSubmit={saveSal} className="space-y-4">
          <Field label={t("inc.fName")}>
            <Input value={salForm.name} onChange={(e) => setSalForm((f) => ({ ...f, name: e.target.value }))} required />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label={t("inc.fAmount")}>
              <Input
                type="number"
                step="0.01"
                min="0.01"
                value={salForm.amount}
                onChange={(e) => setSalForm((f) => ({ ...f, amount: e.target.value }))}
                required
              />
            </Field>
            <Field label={t("inc.fAccount")}>
              <Select value={salForm.account_id} onChange={(e) => setSalForm((f) => ({ ...f, account_id: e.target.value }))} required>
                {accounts.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name} ({a.currency?.code})
                  </option>
                ))}
              </Select>
            </Field>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Field label={t("inc.fDay")}>
              <Input
                type="number"
                min="1"
                max="31"
                value={salForm.day_of_month}
                onChange={(e) => setSalForm((f) => ({ ...f, day_of_month: e.target.value }))}
                required
              />
            </Field>
            <Field label={t("inc.fStart")}>
              <Input
                type="date"
                value={salForm.start_date}
                onChange={(e) => setSalForm((f) => ({ ...f, start_date: e.target.value }))}
                required
              />
            </Field>
          </div>
          <label className="flex items-center gap-2 text-sm text-[var(--color-muted)]">
            <input
              type="checkbox"
              checked={salForm.active}
              onChange={(e) => setSalForm((f) => ({ ...f, active: e.target.checked }))}
              className="h-4 w-4 accent-[var(--color-brand)]"
            />
            {t("inc.fActive")}
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="ghost" onClick={() => setSalOpen(false)}>
              {t("common.cancel")}
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? t("common.saving") : t("common.save")}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Income modal */}
      <Modal open={incOpen} onClose={() => setIncOpen(false)} title={t("inc.addIncomeTitle")}>
        <form onSubmit={saveIncome} className="space-y-4">
          <Field label={t("inc.fDescription")}>
            <Input value={incForm.description} onChange={(e) => setIncForm((f) => ({ ...f, description: e.target.value }))} required />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label={t("inc.fAmount")}>
              <Input
                type="number"
                step="0.01"
                min="0.01"
                value={incForm.amount}
                onChange={(e) => setIncForm((f) => ({ ...f, amount: e.target.value }))}
                required
              />
            </Field>
            <Field label={t("inc.fDate")}>
              <Input type="date" value={incForm.date} onChange={(e) => setIncForm((f) => ({ ...f, date: e.target.value }))} required />
            </Field>
          </div>
          <Field label={t("inc.fAccount")}>
            <Select value={incForm.account_id} onChange={(e) => setIncForm((f) => ({ ...f, account_id: e.target.value }))} required>
              {accounts.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name} ({a.currency?.code})
                </option>
              ))}
            </Select>
          </Field>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="ghost" onClick={() => setIncOpen(false)}>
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
