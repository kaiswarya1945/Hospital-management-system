import React, { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CalendarClock, History } from "lucide-react";
import { formatUtcDateTime, type Appointment, useShms } from "@shms/api-client";
import { Alert, Button, Card, DataTable, EmptyState, ErrorState, Input, LoadingState, Modal, Select, StatusBadge, useToast } from "@shms/ui";
import { AdminLayout } from "../components/AdminLayout";

export const AppointmentsPage: React.FC = () => {
  const { api } = useShms();
  const queryClient = useQueryClient();
  const toast = useToast();

  const [statusFilter, setStatusFilter] = useState("");
  const [departmentFilter, setDepartmentFilter] = useState("");
  const [target, setTarget] = useState<Appointment | null>(null);
  const [newSlotId, setNewSlotId] = useState("");
  const [reason, setReason] = useState("");

  const deptsQuery = useQuery({ queryKey: ["admin", "departments"], queryFn: () => api.listDepartments(true) });
  const apptsQuery = useQuery({
    queryKey: ["admin", "appointments", statusFilter, departmentFilter],
    queryFn: () => api.listAllAppointments({ status: statusFilter || undefined, departmentId: departmentFilter || undefined })
  });

  const slotsQuery = useQuery({
    queryKey: ["admin", "reschedule-slots", target?.doctorId],
    queryFn: () => api.listDoctorSlots(target!.doctorId),
    enabled: Boolean(target)
  });

  const openSlots = (slotsQuery.data ?? []).filter(
    (s) => s.state === "AVAILABLE" && new Date(s.startAt).getTime() >= Date.now()
  );

  const rescheduleMutation = useMutation({
    mutationFn: () =>
      api.rescheduleAppointment({
        appointmentId: target!.id,
        newSlotId,
        reason
      }),
    onSuccess: (updated) => {
      queryClient.invalidateQueries({ queryKey: ["admin"] });
      toast.push(`Rescheduled to ${formatUtcDateTime(updated.startAt)}. Patient and doctor notified.`, "success");
      setTarget(null);
      setNewSlotId("");
      setReason("");
    },
    onError: (err: Error) => toast.push(err.message, "error")
  });

  return (
    <AdminLayout title="Appointments & Rescheduling">
      <Card>
        <div className="shms-grid shms-grid--2">
          <Select
            label="Status"
            placeholder="All statuses"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            options={[
              { value: "CONFIRMED", label: "Confirmed" },
              { value: "COMPLETED", label: "Completed" },
              { value: "CANCELLED", label: "Cancelled" },
              { value: "NO_SHOW", label: "No-show" }
            ]}
          />
          <Select
            label="Department"
            placeholder="All departments"
            value={departmentFilter}
            onChange={(e) => setDepartmentFilter(e.target.value)}
            options={(deptsQuery.data ?? []).map((d) => ({ value: d.id, label: d.name }))}
          />
        </div>
      </Card>

      {apptsQuery.isLoading ? (
        <LoadingState label="Loading appointments…" />
      ) : apptsQuery.error ? (
        <ErrorState message={(apptsQuery.error as Error).message} onRetry={() => apptsQuery.refetch()} />
      ) : (
        <Card style={{ padding: 0, overflow: "hidden" }}>
          <DataTable
            caption="Hospital appointments"
            rows={apptsQuery.data ?? []}
            rowKey={(a) => a.id}
            empty={<div style={{ padding: 20 }}><EmptyState title="No appointments match filters" description="Try clearing the status or department filter." /></div>}
            columns={[
              {
                key: "date",
                header: "Date & Time (UTC)",
                render: (a) => (
                  <div>
                    <strong>{formatUtcDateTime(a.startAt)}</strong>
                    {a.rescheduleHistory.length > 0 && (
                      <div className="shms-row" style={{ gap: 4, fontSize: 11, color: "var(--color-info)" }}>
                        <History size={12} aria-hidden="true" /> Rescheduled {a.rescheduleHistory.length}×
                      </div>
                    )}
                  </div>
                )
              },
              { key: "patient", header: "Patient", render: (a) => a.patientName },
              {
                key: "doctor",
                header: "Doctor",
                render: (a) => (
                  <div>
                    <div>{a.doctorName}</div>
                    <div className="shms-hint">{a.departmentName}</div>
                  </div>
                )
              },
              { key: "status", header: "Status", render: (a) => <StatusBadge status={a.status} /> },
              {
                key: "actions",
                header: "Action",
                align: "right",
                render: (a) =>
                  a.status === "CONFIRMED" ? (
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => {
                        setTarget(a);
                        setNewSlotId("");
                        setReason("");
                      }}
                    >
                      <CalendarClock size={14} aria-hidden="true" /> Reschedule
                    </Button>
                  ) : (
                    <span className="shms-hint">—</span>
                  )
              }
            ]}
          />
        </Card>
      )}

      <Modal
        open={Boolean(target)}
        onClose={() => setTarget(null)}
        title="Reschedule appointment"
        subtitle={target ? `${target.patientName} with ${target.doctorName}` : ""}
        footer={
          <>
            <Button variant="secondary" onClick={() => setTarget(null)}>Cancel</Button>
            <Button
              variant="primary"
              loading={rescheduleMutation.isPending}
              onClick={() => {
                if (!newSlotId) return toast.push("Select an available target slot.", "warning");
                if (reason.trim().length < 4) return toast.push("Provide a reschedule reason.", "warning");
                rescheduleMutation.mutate();
              }}
            >
              Confirm reschedule
            </Button>
          </>
        }
      >
        {target && (
          <div className="shms-stack">
            <Alert tone="info">
              Current slot: <strong>{formatUtcDateTime(target.startAt)}</strong>. Swapping atomically claims the new slot, releases the old slot, logs an audit event, and notifies both users.
            </Alert>
            <Select
              label="New available slot (UTC)"
              required
              placeholder="Choose open slot"
              value={newSlotId}
              onChange={(e) => setNewSlotId(e.target.value)}
              options={openSlots.slice(0, 25).map((s) => ({ value: s.id, label: formatUtcDateTime(s.startAt) }))}
            />
            <Input
              label="Reason for rescheduling"
              required
              placeholder="e.g. Accommodating approved doctor leave"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
            />
          </div>
        )}
      </Modal>
    </AdminLayout>
  );
};
