import React, { useState } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Search } from "lucide-react";
import { formatMoney, useShms } from "@shms/api-client";
import { Button, Card, EmptyState, ErrorState, Input, LoadingState, Select } from "@shms/ui";
import { PatientLayout } from "../components/PatientLayout";

export const DoctorsPage: React.FC = () => {
  const { api } = useShms();
  const [search, setSearch] = useState("");
  const [departmentId, setDepartmentId] = useState("");

  const deptsQuery = useQuery({ queryKey: ["departments"], queryFn: () => api.listDepartments() });
  const doctorsQuery = useQuery({
    queryKey: ["doctors", search, departmentId],
    queryFn: () => api.listDoctors({ search, departmentId: departmentId || undefined })
  });

  return (
    <PatientLayout title="Find Doctors">
      <Card>
        <div className="shms-grid shms-grid--2">
          <div style={{ position: "relative" }}>
            <Input
              label="Search by name or speciality"
              placeholder="e.g. Cardiology, Elena Rossi…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <Select
            label="Department"
            placeholder="All departments"
            value={departmentId}
            onChange={(e) => setDepartmentId(e.target.value)}
            options={(deptsQuery.data ?? []).map((d) => ({ value: d.id, label: d.name }))}
          />
        </div>
      </Card>

      {doctorsQuery.isLoading ? (
        <LoadingState label="Searching doctors…" />
      ) : doctorsQuery.error ? (
        <ErrorState message={(doctorsQuery.error as Error).message} onRetry={() => doctorsQuery.refetch()} />
      ) : (doctorsQuery.data ?? []).length === 0 ? (
        <EmptyState
          icon={<Search size={22} />}
          title="No doctors match your search"
          description="Try clearing your search terms or selecting a different department."
          action={<Button variant="secondary" size="sm" onClick={() => { setSearch(""); setDepartmentId(""); }}>Clear filters</Button>}
        />
      ) : (
        <div className="shms-grid shms-grid--3">
          {(doctorsQuery.data ?? []).map((doc) => {
            const initials = (doc.fullName ?? "DR")
              .replace(/^Dr\.\s+/i, "")
              .split(" ")
              .map((p) => p[0])
              .join("")
              .slice(0, 2);
            return (
              <Card key={doc.id} className="doctor-card">
                <div>
                  <div className="shms-row" style={{ flexWrap: "nowrap", alignItems: "flex-start" }}>
                    <div className="doctor-avatar" aria-hidden="true">{initials}</div>
                    <div>
                      <h2 style={{ fontSize: 16, fontWeight: 600 }}>{doc.fullName}</h2>
                      <p style={{ fontSize: 13, color: "var(--color-primary-hover)", fontWeight: 500 }}>{doc.speciality}</p>
                      <p style={{ fontSize: 12, color: "var(--color-text-secondary)" }}>{doc.departmentName} · {doc.experienceYears} yrs exp</p>
                    </div>
                  </div>
                  <p style={{ fontSize: 13, color: "var(--color-text-secondary)", marginTop: 14 }}>{doc.bio}</p>
                </div>

                <div className="shms-between" style={{ paddingTop: 12, borderTop: "1px solid var(--color-border)" }}>
                  <div>
                    <div style={{ fontSize: 11, color: "var(--color-text-secondary)" }}>Consultation fee</div>
                    <div style={{ fontSize: 15, fontWeight: 700 }}>{formatMoney(doc.consultationFeeMinor, doc.currency)}</div>
                  </div>
                  <div className="shms-row">
                    <Link to={`/doctors/${doc.id}`}>
                      <Button variant="secondary" size="sm">Details</Button>
                    </Link>
                    <Link to={`/appointments/new?doctorId=${encodeURIComponent(doc.id)}`}>
                      <Button variant="primary" size="sm">Book</Button>
                    </Link>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </PatientLayout>
  );
};
