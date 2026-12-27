import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { loginSchema, useShms } from "@shms/api-client";
import { Alert, BrandMark, Button, Input } from "@shms/ui";

type FormValues = z.infer<typeof loginSchema>;

export const LoginPage: React.FC = () => {
  const { login } = useShms();
  const navigate = useNavigate();
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting }
  } = useForm<FormValues>({ resolver: zodResolver(loginSchema) });

  const onSubmit = async (values: FormValues) => {
    setServerError(null);
    try {
      await login(values.email, values.password);
      navigate("/dashboard");
    } catch (err) {
      setServerError(err instanceof Error ? err.message : "Sign-in failed.");
    }
  };

  return (
    <div className="auth-wrap">
      <div className="auth-card">
        <div style={{ marginBottom: 24 }}>
          <BrandMark portalLabel="Doctor Portal" />
          <h1 style={{ fontSize: 22, fontWeight: 700, marginTop: 18 }}>Clinician sign in</h1>
          <p style={{ fontSize: 14, color: "var(--color-text-secondary)", marginTop: 4 }}>
            Provisioned hospital doctors only. Access is restricted to assigned patients and appointments.
          </p>
        </div>

        {serverError && (
          <div style={{ marginBottom: 16 }}>
            <Alert tone="danger">{serverError}</Alert>
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="shms-stack" noValidate>
          <Input label="Work email" type="email" required placeholder="doctor@carepoint.example" error={errors.email?.message} {...register("email")} />
          <Input label="Password" type="password" required placeholder="Enter your password" error={errors.password?.message} {...register("password")} />
          <Button type="submit" variant="primary" size="lg" fullWidth loading={isSubmitting}>
            Sign in to Doctor Portal
          </Button>
        </form>
      </div>
    </div>
  );
};
