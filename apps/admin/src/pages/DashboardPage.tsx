import { useMemo, useState } from "react";

import { MetricCard } from "../components/MetricCard";
import {
  ExerciseIcon,
  MealsIcon,
  PulseIcon,
  RevenueIcon,
  UsersIcon
} from "../components/Icons";
import type { DashboardData } from "../types";

type DashboardPageProps = {
  dashboard: DashboardData | null;
};

export const DashboardPage = ({ dashboard }: DashboardPageProps) => {
  if (!dashboard) {
    return <section className="panel empty-state">No data</section>;
  }

  const metrics = dashboard.metrics;
  const [period, setPeriod] = useState<"weekly" | "monthly">("weekly");
  const [hoverIndex, setHoverIndex] = useState<number | null>(null);

  const series = useMemo(() => {
    const weekly = [
      Math.max(metrics.users || 0, 4),
      Math.max(metrics.meals || 0, 8),
      Math.max(metrics.exercises || 0, 10),
      Math.max(metrics.subscriptions || 0, 6),
      Math.max(metrics.programs || 0, 7),
      Math.max(metrics.revenueInr / 50 || 0, 5),
      Math.max(metrics.averageBmi || 0, 4)
    ];
    const monthly = [12, 18, 22, 16, 24, 28, 32, 26, 30, 22, 27, 34];

    return period === "weekly" ? weekly : monthly;
  }, [metrics, period]);

  const labels =
    period === "weekly"
      ? ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]
      : ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

  const maxValue = Math.max(...series, 1);
  const points = series
    .map((value, index) => {
      const x = (index / Math.max(series.length - 1, 1)) * 100;
      const y = 100 - (value / maxValue) * 82;
      return `${x},${y}`;
    })
    .join(" ");

  const activeIndex = hoverIndex ?? series.length - 1;
  const activeValue = series[activeIndex];
  const activeLabel = labels[activeIndex];

  return (
    <section className="stack">
      <section className="metric-grid">
        <MetricCard
          label="Total Users"
          value={metrics.users}
          delta="+12% vs last month"
          icon={<UsersIcon className="icon" />}
          tone="blue"
        />
        <MetricCard
          label="Meals Published"
          value={metrics.meals}
          delta="Published"
          icon={<MealsIcon className="icon" />}
          tone="amber"
        />
        <MetricCard
          label="Exercise Tutorials"
          value={metrics.exercises}
          delta="Published"
          icon={<ExerciseIcon className="icon" />}
          tone="violet"
        />
        <MetricCard
          label="Revenue (INR)"
          value={metrics.revenueInr}
          delta={`${metrics.subscriptions} active subscriptions`}
          icon={<RevenueIcon className="icon" />}
          tone="mint"
        />
      </section>

      <section className="dashboard-grid">
        <article className="panel chart-panel">
          <div className="section-header">
            <div>
              <p className="eyebrow">Platform Performance</p>
              <h3>Weekly activity</h3>
            </div>
            <div className="chart-tabs">
              <button
                className={period === "weekly" ? "tab-chip active" : "tab-chip"}
                onClick={() => setPeriod("weekly")}
                type="button"
              >
                Weekly
              </button>
              <button
                className={period === "monthly" ? "tab-chip active" : "tab-chip"}
                onClick={() => setPeriod("monthly")}
                type="button"
              >
                Monthly
              </button>
            </div>
          </div>

          <div className="chart-summary">
            <strong>{activeLabel}</strong>
            <span>{activeValue.toFixed(0)} activity score</span>
          </div>

          <div className="interactive-chart">
            <svg className="chart-svg" viewBox="0 0 100 100" preserveAspectRatio="none">
              <defs>
                <linearGradient id="chartStroke" x1="0%" x2="100%" y1="0%" y2="0%">
                  <stop offset="0%" stopColor="#78a8ff" />
                  <stop offset="100%" stopColor="#377dff" />
                </linearGradient>
                <linearGradient id="chartFill" x1="0%" x2="0%" y1="0%" y2="100%">
                  <stop offset="0%" stopColor="rgba(120,168,255,0.30)" />
                  <stop offset="100%" stopColor="rgba(120,168,255,0.02)" />
                </linearGradient>
              </defs>
              <polyline className="chart-area" fill="url(#chartFill)" points={`0,100 ${points} 100,100`} />
              <polyline className="chart-line" points={points} />
            </svg>

            <div className="chart-points">
              {series.map((value, index) => (
                <button
                  key={labels[index]}
                  className={activeIndex === index ? "chart-point active" : "chart-point"}
                  onMouseEnter={() => setHoverIndex(index)}
                  onMouseLeave={() => setHoverIndex(null)}
                  type="button"
                >
                  <span className="chart-point-value">{value.toFixed(0)}</span>
                  <span className="chart-point-dot" />
                  <span className="chart-point-label">{labels[index]}</span>
                </button>
              ))}
            </div>
          </div>
        </article>

        <article className="panel quick-panel">
          <div className="section-header">
            <div>
              <p className="eyebrow">Quick Snapshot</p>
              <h3>Summary</h3>
            </div>
          </div>
          <div className="quick-list">
            <div className="quick-item">
              <div className="quick-icon tone-blue">
                <UsersIcon className="icon-sm" />
              </div>
              <div>
                <strong>Free users</strong>
                <p>{metrics.freeUsers} free users</p>
              </div>
            </div>
            <div className="quick-item">
              <div className="quick-icon tone-violet">
                <PulseIcon className="icon-sm" />
              </div>
              <div>
                <strong>Average BMI</strong>
                <p>{metrics.averageBmi ?? 0} average BMI</p>
              </div>
            </div>
            <div className="quick-item">
              <div className="quick-icon tone-mint">
                <RevenueIcon className="icon-sm" />
              </div>
              <div>
                <strong>Workout programs</strong>
                <p>{metrics.programs ?? 0} programs</p>
              </div>
            </div>
          </div>
        </article>
      </section>

      <section className="insight-grid">
        <article className="panel insight-panel">
          <div className="section-header">
            <div>
              <p className="eyebrow">Recent Users</p>
              <h3>Recent users</h3>
            </div>
          </div>
          <div className="activity-list">
            {dashboard.recentUsers.map((user) => (
              <div className="activity-row" key={user.id}>
                <div>
                  <strong>{user.name}</strong>
                  <p>{user.email}</p>
                </div>
                <span>{user.subscriptionStatus}</span>
              </div>
            ))}
          </div>
        </article>

        <article className="panel insight-panel">
          <div className="section-header">
            <div>
              <p className="eyebrow">Recent Payments</p>
              <h3>Recent payments</h3>
            </div>
          </div>
          <div className="activity-list">
            {dashboard.recentPayments.map((payment) => (
              <div className="activity-row" key={payment.id}>
                <div>
                  <strong>{payment.userName}</strong>
                  <p>{payment.planCode}</p>
                </div>
                <span>INR {Math.round(payment.amountPaise / 100)}</span>
              </div>
            ))}
          </div>
        </article>
      </section>
    </section>
  );
};
