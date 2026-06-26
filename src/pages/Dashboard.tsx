import { useEffect, useState } from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { api } from "../lib/api";
import type { DashboardData } from "../types";
import { Card, Spinner } from "../components/ui";
import { money, formatDate } from "../lib/format";
import { useI18n } from "../i18n/I18nContext";
import { useTheme } from "../context/ThemeContext";
import { useCurrencies } from "../context/CurrencyContext";

function StatCard({
  label,
  value,
  sub,
  accent,
}: {
  label: string;
  value: string;
  sub?: React.ReactNode;
  accent: string;
}) {
  return (
    <Card className="p-5">
      <div className="flex items-start justify-between">
        <span className="text-xs font-medium uppercase tracking-wide text-[var(--color-muted)]">
          {label}
        </span>
        <span className="h-2 w-2 rounded-full" style={{ background: accent }} />
      </div>
      <div className="mt-3 text-2xl font-semibold text-[var(--color-text)]">{value}</div>
      {sub && <div className="mt-1 text-xs text-[var(--color-muted)]">{sub}</div>}
    </Card>
  );
}

export default function Dashboard() {
  const { t } = useI18n();
  const { baseSymbol } = useCurrencies();
  const { theme } = useTheme();
  const dark = theme === "dark";
  const axisColor = dark ? "#8b94b8" : "#6b7280";
  const cursorFill = dark ? "rgba(255,255,255,0.04)" : "rgba(17,24,39,0.05)";
  const tooltipStyle = {
    background: dark ? "#141a2e" : "#ffffff",
    border: `1px solid ${dark ? "#283154" : "#e5e7eb"}`,
    borderRadius: 12,
    color: dark ? "#e7eaf6" : "#111827",
    fontSize: 12,
  };

  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get<DashboardData>("/dashboard")
      .then((res) => setData(res.data))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <Spinner />;
  if (!data) return null;

  const { summary, monthly_trend, category_breakdown, daily_this_month, recent } = data;
  const change = summary.change_percent;
  const trendData = monthly_trend.map((m) => ({ ...m, month: t(`month.${m.month}`) }));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-[var(--color-text)]">{t("dash.title")}</h1>
        <p className="text-sm text-[var(--color-muted)]">{t("dash.subtitle")}</p>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard
          label={t("dash.thisMonth")}
          value={money(summary.this_month, baseSymbol)}
          accent="#6366f1"
          sub={
            change === null ? (
              t("dash.noPrior")
            ) : (
              <span className={change >= 0 ? "text-red-400" : "text-emerald-400"}>
                {change >= 0 ? "▲" : "▼"} {Math.abs(change)}% {t("dash.vsLastMonth")}
              </span>
            )
          }
        />
        <StatCard
          label={t("dash.lastMonth")}
          value={money(summary.last_month, baseSymbol)}
          accent="#8b5cf6"
          sub={t("dash.totalSpent")}
        />
        <StatCard
          label={t("dash.avgPerDay")}
          value={money(summary.avg_per_day, baseSymbol)}
          accent="#06b6d4"
          sub={t("dash.thisMonthLabel")}
        />
        <StatCard
          label={t("dash.transactions")}
          value={String(summary.count_this_month)}
          accent="#22c55e"
          sub={t("dash.thisMonthLabel")}
        />
      </div>

      {/* Charts row */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {/* Daily spend area chart */}
        <Card className="p-5 lg:col-span-2">
          <h3 className="mb-4 text-sm font-semibold text-[var(--color-text)]">{t("dash.dailySpending")}</h3>
          <ResponsiveContainer width="100%" height={260}>
            <AreaChart data={daily_this_month} margin={{ left: -18, right: 8, top: 4 }}>
              <defs>
                <linearGradient id="spendGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#6366f1" stopOpacity={0.5} />
                  <stop offset="100%" stopColor="#6366f1" stopOpacity={0} />
                </linearGradient>
              </defs>
              <XAxis dataKey="day" tick={{ fill: axisColor, fontSize: 11 }} tickLine={false} axisLine={false} />
              <YAxis tick={{ fill: axisColor, fontSize: 11 }} tickLine={false} axisLine={false} />
              <Tooltip
                contentStyle={tooltipStyle}
                formatter={(v) => [money(Number(v), baseSymbol), t("dash.spent")]}
                labelFormatter={(l) => `${t("dash.day")} ${l}`}
              />
              <Area
                type="monotone"
                dataKey="total"
                stroke="#8b5cf6"
                strokeWidth={2}
                fill="url(#spendGrad)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </Card>

        {/* Category donut */}
        <Card className="p-5">
          <h3 className="mb-4 text-sm font-semibold text-[var(--color-text)]">{t("dash.byCategory")}</h3>
          {category_breakdown.length === 0 ? (
            <p className="py-16 text-center text-sm text-[var(--color-muted)]">{t("dash.noData")}</p>
          ) : (
            <>
              <ResponsiveContainer width="100%" height={180}>
                <PieChart>
                  <Pie
                    data={category_breakdown}
                    dataKey="total"
                    nameKey="name"
                    innerRadius={50}
                    outerRadius={75}
                    paddingAngle={2}
                    stroke="none"
                  >
                    {category_breakdown.map((c) => (
                      <Cell key={c.name} fill={c.color} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={tooltipStyle} formatter={(v) => money(Number(v), baseSymbol)} />
                </PieChart>
              </ResponsiveContainer>
              <div className="mt-3 space-y-2">
                {category_breakdown.slice(0, 5).map((c) => (
                  <div key={c.name} className="flex items-center justify-between text-sm">
                    <span className="flex items-center gap-2 text-[var(--color-muted)]">
                      <span className="h-2.5 w-2.5 rounded-full" style={{ background: c.color }} />
                      {c.name}
                    </span>
                    <span className="font-medium text-[var(--color-text)]">{money(c.total, baseSymbol)}</span>
                  </div>
                ))}
              </div>
            </>
          )}
        </Card>
      </div>

      {/* Bottom row: trend + recent */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card className="p-5 lg:col-span-2">
          <h3 className="mb-4 text-sm font-semibold text-[var(--color-text)]">{t("dash.monthlyTrend")}</h3>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={trendData} margin={{ left: -18, right: 8, top: 4 }}>
              <XAxis dataKey="month" tick={{ fill: axisColor, fontSize: 11 }} tickLine={false} axisLine={false} />
              <YAxis tick={{ fill: axisColor, fontSize: 11 }} tickLine={false} axisLine={false} />
              <Tooltip
                contentStyle={tooltipStyle}
                cursor={{ fill: cursorFill }}
                formatter={(v) => [money(Number(v), baseSymbol), t("dash.spent")]}
              />
              <Bar dataKey="total" radius={[6, 6, 0, 0]} fill="#6366f1" />
            </BarChart>
          </ResponsiveContainer>
        </Card>

        <Card className="p-5">
          <h3 className="mb-4 text-sm font-semibold text-[var(--color-text)]">{t("dash.recent")}</h3>
          <div className="space-y-3">
            {recent.length === 0 && (
              <p className="text-sm text-[var(--color-muted)]">{t("dash.nothingYet")}</p>
            )}
            {recent.map((e) => (
              <div key={e.id} className="flex items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-3">
                  <span
                    className="h-9 w-9 shrink-0 rounded-xl"
                    style={{ background: (e.category?.color ?? "#94a3b8") + "33" }}
                  />
                  <div className="min-w-0">
                    <div className="truncate text-sm font-medium text-[var(--color-text)]">{e.description}</div>
                    <div className="text-xs text-[var(--color-muted)]">
                      {e.category?.name ?? t("common.uncategorized")} · {formatDate(e.date)}
                    </div>
                  </div>
                </div>
                <span className="shrink-0 text-sm font-semibold text-[var(--color-text)]">
                  {money(e.amount, e.account?.currency?.symbol ?? baseSymbol)}
                </span>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}
