import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useShms } from "@shms/api-client";
import { Card, CardHeader, DataTable, ErrorState, Input, LoadingState, Select, StatCard } from "@shms/ui";
import { AdminLayout } from "../components/AdminLayout";

export const AnalyticsPage: React.FC = () => {
  const { api } = useShms();
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [departmentId, setDepartmentId] = useState("");
  const [doctorId, setDoctorId] = useState("");

  const deptsQuery = useQuery({ queryKey: ["admin", "departments"], queryFn: () => api.listDepartments(true) });
  const doctorsQuery = useQuery({ queryKey: ["admin", "doctors"], queryFn: () => api.listDoctors({ includeInactive: true }) });
  const analyticsQuery = useQuery({
    queryKey: ["admin", "analytics", fromDate, toDate, departmentId, doctorId],
    queryFn: () =>
      api.getVisitAnalytics({
        fromDate: fromDate || undefined,
        toDate: toDate || undefined,
        departmentId: departmentId || undefined,
        doctorId: doctorId || undefined
      })
  });

  const data = analyticsQuery.data;

  return (
    <AdminLayout title="Visit Analytics">
      <Card>
        <div className="shms-grid shms-grid--4">
          <Input label="From date" type="date" value={fromDate} onChange={(e) => setFromDate(e.target.value)} />
          <Input label="To date" type="date" value={toDate} onChange={(e) => setToDate(e.target.value)} />
          <Select
            label="Department"
            placeholder="All departments"
            value={departmentId}
            onChange={(e) => setDepartmentId(e.target.value)}
            options={(deptsQuery.data ?? []).map((d) => ({ value: d.id, label: d.name }))}
          />
          <Select
            label="Doctor"
            placeholder="All doctors"
            value={doctorId}
            onChange={(e) => setDoctorId(e.target.value)}
            options={(doctorsQuery.data ?? []).map((d) => ({ value: d.id, label: d.fullName ?? d.id }))}
          />
        </div>
      </Card>

      {analyticsQuery.isLoading ? (
        <LoadingState label="Computing visit metrics…" />
      ) : analyticsQuery.error || !data ? (
        <ErrorState message={(analyticsQuery.error as Error)?.message ?? "Unable to load analytics."} />
      ) : (
        <>
          <div className="shms-grid shms-grid--4">
            <StatCard label="Total visits" value={data.totalVisits} />
            <StatCard label="Confirmed" value={data.confirmedCount} />
            <StatCard label="Completed" value={data.completedCount} />
            <StatCard label="Cancelled / No-show" value={data.cancelledCount + data.noShowCount} />
          </div>

          <div className="shms-grid shms-grid--2">
            <Card>
              <CardHeader title="Visits by department" subtitle="Aggregated counts across selected filters" />
              <div className="shms-stack">
                {data.byDepartment.length === 0 ? (
                  <p className="shms-hint">No matching visits.</p>
                ) : (
                  data.byDepartment.map((row) => (
                    <div key={row.departmentId} className="bar-row">
                      <span>{row.departmentName}</span>
                      <div className="bar-track" aria-hidden="true">
                        <div className="bar-fill" style={{ width: `${Math.max(6, Math.round((row.count / Math.max(1, data.totalVisits)) * 100))}%` }} />
                      </div>
                      <strong style={{ textAlign: "right" }}>{row.count}</strong>
                    </div>
                  ))
                )}
              </div>
            </Card>

            <Card style={{ padding: 0, overflow: "hidden" }}>
              <div style={{ padding: "18px 20px 0" }}>
                <CardHeader title="Visits by doctor" subtitle="Volume breakdown" />
              </div>
              <DataTable
                caption="Visits by doctor"
                rows={data.byDoctor}
                rowKey={(r) => r.doctorId}
                columns={[
                  { key: "doctor", header: "Doctor", render: (r) => <strong>{r.doctorName}</strong> },
                  { key: "dept", header: "Department", render: (r) => r.departmentName },
                  { key: "count", header: "Visits", align: "right", render: (r) => <strong>{r.count}</strong> }
                ]}
              />
            </Card>
          </div>
        </>
      )}
    </AdminLayout>
  );
};
