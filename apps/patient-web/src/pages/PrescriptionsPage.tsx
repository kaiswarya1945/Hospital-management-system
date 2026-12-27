import React from "react";
import { useQuery } from "@tanstack/react-query";
import { FileLock2 } from "lucide-react";
import { formatUtcDateTime, useShms } from "@shms/api-client";
import { Alert, Card, CardHeader, DataTable, EmptyState, ErrorState, LoadingState } from "@shms/ui";
import { PatientLayout } from "../components/PatientLayout";

export const PrescriptionsPage: React.FC = () => {
  const { api } = useShms();
  const query = useQuery({ queryKey: ["patient", "prescriptions"], queryFn: () => api.listMyPrescriptions() });

  return (
    <PatientLayout title="My Prescriptions">
      <Alert tone="info">
        Issued prescriptions are immutable medical records. Any correction by your doctor creates a linked revision.
        Synthetic prototype records below are for schema demonstration only and are not medical advice.
      </Alert>

      {query.isLoading ? (
        <LoadingState label="Loading prescriptions…" />
      ) : query.error ? (
        <ErrorState message={(query.error as Error).message} onRetry={() => query.refetch()} />
      ) : (query.data ?? []).length === 0 ? (
        <EmptyState
          icon={<FileLock2 size={22} />}
          title="No prescriptions issued yet"
          description="Only prescriptions issued for your own appointments will appear here."
        />
      ) : (
        <div className="shms-stack">
          {(query.data ?? []).map((rx) => (
            <Card key={rx.id}>
              <CardHeader
                title={`Prescription · Revision ${rx.revision}`}
                subtitle={`Issued by ${rx.doctorName} on ${formatUtcDateTime(rx.issuedAt)} · Appointment ${rx.appointmentId}`}
                action={<span className="shms-badge shms-badge--teal">Immutable</span>}
              />
              {rx.amendmentReason && (
                <div style={{ marginBottom: 12 }}>
                  <Alert tone="warning">
                    <strong>Amendment reason:</strong> {rx.amendmentReason}
                  </Alert>
                </div>
              )}
              <DataTable
                caption="Prescribed medications"
                rows={rx.medications}
                rowKey={(m, ) => `${rx.id}-${m.name}-${m.dosage}`}
                columns={[
                  { key: "name", header: "Medication", render: (m) => <strong>{m.name}</strong> },
                  { key: "dosage", header: "Dosage", render: (m) => m.dosage },
                  { key: "route", header: "Route", render: (m) => m.route ?? "—" },
                  { key: "frequency", header: "Frequency", render: (m) => m.frequency },
                  { key: "duration", header: "Duration", render: (m) => `${m.durationDays} day(s)` }
                ]}
              />
              <div style={{ marginTop: 14, fontSize: 13 }}>
                <strong style={{ color: "var(--color-text)" }}>Instructions:</strong>{" "}
                <span style={{ color: "var(--color-text-secondary)" }}>{rx.instructions}</span>
              </div>
            </Card>
          ))}
        </div>
      )}
    </PatientLayout>
  );
};
