import React, { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, FilePlus2, UserRound } from "lucide-react";
import { formatUtcDateTime, type AppointmentStatus, useShms } from "@shms/api-client";
import { Alert, Button, Card, CardHeader, ErrorState, LoadingState, StatusBadge, Textarea, useToast } from "@shms/ui";
import { DoctorLayout } from "../components/DoctorLayout";

export const AppointmentDetailPage: React.FC = () => {
  const { id = "" } = useParams();
  const { api } = useShms();
  const queryClient = useQueryClient();
  const toast = useToast();
  const [notes, setNotes] = useState("");

  const query = useQuery({
    queryKey: ["doctor", "appointment", id],
    queryFn: () => api.getDoctorAppointment(id),
    enabled: Boolean(id)
  });

  useEffect(() => {
    if (query.data) setNotes(query.data.clinicalNotes ?? "");
  }, [query.data]);

  const statusMutation = useMutation({
    mutationFn: (status: AppointmentStatus) => api.updateAppointmentStatus(id, status, notes),
    onSuccess: (updated) => {
      queryClient.invalidateQueries({ queryKey: ["doctor"] });
      toast.push(`Appointment updated to ${updated.status}.`, "success");
    },
    onError: (err: Error) => toast.push(err.message, "error")
  });

  const appt = query.data;

  return (
    <DoctorLayout title="Appointment Detail">
      <div>
        <Link to="/appointments">
          <Button variant="ghost" size="sm">
            <ArrowLeft size={15} aria-hidden="true" /> Back to appointments
          </Button>
        </Link>
      </div>

      {query.isLoading ? (
        <LoadingState label="Loading appointment…" />
      ) : query.error || !appt ? (
        <ErrorState message={(query.error as Error)?.message ?? "Appointment not found."} />
      ) : (
        <div className="shms-grid shms-grid--2" style={{ alignItems: "start" }}>
          <Card>
            <CardHeader
              title={appt.patientName}
              subtitle={formatUtcDateTime(appt.startAt)}
              action={<StatusBadge status={appt.status} />}
            />
            <div className="shms-stack" style={{ fontSize: 14 }}>
              <div>
                <div className="shms-hint">Department / Service</div>
                <strong>{appt.departmentName}{appt.treatmentName ? ` · ${appt.treatmentName}` : ""}</strong>
              </div>
              <div>
                <div className="shms-hint">Reason for visit</div>
                <p>{appt.reason}</p>
              </div>
              {appt.rescheduleHistory.length > 0 && (
                <Alert tone="info">
                  This appointment has been rescheduled {appt.rescheduleHistory.length} time(s).
                </Alert>
              )}
              <div className="shms-row" style={{ paddingTop: 12, borderTop: "1px solid var(--color-border)" }}>
                <Link to={`/patients/${appt.patientId}/history`}>
                  <Button variant="secondary" size="sm">
                    <UserRound size={15} aria-hidden="true" /> View patient history
                  </Button>
                </Link>
                <Link to={`/prescriptions/new?appointmentId=${encodeURIComponent(appt.id)}`}>
                  <Button variant="teal" size="sm">
                    <FilePlus2 size={15} aria-hidden="true" /> Write / amend prescription
                  </Button>
                </Link>
              </div>
            </div>
          </Card>

          <Card>
            <CardHeader title="Clinical notes & visit outcome" subtitle="State transitions follow CONFIRMED → COMPLETED | CANCELLED | NO_SHOW" />
            <div className="shms-stack">
              <Textarea
                label="Clinical notes"
                placeholder="Document examination summary and follow-up plan…"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
              {appt.status === "CONFIRMED" ? (
                <div className="shms-row">
                  <Button variant="primary" loading={statusMutation.isPending} onClick={() => statusMutation.mutate("COMPLETED")}>
                    Mark completed
                  </Button>
                  <Button variant="secondary" loading={statusMutation.isPending} onClick={() => statusMutation.mutate("NO_SHOW")}>
                    Mark no-show
                  </Button>
                  <Button variant="danger" loading={statusMutation.isPending} onClick={() => statusMutation.mutate("CANCELLED")}>
                    Cancel visit
                  </Button>
                </div>
              ) : (
                <div className="shms-row">
                  <Button variant="secondary" loading={statusMutation.isPending} onClick={() => statusMutation.mutate(appt.status)}>
                    Save clinical notes
                  </Button>
                </div>
              )}
            </div>
          </Card>
        </div>
      )}
    </DoctorLayout>
  );
};
