import Navbar from "./components/Navbar";
import ProtectedRoute from "./components/ProtectedRoute";
import { Navigate, Route, Routes, useOutletContext } from "react-router-dom";
import DashboardPage from "./pages/DashboardPage";
import PatientsPage from "./pages/PatientsPage";
import NewPatientPage from "./pages/NewPatientPage";
import PatientDetailsPage from "./pages/PatientDetailsPage";
import CalendarPage from "./pages/CalendarPage";
import AuthPage from "./pages/AuthPage";
import SubscriptionPage from "./pages/SubscriptionPage";
import { Outlet } from "react-router-dom";
import AppointmentResponsePage from "./pages/AppointmentResponsePage";
import ClinicalTemplatesPage from "./pages/ClinicalTemplatesPage";
import AnamnesisTemplatesPage from "./pages/AnamnesisTemplatesPage";
import FinancePage from "./pages/FinancePage";
import { useState } from "react";
import AlertCenter from "./components/AlertCenter";
import ReportsPage from "./pages/ReportsPage";
import TermsPage from "./pages/TermsPage";
import PrivacyPage from "./pages/PrivacyPage";
import ConsentPage from "./pages/ConsentPage";

function AppLayout() {
  const { account } = useOutletContext();
  const [alertsOpen, setAlertsOpen] = useState(false);
  const openAlerts = () => {
    window.dispatchEvent(new Event("psych-alerts-refresh"));
    setAlertsOpen(true);
  };

  return (
    <div className="flex h-dvh min-h-0 w-full overflow-hidden bg-[#faf8fb]">
      <Navbar account={account} onOpenAlerts={openAlerts} />
      <div className="flex h-full min-h-0 min-w-0 flex-1 overflow-hidden pl-20 md:pl-0">
        <Outlet />
      </div>
      <AlertCenter isOpen={alertsOpen} onClose={() => setAlertsOpen(false)} />
    </div>
  );
}

function App() {
  return (
    <Routes>
      <Route path="/entrar/*" element={<AuthPage mode="sign-in" />} />
      <Route path="/cadastro/*" element={<AuthPage mode="sign-up" />} />
      <Route path="/termos-de-uso" element={<TermsPage />} />
      <Route path="/politica-de-privacidade" element={<PrivacyPage />} />
      <Route path="/aceite-legal" element={<ConsentPage />} />
      <Route path="/assinatura" element={<SubscriptionPage />} />
      <Route
        path="/agendamento/:token"
        element={<AppointmentResponsePage />}
      />
      <Route element={<ProtectedRoute />}>
        <Route element={<AppLayout />}>
          <Route path="/" element={<DashboardPage />} />
          <Route path="/pacientes" element={<PatientsPage />} />
          <Route path="/pacientes/novo" element={<NewPatientPage />} />
          <Route path="/pacientes/:patientId" element={<PatientDetailsPage />} />
          <Route path="/calendario" element={<CalendarPage />} />
          <Route path="/modelos" element={<ClinicalTemplatesPage />} />
          <Route
            path="/modelos-anamnese"
            element={<AnamnesisTemplatesPage />}
          />
          <Route path="/financeiro" element={<FinancePage />} />
          <Route path="/relatorios" element={<ReportsPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Route>
    </Routes>
  );
}

export default App;
