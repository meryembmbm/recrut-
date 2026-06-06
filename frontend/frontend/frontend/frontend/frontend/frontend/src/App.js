import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import Jobs from './pages/Jobs';
import Upload from './pages/Upload';
import Candidates from './pages/Candidates';
import CandidateDetail from './pages/CandidateDetail';
import Questions from './pages/Questions';
import Report from './pages/Report';

// Espace candidat
import CandidateLogin from './pages/CandidateLogin';
import CandidateRegister from './pages/CandidateRegister';
import CandidateOffers from './pages/CandidateOffers';
import CandidateApply from './pages/CandidateApply';
import CandidateMyApplications from './pages/CandidateMyApplications';
import CandidateNotifications from './pages/CandidateNotifications';

// ── Guard recruteur ────────────────────────────────────────────────────────────
function PrivateRoute({ children }) {
  const token = localStorage.getItem('token');
  const user  = JSON.parse(localStorage.getItem('user') || '{}');
  if (!token || (user.role !== 'recruiter' && user.role !== 'admin')) {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    return <Navigate to="/login" replace />;
  }
  return children;
}

// ── Guard candidat ─────────────────────────────────────────────────────────────
function CandidatePrivateRoute({ children }) {
  const token = localStorage.getItem('candidate_token');
  const user  = JSON.parse(localStorage.getItem('candidate_user') || '{}');
  if (!token || user.role !== 'candidate') {
    localStorage.removeItem('candidate_token');
    localStorage.removeItem('candidate_user');
    return <Navigate to="/candidate/login" replace />;
  }
  return children;
}

function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* ── Routes recruteur ── */}
        <Route path="/login"    element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/dashboard"       element={<PrivateRoute><Dashboard /></PrivateRoute>} />
        <Route path="/jobs"            element={<PrivateRoute><Jobs /></PrivateRoute>} />
        <Route path="/upload"          element={<PrivateRoute><Upload /></PrivateRoute>} />
        <Route path="/candidates"      element={<PrivateRoute><Candidates /></PrivateRoute>} />
        <Route path="/candidates/:id"  element={<PrivateRoute><CandidateDetail /></PrivateRoute>} />
        <Route path="/questions"       element={<PrivateRoute><Questions /></PrivateRoute>} />
        <Route path="/report"          element={<PrivateRoute><Report /></PrivateRoute>} />

        {/* ── Routes candidat ── */}
        <Route path="/candidate/login"            element={<CandidateLogin />} />
        <Route path="/candidate/register"         element={<CandidateRegister />} />
        <Route path="/candidate/offers"           element={<CandidatePrivateRoute><CandidateOffers /></CandidatePrivateRoute>} />
        <Route path="/candidate/apply/:jobId"     element={<CandidatePrivateRoute><CandidateApply /></CandidatePrivateRoute>} />
        <Route path="/candidate/my-applications"  element={<CandidatePrivateRoute><CandidateMyApplications /></CandidatePrivateRoute>} />
        <Route path="/candidate/notifications"    element={<CandidatePrivateRoute><CandidateNotifications /></CandidatePrivateRoute>} />

        {/* Redirection par défaut */}
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;