import React from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import { useShms } from "@shms/api-client";
import { LandingPage } from "./pages/LandingPage";
import { LoginPage } from "./pages/LoginPage";
import { RegisterPage } from "./pages/RegisterPage";
import { DashboardPage } from "./pages/DashboardPage";
import { DoctorsPage } from "./pages/DoctorsPage";
import { DoctorDetailPage } from "./pages/DoctorDetailPage";
import { TreatmentsPage } from "./pages/TreatmentsPage";
import { BookAppointmentPage } from "./pages/BookAppointmentPage";
import { AppointmentsPage } from "./pages/AppointmentsPage";
import { PrescriptionsPage } from "./pages/PrescriptionsPage";
import { BillingPage } from "./pages/BillingPage";
import { ProfilePage } from "./pages/ProfilePage";

const RequirePatient: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { session } = useShms();
  if (!session || session.user.role !== "PATIENT") {
    return <Navigate to="/login" replace />;
  }
  return <>{children}</>;
};

export const App: React.FC = () => (
  <Routes>
    <Route path="/" element={<LandingPage />} />
    <Route path="/login" element={<LoginPage />} />
    <Route path="/register" element={<RegisterPage />} />

    <Route path="/dashboard" element={<RequirePatient><DashboardPage /></RequirePatient>} />
    <Route path="/doctors" element={<RequirePatient><DoctorsPage /></RequirePatient>} />
    <Route path="/doctors/:id" element={<RequirePatient><DoctorDetailPage /></RequirePatient>} />
    <Route path="/treatments" element={<RequirePatient><TreatmentsPage /></RequirePatient>} />
    <Route path="/appointments/new" element={<RequirePatient><BookAppointmentPage /></RequirePatient>} />
    <Route path="/appointments" element={<RequirePatient><AppointmentsPage /></RequirePatient>} />
    <Route path="/prescriptions" element={<RequirePatient><PrescriptionsPage /></RequirePatient>} />
    <Route path="/billing" element={<RequirePatient><BillingPage /></RequirePatient>} />
    <Route path="/profile" element={<RequirePatient><ProfilePage /></RequirePatient>} />

    <Route path="*" element={<Navigate to="/" replace />} />
  </Routes>
);
