import React from "react";
import { Link, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, CalendarPlus, Award, BadgeCheck } from "lucide-react";
import { formatMoney, formatUtcDateTime, useShms } from "@shms/api-client";
import { Button, Card, CardHeader, ErrorState, LoadingState, StatusBadge } from "@shms/ui";
import { PatientLayout } from "../components/PatientLayout";

export const DoctorDetailPage: React.FC = () => {
  const { id = "" } = useParams();
  const { api } = useShms();

  const doctorQuery = useQuery({ queryKey: ["doctor", id], queryFn: () => api.getDoctor(id), enabled: Boolean(id) });
  const slotsQuery = useQuery({ queryKey: ["doctor-slots", id], queryFn: () => api.listDoctorSlots(id), enabled: Boolean(id) });

  const openSlots = (slotsQuery.data ?? [])
    .filter((s) => s.state === "AVAILABLE" && new Date(s.startAt).getTime() >= Date.now() - 60_000)
    .slice(0, 8);

  return (
    <PatientLayout title="Doctor Profile">
      <div>
        <Link to="/doctors">
          <Button variant="ghost" size="sm">
            <ArrowLeft size={15} aria-hidden="true" /> Back to directory
          </Button>
        </Link>
      </div>

      {doctorQuery.isLoading ? (
        <LoadingState label="Loading specialist details…" />
      ) : doctorQuery.error || !doctorQuery.data ? (
        <ErrorState message={(doctorQuery.error as Error)?.message ?? "Doctor not found."} />
      ) : (
        <div className="shms-grid shms-grid--2">
          <Card>
            <div className="shms-between" style={{ alignItems: "flex-start" }}>
              <div>
                <h2 style={{ fontSize: 22, fontWeight: 700 }}>{doctorQuery.data.fullName}</h2>
                <p style={{ color: "var(--color-primary-hover)", fontWeight: 600, marginTop: 2 }}>{doctorQuery.data.speciality}</p>
                <p style={{ fontSize: 13, color: "var(--color-text-secondary)", marginTop: 2 }}>{doctorQuery.data.departmentName}</p>
              </div>
              <StatusBadge status={doctorQuery.data.active ? "ACTIVE" : "DISABLED"} />
            </div>

            <p style={{ marginTop: 16, fontSize: 14, color: "var(--color-text-secondary)", lineHeight: 1.6 }}>{doctorQuery.data.bio}</p>

            <div className="shms-grid shms-grid--2" style={{ marginTop: 20 }}>
              <div className="shms-card shms-card--muted" style={{ padding: 12 }}>
                <div className="shms-row" style={{ gap: 6 }}>
                  <Award size={15} color="var(--color-primary-hover)" />
                  <span style={{ fontSize: 12, color: "var(--color-text-secondary)" }}>Qualifications</span>
                </div>
                <div style={{ fontWeight: 600, marginTop: 4 }}>{doctorQuery.data.qualifications}</div>
              </div>
              <div className="shms-card shms-card--muted" style={{ padding: 12 }}>
                <div className="shms-row" style={{ gap: 6 }}>
                  <BadgeCheck size={15} color="var(--color-primary-hover)" />
                  <span style={{ fontSize: 12, color: "var(--color-text-secondary)" }}>Licence reference</span>
                </div>
                <div style={{ fontWeight: 600, marginTop: 4 }}>{doctorQuery.data.licenceRef}</div>
              </div>
            </div>

            <div className="shms-between" style={{ marginTop: 20, paddingTop: 16, borderTop: "1px solid var(--color-border)" }}>
              <div>
                <div style={{ fontSize: 12, color: "var(--color-text-secondary)" }}>Consultation fee</div>
                <div style={{ fontSize: 20, fontWeight: 700 }}>{formatMoney(doctorQuery.data.consultationFeeMinor, doctorQuery.data.currency)}</div>
              </div>
              {doctorQuery.data.active && (
                <Link to={`/appointments/new?doctorId=${encodeURIComponent(doctorQuery.data.id)}`}>
                  <Button variant="primary">
                    <CalendarPlus size={16} aria-hidden="true" /> Book appointment
                  </Button>
                </Link>
              )}
            </div>
          </Card>

          <Card>
            <CardHeader title="Next available slots" subtitle="30-minute fixed slots displayed in UTC" />
            {slotsQuery.isLoading ? (
              <LoadingState label="Checking availability…" />
            ) : openSlots.length === 0 ? (
              <p style={{ fontSize: 14, color: "var(--color-text-secondary)" }}>No upcoming slots are currently available.</p>
            ) : (
              <div className="shms-stack">
                {openSlots.map((slot) => (
                  <div key={slot.id} className="shms-between shms-card shms-card--muted" style={{ padding: 12 }}>
                    <span style={{ fontSize: 13, fontWeight: 600 }}>{formatUtcDateTime(slot.startAt)}</span>
                    <Link to={`/appointments/new?doctorId=${encodeURIComponent(doctorQuery.data!.id)}&slotId=${encodeURIComponent(slot.id)}`}>
                      <Button variant="secondary" size="sm">Select</Button>
                    </Link>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      )}
    </PatientLayout>
  );
};
