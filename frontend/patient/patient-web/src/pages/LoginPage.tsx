import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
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
  } = useForm<FormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" }
  });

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
    <div className="patient-auth-wrap">
      <div className="patient-auth-card">
        <div style={{ marginBottom: 24 }}>
          <Link to="/" style={{ textDecoration: "none" }}>
            <BrandMark portalLabel="Patient Portal" />
          </Link>
          <h1 style={{ fontSize: 22, fontWeight: 700, marginTop: 18 }}>Welcome back</h1>
          <p style={{ fontSize: 14, color: "var(--color-text-secondary)", marginTop: 4 }}>
            Sign in to view appointments, prescriptions, and billing.
          </p>
        </div>

        {serverError && (
          <div style={{ marginBottom: 16 }}>
            <Alert tone="danger">{serverError}</Alert>
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="shms-stack" noValidate>
          <Input
            label="Email address"
            type="email"
            autoComplete="email"
            required
            placeholder="you@example.com"
            error={errors.email?.message}
            {...register("email")}
          />
          <Input
            label="Password"
            type="password"
            autoComplete="current-password"
            required
            placeholder="Enter your password"
            error={errors.password?.message}
            {...register("password")}
          />
          <Button type="submit" variant="primary" size="lg" fullWidth loading={isSubmitting}>
            Sign in
          </Button>
        </form>

        <p style={{ textAlign: "center", fontSize: 13, color: "var(--color-text-secondary)", marginTop: 20 }}>
          New to CarePoint? <Link to="/register">Create a patient account</Link>
        </p>
      </div>
    </div>
  );
};
