import React from "react";
import { AlertCircle, Inbox, RefreshCw, Info, AlertTriangle, CheckCircle2 } from "lucide-react";
import { Button } from "./Button";

export const EmptyState: React.FC<{
  icon?: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
}> = ({ icon, title, description, action }) => (
  <div className="shms-state">
    <div className="shms-state__icon" aria-hidden="true">
      {icon ?? <Inbox size={22} />}
    </div>
    <h3 className="shms-state__title">{title}</h3>
    <p className="shms-state__desc">{description}</p>
    {action}
  </div>
);

export const LoadingState: React.FC<{ label?: string }> = ({ label = "Loading data…" }) => (
  <div className="shms-state" role="status" aria-live="polite">
    <div className="shms-spinner" aria-hidden="true" />
    <p className="shms-state__desc">{label}</p>
  </div>
);

export const ErrorState: React.FC<{
  title?: string;
  message: string;
  onRetry?: () => void;
}> = ({ title = "Something went wrong", message, onRetry }) => (
  <div className="shms-state" role="alert">
    <div className="shms-state__icon shms-state__icon--danger" aria-hidden="true">
      <AlertCircle size={22} />
    </div>
    <h3 className="shms-state__title">{title}</h3>
    <p className="shms-state__desc">{message}</p>
    {onRetry && (
      <Button variant="secondary" size="sm" onClick={onRetry}>
        <RefreshCw size={14} aria-hidden="true" /> Try again
      </Button>
    )}
  </div>
);

export const Alert: React.FC<{
  tone?: "info" | "warning" | "danger" | "success";
  children: React.ReactNode;
}> = ({ tone = "info", children }) => {
  const icon =
    tone === "danger" ? (
      <AlertCircle size={16} aria-hidden="true" style={{ flexShrink: 0, marginTop: 2 }} />
    ) : tone === "warning" ? (
      <AlertTriangle size={16} aria-hidden="true" style={{ flexShrink: 0, marginTop: 2 }} />
    ) : tone === "success" ? (
      <CheckCircle2 size={16} aria-hidden="true" style={{ flexShrink: 0, marginTop: 2 }} />
    ) : (
      <Info size={16} aria-hidden="true" style={{ flexShrink: 0, marginTop: 2 }} />
    );

  return (
    <div className={`shms-alert shms-alert--${tone}`} role={tone === "danger" ? "alert" : "status"}>
      {icon}
      <div style={{ flex: 1 }}>{children}</div>
    </div>
  );
};
