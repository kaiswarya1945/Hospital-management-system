import React from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import { useShms } from "@shms/api-client";
import { LoginPage } from "./pages/LoginPage";
import { DashboardPage } from "./pages/DashboardPage";
import { AppointmentsPage } from "./pages/AppointmentsPage";
import { AppointmentDetailPage } from "./pages/AppointmentDetailPage";
import { PatientHistoryPage } from "./pages/PatientHistoryPage";
import { PrescriptionEditorPage } from "./pages/PrescriptionEditorPage";
import { AvailabilityPage } from "./pages/AvailabilityPage";
import { LeavePage } from "./pages/LeavePage";
import { ProfilePage } from "./pages/ProfilePage";

const RequireDoctor: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { session } = useShms();
  if (!session || session.user.role !== "DOCTOR") {
    return <Navigate to="/login" replace />;
  }
  return <>{children}</>;
};

export const App: React.FC = () => (
  <Routes>
    <Route path="/login" element={<LoginPage />} />
    <Route path="/" element={<Navigate to="/dashboard" replace />} />
    <Route path="/dashboard" element={<RequireDoctor><DashboardPage /></RequireDoctor>} />
    <Route path="/appointments" element={<RequireDoctor><AppointmentsPage /></RequireDoctor>} />
    <Route path="/appointments/:id" element={<RequireDoctor><AppointmentDetailPage /></RequireDoctor>} />
    <Route path="/patients/:id/history" element={<RequireDoctor><PatientHistoryPage /></RequireDoctor>} />
    <Route path="/prescriptions/new" element={<RequireDoctor><PrescriptionEditorPage /></RequireDoctor>} />
    <Route path="/availability" element={<RequireDoctor><AvailabilityPage /></RequireDoctor>} />
    <Route path="/leave" element={<RequireDoctor><LeavePage /></RequireDoctor>} />
    <Route path="/profile" element={<RequireDoctor><ProfilePage /></RequireDoctor>} />
    <Route path="*" element={<Navigate to="/dashboard" replace />} />
  </Routes>
);
