import React from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { formatUtcDate, leaveRequestSchema, useShms } from "@shms/api-client";
import { Alert, Button, Card, CardHeader, DataTable, EmptyState, ErrorState, Input, LoadingState, StatCard, StatusBadge, Textarea, useToast } from "@shms/ui";
import { DoctorLayout } from "../components/DoctorLayout";

type FormValues = z.infer<typeof leaveRequestSchema>;

export const LeavePage: React.FC = () => {
  const { api } = useShms();
  const queryClient = useQueryClient();
  const toast = useToast();

  const query = useQuery({ queryKey: ["doctor", "leave"], queryFn: () => api.listDoctorLeave() });

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors }
  } = useForm<FormValues>({ resolver: zodResolver(leaveRequestSchema) });

  const submitMutation = useMutation({
    mutationFn: (values: FormValues) => api.submitLeaveRequest(values),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["doctor", "leave"] });
      toast.push("Leave request submitted (PENDING admin review).", "success");
      reset();
    },
    onError: (err: Error) => toast.push(err.message, "error")
  });

  const cancelMutation = useMutation({
    mutationFn: (id: string) => api.cancelLeaveRequest(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["doctor", "leave"] });
      toast.push("Pending leave request cancelled.", "info");
    },
    onError: (err: Error) => toast.push(err.message, "error")
  });

  return (
    <DoctorLayout title="Leave Requests">
      {query.isLoading ? (
        <LoadingState label="Loading leave balance…" />
      ) : query.error ? (
        <ErrorState message={(query.error as Error).message} onRetry={() => query.refetch()} />
      ) : (
        <>
          <div className="shms-grid shms-grid--3">
            <StatCard label="Annual allowance" value={`${query.data?.allowanceDays ?? 0} days`} delta="Configured by admin policy" />
            <StatCard label="Approved days used" value={`${query.data?.usedDays ?? 0} days`} delta="This policy period" />
            <StatCard label="Remaining balance" value={`${query.data?.remainingDays ?? 0} days`} delta="Available to request" />
          </div>

          <div className="shms-grid shms-grid--2" style={{ alignItems: "start" }}>
            <Card>
              <CardHeader title="Submit leave request" subtitle="Starts as PENDING; approval checks allowance and affected appointments" />
              <form onSubmit={handleSubmit((v) => submitMutation.mutate(v))} className="shms-stack" noValidate>
                <div className="shms-grid shms-grid--2">
                  <Input label="Start date" type="date" required error={errors.startDate?.message} {...register("startDate")} />
                  <Input label="End date" type="date" required error={errors.endDate?.message} {...register("endDate")} />
                </div>
                <Textarea label="Reason" required placeholder="Conference, medical leave, family travel…" error={errors.reason?.message} {...register("reason")} />
                <Alert tone="info">
                  If confirmed appointments overlap your requested dates, administration must reschedule or resolve them before approving.
                </Alert>
                <Button type="submit" variant="primary" loading={submitMutation.isPending}>
                  Submit leave request
                </Button>
              </form>
            </Card>

            <Card style={{ padding: 0, overflow: "hidden" }}>
              <div style={{ padding: "18px 20px 0" }}>
                <CardHeader title="My requests" subtitle="Review statuses and decision reasons" />
              </div>
              <DataTable
                caption="Doctor leave requests"
                rows={query.data?.requests ?? []}
                rowKey={(r) => r.id}
                empty={<div style={{ padding: 20 }}><EmptyState title="No leave requests" description="Your submitted requests appear here." /></div>}
                columns={[
                  {
                    key: "dates",
                    header: "Dates",
                    render: (r) => (
                      <div>
                        <strong>{formatUtcDate(r.startDate)} → {formatUtcDate(r.endDate)}</strong>
                        <div className="shms-hint">{r.daysRequested} day(s)</div>
                      </div>
                    )
                  },
                  {
                    key: "status",
                    header: "Status",
                    render: (r) => (
                      <div>
                        <StatusBadge status={r.status} />
                        {r.decisionReason && <div className="shms-hint" style={{ marginTop: 4 }}>{r.decisionReason}</div>}
                      </div>
                    )
                  },
                  {
                    key: "action",
                    header: "Action",
                    align: "right",
                    render: (r) =>
                      r.status === "PENDING" ? (
                        <Button variant="secondary" size="sm" onClick={() => cancelMutation.mutate(r.id)}>
                          Cancel
                        </Button>
                      ) : (
                        <span className="shms-hint">—</span>
                      )
                  }
                ]}
              />
            </Card>
          </div>
        </>
      )}
    </DoctorLayout>
  );
};
