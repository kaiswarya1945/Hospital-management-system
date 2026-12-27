import React from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Building2, CalendarDays, CalendarOff, Stethoscope } from "lucide-react";
import { useShms } from "@shms/api-client";
import { Alert, Button, Card, CardHeader, EmptyState, ErrorState, LoadingState, StatCard, StatusBadge } from "@shms/ui";
import { AdminLayout } from "../components/AdminLayout";

export const DashboardPage: React.FC = () => {
  const { api } = useShms();

  const doctorsQuery = useQuery({ queryKey: ["admin", "doctors"], queryFn: () => api.listDoctors({ includeInactive: true }) });
  const deptsQuery = useQuery({ queryKey: ["admin", "departments"], queryFn: () => api.listDepartments(true) });
  const leaveQuery = useQuery({ queryKey: ["admin", "leave"], queryFn: () => api.listAllLeave() });
  const analyticsQuery = useQuery({ queryKey: ["admin", "analytics"], queryFn: () => api.getVisitAnalytics() });

  const isLoading = doctorsQuery.isLoading || deptsQuery.isLoading || leaveQuery.isLoading || analyticsQuery.isLoading;
  const error = doctorsQuery.error || deptsQuery.error || leaveQuery.error || analyticsQuery.error;

  const activeDoctors = (doctorsQuery.data ?? []).filter((d) => d.active).length;
  const pendingLeave = (leaveQuery.data ?? []).filter((l) => l.status === "PENDING");
  const analytics = analyticsQuery.data;

  return (
    <AdminLayout title="Operations Overview">
      {isLoading ? (
        <LoadingState label="Loading hospital operations…" />
      ) : error ? (
        <ErrorState message={(error as Error).message} />
      ) : (
        <>
          <div className="shms-grid shms-grid--4">
            <StatCard label="Active doctors" value={activeDoctors} delta={`${doctorsQuery.data?.length ?? 0} total profiles`} icon={<Stethoscope size={18} />} />
            <StatCard label="Departments" value={(deptsQuery.data ?? []).filter((d) => d.active).length} delta="Active clinical units" icon={<Building2 size={18} />} />
            <StatCard label="Total visits" value={analytics?.totalVisits ?? 0} delta={`${analytics?.confirmedCount ?? 0} confirmed`} icon={<CalendarDays size={18} />} />
            <StatCard label="Pending leave" value={pendingLeave.length} delta="Awaiting admin review" icon={<CalendarOff size={18} />} />
          </div>

          {pendingLeave.some((l) => (l.affectedAppointmentCount ?? 0) > 0) && (
            <Alert tone="warning">
              <strong>Conflict notice:</strong> One or more pending leave requests overlap confirmed appointments.{" "}
              <Link to="/appointments">Reschedule affected appointments</Link> before approving leave.
            </Alert>
          )}

          <div className="shms-grid shms-grid--2">
            <Card>
              <CardHeader
                title="Pending leave requests"
                subtitle="Leave approval enforces allowance and conflict checks"
                action={<Link to="/leave" style={{ fontSize: 13 }}>Review all</Link>}
              />
              {pendingLeave.length === 0 ? (
                <EmptyState title="No pending leave" description="All leave requests have been reviewed." />
              ) : (
                <div className="shms-stack">
                  {pendingLeave.slice(0, 4).map((lr) => (
                    <div key={lr.id} className="shms-card shms-card--muted" style={{ padding: 14 }}>
                      <div className="shms-between">
                        <div>
                          <strong>{lr.doctorName}</strong>
                          <div className="shms-hint">{lr.departmentName} · {lr.daysRequested} day(s)</div>
                        </div>
                        <StatusBadge status={lr.status} />
                      </div>
                      {(lr.affectedAppointmentCount ?? 0) > 0 && (
                        <div style={{ fontSize: 12, color: "var(--color-danger)", fontWeight: 600, marginTop: 6 }}>
                          {lr.affectedAppointmentCount} affected appointment(s) must be resolved
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </Card>

            <Card>
              <CardHeader
                title="Visits by department"
                subtitle="Aggregated operational counts (no clinical notes)"
                action={<Link to="/analytics" style={{ fontSize: 13 }}>Full analytics</Link>}
              />
              <div className="shms-stack">
                {(analytics?.byDepartment ?? []).map((row) => {
                  const pct = Math.max(8, Math.round((row.count / Math.max(1, analytics?.totalVisits ?? 1)) * 100));
                  return (
                    <div key={row.departmentId} className="bar-row">
                      <span style={{ fontWeight: 500, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                        {row.departmentName}
                      </span>
                      <div className="bar-track" aria-hidden="true">
                        <div className="bar-fill" style={{ width: `${pct}%` }} />
                      </div>
                      <strong style={{ textAlign: "right" }}>{row.count}</strong>
                    </div>
                  );
                })}
              </div>
              <div style={{ marginTop: 18 }}>
                <Link to="/appointments">
                  <Button variant="secondary" size="sm">Manage appointment schedule</Button>
                </Link>
              </div>
            </Card>
          </div>
        </>
      )}
    </AdminLayout>
  );
};
