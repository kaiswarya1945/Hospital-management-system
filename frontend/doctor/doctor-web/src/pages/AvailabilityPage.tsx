import React, { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Trash2 } from "lucide-react";
import { formatUtcDateTime, useShms } from "@shms/api-client";
import { Button, Card, CardHeader, EmptyState, ErrorState, Input, LoadingState, useToast } from "@shms/ui";
import { DoctorLayout } from "../components/DoctorLayout";

const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

interface EditableRule {
  weekday: number;
  startLocal: string;
  endLocal: string;
  timezone: string;
  slotDurationMinutes: number;
  active: boolean;
}

export const AvailabilityPage: React.FC = () => {
  const { api } = useShms();
  const queryClient = useQueryClient();
  const toast = useToast();

  const query = useQuery({ queryKey: ["doctor", "availability"], queryFn: () => api.getDoctorAvailability() });
  const [rules, setRules] = useState<EditableRule[]>([]);
  const [excStart, setExcStart] = useState("");
  const [excEnd, setExcEnd] = useState("");
  const [excReason, setExcReason] = useState("");

  useEffect(() => {
    if (query.data) {
      setRules(
        WEEKDAYS.map((_, weekday) => {
          const found = query.data!.rules.find((r) => r.weekday === weekday);
          return (
            found ?? {
              weekday,
              startLocal: "09:00",
              endLocal: "16:30",
              timezone: "UTC",
              slotDurationMinutes: 30,
              active: false
            }
          );
        })
      );
    }
  }, [query.data]);

  const saveMutation = useMutation({
    mutationFn: () => api.saveDoctorAvailability(rules),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["doctor", "availability"] });
      toast.push("Weekly working hours saved.", "success");
    },
    onError: (err: Error) => toast.push(err.message, "error")
  });

  const addExcMutation = useMutation({
    mutationFn: () => api.addAvailabilityException({ startAt: excStart, endAt: excEnd, reason: excReason }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["doctor", "availability"] });
      setExcStart("");
      setExcEnd("");
      setExcReason("");
      toast.push("Schedule exception added.", "success");
    },
    onError: (err: Error) => toast.push(err.message, "error")
  });

  const removeExcMutation = useMutation({
    mutationFn: (id: string) => api.removeAvailabilityException(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["doctor", "availability"] });
      toast.push("Exception removed.", "info");
    }
  });

  return (
    <DoctorLayout title="Working Hours & Exceptions">
      {query.isLoading ? (
        <LoadingState label="Loading schedule…" />
      ) : query.error ? (
        <ErrorState message={(query.error as Error).message} onRetry={() => query.refetch()} />
      ) : (
        <div className="shms-grid shms-grid--2" style={{ alignItems: "start" }}>
          <Card>
            <CardHeader title="Weekly availability (UTC)" subtitle="30-minute fixed appointment slots" />
            <div className="shms-stack">
              {rules.map((rule, idx) => (
                <div key={rule.weekday} className="weekday-row">
                  <label style={{ display: "flex", alignItems: "center", gap: 8, fontWeight: 600, fontSize: 13 }}>
                    <input
                      type="checkbox"
                      checked={rule.active}
                      onChange={(e) => setRules((prev) => prev.map((r, i) => (i === idx ? { ...r, active: e.target.checked } : r)))}
                    />
                    {WEEKDAYS[rule.weekday]}
                  </label>
                  <Input
                    type="time"
                    aria-label={`${WEEKDAYS[rule.weekday]} start time`}
                    value={rule.startLocal}
                    disabled={!rule.active}
                    onChange={(e) => setRules((prev) => prev.map((r, i) => (i === idx ? { ...r, startLocal: e.target.value } : r)))}
                  />
                  <Input
                    type="time"
                    aria-label={`${WEEKDAYS[rule.weekday]} end time`}
                    value={rule.endLocal}
                    disabled={!rule.active}
                    onChange={(e) => setRules((prev) => prev.map((r, i) => (i === idx ? { ...r, endLocal: e.target.value } : r)))}
                  />
                  <span style={{ fontSize: 11, color: "var(--color-text-secondary)" }}>UTC</span>
                </div>
              ))}
              <div className="shms-row" style={{ justifyContent: "flex-end" }}>
                <Button variant="primary" loading={saveMutation.isPending} onClick={() => saveMutation.mutate()}>
                  Save working hours
                </Button>
              </div>
            </div>
          </Card>

          <Card>
            <CardHeader title="Blocked exceptions" subtitle="Meetings, rounds, or temporary clinic closures" />
            <form
              className="shms-stack"
              onSubmit={(e) => {
                e.preventDefault();
                if (!excStart || !excEnd || !excReason.trim()) return toast.push("Complete start, end, and reason.", "warning");
                addExcMutation.mutate();
              }}
            >
              <Input label="Start (local/UTC)" type="datetime-local" value={excStart} onChange={(e) => setExcStart(e.target.value)} required />
              <Input label="End (local/UTC)" type="datetime-local" value={excEnd} onChange={(e) => setExcEnd(e.target.value)} required />
              <Input label="Reason" placeholder="e.g. Cardiology grand rounds" value={excReason} onChange={(e) => setExcReason(e.target.value)} required />
              <Button type="submit" variant="secondary" loading={addExcMutation.isPending}>
                Add exception block
              </Button>
            </form>

            <div className="shms-stack" style={{ marginTop: 20 }}>
              {(query.data?.exceptions ?? []).length === 0 ? (
                <EmptyState title="No exceptions" description="No blocked schedule windows recorded." />
              ) : (
                (query.data?.exceptions ?? []).map((exc) => (
                  <div key={exc.id} className="shms-between shms-card shms-card--muted" style={{ padding: 12 }}>
                    <div>
                      <div style={{ fontWeight: 600, fontSize: 13 }}>{exc.reason}</div>
                      <div className="shms-hint">
                        {formatUtcDateTime(exc.startAt)} → {formatUtcDateTime(exc.endAt)}
                      </div>
                    </div>
                    <Button variant="ghost" size="sm" aria-label="Remove exception" onClick={() => removeExcMutation.mutate(exc.id)}>
                      <Trash2 size={14} />
                    </Button>
                  </div>
                ))
              )}
            </div>
          </Card>
        </div>
      )}
    </DoctorLayout>
  );
};
