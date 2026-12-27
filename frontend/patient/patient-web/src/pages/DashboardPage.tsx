import React from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { CalendarDays, CalendarPlus, CreditCard, FileText, ArrowRight } from "lucide-react";
import { formatMoney, formatUtcDateTime, useShms } from "@shms/api-client";
import { Button, Card, CardHeader, EmptyState, ErrorState, LoadingState, StatCard, StatusBadge } from "@shms/ui";
import { PatientLayout } from "../components/PatientLayout";

export const DashboardPage: React.FC = () => {
  const { api, session } = useShms();

  const apptsQuery = useQuery({ queryKey: ["patient", "appointments"], queryFn: () => api.listMyAppointments() });
  const rxQuery = useQuery({ queryKey: ["patient", "prescriptions"], queryFn: () => api.listMyPrescriptions() });
  const invQuery = useQuery({ queryKey: ["patient", "invoices"], queryFn: () => api.listMyInvoices() });

  const isLoading = apptsQuery.isLoading || rxQuery.isLoading || invQuery.isLoading;
  const error = apptsQuery.error || rxQuery.error || invQuery.error;

  const appointments = apptsQuery.data ?? [];
  const upcoming = appointments.filter((a) => a.status === "CONFIRMED").sort((a, b) => a.startAt.localeCompare(b.startAt));
  const dueInvoices = (invQuery.data ?? []).filter((inv) => inv.status === "DUE");
  const totalDueMinor = dueInvoices.reduce((s, inv) => s + inv.amountMinor, 0);

  return (
    <PatientLayout
      title={`Hello, ${session?.user.profile.fullName.split(" ")[0] ?? "Patient"}`}
      headerActions={
        <Link to="/appointments/new">
          <Button variant="primary" size="sm">
            <CalendarPlus size={15} aria-hidden="true" /> Book visit
          </Button>
        </Link>
      }
    >
      {isLoading ? (
        <LoadingState label="Loading your care summary…" />
      ) : error ? (
        <ErrorState message={(error as Error).message} onRetry={() => { apptsQuery.refetch(); rxQuery.refetch(); invQuery.refetch(); }} />
      ) : (
        <>
          <div className="shms-grid shms-grid--4">
            <StatCard label="Upcoming visits" value={upcoming.length} delta="Confirmed consultations" icon={<CalendarDays size={18} />} />
            <StatCard label="Completed visits" value={appointments.filter((a) => a.status === "COMPLETED").length} delta="Total care history" icon={<CalendarDays size={18} />} />
            <StatCard label="Prescriptions" value={(rxQuery.data ?? []).length} delta="Immutable issued records" icon={<FileText size={18} />} />
            <StatCard label="Balance due" value={formatMoney(totalDueMinor)} delta={`${dueInvoices.length} unpaid invoice(s)`} icon={<CreditCard size={18} />} />
          </div>

          <div className="shms-grid shms-grid--2">
            <Card>
              <CardHeader
                title="Upcoming appointments"
                subtitle="Shown in UTC (hospital configured timezone)"
                action={<Link to="/appointments" style={{ fontSize: 13, fontWeight: 500 }}>View all</Link>}
              />
              {upcoming.length === 0 ? (
                <EmptyState
                  title="No upcoming visits"
                  description="Browse our specialists to schedule your next consultation."
                  action={<Link to="/appointments/new"><Button variant="primary" size="sm">Book an appointment</Button></Link>}
                />
              ) : (
                <div className="shms-stack">
                  {upcoming.slice(0, 4).map((appt) => (
                    <div key={appt.id} className="shms-card shms-card--muted" style={{ padding: 14 }}>
                      <div className="shms-between">
                        <div>
                          <div style={{ fontWeight: 600, fontSize: 14 }}>{appt.doctorName}</div>
                          <div style={{ fontSize: 12, color: "var(--color-text-secondary)" }}>
                            {appt.departmentName} · {appt.reason}
                          </div>
                        </div>
                        <StatusBadge status={appt.status} />
                      </div>
                      <div style={{ fontSize: 12, fontWeight: 600, color: "var(--color-primary-hover)", marginTop: 8 }}>
                        {formatUtcDateTime(appt.startAt)}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Card>

            <Card>
              <CardHeader
                title="Recent prescriptions"
                subtitle="Issued by your assigned doctors"
                action={<Link to="/prescriptions" style={{ fontSize: 13, fontWeight: 500 }}>View all</Link>}
              />
              {(rxQuery.data ?? []).length === 0 ? (
                <EmptyState title="No prescriptions yet" description="Issued prescriptions from completed visits will appear here." />
              ) : (
                <div className="shms-stack">
                  {(rxQuery.data ?? []).slice(0, 3).map((rx) => (
                    <div key={rx.id} className="shms-card shms-card--muted" style={{ padding: 14 }}>
                      <div className="shms-between">
                        <div>
                          <div style={{ fontWeight: 600, fontSize: 14 }}>{rx.doctorName}</div>
                          <div style={{ fontSize: 12, color: "var(--color-text-secondary)" }}>
                            {rx.medications.length} medication(s) · Rev {rx.revision}
                          </div>
                        </div>
                        <span className="shms-badge shms-badge--teal">Issued</span>
                      </div>
                      <p style={{ fontSize: 13, color: "var(--color-text-secondary)", marginTop: 8 }}>{rx.instructions}</p>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </div>

          <Card>
            <div className="shms-between">
              <div>
                <h2 className="shms-card__title">Need a specialist consultation?</h2>
                <p className="shms-card__subtitle">Filter doctors by department, view fees, and book an open 30-minute slot.</p>
              </div>
              <Link to="/doctors">
                <Button variant="teal">
                  Explore directory <ArrowRight size={15} aria-hidden="true" />
                </Button>
              </Link>
            </div>
          </Card>
        </>
      )}
    </PatientLayout>
  );
};
