import React from "react";
import { CheckCircle2, Clock, XCircle, AlertTriangle, Info, Ban } from "lucide-react";

export type BadgeTone = "success" | "warning" | "danger" | "info" | "neutral" | "teal";

const STATUS_MAP: Record<string, { tone: BadgeTone; label: string; icon: React.ReactNode }> = {
  CONFIRMED: { tone: "success", label: "Confirmed", icon: <CheckCircle2 size={13} aria-hidden="true" /> },
  COMPLETED: { tone: "info", label: "Completed", icon: <CheckCircle2 size={13} aria-hidden="true" /> },
  CANCELLED: { tone: "neutral", label: "Cancelled", icon: <Ban size={13} aria-hidden="true" /> },
  NO_SHOW: { tone: "warning", label: "No-show", icon: <AlertTriangle size={13} aria-hidden="true" /> },
  PENDING: { tone: "warning", label: "Pending review", icon: <Clock size={13} aria-hidden="true" /> },
  APPROVED: { tone: "success", label: "Approved", icon: <CheckCircle2 size={13} aria-hidden="true" /> },
  REJECTED: { tone: "danger", label: "Rejected", icon: <XCircle size={13} aria-hidden="true" /> },
  ACTIVE: { tone: "success", label: "Active", icon: <CheckCircle2 size={13} aria-hidden="true" /> },
  DISABLED: { tone: "danger", label: "Inactive", icon: <Ban size={13} aria-hidden="true" /> },
  AVAILABLE: { tone: "success", label: "Available", icon: <CheckCircle2 size={13} aria-hidden="true" /> },
  RESERVED: { tone: "info", label: "Reserved", icon: <Clock size={13} aria-hidden="true" /> },
  BLOCKED: { tone: "neutral", label: "Blocked", icon: <Ban size={13} aria-hidden="true" /> },
  DUE: { tone: "warning", label: "Payment due", icon: <Clock size={13} aria-hidden="true" /> },
  PAID: { tone: "success", label: "Paid", icon: <CheckCircle2 size={13} aria-hidden="true" /> },
  VOID: { tone: "neutral", label: "Void", icon: <Ban size={13} aria-hidden="true" /> },
  SUCCEEDED: { tone: "success", label: "Succeeded", icon: <CheckCircle2 size={13} aria-hidden="true" /> },
  FAILED: { tone: "danger", label: "Failed", icon: <XCircle size={13} aria-hidden="true" /> }
};

export interface StatusBadgeProps {
  status: string;
  label?: string;
  tone?: BadgeTone;
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({ status, label, tone }) => {
  const mapped = STATUS_MAP[status.toUpperCase()];
  const finalTone = tone ?? mapped?.tone ?? "neutral";
  const finalLabel = label ?? mapped?.label ?? status;
  const icon = mapped?.icon ?? <Info size={13} aria-hidden="true" />;

  return (
    <span className={`shms-badge shms-badge--${finalTone}`}>
      {icon}
      <span>{finalLabel}</span>
    </span>
  );
};
