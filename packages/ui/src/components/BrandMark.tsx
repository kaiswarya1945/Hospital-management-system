import React from "react";
import { Activity } from "lucide-react";

export const BrandMark: React.FC<{ portalLabel?: string }> = ({ portalLabel }) => (
  <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
    <div
      style={{
        width: 34,
        height: 34,
        borderRadius: 10,
        background: "var(--color-primary-subtle)",
        border: "1px solid var(--color-accent)",
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        color: "var(--color-primary-hover)",
        flexShrink: 0
      }}
      aria-hidden="true"
    >
      <Activity size={18} strokeWidth={2.3} />
    </div>
    <div style={{ lineHeight: 1.15 }}>
      <div style={{ fontWeight: 700, fontSize: 15, color: "var(--color-text)" }}>
        Care<span style={{ color: "var(--color-primary)" }}>Point</span>
      </div>
      {portalLabel && (
        <div style={{ fontSize: 11, fontWeight: 600, color: "var(--color-text-secondary)", letterSpacing: "0.02em" }}>
          {portalLabel}
        </div>
      )}
    </div>
  </div>
);

export interface TabItem {
  value: string;
  label: string;
  count?: number;
}

export const Tabs: React.FC<{
  items: TabItem[];
  value: string;
  onChange: (value: string) => void;
  ariaLabel?: string;
}> = ({ items, value, onChange, ariaLabel = "Sections" }) => (
  <div className="shms-tabs" role="tablist" aria-label={ariaLabel}>
    {items.map((item) => (
      <button
        key={item.value}
        type="button"
        role="tab"
        aria-selected={value === item.value}
        className="shms-tab"
        onClick={() => onChange(item.value)}
      >
        {item.label}
        {item.count !== undefined ? ` (${item.count})` : ""}
      </button>
    ))}
  </div>
);
