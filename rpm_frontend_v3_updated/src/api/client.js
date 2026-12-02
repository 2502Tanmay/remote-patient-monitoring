import axios from 'axios';
import { getToken, clearAuthStorage } from '../auth/AuthContext';

// Relative by default: the Vite dev server proxies /api to the Spring backend
// (see vite.config.js), so the browser sees a same-origin request and CORS
// can't break login again. Set VITE_API_BASE_URL to point at a remote API.
const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || '/api',
  headers: { 'Content-Type': 'application/json' },
});

// Attach the JWT (if logged in) to every request.
api.interceptors.request.use((config) => {
  const token = getToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// If the token is missing/expired, the backend returns 401 for anything
// under /api/** except /api/auth/**. Clear the stale session and send
// the user back to the role picker so they can log in again.
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && !error.config?.url?.includes('/auth/')) {
      // Log exactly what failed before wiping the session - a silent
      // redirect here is very hard to debug otherwise.
      console.error(
        '[auth] 401 from', error.config?.method?.toUpperCase(), error.config?.url,
        '- clearing session and redirecting to /login.',
        error.response?.data,
      );
      clearAuthStorage();
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// ---- Auth ----
export const login = (username, password) => api.post('/auth/login', { username, password }).then(r => r.data);
export const getMe = () => api.get('/auth/me').then(r => r.data);
export const getDoctors = () => api.get('/users/doctors').then(r => r.data);
export const getNurses = () => api.get('/users/nurses').then(r => r.data);

// ---- Admin ----
export const getUserSummary = () => api.get('/users/summary').then(r => r.data);
export const createUser = (payload) => api.post('/users', payload).then(r => r.data);
export const assignNurseToDoctor = (nurseUsername, doctorFullName) =>
  api.patch(`/users/nurses/${nurseUsername}/assign-doctor`, { doctorFullName }).then(r => r.data);
export const updateUser = (username, payload) => api.patch(`/users/${username}`, payload).then(r => r.data);
export const deleteUser = (username) => api.delete(`/users/${username}`).then(r => r.data);
export const setDeviceStatus = (patientId, status) =>
  api.patch(`/devices/${patientId}/status`, { status }).then(r => r.data);
export const setSensorStatus = (patientId, sensorKey, enabled) =>
  api.patch(`/devices/${patientId}/sensors/${sensorKey}/status`, { enabled }).then(r => r.data);


// ---- Patients ----
export const getPatients = (params = {}) => api.get('/patients', { params }).then(r => r.data);
export const getDischargedPatients = () => api.get('/patients/discharged').then(r => r.data);
export const getPatient = (id) => api.get(`/patients/${id}`).then(r => r.data);
export const createPatient = (data) => api.post('/patients', data).then(r => r.data);
export const updatePatient = (id, data) => api.put(`/patients/${id}`, data).then(r => r.data);
export const deletePatient = (id) => api.delete(`/patients/${id}`);
// NOTE: the backend has no generic PATCH /patients/{id}/status endpoint -
// only dedicated /discharge and /readmit actions. Calling a "/status" route
// that doesn't exist always 404s, which is why discharge looked like it did
// nothing (the UI would just silently re-fetch the unchanged list).
export const dischargePatient = (id) => api.patch(`/patients/${id}/discharge`).then(r => r.data);
export const readmitPatient = (id) => api.patch(`/patients/${id}/readmit`).then(r => r.data);
export const assignNurse = (id, nurseFullName) => api.patch(`/patients/${id}/assign-nurse`, { nurseFullName }).then(r => r.data);

// ---- Dashboard ----
export const getDashboardSummary = () => api.get('/dashboard/summary').then(r => r.data);
export const getPatientCards = () => api.get('/dashboard/patients').then(r => r.data);
export const getPatientCard = (id) => api.get(`/dashboard/patients/${id}`).then(r => r.data);

// ---- Vitals ----
export const postVitals = (data) => api.post('/vitals', data).then(r => r.data);
export const getVitalHistory = (patientId) => api.get(`/vitals/${patientId}`).then(r => r.data);
export const getRecentVitals = (patientId) => api.get(`/vitals/${patientId}/recent`).then(r => r.data);
export const getLatestVitals = (patientId) => api.get(`/vitals/${patientId}/latest`).then(r => r.data);

// ---- Alerts ----
export const getAllAlerts = (params = {}) => api.get('/alerts', { params }).then(r => r.data);
export const getPatientAlerts = (patientId) => api.get(`/alerts/${patientId}`).then(r => r.data);
export const getAlertsTodaySummary = () => api.get('/alerts/summary/today').then(r => r.data);
export const acknowledgeAlert = (id) => api.patch(`/alerts/${id}/acknowledge`).then(r => r.data);

// ---- Analytics ----
export const getHeartRateTrend = (patientId) => api.get(`/analytics/${patientId}/trend`).then(r => r.data);
export const runRiskAssessment = (patientId) => api.post(`/analytics/${patientId}/risk-assessment`).then(r => r.data);
export const getReportHistory = (patientId) => api.get(`/analytics/${patientId}/reports`).then(r => r.data);

// ---- Reminders ----
export const getReminders = (patientId) => api.get(`/reminders/${patientId}`).then(r => r.data);
export const getPendingReminders = () => api.get('/reminders/pending/all').then(r => r.data);
export const getReminderSummary = () => api.get('/reminders/summary').then(r => r.data);
export const getUpcomingReminders = () => api.get('/reminders/upcoming/all').then(r => r.data);
export const getMissedReminders = () => api.get('/reminders/missed/all').then(r => r.data);
export const createReminder = (data) => api.post('/reminders', data).then(r => r.data);
export const completeReminder = (id) => api.patch(`/reminders/${id}/complete`).then(r => r.data);
export const deleteReminder = (id) => api.delete(`/reminders/${id}`);

// ---- Simulator ----
export const getSimulatorStatus = () => api.get('/simulator/status').then(r => r.data);
export const getMqttStatus = () => api.get('/simulator/mqtt-status').then(r => r.data);
export const pauseSimulator = () => api.post('/simulator/pause').then(r => r.data);
export const resumeSimulator = () => api.post('/simulator/resume').then(r => r.data);
export const stopSimulator = () => api.post('/simulator/stop').then(r => r.data);
export const generateAllVitals = () => api.post('/simulator/generate-all');
export const generateVitalsFor = (patientId) => api.post(`/simulator/generate/${patientId}`).then(r => r.data);
export const generateNormalVitalsFor = (patientId) => api.post(`/simulator/normal/${patientId}`).then(r => r.data);
export const generateWarningVitalsFor = (patientId) => api.post(`/simulator/warning/${patientId}`).then(r => r.data);
export const generateCriticalVitalsFor = (patientId) => api.post(`/simulator/critical/${patientId}`).then(r => r.data);

// Downloads the PDF report and triggers a browser save-as - can't just
// window.open() the URL since auth is a Bearer header, not a cookie, so the
// request has to go through axios and the blob turned into a download link.
export const downloadPatientReportPdf = async (patientId, patientName) => {
  const res = await api.get(`/patients/${patientId}/report/pdf`, { responseType: 'blob' });
  const blob = new Blob([res.data], { type: 'application/pdf' });
  const url = window.URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${(patientName || patientId).replace(/\s+/g, '_')}_report.pdf`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.URL.revokeObjectURL(url);
};
export const triggerEmergencyEvent = (patientId, eventType) =>
  api.post('/simulator/emergency-event', { patientId, eventType }).then(r => r.data);
export const triggerCustomEvent = (patientId, parameter, value) =>
  api.post('/simulator/custom-event', { patientId, parameter, value }).then(r => r.data);
export const reconnectDevice = (patientId) => api.post(`/simulator/reconnect/${patientId}`).then(r => r.data);

// ---- Devices ----
export const getDevices = () => api.get('/devices').then(r => r.data);
export const getDeviceSummary = () => api.get('/devices/summary').then(r => r.data);
export const getPatientSensorStatus = (patientId) => api.get(`/devices/${patientId}/sensors`).then(r => r.data);

export default api;
