import { useCallback, useEffect, useState } from "react";
import { api } from "../lib/api";
import type { Account, GoldSafe, NetWorth } from "../types";
import { Button, Card, Field, Input, Modal, Select, Spinner } from "../components/ui";
import { useI18n } from "../i18n/I18nContext";
import { useCurrencies } from "../context/CurrencyContext";
import { useFeedback } from "../context/FeedbackContext";
import { money, grams as fmtGrams } from "../lib/format";

const emptyAccount = { name: "", bank_name: "", currency_id: "", balance: "" };
const emptySafe = { name: "", currency_id: "", grams: "", price_per_gram: "", karat: "" };

export default function Accounts() {
  const { t } = useI18n();
  const { currencies } = useCurrencies();
  const { confirm, toast } = useFeedback();

  const [net, setNet] = useState<NetWorth | null>(null);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [safes, setSafes] = useState<GoldSafe[]>([]);
  const [loading, setLoading] = useState(true);

  const [acctOpen, setAcctOpen] = useState(false);
  const [editAcct, setEditAcct] = useState<Account | null>(null);
  const [acctForm, setAcctForm] = useState(emptyAccount);

  const [safeOpen, setSafeOpen] = useState(false);
  const [editSafe, setEditSafe] = useState<GoldSafe | null>(null);
  const [safeForm, setSafeForm] = useState(emptySafe);

  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    const [n, a, s] = await Promise.all([
      api.get<NetWorth>("/net-worth"),
      api.get<Account[]>("/accounts"),
      api.get<GoldSafe[]>("/gold-safes"),
    ]);
    setNet(n.data);
    setAccounts(a.data);
    setSafes(s.data);
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const defaultCurrencyId = () => (currencies[0] ? String(currencies[0].id) : "");

  // --- Bank accounts ---
  const openAddAcct = () => {
    if (currencies.length === 0) return toast(t("acc.needCurrency"), "info");
    setEditAcct(null);
    setAcctForm({ ...emptyAccount, currency_id: defaultCurrencyId() });
    setAcctOpen(true);
  };
  const openEditAcct = (a: Account) => {
    setEditAcct(a);
    setAcctForm({
      name: a.name,
      bank_name: a.bank_name ?? "",
      currency_id: String(a.currency_id),
      balance: String(a.balance),
    });
    setAcctOpen(true);
  };
  const saveAcct = async (ev: React.FormEvent) => {
    ev.preventDefault();
    setSaving(true);
    const payload = {
      name: acctForm.name,
      bank_name: acctForm.bank_name || null,
      currency_id: Number(acctForm.currency_id),
      balance: Number(acctForm.balance),
    };
    try {
      if (editAcct) await api.put(`/accounts/${editAcct.id}`, payload);
      else await api.post("/accounts", payload);
      setAcctOpen(false);
      await load();
    } finally {
      setSaving(false);
    }
  };
  const removeAcct = async (a: Account) => {
    if (!(await confirm({ message: t("acc.confirmDeleteBank", { name: a.name }), danger: true, confirmLabel: t("common.delete") }))) return;
    await api.delete(`/accounts/${a.id}`);
    await load();
  };

  // --- Gold safes ---
  const openAddSafe = () => {
    if (currencies.length === 0) return toast(t("acc.needCurrency"), "info");
    setEditSafe(null);
    setSafeForm({ ...emptySafe, currency_id: defaultCurrencyId() });
    setSafeOpen(true);
  };
  const openEditSafe = (s: GoldSafe) => {
    setEditSafe(s);
    setSafeForm({
      name: s.name,
      currency_id: String(s.currency_id),
      grams: String(s.grams),
      price_per_gram: String(s.price_per_gram),
      karat: s.karat ? String(s.karat) : "",
    });
    setSafeOpen(true);
  };
  const saveSafe = async (ev: React.FormEvent) => {
    ev.preventDefault();
    setSaving(true);
    const payload = {
      name: safeForm.name,
      currency_id: Number(safeForm.currency_id),
      grams: Number(safeForm.grams),
      price_per_gram: Number(safeForm.price_per_gram),
      karat: safeForm.karat ? Number(safeForm.karat) : null,
    };
    try {
      if (editSafe) await api.put(`/gold-safes/${editSafe.id}`, payload);
      else await api.post("/gold-safes", payload);
      setSafeOpen(false);
      await load();
    } finally {
      setSaving(false);
    }
  };
  const removeSafe = async (s: GoldSafe) => {
    if (!(await confirm({ message: t("acc.confirmDeleteSafe", { name: s.name }), danger: true, confirmLabel: t("common.delete") }))) return;
    await api.delete(`/gold-safes/${s.id}`);
    await load();
  };

  if (loading) return <Spinner />;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold text-[var(--color-text)]">{t("acc.title")}</h1>
        <p className="text-sm text-[var(--color-muted)]">{t("acc.subtitle")}</p>
      </div>

      {/* Net worth per currency */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {net?.by_currency.map((row) => (
          <Card key={row.currency.id} className="p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium uppercase tracking-wide text-[var(--color-muted)]">
                {t("acc.netWorthIn", { code: row.currency.code })}
              </span>
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[var(--color-hover-2)] text-xs font-bold text-[var(--color-text)]">
                {row.currency.symbol}
              </span>
            </div>
            <div className="mt-3 text-2xl font-semibold text-[var(--color-text)]">
              {money(row.total, row.currency.symbol)}
            </div>
            <div className="mt-3 flex gap-4 text-xs text-[var(--color-muted)]">
              <span>
                {t("acc.cash")}: <span className="text-[var(--color-text)]">{money(row.cash, row.currency.symbol)}</span>
              </span>
              <span>
                {t("acc.gold")}:{" "}
                <span className="text-[var(--color-text)]">{money(row.gold_value, row.currency.symbol)}</span>
              </span>
            </div>
          </Card>
        ))}
        {/* Total gold grams */}
        <Card className="p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wide text-[var(--color-muted)]">
              {t("acc.totalGold")}
            </span>
            <span className="text-base" style={{ color: "#f59e0b" }}>
              ◉
            </span>
          </div>
          <div className="mt-3 text-2xl font-semibold text-[var(--color-text)]">
            {fmtGrams(net?.gold_grams_total ?? 0)}
          </div>
          <div className="mt-3 text-xs text-[var(--color-muted)]">
            {net?.gold_safes_total ?? 0} {t("acc.safes").toLowerCase()}
          </div>
        </Card>
      </div>

      {/* Bank accounts */}
      <div className="space-y-4">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-lg font-semibold text-[var(--color-text)]">{t("acc.banks")}</h2>
          <Button onClick={openAddAcct}>{t("acc.addBank")}</Button>
        </div>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {accounts.map((a) => (
            <Card key={a.id} className="p-5">
              <div className="mb-3 flex items-start justify-between">
                <div>
                  <div className="font-medium text-[var(--color-text)]">{a.name}</div>
                  <div className="text-xs text-[var(--color-muted)]">
                    {a.bank_name || "—"} · {a.currency?.code}
                  </div>
                </div>
                <div className="flex gap-1">
                  <button
                    onClick={() => openEditAcct(a)}
                    className="rounded-lg px-2 py-1 text-xs text-[var(--color-muted)] hover:bg-[var(--color-hover)] hover:text-[var(--color-text)] cursor-pointer"
                  >
                    {t("common.edit")}
                  </button>
                  <button
                    onClick={() => removeAcct(a)}
                    className="rounded-lg px-2 py-1 text-xs text-red-400 hover:bg-red-500/10 cursor-pointer"
                  >
                    {t("common.delete")}
                  </button>
                </div>
              </div>
              <div className="text-2xl font-semibold text-[var(--color-text)]">
                {money(a.balance, a.currency?.symbol)}
              </div>
            </Card>
          ))}
          {accounts.length === 0 && (
            <Card className="p-10 text-center text-sm text-[var(--color-muted)] md:col-span-2 lg:col-span-3">
              {t("acc.noBanks")}
            </Card>
          )}
        </div>
      </div>

      {/* Gold safes */}
      <div className="space-y-4">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-lg font-semibold text-[var(--color-text)]">{t("acc.safes")}</h2>
          <Button onClick={openAddSafe}>{t("acc.addSafe")}</Button>
        </div>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {safes.map((s) => (
            <Card key={s.id} className="p-5">
              <div className="mb-3 flex items-start justify-between">
                <div className="flex items-center gap-2.5">
                  <span className="text-lg" style={{ color: "#f59e0b" }}>
                    ◉
                  </span>
                  <div>
                    <div className="font-medium text-[var(--color-text)]">{s.name}</div>
                    <div className="text-xs text-[var(--color-muted)]">
                      {s.karat ? `${s.karat}k · ` : ""}
                      {money(s.price_per_gram, s.currency?.symbol)}
                      {t("acc.perGram")}
                    </div>
                  </div>
                </div>
                <div className="flex gap-1">
                  <button
                    onClick={() => openEditSafe(s)}
                    className="rounded-lg px-2 py-1 text-xs text-[var(--color-muted)] hover:bg-[var(--color-hover)] hover:text-[var(--color-text)] cursor-pointer"
                  >
                    {t("common.edit")}
                  </button>
                  <button
                    onClick={() => removeSafe(s)}
                    className="rounded-lg px-2 py-1 text-xs text-red-400 hover:bg-red-500/10 cursor-pointer"
                  >
                    {t("common.delete")}
                  </button>
                </div>
              </div>
              <div className="flex items-end justify-between">
                <span className="text-2xl font-semibold text-[var(--color-text)]">{fmtGrams(s.grams)}</span>
                <span className="text-sm text-[var(--color-muted)]">
                  {t("acc.value")}: {money(s.value, s.currency?.symbol)}
                </span>
              </div>
            </Card>
          ))}
          {safes.length === 0 && (
            <Card className="p-10 text-center text-sm text-[var(--color-muted)] md:col-span-2 lg:col-span-3">
              {t("acc.noSafes")}
            </Card>
          )}
        </div>
      </div>

      {/* Account modal */}
      <Modal open={acctOpen} onClose={() => setAcctOpen(false)} title={editAcct ? t("acc.editBankTitle") : t("acc.addBankTitle")}>
        <form onSubmit={saveAcct} className="space-y-4">
          <Field label={t("acc.fName")}>
            <Input value={acctForm.name} onChange={(e) => setAcctForm((f) => ({ ...f, name: e.target.value }))} required />
          </Field>
          <Field label={t("acc.fBank")}>
            <Input value={acctForm.bank_name} onChange={(e) => setAcctForm((f) => ({ ...f, bank_name: e.target.value }))} />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label={t("acc.fCurrency")}>
              <Select
                value={acctForm.currency_id}
                onChange={(e) => setAcctForm((f) => ({ ...f, currency_id: e.target.value }))}
                required
              >
                {currencies.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.code}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label={t("acc.fBalance")}>
              <Input
                type="number"
                step="0.01"
                value={acctForm.balance}
                onChange={(e) => setAcctForm((f) => ({ ...f, balance: e.target.value }))}
                required
              />
            </Field>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="ghost" onClick={() => setAcctOpen(false)}>
              {t("common.cancel")}
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? t("common.saving") : t("common.save")}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Gold safe modal */}
      <Modal open={safeOpen} onClose={() => setSafeOpen(false)} title={editSafe ? t("acc.editSafeTitle") : t("acc.addSafeTitle")}>
        <form onSubmit={saveSafe} className="space-y-4">
          <Field label={t("acc.fName")}>
            <Input value={safeForm.name} onChange={(e) => setSafeForm((f) => ({ ...f, name: e.target.value }))} required />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label={t("acc.fGrams")}>
              <Input
                type="number"
                step="0.001"
                min="0"
                value={safeForm.grams}
                onChange={(e) => setSafeForm((f) => ({ ...f, grams: e.target.value }))}
                required
              />
            </Field>
            <Field label={t("acc.fKarat")}>
              <Input
                type="number"
                min="1"
                max="24"
                value={safeForm.karat}
                onChange={(e) => setSafeForm((f) => ({ ...f, karat: e.target.value }))}
              />
            </Field>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Field label={t("acc.fCurrency")}>
              <Select
                value={safeForm.currency_id}
                onChange={(e) => setSafeForm((f) => ({ ...f, currency_id: e.target.value }))}
                required
              >
                {currencies.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.code}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label={t("acc.fPrice")}>
              <Input
                type="number"
                step="0.01"
                min="0"
                value={safeForm.price_per_gram}
                onChange={(e) => setSafeForm((f) => ({ ...f, price_per_gram: e.target.value }))}
                required
              />
            </Field>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="ghost" onClick={() => setSafeOpen(false)}>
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
