import React, { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ShieldAlert } from "lucide-react";
import { formatMoney, formatUtcDateTime, type Invoice, type PaymentMethod, useShms } from "@shms/api-client";
import { Alert, Button, Card, CardHeader, DataTable, EmptyState, ErrorState, LoadingState, Modal, Select, StatusBadge, useToast } from "@shms/ui";
import { PatientLayout } from "../components/PatientLayout";

export const BillingPage: React.FC = () => {
  const { api } = useShms();
  const queryClient = useQueryClient();
  const toast = useToast();
  const [payingInvoice, setPayingInvoice] = useState<Invoice | null>(null);
  const [method, setMethod] = useState<PaymentMethod>("SIMULATED");

  const invoicesQuery = useQuery({ queryKey: ["patient", "invoices"], queryFn: () => api.listMyInvoices() });
  const paymentsQuery = useQuery({ queryKey: ["patient", "payments"], queryFn: () => api.listMyPayments() });

  const payMutation = useMutation({
    mutationFn: (invoice: Invoice) =>
      api.payInvoiceSandbox({
        invoiceId: invoice.id,
        method,
        idempotencyKey: `SANDBOX-${invoice.id}-${Date.now()}`
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["patient", "invoices"] });
      queryClient.invalidateQueries({ queryKey: ["patient", "payments"] });
      queryClient.invalidateQueries({ queryKey: ["notifications"] });
      toast.push("Simulated sandbox payment completed (no real money charged).", "success");
      setPayingInvoice(null);
    },
    onError: (err: Error) => toast.push(err.message, "error")
  });

  const isLoading = invoicesQuery.isLoading || paymentsQuery.isLoading;
  const error = invoicesQuery.error || paymentsQuery.error;

  return (
    <PatientLayout title="Billing & Payments">
      <Alert tone="warning">
        <div className="shms-row" style={{ gap: 6 }}>
          <ShieldAlert size={15} aria-hidden="true" />
          <strong>Sandbox simulation only (P1 MVP):</strong> No real payment gateway is connected and no real money is processed.
        </div>
      </Alert>

      {isLoading ? (
        <LoadingState label="Loading invoices and receipts…" />
      ) : error ? (
        <ErrorState message={(error as Error).message} onRetry={() => { invoicesQuery.refetch(); paymentsQuery.refetch(); }} />
      ) : (
        <div className="shms-stack">
          <Card style={{ padding: 0, overflow: "hidden" }}>
            <div style={{ padding: "18px 20px 0" }}>
              <CardHeader title="Invoices" subtitle="Consultation and treatment charges" />
            </div>
            <DataTable
              caption="Patient invoices"
              rows={invoicesQuery.data ?? []}
              rowKey={(i) => i.id}
              empty={<div style={{ padding: 20 }}><EmptyState title="No invoices yet" description="Invoices appear here after booking appointments." /></div>}
              columns={[
                { key: "desc", header: "Description", render: (i) => <strong>{i.description}</strong> },
                { key: "issued", header: "Issued (UTC)", render: (i) => formatUtcDateTime(i.issuedAt) },
                { key: "amount", header: "Amount", render: (i) => formatMoney(i.amountMinor, i.currency) },
                { key: "status", header: "Status", render: (i) => <StatusBadge status={i.status} /> },
                {
                  key: "actions",
                  header: "Action",
                  align: "right",
                  render: (i) =>
                    i.status === "DUE" ? (
                      <Button variant="primary" size="sm" onClick={() => setPayingInvoice(i)}>
                        Pay (Sandbox)
                      </Button>
                    ) : (
                      <span style={{ fontSize: 12, color: "var(--color-text-secondary)" }}>Settled</span>
                    )
                }
              ]}
            />
          </Card>

          <Card style={{ padding: 0, overflow: "hidden" }}>
            <div style={{ padding: "18px 20px 0" }}>
              <CardHeader title="Sandbox payment history" subtitle="Idempotent simulated transaction references" />
            </div>
            <DataTable
              caption="Payment receipts"
              rows={paymentsQuery.data ?? []}
              rowKey={(p) => p.id}
              empty={<div style={{ padding: 20 }}><EmptyState title="No payments recorded" description="Completed simulated payments appear here." /></div>}
              columns={[
                { key: "ref", header: "Provider Ref", render: (p) => <code>{p.providerRef}</code> },
                { key: "method", header: "Method", render: (p) => p.method },
                { key: "amount", header: "Amount", render: (p) => formatMoney(p.amountMinor, p.currency) },
                { key: "status", header: "Status", render: (p) => <StatusBadge status={p.status} /> },
                { key: "created", header: "Recorded (UTC)", render: (p) => formatUtcDateTime(p.createdAt) }
              ]}
            />
          </Card>
        </div>
      )}

      <Modal
        open={Boolean(payingInvoice)}
        onClose={() => setPayingInvoice(null)}
        title="Simulated sandbox checkout"
        subtitle="Test payment workflow — zero real funds are charged"
        footer={
          <>
            <Button variant="secondary" onClick={() => setPayingInvoice(null)}>Cancel</Button>
            <Button
              variant="primary"
              loading={payMutation.isPending}
              onClick={() => payingInvoice && payMutation.mutate(payingInvoice)}
            >
              Simulate payment
            </Button>
          </>
        }
      >
        {payingInvoice && (
          <div className="shms-stack">
            <div className="shms-card shms-card--muted" style={{ padding: 14 }}>
              <div style={{ fontSize: 13, color: "var(--color-text-secondary)" }}>{payingInvoice.description}</div>
              <div style={{ fontSize: 22, fontWeight: 700, marginTop: 6 }}>
                {formatMoney(payingInvoice.amountMinor, payingInvoice.currency)}
              </div>
            </div>
            <Select
              label="Simulated payment method"
              value={method}
              onChange={(e) => setMethod(e.target.value as PaymentMethod)}
              options={[
                { value: "SIMULATED", label: "Instant simulated settlement" },
                { value: "SANDBOX_CARD", label: "Sandbox card (test only)" },
                { value: "SANDBOX_BANK", label: "Sandbox bank transfer (test only)" }
              ]}
            />
          </div>
        )}
      </Modal>
    </PatientLayout>
  );
};
