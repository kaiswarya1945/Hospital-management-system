import React, { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation, useQuery } from "@tanstack/react-query";
import { profileUpdateSchema, useShms } from "@shms/api-client";
import { Button, Card, CardHeader, ErrorState, Input, LoadingState, Textarea, useToast } from "@shms/ui";
import { DoctorLayout } from "../components/DoctorLayout";

type FormValues = z.infer<typeof profileUpdateSchema>;

export const ProfilePage: React.FC = () => {
  const { api, refreshSessionUser } = useShms();
  const toast = useToast();
  const query = useQuery({ queryKey: ["doctor", "profile"], queryFn: () => api.getMyProfile() });

  const { register, handleSubmit, reset, formState: { errors } } = useForm<FormValues>({
    resolver: zodResolver(profileUpdateSchema)
  });

  useEffect(() => {
    if (query.data) {
      reset({
        fullName: query.data.profile.fullName,
        phone: query.data.profile.phone ?? "",
        address: query.data.profile.address ?? ""
      });
    }
  }, [query.data, reset]);

  const mutation = useMutation({
    mutationFn: (v: FormValues) => api.updateMyProfile({ fullName: v.fullName, phone: v.phone || null, address: v.address || null }),
    onSuccess: () => {
      refreshSessionUser();
      query.refetch();
      toast.push("Profile updated.", "success");
    },
    onError: (err: Error) => toast.push(err.message, "error")
  });

  return (
    <DoctorLayout title="My Profile">
      {query.isLoading ? (
        <LoadingState />
      ) : query.error ? (
        <ErrorState message={(query.error as Error).message} />
      ) : (
        <Card style={{ maxWidth: 640 }}>
          <CardHeader title="Clinician contact details" subtitle={query.data?.email} />
          <form onSubmit={handleSubmit((v) => mutation.mutate(v))} className="shms-stack" noValidate>
            <Input label="Display name" required error={errors.fullName?.message} {...register("fullName")} />
            <Input label="Phone" error={errors.phone?.message} {...register("phone")} />
            <Textarea label="Hospital wing / office" error={errors.address?.message} {...register("address")} />
            <div className="shms-row" style={{ justifyContent: "flex-end" }}>
              <Button type="submit" variant="primary" loading={mutation.isPending}>Save changes</Button>
            </div>
          </form>
        </Card>
      )}
    </DoctorLayout>
  );
};
