import React, { useState } from "react";
import { Link } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CalendarPlus, History } from "lucide-react";
import { formatUtcDateTime, type Appointment, useShms } from "@shms/api-client";
import { Button, Card, ConfirmDialog, DataTable, EmptyState, ErrorState, LoadingState, StatusBadge, Tabs, useToast } from "@shms/ui";
import { PatientLayout } from "../components/PatientLayout";

export const AppointmentsPage: React.FC = () => {
  const { api } = useShms();
  const queryClient = useQueryClient();
  const toast = useToast();
  const [tab, setTab] = useState("upcoming");
  const [cancelTarget, setCancelTarget] = useState<Appointment | null>(null);

  const query = useQuery({ queryKey: ["patient", "appointments"], queryFn: () => api.listMyAppointments() });

  const cancelMutation = useMutation({
    mutationFn: (id: string) => api.cancelMyAppointment(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["patient", "appointments"] });
      queryClient.invalidateQueries({ queryKey: ["notifications"] });
      toast.push("Appointment cancelled and slot released.", "info");
      setCancelTarget(null);
    },
    onError: (err: Error) => toast.push(err.message, "error")
  });

  const all = query.data ?? [];
  const upcoming = all.filter((a) => a.status === "CONFIRMED");
  const past = all.filter((a) => a.status !== "CONFIRMED");
  const shown = tab === "upcoming" ? upcoming : past;

  return (
    <PatientLayout
      title="My Appointments"
      headerActions={
        <Link to="/appointments/new">
          <Button variant="primary" size="sm">
            <CalendarPlus size={15} aria-hidden="true" /> Book visit
          </Button>
        </Link>
      }
    >
      <Tabs
        value={tab}
        onChange={setTab}
        ariaLabel="Appointment history tabs"
        items={[
          { value: "upcoming", label: "Upcoming", count: upcoming.length },
          { value: "past", label: "Past & Cancelled", count: past.length }
        ]}
      />

      {query.isLoading ? (
        <LoadingState label="Loading appointments…" />
      ) : query.error ? (
        <ErrorState message={(query.error as Error).message} onRetry={() => query.refetch()} />
      ) : (
        <Card style={{ padding: 0, overflow: "hidden" }}>
          <DataTable
            caption="Patient appointments"
            rows={shown}
            rowKey={(a) => a.id}
            empty={
              <div style={{ padding: 20 }}>
                <EmptyState
                  title={tab === "upcoming" ? "No upcoming appointments" : "No past appointments"}
                  description={tab === "upcoming" ? "Schedule a visit with one of our active specialists." : "Completed and cancelled appointments appear here."}
                />
              </div>
            }
            columns={[
              {
                key: "date",
                header: "Date & Time (UTC)",
                render: (a) => (
                  <div>
                    <div style={{ fontWeight: 600 }}>{formatUtcDateTime(a.startAt)}</div>
                    {a.rescheduleHistory.length > 0 && (
                      <div className="shms-row" style={{ gap: 4, fontSize: 11, color: "var(--color-info)", marginTop: 2 }}>
                        <History size={12} aria-hidden="true" /> Rescheduled {a.rescheduleHistory.length}×
                      </div>
                    )}
                  </div>
                )
              },
              {
                key: "doctor",
                header: "Doctor & Department",
                render: (a) => (
                  <div>
                    <div style={{ fontWeight: 500 }}>{a.doctorName}</div>
                    <div style={{ fontSize: 12, color: "var(--color-text-secondary)" }}>{a.departmentName}</div>
                  </div>
                )
              },
              { key: "reason", header: "Reason", render: (a) => <span>{a.reason}</span> },
              { key: "status", header: "Status", render: (a) => <StatusBadge status={a.status} /> },
              {
                key: "actions",
                header: "Actions",
                align: "right",
                render: (a) =>
                  a.status === "CONFIRMED" ? (
                    <Button variant="secondary" size="sm" onClick={() => setCancelTarget(a)}>
                      Cancel
                    </Button>
                  ) : (
                    <span style={{ fontSize: 12, color: "var(--color-text-secondary)" }}>—</span>
                  )
              }
            ]}
          />
        </Card>
      )}

      <ConfirmDialog
        open={Boolean(cancelTarget)}
        title="Cancel appointment?"
        message={
          cancelTarget
            ? `Cancel your visit with ${cancelTarget.doctorName} on ${formatUtcDateTime(cancelTarget.startAt)}? This releases the time slot immediately.`
            : ""
        }
        confirmLabel="Cancel appointment"
        danger
        loading={cancelMutation.isPending}
        onConfirm={() => cancelTarget && cancelMutation.mutate(cancelTarget.id)}
        onCancel={() => setCancelTarget(null)}
      />
    </PatientLayout>
  );
};
