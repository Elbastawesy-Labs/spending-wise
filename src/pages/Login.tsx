import { useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useI18n } from "../i18n/I18nContext";
import { Button, Field, Input, LangToggle } from "../components/ui";
import { AxiosError } from "axios";

export default function Login() {
  const { login } = useAuth();
  const { t } = useI18n();
  const [email, setEmail] = useState("demo@example.com");
  const [password, setPassword] = useState("password");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await login(email, password);
    } catch (err) {
      const ax = err as AxiosError<{ message?: string }>;
      setError(ax.response?.data?.message ?? t("login.error"));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center p-4">
      <div className="w-full max-w-sm">
        <div className="mb-4 flex justify-center">
          <LangToggle />
        </div>
        <div className="mb-8 text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-[var(--color-brand)] to-[var(--color-brand-2)] text-2xl font-bold text-white shadow-lg shadow-indigo-500/30">
            ₿
          </div>
          <h1 className="text-2xl font-semibold text-[var(--color-text)]">{t("login.title")}</h1>
          <p className="mt-1 text-sm text-[var(--color-muted)]">{t("login.subtitle")}</p>
        </div>

        <form
          onSubmit={submit}
          className="space-y-4 rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)]/80 p-6 shadow-xl backdrop-blur"
        >
          {error && (
            <div className="rounded-xl border border-red-500/20 bg-red-500/10 px-3 py-2 text-sm text-red-400">
              {error}
            </div>
          )}
          <Field label={t("auth.email")}>
            <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
          </Field>
          <Field label={t("auth.password")}>
            <Input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </Field>
          <Button type="submit" className="w-full" disabled={loading}>
            {loading ? t("login.submitting") : t("login.submit")}
          </Button>
          <p className="text-center text-sm text-[var(--color-muted)]">
            {t("login.noAccount")}{" "}
            <Link to="/register" className="text-[var(--color-brand)] hover:underline">
              {t("login.createOne")}
            </Link>
          </p>
        </form>
        <p className="mt-4 text-center text-xs text-[var(--color-muted)]">{t("login.demo")}</p>
      </div>
    </div>
  );
}
