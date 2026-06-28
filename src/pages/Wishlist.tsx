import { useEffect, useState } from "react";
import { api } from "../lib/api";
import type { WishlistItem } from "../types";
import { Button, Card, Field, Input, Modal, Select, Spinner } from "../components/ui";
import { useI18n } from "../i18n/I18nContext";
import { useCurrencies } from "../context/CurrencyContext";
import { useFeedback } from "../context/FeedbackContext";
import { money, formatDate } from "../lib/format";

const emptyForm = { name: "", currency_id: "", price: "", monthly_saving: "", saved_amount: "" };

function WishImage({ item }: { item: WishlistItem }) {
  const [failed, setFailed] = useState(false);
  return (
    <div className="relative flex h-40 w-full items-center justify-center overflow-hidden rounded-xl bg-[var(--color-hover)]">
      <span className="text-3xl text-[var(--color-muted)]">♡</span>
      {item.image_url && !failed && (
        <img
          src={item.image_url}
          alt={item.name}
          onError={() => setFailed(true)}
          className="absolute inset-0 h-full w-full object-cover"
        />
      )}
    </div>
  );
}

export default function Wishlist() {
  const { t } = useI18n();
  const { currencies } = useCurrencies();
  const { confirm, toast } = useFeedback();

  const [items, setItems] = useState<WishlistItem[] | null>(null);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<WishlistItem | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);
  const [busy, setBusy] = useState<number | null>(null);

  const load = () => api.get<WishlistItem[]>("/wishlist-items").then((res) => setItems(res.data));

  useEffect(() => {
    load();
  }, []);

  const symbolOf = (currencyId: string | number) =>
    currencies.find((c) => c.id === Number(currencyId))?.symbol ?? "";

  const openAdd = () => {
    if (currencies.length === 0) return toast(t("acc.needCurrency"), "info");
    setEditing(null);
    setForm({ ...emptyForm, currency_id: String(currencies[0].id) });
    setImageFile(null);
    setOpen(true);
  };
  const openEdit = (w: WishlistItem) => {
    setEditing(w);
    setForm({
      name: w.name,
      currency_id: String(w.currency_id),
      price: String(w.price),
      monthly_saving: String(w.monthly_saving),
      saved_amount: String(w.saved_amount),
    });
    setImageFile(null);
    setOpen(true);
  };

  const save = async (ev: React.FormEvent) => {
    ev.preventDefault();
    setSaving(true);
    const fd = new FormData();
    fd.append("name", form.name);
    fd.append("currency_id", form.currency_id);
    fd.append("price", form.price);
    fd.append("monthly_saving", form.monthly_saving || "0");
    fd.append("saved_amount", form.saved_amount || "0");
    if (imageFile) fd.append("image", imageFile);
    if (editing) fd.append("_method", "PUT");
    try {
      await api.post(editing ? `/wishlist-items/${editing.id}` : "/wishlist-items", fd);
      setOpen(false);
      load();
    } catch {
      toast(t("common.error"), "error");
    } finally {
      setSaving(false);
    }
  };

  const contribute = async (w: WishlistItem) => {
    setBusy(w.id);
    try {
      await api.post(`/wishlist-items/${w.id}/contribute`);
      load();
    } finally {
      setBusy(null);
    }
  };

  const remove = async (w: WishlistItem) => {
    if (!(await confirm({ message: t("wish.confirmDelete", { name: w.name }), danger: true, confirmLabel: t("common.delete") }))) return;
    await api.delete(`/wishlist-items/${w.id}`);
    load();
  };

  if (!items) return <Spinner />;

  // live estimate for the modal
  const sym = symbolOf(form.currency_id);
  const price = Number(form.price) || 0;
  const saved = Number(form.saved_amount) || 0;
  const monthly = Number(form.monthly_saving) || 0;
  const estMonths = monthly > 0 ? Math.ceil(Math.max(0, price - saved) / monthly) : null;

  const previewSrc = imageFile ? URL.createObjectURL(imageFile) : editing?.image_url ?? null;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-[var(--color-text)]">{t("wish.title")}</h1>
          <p className="text-sm text-[var(--color-muted)]">{t("wish.subtitle")}</p>
        </div>
        <Button onClick={openAdd}>{t("wish.add")}</Button>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((w) => {
          const s = w.currency?.symbol;
          return (
            <Card key={w.id} className="flex flex-col p-4">
              <WishImage item={w} />
              <div className="mt-3 flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="truncate font-medium text-[var(--color-text)]">{w.name}</div>
                  <div className="text-sm text-[var(--color-muted)]">{money(w.price, s)}</div>
                </div>
                <div className="flex shrink-0 gap-1">
                  <button
                    onClick={() => openEdit(w)}
                    className="rounded-lg px-2 py-1 text-xs text-[var(--color-muted)] hover:bg-[var(--color-hover)] hover:text-[var(--color-text)] cursor-pointer"
                  >
                    {t("common.edit")}
                  </button>
                  <button
                    onClick={() => remove(w)}
                    className="rounded-lg px-2 py-1 text-xs text-red-400 hover:bg-red-500/10 cursor-pointer"
                  >
                    {t("common.delete")}
                  </button>
                </div>
              </div>

              {/* progress */}
              <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-[var(--color-hover)]">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[var(--color-brand)] to-[var(--color-brand-2)] transition-all"
                  style={{ width: `${Math.min(w.percent, 100)}%` }}
                />
              </div>
              <div className="mt-2 flex justify-between text-xs text-[var(--color-muted)]">
                <span>{t("wish.savedOf", { saved: money(w.saved_amount, s), price: money(w.price, s) })}</span>
                <span>{w.percent}%</span>
              </div>

              {/* time estimate */}
              {!w.is_reached && w.months_needed !== null && (
                <div className="mt-1 flex justify-between text-xs text-[var(--color-muted)]">
                  <span>{t("wish.monthsLeft", { months: w.months_needed })}</span>
                  {w.target_date && <span>{t("wish.targetDate", { date: formatDate(w.target_date) })}</span>}
                </div>
              )}

              <div className="mt-4">
                {w.is_reached ? (
                  <div className="rounded-xl bg-emerald-500/10 py-2 text-center text-sm font-medium text-emerald-400">
                    {t("wish.reached")}
                  </div>
                ) : Number(w.monthly_saving) > 0 ? (
                  <Button onClick={() => contribute(w)} disabled={busy === w.id} className="w-full">
                    {busy === w.id ? t("common.saving") : t("wish.save", { amount: money(w.monthly_saving, s) })}
                  </Button>
                ) : (
                  <div className="rounded-xl bg-[var(--color-hover)] py-2 text-center text-xs text-[var(--color-muted)]">
                    {t("wish.estimateNoPlan")}
                  </div>
                )}
              </div>
            </Card>
          );
        })}
        {items.length === 0 && (
          <Card className="p-10 text-center text-sm text-[var(--color-muted)] sm:col-span-2 lg:col-span-3">
            {t("wish.none")}
          </Card>
        )}
      </div>

      <Modal open={open} onClose={() => setOpen(false)} title={editing ? t("wish.editTitle") : t("wish.addTitle")}>
        <form onSubmit={save} className="space-y-4">
          {/* image */}
          <div className="flex items-center gap-3">
            <div className="relative flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-[var(--color-hover)]">
              <span className="text-xl text-[var(--color-muted)]">♡</span>
              {previewSrc && (
                <img src={previewSrc} alt="" className="absolute inset-0 h-full w-full object-cover" />
              )}
            </div>
            <label className="cursor-pointer rounded-xl border border-[var(--color-border)] bg-[var(--color-hover)] px-3 py-2 text-sm text-[var(--color-text)] hover:bg-[var(--color-hover-2)]">
              {t("wish.pickImage")}
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => setImageFile(e.target.files?.[0] ?? null)}
              />
            </label>
          </div>

          <Field label={t("wish.fName")}>
            <Input value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} required />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label={t("wish.fPrice")}>
              <Input
                type="number"
                step="0.01"
                min="0.01"
                value={form.price}
                onChange={(e) => setForm((f) => ({ ...f, price: e.target.value }))}
                required
              />
            </Field>
            <Field label={t("wish.fCurrency")}>
              <Select value={form.currency_id} onChange={(e) => setForm((f) => ({ ...f, currency_id: e.target.value }))} required>
                {currencies.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.code}
                  </option>
                ))}
              </Select>
            </Field>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Field label={t("wish.fMonthly")}>
              <Input
                type="number"
                step="0.01"
                min="0"
                value={form.monthly_saving}
                onChange={(e) => setForm((f) => ({ ...f, monthly_saving: e.target.value }))}
              />
            </Field>
            <Field label={t("wish.fSaved")}>
              <Input
                type="number"
                step="0.01"
                min="0"
                value={form.saved_amount}
                onChange={(e) => setForm((f) => ({ ...f, saved_amount: e.target.value }))}
              />
            </Field>
          </div>

          {/* live estimate */}
          <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-hover)] px-3 py-2 text-sm text-[var(--color-muted)]">
            {estMonths !== null
              ? t("wish.estimate", { amount: money(monthly, sym), months: estMonths })
              : t("wish.estimateNoPlan")}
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
