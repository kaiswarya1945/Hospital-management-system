import React, { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus } from "lucide-react";
import { departmentSchema, type Department, useShms } from "@shms/api-client";
import { Button, Card, DataTable, EmptyState, ErrorState, Input, LoadingState, Modal, StatusBadge, Textarea, useToast } from "@shms/ui";
import { AdminLayout } from "../components/AdminLayout";

type FormValues = z.infer<typeof departmentSchema>;

export const DepartmentsPage: React.FC = () => {
  const { api } = useShms();
  const queryClient = useQueryClient();
  const toast = useToast();
  const [modalOpen, setModalOpen] = useState(false);

  const query = useQuery({ queryKey: ["admin", "departments"], queryFn: () => api.listDepartments(true) });
  const { register, handleSubmit, reset, formState: { errors } } = useForm<FormValues>({ resolver: zodResolver(departmentSchema) });

  const createMutation = useMutation({
    mutationFn: (v: FormValues) => api.createDepartment(v),
    onSuccess: (dept) => {
      queryClient.invalidateQueries({ queryKey: ["admin", "departments"] });
      toast.push(`Department "${dept.name}" created.`, "success");
      reset();
      setModalOpen(false);
    },
    onError: (err: Error) => toast.push(err.message, "error")
  });

  const toggleMutation = useMutation({
    mutationFn: (dept: Department) => api.updateDepartment(dept.id, { active: !dept.active }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin", "departments"] });
      toast.push("Department status updated.", "info");
    }
  });

  return (
    <AdminLayout
      title="Departments"
      headerActions={
        <Button variant="primary" size="sm" onClick={() => setModalOpen(true)}>
          <Plus size={15} aria-hidden="true" /> Add department
        </Button>
      }
    >
      {query.isLoading ? (
        <LoadingState label="Loading departments…" />
      ) : query.error ? (
        <ErrorState message={(query.error as Error).message} onRetry={() => query.refetch()} />
      ) : (
        <Card style={{ padding: 0, overflow: "hidden" }}>
          <DataTable
            caption="Hospital departments"
            rows={query.data ?? []}
            rowKey={(d) => d.id}
            empty={<div style={{ padding: 20 }}><EmptyState title="No departments" description="Add your first hospital department." /></div>}
            columns={[
              { key: "name", header: "Name", render: (d) => <strong>{d.name}</strong> },
              { key: "slug", header: "Slug", render: (d) => <code>{d.slug}</code> },
              { key: "desc", header: "Description", render: (d) => d.description },
              { key: "status", header: "Status", render: (d) => <StatusBadge status={d.active ? "ACTIVE" : "DISABLED"} /> },
              {
                key: "action",
                header: "Action",
                align: "right",
                render: (d) => (
                  <Button variant="secondary" size="sm" onClick={() => toggleMutation.mutate(d)}>
                    {d.active ? "Deactivate" : "Activate"}
                  </Button>
                )
              }
            ]}
          />
        </Card>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Create department" subtitle="Slugs are uniquely indexed in MongoDB">
        <form onSubmit={handleSubmit((v) => createMutation.mutate(v))} className="shms-stack" noValidate>
          <Input label="Department name" required placeholder="Radiology" error={errors.name?.message} {...register("name")} />
          <Textarea label="Description" required placeholder="Diagnostic imaging and clinical scans…" error={errors.description?.message} {...register("description")} />
          <div className="shms-modal__footer" style={{ paddingBottom: 0 }}>
            <Button type="button" variant="secondary" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit" variant="primary" loading={createMutation.isPending}>Create department</Button>
          </div>
        </form>
      </Modal>
    </AdminLayout>
  );
};
