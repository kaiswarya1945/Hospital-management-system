import React, { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation, useQuery } from "@tanstack/react-query";
import { profileUpdateSchema, useShms } from "@shms/api-client";
import { Button, Card, CardHeader, ErrorState, Input, LoadingState, Textarea, useToast } from "@shms/ui";
import { PatientLayout } from "../components/PatientLayout";

type FormValues = z.infer<typeof profileUpdateSchema>;

export const ProfilePage: React.FC = () => {
  const { api, refreshSessionUser } = useShms();
  const toast = useToast();

  const profileQuery = useQuery({ queryKey: ["patient", "profile"], queryFn: () => api.getMyProfile() });

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isDirty }
  } = useForm<FormValues>({
    resolver: zodResolver(profileUpdateSchema)
  });

  useEffect(() => {
    if (profileQuery.data) {
      const p = profileQuery.data.profile;
      reset({
        fullName: p.fullName,
        phone: p.phone ?? "",
        dateOfBirth: p.dateOfBirth ?? "",
        gender: p.gender ?? "",
        bloodGroup: p.bloodGroup ?? "",
        allergiesText: p.allergies.join(", "),
        emergencyContact: p.emergencyContact ?? "",
        address: p.address ?? ""
      });
    }
  }, [profileQuery.data, reset]);

  const updateMutation = useMutation({
    mutationFn: (values: FormValues) =>
      api.updateMyProfile({
        fullName: values.fullName,
        phone: values.phone || null,
        dateOfBirth: values.dateOfBirth || null,
        gender: values.gender || null,
        bloodGroup: values.bloodGroup || null,
        allergies: (values.allergiesText ?? "")
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
        emergencyContact: values.emergencyContact || null,
        address: values.address || null
      }),
    onSuccess: () => {
      refreshSessionUser();
      profileQuery.refetch();
      toast.push("Profile updated successfully.", "success");
    },
    onError: (err: Error) => toast.push(err.message, "error")
  });

  return (
    <PatientLayout title="My Profile">
      {profileQuery.isLoading ? (
        <LoadingState label="Loading profile…" />
      ) : profileQuery.error ? (
        <ErrorState message={(profileQuery.error as Error).message} onRetry={() => profileQuery.refetch()} />
      ) : (
        <Card style={{ maxWidth: 760 }}>
          <CardHeader title="Personal & contact details" subtitle={`Signed in as ${profileQuery.data?.email}`} />
          <form onSubmit={handleSubmit((v) => updateMutation.mutate(v))} className="shms-stack" noValidate>
            <div className="shms-grid shms-grid--2">
              <Input label="Full name" required error={errors.fullName?.message} {...register("fullName")} />
              <Input label="Phone" error={errors.phone?.message} {...register("phone")} />
              <Input label="Date of birth" type="date" error={errors.dateOfBirth?.message} {...register("dateOfBirth")} />
              <Input label="Gender" error={errors.gender?.message} {...register("gender")} />
              <Input label="Blood group" placeholder="e.g. O+" error={errors.bloodGroup?.message} {...register("bloodGroup")} />
              <Input label="Emergency contact" error={errors.emergencyContact?.message} {...register("emergencyContact")} />
            </div>
            <Input
              label="Known allergies"
              hint="Comma-separated list (e.g. Penicillin, Latex)"
              error={errors.allergiesText?.message}
              {...register("allergiesText")}
            />
            <Textarea label="Address" error={errors.address?.message} {...register("address")} />
            <div className="shms-row" style={{ justifyContent: "flex-end" }}>
              <Button type="submit" variant="primary" loading={updateMutation.isPending} disabled={!isDirty && !updateMutation.isPending}>
                Save changes
              </Button>
            </div>
          </form>
        </Card>
      )}
    </PatientLayout>
  );
};
