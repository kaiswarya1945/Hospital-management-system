import React from "react";

export interface CalendarDateOption {
  isoDate: string; // YYYY-MM-DD (UTC)
  dayShort: string;
  dayNum: string;
  monthShort: string;
  countLabel?: string;
  disabled?: boolean;
}

export const CalendarDateStrip: React.FC<{
  dates: CalendarDateOption[];
  selectedDate: string;
  onSelect: (isoDate: string) => void;
}> = ({ dates, selectedDate, onSelect }) => (
  <div className="shms-calendar-grid" role="group" aria-label="Select date">
    {dates.map((d) => (
      <button
        key={d.isoDate}
        type="button"
        className="shms-calendar-day"
        aria-pressed={selectedDate === d.isoDate}
        disabled={d.disabled}
        onClick={() => onSelect(d.isoDate)}
      >
        <span style={{ fontSize: 11, fontWeight: 600, opacity: 0.78 }}>{d.dayShort}</span>
        <span style={{ fontSize: 16, fontWeight: 700 }}>{d.dayNum}</span>
        <span style={{ fontSize: 11, opacity: 0.78 }}>{d.monthShort}</span>
        {d.countLabel && <span style={{ fontSize: 10, opacity: 0.85 }}>{d.countLabel}</span>}
      </button>
    ))}
  </div>
);
