import { Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from './auth.jsx';
import Layout from './components/Layout.jsx';
import Login from './pages/Login.jsx';
import Register from './pages/Register.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Courses from './pages/Courses.jsx';
import CourseDetail from './pages/CourseDetail.jsx';
import MyCourses from './pages/MyCourses.jsx';
// Lecturer pages
import Upload from './pages/Upload.jsx';
import Students from './pages/Students.jsx';
import Analytics from './pages/Analytics.jsx';
// Student pages
import Materials from './pages/Materials.jsx';
import Saved from './pages/Saved.jsx';
import Announcements from './pages/Announcements.jsx';

function Protected({ children, requiredRole }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="splash">Loading…</div>;
  if (!user) return <Navigate to="/login" replace />;
  if (requiredRole && user.role !== requiredRole) return <Navigate to="/" replace />;
  return <Layout>{children}</Layout>;
}

function Guest({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="splash">Loading…</div>;
  return user ? <Navigate to="/" replace /> : children;
}

export default function App() {
  return (
    <Routes>
      {/* Auth */}
      <Route path="/login"    element={<Guest><Login /></Guest>} />
      <Route path="/register" element={<Guest><Register /></Guest>} />

      {/* Shared */}
      <Route path="/"            element={<Protected><Dashboard /></Protected>} />
      <Route path="/courses"     element={<Protected><Courses /></Protected>} />
      <Route path="/courses/:id" element={<Protected><CourseDetail /></Protected>} />
      <Route path="/my-courses"  element={<Protected><MyCourses /></Protected>} />

      {/* Lecturer-only */}
      <Route path="/upload"    element={<Protected requiredRole="LECTURER"><Upload /></Protected>} />
      <Route path="/students"  element={<Protected requiredRole="LECTURER"><Students /></Protected>} />
      <Route path="/analytics" element={<Protected requiredRole="LECTURER"><Analytics /></Protected>} />

      {/* Student-only */}
      <Route path="/materials"     element={<Protected requiredRole="STUDENT"><Materials /></Protected>} />
      <Route path="/saved"         element={<Protected requiredRole="STUDENT"><Saved /></Protected>} />
      <Route path="/announcements" element={<Protected requiredRole="STUDENT"><Announcements /></Protected>} />

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
