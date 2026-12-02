import { lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';

import { AuthProvider } from './auth/AuthContext';
import { ThemeProvider } from './components/ThemeContext';
import ProtectedRoute from './auth/ProtectedRoute';

// Pages are split into their own chunks so the first paint only downloads the
// login flow instead of every dashboard, recharts and the whole app at once.
// Each role's screens (and recharts, which only chart pages need) load on
// first navigation and are then cached by the browser.
const RoleSelect = lazy(() => import('./pages/auth/RoleSelect'));
const LoginPage = lazy(() => import('./pages/auth/LoginPage'));

const DoctorLayout = lazy(() => import('./layouts/DoctorLayout'));
const NurseLayout = lazy(() => import('./layouts/NurseLayout'));
const SimulatorLayout = lazy(() => import('./layouts/SimulatorLayout'));
const AdminLayout = lazy(() => import('./layouts/AdminLayout'));

const DoctorOverview = lazy(() => import('./pages/doctor/DoctorOverview'));
const DoctorPatients = lazy(() => import('./pages/doctor/DoctorPatients'));
const DoctorDischargedPatients = lazy(() => import('./pages/doctor/DoctorDischargedPatients'));
const DoctorPatientDetail = lazy(() => import('./pages/doctor/DoctorPatientDetail'));
const DoctorReports = lazy(() => import('./pages/doctor/DoctorReports'));
const DoctorPrescriptions = lazy(() => import('./pages/doctor/DoctorPrescriptions'));
const DoctorAlerts = lazy(() => import('./pages/doctor/DoctorAlerts'));
const DoctorProfile = lazy(() => import('./pages/doctor/DoctorProfile'));

const NurseLiveMonitoring = lazy(() => import('./pages/nurse/NurseLiveMonitoring'));
const NurseRegisterPatient = lazy(() => import('./pages/nurse/NurseRegisterPatient'));
const NurseAlerts = lazy(() => import('./pages/nurse/NurseAlerts'));
const NurseMedications = lazy(() => import('./pages/nurse/NurseMedications'));
const NurseCriticalPatients = lazy(() => import('./pages/nurse/NurseCriticalPatients'));
const NurseReports = lazy(() => import('./pages/nurse/NurseReports'));
const NurseProfile = lazy(() => import('./pages/nurse/NurseProfile'));

const SimulatorGenerateVitals = lazy(() => import('./pages/simulator/SimulatorGenerateVitals'));
const SimulatorAutoSimulation = lazy(() => import('./pages/simulator/SimulatorAutoSimulation'));
const SimulatorEmergencyEvents = lazy(() => import('./pages/simulator/SimulatorEmergencyEvents'));
const SimulatorDeviceStatus = lazy(() => import('./pages/simulator/SimulatorDeviceStatus'));
const SimulatorLogs = lazy(() => import('./pages/simulator/SimulatorLogs'));
const AdminOverview = lazy(() => import('./pages/admin/AdminOverview'));
const AdminDoctors = lazy(() => import('./pages/admin/AdminDoctors'));
const AdminNurses = lazy(() => import('./pages/admin/AdminNurses'));
const AdminAssignments = lazy(() => import('./pages/admin/AdminAssignments'));
const AdminDevices = lazy(() => import('./pages/admin/AdminDevices'));
const AdminProfile = lazy(() => import('./pages/admin/AdminProfile'));

function PageFallback() {
  return <div style={{ padding: 24, fontSize: 13, color: 'var(--text-muted)' }}>Loading…</div>;
}

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
      <BrowserRouter>
        <Suspense fallback={<PageFallback />}>
          <Routes>
            <Route path="/" element={<Navigate to="/login" replace />} />

            <Route path="/login" element={<RoleSelect />} />
            <Route path="/login/:role" element={<LoginPage />} />

            <Route
              path="/doctor"
              element={<ProtectedRoute role="DOCTOR"><DoctorLayout /></ProtectedRoute>}
            >
              <Route index element={<DoctorOverview />} />
              <Route path="patients" element={<DoctorPatients />} />
              <Route path="patients/:id" element={<DoctorPatientDetail />} />
              <Route path="discharged" element={<DoctorDischargedPatients />} />
              <Route path="alerts" element={<DoctorAlerts />} />
              <Route path="reports" element={<DoctorReports />} />
              <Route path="prescriptions" element={<DoctorPrescriptions />} />
              <Route path="profile" element={<DoctorProfile />} />
            </Route>

            <Route
              path="/nurse"
              element={<ProtectedRoute role="NURSE"><NurseLayout /></ProtectedRoute>}
            >
              <Route index element={<NurseLiveMonitoring />} />
              <Route path="register" element={<NurseRegisterPatient />} />
              <Route path="critical" element={<NurseCriticalPatients />} />
              <Route path="alerts" element={<NurseAlerts />} />
              <Route path="medications" element={<NurseMedications />} />
              <Route path="reports" element={<NurseReports />} />
              <Route path="profile" element={<NurseProfile />} />
            </Route>

            <Route
              path="/simulator"
              element={<ProtectedRoute role="SIMULATOR"><SimulatorLayout /></ProtectedRoute>}
            >
              <Route index element={<SimulatorGenerateVitals />} />
              <Route path="auto-simulation" element={<SimulatorAutoSimulation />} />
              <Route path="emergency-events" element={<SimulatorEmergencyEvents />} />
              <Route path="device-status" element={<SimulatorDeviceStatus />} />
              <Route path="logs" element={<SimulatorLogs />} />
            </Route>

            <Route
              path="/admin"
              element={<ProtectedRoute role="ADMIN"><AdminLayout /></ProtectedRoute>}
            >
              <Route index element={<AdminOverview />} />
              <Route path="doctors" element={<AdminDoctors />} />
              <Route path="nurses" element={<AdminNurses />} />
              <Route path="assignments" element={<AdminAssignments />} />
              <Route path="devices" element={<AdminDevices />} />
              <Route path="profile" element={<AdminProfile />} />
            </Route>

            <Route path="*" element={<Navigate to="/login" replace />} />
          </Routes>
        </Suspense>
      </BrowserRouter>
      </AuthProvider>
    </ThemeProvider>
  );
}
