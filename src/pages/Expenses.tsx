import { useEffect, useState, useCallback } from "react";
import { api } from "../lib/api";
import type { Account, Category, Expense, Paginated } from "../types";
import { Button, Card, Field, Input, Modal, Select, Spinner } from "../components/ui";
import { money, formatDate, todayISO } from "../lib/format";
import { useI18n } from "../i18n/I18nContext";
import { useCurrencies } from "../context/CurrencyContext";
import { useFeedback } from "../context/FeedbackContext";

const emptyForm = {
  amount: "",
  description: "",
  date: todayISO(),
  category_id: "",
  account_id: "",
  notes: "",
};

export default function Expenses() {
  const { t } = useI18n();
  const { baseSymbol } = useCurrencies();
  const { confirm } = useFeedback();
  const [page, setPage] = useState<Paginated<Expense> | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({ search: "", category_id: "" });
  const [pageNum, setPageNum] = useState(1);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Expense | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    const params: Record<string, string | number> = { page: pageNum };
    if (filters.search) params.search = filters.search;
    if (filters.category_id) params.category_id = filters.category_id;
    const res = await api.get<Paginated<Expense>>("/expenses", { params });
    setPage(res.data);
    setLoading(false);
  }, [pageNum, filters]);

  useEffect(() => {
    api.get<Category[]>("/categories").then((res) => setCategories(res.data));
    api.get<Account[]>("/accounts").then((res) => setAccounts(res.data));
  }, []);

  useEffect(() => {
    const t = setTimeout(load, 250);
    return () => clearTimeout(t);
  }, [load]);

  const openAdd = () => {
    setEditing(null);
    setForm(emptyForm);
    setModalOpen(true);
  };

  const openEdit = (e: Expense) => {
    setEditing(e);
    setForm({
      amount: String(e.amount),
      description: e.description,
      date: e.date.slice(0, 10),
      category_id: e.category_id ? String(e.category_id) : "",
      account_id: e.account_id ? String(e.account_id) : "",
      notes: e.notes ?? "",
    });
    setModalOpen(true);
  };

  const save = async (ev: React.FormEvent) => {
    ev.preventDefault();
    setSaving(true);
    const payload = {
      amount: Number(form.amount),
      description: form.description,
      date: form.date,
      category_id: form.category_id ? Number(form.category_id) : null,
      account_id: form.account_id ? Number(form.account_id) : null,
      notes: form.notes || null,
    };
    try {
      if (editing) {
        await api.put(`/expenses/${editing.id}`, payload);
      } else {
        await api.post("/expenses", payload);
      }
      setModalOpen(false);
      load();
      // refresh account balances shown elsewhere
      api.get<Account[]>("/accounts").then((res) => setAccounts(res.data));
    } finally {
      setSaving(false);
    }
  };

  const remove = async (e: Expense) => {
    if (!(await confirm({ message: t("exp.confirmDelete", { name: e.description }), danger: true, confirmLabel: t("common.delete") }))) return;
    await api.delete(`/expenses/${e.id}`);
    load();
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-[var(--color-text)]">{t("exp.title")}</h1>
          <p className="text-sm text-[var(--color-muted)]">
            {page ? t("exp.total", { count: page.total }) : t("exp.loading")}
          </p>
        </div>
        <Button onClick={openAdd}>{t("exp.add")}</Button>
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-3 sm:flex-row">
        <Input
          placeholder={t("exp.search")}
          value={filters.search}
          onChange={(e) => {
            setPageNum(1);
            setFilters((f) => ({ ...f, search: e.target.value }));
          }}
          className="sm:max-w-xs"
        />
        <Select
          value={filters.category_id}
          onChange={(e) => {
            setPageNum(1);
            setFilters((f) => ({ ...f, category_id: e.target.value }));
          }}
          className="sm:max-w-[200px]"
        >
          <option value="">{t("exp.allCategories")}</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </Select>
      </div>

      <Card className="overflow-hidden">
        {loading ? (
          <Spinner />
        ) : !page || page.data.length === 0 ? (
          <p className="py-16 text-center text-sm text-[var(--color-muted)]">{t("exp.none")}</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[var(--color-border)] text-start text-xs uppercase tracking-wide text-[var(--color-muted)]">
                  <th className="px-5 py-3 font-medium">{t("exp.colDescription")}</th>
                  <th className="px-5 py-3 font-medium">{t("exp.colCategory")}</th>
                  <th className="px-5 py-3 font-medium">{t("exp.colDate")}</th>
                  <th className="px-5 py-3 text-end font-medium">{t("exp.colAmount")}</th>
                  <th className="px-5 py-3"></th>
                </tr>
              </thead>
              <tbody>
                {page.data.map((e) => (
                  <tr
                    key={e.id}
                    className="border-b border-[var(--color-border)]/50 transition hover:bg-[var(--color-hover)]"
                  >
                    <td className="px-5 py-3 font-medium text-[var(--color-text)]">{e.description}</td>
                    <td className="px-5 py-3">
                      {e.category ? (
                        <span
                          className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs"
                          style={{ background: e.category.color + "22", color: e.category.color }}
                        >
                          <span className="h-1.5 w-1.5 rounded-full" style={{ background: e.category.color }} />
                          {e.category.name}
                        </span>
                      ) : (
                        <span className="text-[var(--color-muted)]">—</span>
                      )}
                    </td>
                    <td className="px-5 py-3 text-[var(--color-muted)]">{formatDate(e.date)}</td>
                    <td className="px-5 py-3 text-end">
                      <div className="font-semibold text-[var(--color-text)]">
                        {money(e.amount, e.account?.currency?.symbol ?? baseSymbol)}
                      </div>
                      {e.account && (
                        <div className="text-xs text-[var(--color-muted)]">{e.account.name}</div>
                      )}
                    </td>
                    <td className="px-5 py-3 text-end whitespace-nowrap">
                      <button
                        onClick={() => openEdit(e)}
                        className="rounded-lg px-2 py-1 text-xs text-[var(--color-muted)] hover:bg-[var(--color-hover)] hover:text-[var(--color-text)] cursor-pointer"
                      >
                        {t("common.edit")}
                      </button>
                      <button
                        onClick={() => remove(e)}
                        className="rounded-lg px-2 py-1 text-xs text-red-400 hover:bg-red-500/10 cursor-pointer"
                      >
                        {t("common.delete")}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* Pagination */}
      {page && page.last_page > 1 && (
        <div className="flex items-center justify-between">
          <span className="text-sm text-[var(--color-muted)]">
            {t("exp.pageOf", { current: page.current_page, last: page.last_page })}
          </span>
          <div className="flex gap-2">
            <Button
              variant="subtle"
              disabled={page.current_page <= 1}
              onClick={() => setPageNum((n) => n - 1)}
            >
              {t("exp.prev")}
            </Button>
            <Button
              variant="subtle"
              disabled={page.current_page >= page.last_page}
              onClick={() => setPageNum((n) => n + 1)}
            >
              {t("exp.next")}
            </Button>
          </div>
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? t("exp.editTitle") : t("exp.addTitle")}
      >
        <form onSubmit={save} className="space-y-4">
          <Field label={t("exp.fDescription")}>
            <Input
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              required
            />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label={t("exp.fAmount")}>
              <Input
                type="number"
                step="0.01"
                min="0.01"
                value={form.amount}
                onChange={(e) => setForm((f) => ({ ...f, amount: e.target.value }))}
                required
              />
            </Field>
            <Field label={t("exp.fDate")}>
              <Input
                type="date"
                value={form.date}
                onChange={(e) => setForm((f) => ({ ...f, date: e.target.value }))}
                required
              />
            </Field>
          </div>
          <Field label={t("exp.fCategory")}>
            <Select
              value={form.category_id}
              onChange={(e) => setForm((f) => ({ ...f, category_id: e.target.value }))}
            >
              <option value="">{t("common.uncategorized")}</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </Select>
          </Field>
          <Field label={t("exp.fAccount")}>
            <Select
              value={form.account_id}
              onChange={(e) => setForm((f) => ({ ...f, account_id: e.target.value }))}
            >
              <option value="">{t("exp.noAccount")}</option>
              {accounts.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name} ({a.currency?.code})
                </option>
              ))}
            </Select>
          </Field>
          <Field label={t("exp.fNotes")}>
            <Input
              value={form.notes}
              onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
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
