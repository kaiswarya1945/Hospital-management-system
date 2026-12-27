import React, { useState } from "react";
import { Link } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AlertTriangle } from "lucide-react";
import { formatUtcDate, type LeaveRequest, useShms } from "@shms/api-client";
import { Alert, Button, Card, DataTable, EmptyState, ErrorState, LoadingState, Modal, StatusBadge, Textarea, useToast } from "@shms/ui";
import { AdminLayout } from "../components/AdminLayout";

export const LeaveApprovalsPage: React.FC = () => {
  const { api } = useShms();
  const queryClient = useQueryClient();
  const toast = useToast();

  const [reviewing, setReviewing] = useState<{ request: LeaveRequest; decision: "APPROVED" | "REJECTED" } | null>(null);
  const [reason, setReason] = useState("");
  const [modalError, setModalError] = useState<string | null>(null);

  const query = useQuery({ queryKey: ["admin", "leave"], queryFn: () => api.listAllLeave() });

  const decideMutation = useMutation({
    mutationFn: () =>
      api.decideLeave({
        leaveId: reviewing!.request.id,
        decision: reviewing!.decision,
        reason
      }),
    onSuccess: (updated) => {
      queryClient.invalidateQueries({ queryKey: ["admin"] });
      toast.push(`Leave request ${updated.status.toLowerCase()} with recorded audit trail.`, "success");
      setReviewing(null);
      setReason("");
      setModalError(null);
    },
    onError: (err: Error) => setModalError(err.message)
  });

  return (
    <AdminLayout title="Leave Approvals">
      <Alert tone="info">
        Approvals enforce configured allowance limits, prevent overlapping approved leave, and block approval while affected confirmed appointments remain unresolved.
      </Alert>

      {query.isLoading ? (
        <LoadingState label="Loading leave requests…" />
      ) : query.error ? (
        <ErrorState message={(query.error as Error).message} onRetry={() => query.refetch()} />
      ) : (
        <Card style={{ padding: 0, overflow: "hidden" }}>
          <DataTable
            caption="Doctor leave requests"
            rows={query.data ?? []}
            rowKey={(lr) => lr.id}
            empty={<div style={{ padding: 20 }}><EmptyState title="No leave requests" description="Doctor requests will appear here for review." /></div>}
            columns={[
              {
                key: "doctor",
                header: "Doctor",
                render: (lr) => (
                  <div>
                    <strong>{lr.doctorName}</strong>
                    <div className="shms-hint">{lr.departmentName}</div>
                  </div>
                )
              },
              {
                key: "dates",
                header: "Dates & Days",
                render: (lr) => (
                  <div>
                    <strong>{formatUtcDate(lr.startDate)} → {formatUtcDate(lr.endDate)}</strong>
                    <div className="shms-hint">{lr.daysRequested} day(s) · {lr.remainingAllowanceDays ?? 0}d remaining</div>
                  </div>
                )
              },
              {
                key: "conflicts",
                header: "Conflicts",
                render: (lr) =>
                  lr.status === "PENDING" && (lr.affectedAppointmentCount ?? 0) > 0 ? (
                    <div className="shms-row" style={{ gap: 4, color: "var(--color-danger)", fontSize: 12, fontWeight: 600 }}>
                      <AlertTriangle size={14} aria-hidden="true" />
                      {lr.affectedAppointmentCount} visit(s) · <Link to="/appointments">Resolve</Link>
                    </div>
                  ) : (
                    <span className="shms-hint">None</span>
                  )
              },
              {
                key: "status",
                header: "Status",
                render: (lr) => (
                  <div>
                    <StatusBadge status={lr.status} />
                    {lr.decisionReason && <div className="shms-hint" style={{ marginTop: 4 }}>{lr.decisionReason}</div>}
                  </div>
                )
              },
              {
                key: "actions",
                header: "Decision",
                align: "right",
                render: (lr) =>
                  lr.status === "PENDING" ? (
                    <div className="shms-row" style={{ justifyContent: "flex-end" }}>
                      <Button
                        variant="teal"
                        size="sm"
                        onClick={() => {
                          setReviewing({ request: lr, decision: "APPROVED" });
                          setReason("");
                          setModalError(null);
                        }}
                      >
                        Approve
                      </Button>
                      <Button
                        variant="danger"
                        size="sm"
                        onClick={() => {
                          setReviewing({ request: lr, decision: "REJECTED" });
                          setReason("");
                          setModalError(null);
                        }}
                      >
                        Reject
                      </Button>
                    </div>
                  ) : (
                    <span className="shms-hint">Decided</span>
                  )
              }
            ]}
          />
        </Card>
      )}

      <Modal
        open={Boolean(reviewing)}
        onClose={() => setReviewing(null)}
        title={reviewing?.decision === "APPROVED" ? "Approve leave request" : "Reject leave request"}
        subtitle={reviewing ? `${reviewing.request.doctorName} · ${reviewing.request.daysRequested} day(s)` : ""}
        footer={
          <>
            <Button variant="secondary" onClick={() => setReviewing(null)}>Cancel</Button>
            <Button
              variant={reviewing?.decision === "REJECTED" ? "danger" : "primary"}
              loading={decideMutation.isPending}
              onClick={() => {
                if (!reason.trim()) return setModalError("A decision reason is required for the audit log.");
                decideMutation.mutate();
              }}
            >
              Confirm {reviewing?.decision === "APPROVED" ? "approval" : "rejection"}
            </Button>
          </>
        }
      >
        <div className="shms-stack">
          {modalError && <Alert tone="danger">{modalError}</Alert>}
          <Textarea
            label="Decision reason"
            required
            placeholder="Record policy check and reason for audit history…"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
          />
        </div>
      </Modal>
    </AdminLayout>
  );
};
