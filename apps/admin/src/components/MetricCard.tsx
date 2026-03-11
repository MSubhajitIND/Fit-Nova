import type { ReactNode } from "react";

type MetricCardProps = {
  label: string;
  value: number;
  delta?: string;
  icon: ReactNode;
  tone: "blue" | "amber" | "violet" | "mint";
};

export const MetricCard = ({ label, value, delta, icon, tone }: MetricCardProps) => (
  <div className={`metric-card tone-${tone}`}>
    <div>
      <span>{label}</span>
      <strong>{value.toLocaleString()}</strong>
      {delta ? <small>{delta}</small> : null}
    </div>
    <div className="metric-icon">{icon}</div>
  </div>
);
