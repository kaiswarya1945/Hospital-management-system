import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { registerPatientSchema, useShms } from "@shms/api-client";
import { Alert, BrandMark, Button, Input } from "@shms/ui";

type FormValues = z.infer<typeof registerPatientSchema>;

export const RegisterPage: React.FC = () => {
  const { registerPatient } = useShms();
  const navigate = useNavigate();
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting }
  } = useForm<FormValues>({
    resolver: zodResolver(registerPatientSchema)
  });

  const onSubmit = async (values: FormValues) => {
    setServerError(null);
    try {
      await registerPatient(values);
      navigate("/dashboard");
    } catch (err) {
      setServerError(err instanceof Error ? err.message : "Registration failed.");
    }
  };

  return (
    <div className="patient-auth-wrap">
      <div className="patient-auth-card">
        <div style={{ marginBottom: 24 }}>
          <Link to="/" style={{ textDecoration: "none" }}>
            <BrandMark portalLabel="Patient Portal" />
          </Link>
          <h1 style={{ fontSize: 22, fontWeight: 700, marginTop: 18 }}>Create patient account</h1>
          <p style={{ fontSize: 14, color: "var(--color-text-secondary)", marginTop: 4 }}>
            Public registration creates a patient account only. Staff accounts are provisioned by administrators.
          </p>
        </div>

        {serverError && (
          <div style={{ marginBottom: 16 }}>
            <Alert tone="danger">{serverError}</Alert>
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="shms-stack" noValidate>
          <Input
            label="Full name"
            required
            placeholder="Alex Rivera"
            error={errors.fullName?.message}
            {...register("fullName")}
          />
          <Input
            label="Email address"
            type="email"
            required
            placeholder="alex@example.com"
            error={errors.email?.message}
            {...register("email")}
          />
          <Input
            label="Phone number"
            type="tel"
            placeholder="+1-555-0199"
            error={errors.phone?.message}
            {...register("phone")}
          />
          <Input
            label="Password"
            type="password"
            required
            hint="Use at least 8 characters"
            error={errors.password?.message}
            {...register("password")}
          />
          <Button type="submit" variant="primary" size="lg" fullWidth loading={isSubmitting}>
            Create account
          </Button>
        </form>

        <p style={{ textAlign: "center", fontSize: 13, color: "var(--color-text-secondary)", marginTop: 20 }}>
          Already registered? <Link to="/login">Sign in</Link>
        </p>
      </div>
    </div>
  );
};
