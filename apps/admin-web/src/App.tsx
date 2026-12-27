import React from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import { useShms } from "@shms/api-client";
import { LoginPage } from "./pages/LoginPage";
import { DashboardPage } from "./pages/DashboardPage";
import { DoctorsPage } from "./pages/DoctorsPage";
import { DepartmentsPage } from "./pages/DepartmentsPage";
import { AppointmentsPage } from "./pages/AppointmentsPage";
import { LeaveApprovalsPage } from "./pages/LeaveApprovalsPage";
import { AnalyticsPage } from "./pages/AnalyticsPage";
import { AuditPage } from "./pages/AuditPage";
import { SettingsPage } from "./pages/SettingsPage";

const RequireAdmin: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { session } = useShms();
  if (!session || session.user.role !== "SUPER_ADMIN") {
    return <Navigate to="/login" replace />;
  }
  return <>{children}</>;
};

export const App: React.FC = () => (
  <Routes>
    <Route path="/login" element={<LoginPage />} />
    <Route path="/" element={<Navigate to="/dashboard" replace />} />
    <Route path="/dashboard" element={<RequireAdmin><DashboardPage /></RequireAdmin>} />
    <Route path="/doctors" element={<RequireAdmin><DoctorsPage /></RequireAdmin>} />
    <Route path="/departments" element={<RequireAdmin><DepartmentsPage /></RequireAdmin>} />
    <Route path="/appointments" element={<RequireAdmin><AppointmentsPage /></RequireAdmin>} />
    <Route path="/leave" element={<RequireAdmin><LeaveApprovalsPage /></RequireAdmin>} />
    <Route path="/analytics" element={<RequireAdmin><AnalyticsPage /></RequireAdmin>} />
    <Route path="/audit" element={<RequireAdmin><AuditPage /></RequireAdmin>} />
    <Route path="/settings" element={<RequireAdmin><SettingsPage /></RequireAdmin>} />
    <Route path="*" element={<Navigate to="/dashboard" replace />} />
  </Routes>
);
