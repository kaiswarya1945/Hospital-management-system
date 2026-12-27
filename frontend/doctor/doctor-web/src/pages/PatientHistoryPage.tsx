import React from "react";
import { Link, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft } from "lucide-react";
import { formatUtcDateTime, useShms } from "@shms/api-client";
import { Alert, Button, Card, CardHeader, DataTable, EmptyState, ErrorState, LoadingState, StatusBadge } from "@shms/ui";
import { DoctorLayout } from "../components/DoctorLayout";

export const PatientHistoryPage: React.FC = () => {
  const { id = "" } = useParams();
  const { api } = useShms();

  const query = useQuery({
    queryKey: ["doctor", "patient-history", id],
    queryFn: () => api.getPatientHistory(id),
    enabled: Boolean(id)
  });

  const data = query.data;

  return (
    <DoctorLayout title="Patient History">
      <div>
        <Link to="/appointments">
          <Button variant="ghost" size="sm">
            <ArrowLeft size={15} aria-hidden="true" /> Back to appointments
          </Button>
        </Link>
      </div>

      {query.isLoading ? (
        <LoadingState label="Verifying authorisation & loading patient history…" />
      ) : query.error || !data ? (
        <ErrorState title="Access denied or unavailable" message={(query.error as Error)?.message ?? "Unable to load patient record."} />
      ) : (
        <div className="shms-stack">
          <Card>
            <CardHeader title={data.patient.profile.fullName} subtitle={data.patient.email} />
            <div className="shms-grid shms-grid--4" style={{ fontSize: 13 }}>
              <div><div className="shms-hint">Date of birth</div><strong>{data.patient.profile.dateOfBirth ?? "—"}</strong></div>
              <div><div className="shms-hint">Blood group</div><strong>{data.patient.profile.bloodGroup ?? "—"}</strong></div>
              <div><div className="shms-hint">Phone</div><strong>{data.patient.profile.phone ?? "—"}</strong></div>
              <div><div className="shms-hint">Allergies</div><strong>{data.patient.profile.allergies.length ? data.patient.profile.allergies.join(", ") : "None recorded"}</strong></div>
            </div>
            {data.patient.profile.allergies.length > 0 && (
              <div style={{ marginTop: 14 }}>
                <Alert tone="warning">
                  <strong>Allergy alert:</strong> {data.patient.profile.allergies.join(", ")}
                </Alert>
              </div>
            )}
          </Card>

          <Card style={{ padding: 0, overflow: "hidden" }}>
            <div style={{ padding: "18px 20px 0" }}>
              <CardHeader title="Visits with you" subtitle="Assigned treatment context only" />
            </div>
            <DataTable
              caption="Patient appointments with assigned doctor"
              rows={data.appointments}
              rowKey={(a) => a.id}
              columns={[
                { key: "date", header: "Date (UTC)", render: (a) => formatUtcDateTime(a.startAt) },
                { key: "reason", header: "Reason", render: (a) => a.reason },
                { key: "notes", header: "Clinical notes", render: (a) => a.clinicalNotes ?? "—" },
                { key: "status", header: "Status", render: (a) => <StatusBadge status={a.status} /> }
              ]}
            />
          </Card>

          <Card>
            <CardHeader title="Prescription history" subtitle="Immutable records and linked amendments" />
            {data.prescriptions.length === 0 ? (
              <EmptyState title="No prescriptions" description="No prescriptions have been issued for this patient yet." />
            ) : (
              <div className="shms-stack">
                {data.prescriptions.map((rx) => (
                  <div key={rx.id} className="shms-card shms-card--muted" style={{ padding: 14 }}>
                    <div className="shms-between">
                      <strong>Revision {rx.revision} · {formatUtcDateTime(rx.issuedAt)}</strong>
                      <span className="shms-badge shms-badge--teal">{rx.doctorName}</span>
                    </div>
                    {rx.amendmentReason && (
                      <p style={{ fontSize: 12, color: "var(--color-warning)", marginTop: 4 }}>
                        Amendment: {rx.amendmentReason}
                      </p>
                    )}
                    <ul style={{ margin: "8px 0 0", paddingLeft: 18, fontSize: 13 }}>
                      {rx.medications.map((m, i) => (
                        <li key={i}>
                          <strong>{m.name}</strong> — {m.dosage}, {m.frequency} ({m.durationDays} days)
                        </li>
                      ))}
                    </ul>
                    <p style={{ fontSize: 13, color: "var(--color-text-secondary)", marginTop: 6 }}>{rx.instructions}</p>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      )}
    </DoctorLayout>
  );
};
