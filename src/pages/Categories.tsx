import { useEffect, useState } from "react";
import { api } from "../lib/api";
import type { Category } from "../types";
import { Button, Card, Field, Input, Modal, Spinner } from "../components/ui";
import { useI18n } from "../i18n/I18nContext";
import { useFeedback } from "../context/FeedbackContext";

const PALETTE = [
  "#6366f1", "#8b5cf6", "#ec4899", "#ef4444", "#f59e0b",
  "#22c55e", "#06b6d4", "#3b82f6", "#14b8a6", "#a855f7",
];

const emptyForm = { name: "", color: PALETTE[0] };

export default function Categories() {
  const { t } = useI18n();
  const { confirm } = useFeedback();
  const [items, setItems] = useState<Category[] | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Category | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);

  const load = () => api.get<Category[]>("/categories").then((res) => setItems(res.data));

  useEffect(() => {
    load();
  }, []);

  const openAdd = () => {
    setEditing(null);
    setForm(emptyForm);
    setModalOpen(true);
  };

  const openEdit = (c: Category) => {
    setEditing(c);
    setForm({ name: c.name, color: c.color });
    setModalOpen(true);
  };

  const save = async (ev: React.FormEvent) => {
    ev.preventDefault();
    setSaving(true);
    try {
      if (editing) {
        await api.put(`/categories/${editing.id}`, form);
      } else {
        await api.post("/categories", form);
      }
      setModalOpen(false);
      load();
    } finally {
      setSaving(false);
    }
  };

  const remove = async (c: Category) => {
    if (!(await confirm({ message: t("cat.confirmDelete", { name: c.name }), danger: true, confirmLabel: t("common.delete") }))) return;
    await api.delete(`/categories/${c.id}`);
    load();
  };

  if (!items) return <Spinner />;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-[var(--color-text)]">{t("cat.title")}</h1>
          <p className="text-sm text-[var(--color-muted)]">{t("cat.subtitle")}</p>
        </div>
        <Button onClick={openAdd}>{t("cat.add")}</Button>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((c) => (
          <Card key={c.id} className="flex items-center justify-between p-5">
            <div className="flex items-center gap-3">
              <span
                className="flex h-11 w-11 items-center justify-center rounded-xl text-lg font-bold"
                style={{ background: c.color + "22", color: c.color }}
              >
                {c.name[0]?.toUpperCase()}
              </span>
              <div>
                <div className="font-medium text-[var(--color-text)]">{c.name}</div>
                <div className="text-xs text-[var(--color-muted)]">
                  {t("cat.count", { count: c.expenses_count ?? 0 })}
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
        {items.length === 0 && (
          <Card className="p-10 text-center text-sm text-[var(--color-muted)] sm:col-span-2 lg:col-span-3">
            {t("cat.none")}
          </Card>
        )}
      </div>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? t("cat.editTitle") : t("cat.addTitle")}
      >
        <form onSubmit={save} className="space-y-4">
          <Field label={t("cat.fName")}>
            <Input
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              required
            />
          </Field>
          <Field label={t("cat.fColor")}>
            <div className="flex flex-wrap gap-2 pt-1">
              {PALETTE.map((color) => (
                <button
                  key={color}
                  type="button"
                  onClick={() => setForm((f) => ({ ...f, color }))}
                  className="h-8 w-8 rounded-full transition cursor-pointer"
                  style={{
                    background: color,
                    outline: form.color === color ? "2px solid var(--color-text)" : "none",
                    outlineOffset: 2,
                  }}
                  aria-label={color}
                />
              ))}
            </div>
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
