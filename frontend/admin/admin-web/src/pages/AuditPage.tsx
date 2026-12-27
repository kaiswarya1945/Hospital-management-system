import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { formatUtcDateTime, useShms } from "@shms/api-client";
import { Alert, Button, Card, DataTable, EmptyState, ErrorState, LoadingState } from "@shms/ui";
import { AdminLayout } from "../components/AdminLayout";

export const AuditPage: React.FC = () => {
  const { api } = useShms();
  const [page, setPage] = useState(0);
  const pageSize = 15;

  const query = useQuery({
    queryKey: ["admin", "audit", page],
    queryFn: () => api.listAuditEvents(page, pageSize)
  });

  const total = query.data?.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  return (
    <AdminLayout title="Audit Activity Log">
      <Alert tone="info">
        Append-only operational audit trail. Clinical note contents, medications, passwords, and tokens are redacted from all summaries.
      </Alert>

      {query.isLoading ? (
        <LoadingState label="Loading audit log…" />
      ) : query.error ? (
        <ErrorState message={(query.error as Error).message} onRetry={() => query.refetch()} />
      ) : (
        <Card style={{ padding: 0, overflow: "hidden" }}>
          <DataTable
            caption="Operational audit events"
            rows={query.data?.items ?? []}
            rowKey={(e) => e.id}
            empty={<div style={{ padding: 20 }}><EmptyState title="No audit events" description="Key mutations will be recorded here." /></div>}
            columns={[
              { key: "at", header: "Timestamp (UTC)", render: (e) => formatUtcDateTime(e.at) },
              { key: "actor", header: "Actor Role", render: (e) => <span className="shms-badge shms-badge--neutral">{e.actorRole}</span> },
              { key: "action", header: "Action", render: (e) => <code>{e.action}</code> },
              { key: "entity", header: "Entity", render: (e) => `${e.entityType} · ${e.entityId}` },
              { key: "summary", header: "Summary", render: (e) => e.summary }
            ]}
          />
          <div className="shms-between" style={{ padding: "12px 16px", borderTop: "1px solid var(--color-border)" }}>
            <span className="shms-hint">Page {page + 1} of {totalPages} ({total} events)</span>
            <div className="shms-row">
              <Button variant="secondary" size="sm" disabled={page === 0} onClick={() => setPage((p) => p - 1)}>Previous</Button>
              <Button variant="secondary" size="sm" disabled={page + 1 >= totalPages} onClick={() => setPage((p) => p + 1)}>Next</Button>
            </div>
          </div>
        </Card>
      )}
    </AdminLayout>
  );
};
