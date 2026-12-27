import React, { useState } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Clock } from "lucide-react";
import { formatMoney, useShms } from "@shms/api-client";
import { Button, Card, EmptyState, ErrorState, LoadingState, Select } from "@shms/ui";
import { PatientLayout } from "../components/PatientLayout";

export const TreatmentsPage: React.FC = () => {
  const { api } = useShms();
  const [departmentId, setDepartmentId] = useState("");

  const deptsQuery = useQuery({ queryKey: ["departments"], queryFn: () => api.listDepartments() });
  const treatmentsQuery = useQuery({
    queryKey: ["treatments", departmentId],
    queryFn: () => api.listTreatments(departmentId || undefined)
  });

  return (
    <PatientLayout title="Treatments & Services">
      <Card>
        <div style={{ maxWidth: 320 }}>
          <Select
            label="Filter by department"
            placeholder="All departments"
            value={departmentId}
            onChange={(e) => setDepartmentId(e.target.value)}
            options={(deptsQuery.data ?? []).map((d) => ({ value: d.id, label: d.name }))}
          />
        </div>
      </Card>

      {treatmentsQuery.isLoading ? (
        <LoadingState label="Loading treatments…" />
      ) : treatmentsQuery.error ? (
        <ErrorState message={(treatmentsQuery.error as Error).message} onRetry={() => treatmentsQuery.refetch()} />
      ) : (treatmentsQuery.data ?? []).length === 0 ? (
        <EmptyState title="No treatments listed" description="Try another department filter." />
      ) : (
        <div className="shms-grid shms-grid--3">
          {(treatmentsQuery.data ?? []).map((t) => (
            <Card key={t.id} className="doctor-card">
              <div>
                <span className="shms-badge shms-badge--teal">{t.departmentName}</span>
                <h2 style={{ fontSize: 16, fontWeight: 600, marginTop: 10 }}>{t.name}</h2>
                <p style={{ fontSize: 13, color: "var(--color-text-secondary)", marginTop: 6 }}>{t.description}</p>
              </div>
              <div className="shms-between" style={{ paddingTop: 12, borderTop: "1px solid var(--color-border)" }}>
                <div>
                  <div className="shms-row" style={{ gap: 4, fontSize: 12, color: "var(--color-text-secondary)" }}>
                    <Clock size={13} aria-hidden="true" /> {t.durationMinutes} min
                  </div>
                  <div style={{ fontSize: 16, fontWeight: 700 }}>{formatMoney(t.priceMinor, t.currency)}</div>
                </div>
                <Link to={`/appointments/new?departmentId=${encodeURIComponent(t.departmentId)}&treatmentId=${encodeURIComponent(t.id)}`}>
                  <Button variant="primary" size="sm">Book</Button>
                </Link>
              </div>
            </Card>
          ))}
        </div>
      )}
    </PatientLayout>
  );
};
