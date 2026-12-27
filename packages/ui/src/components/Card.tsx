import React from "react";

export interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  muted?: boolean;
}

export const Card: React.FC<CardProps> = ({ muted, className = "", children, ...rest }) => (
  <div className={`shms-card ${muted ? "shms-card--muted" : ""} ${className}`.trim()} {...rest}>
    {children}
  </div>
);

export const CardHeader: React.FC<{
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  action?: React.ReactNode;
}> = ({ title, subtitle, action }) => (
  <div className="shms-card__header">
    <div>
      <h2 className="shms-card__title">{title}</h2>
      {subtitle && <p className="shms-card__subtitle">{subtitle}</p>}
    </div>
    {action}
  </div>
);

export const StatCard: React.FC<{
  label: string;
  value: string | number;
  delta?: string;
  icon?: React.ReactNode;
}> = ({ label, value, delta, icon }) => (
  <Card className="shms-stat">
    <div className="shms-stat__top">
      <span className="shms-stat__label">{label}</span>
      {icon && <span className="shms-stat__icon" aria-hidden="true">{icon}</span>}
    </div>
    <div className="shms-stat__value">{value}</div>
    {delta && <div className="shms-stat__delta">{delta}</div>}
  </Card>
);
