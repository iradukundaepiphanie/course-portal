import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api, { formatDate, formatSize } from '../api.js';
import { useAuth } from '../auth.jsx';

// File extension colour helper (matches CourseDetail)
function extClass(name) {
  const ext = (name || '').split('.').pop().toLowerCase();
  if (ext === 'pdf') return 'ext pdf';
  if (ext === 'doc' || ext === 'docx') return 'ext doc';
  if (ext === 'ppt' || ext === 'pptx') return 'ext ppt';
  if (ext === 'zip' || ext === 'rar') return 'ext zip';
  return 'ext';
}

export default function Dashboard() {
  const { user } = useAuth();
  const [stats, setStats] = useState([]);
  const [recent, setRecent] = useState([]);
  const [loading, setLoading] = useState(true);
  const isLecturer = user.role === 'LECTURER';

  useEffect(() => {
    setLoading(true);
    Promise.all([
      api.get('/materials/stats/summary').then((r) => r.data).catch(() => []),
      api.get('/materials').then((r) => r.data).catch(() => []),
    ]).then(([s, r]) => {
      setStats(s);
      setRecent(r);
    }).finally(() => setLoading(false));
  }, []);

  return (
    <>
      <header className="page-head">
        <div>
          <h1>Hello, {user.name.split(' ')[0]}</h1>
          <p className="muted">
            {isLecturer
              ? 'Here is what is happening across your courses.'
              : 'Pick up where you left off.'}
          </p>
        </div>
        <Link to="/courses" className="btn btn-primary">
          {isLecturer ? 'Manage courses' : 'Browse courses'}
        </Link>
      </header>

      {/* Stats cards */}
      <div className="stats">
        {loading
          ? [1, 2, 3].map((i) => (
              <div className="stat" key={i}>
                <span className="skeleton" style={{ width: 48, height: 36, display: 'block', borderRadius: 6 }} />
                <span className="skeleton" style={{ width: 120, height: 14, display: 'block', borderRadius: 4, marginTop: 6 }} />
              </div>
            ))
          : stats.map((s) => (
              <div className="stat" key={s.label}>
                <span className="stat-value">{s.value}</span>
                <span className="stat-label">{s.label}</span>
              </div>
            ))}
      </div>

      {/* Recent materials */}
      <section className="panel">
        <h2>{isLecturer ? 'Your latest uploads' : 'Latest materials in your courses'}</h2>
        {loading ? (
          <p className="muted" style={{ textAlign: 'center', padding: '20px 0' }}>Loading…</p>
        ) : recent.length === 0 ? (
          <p className="empty">
            {isLecturer
              ? 'You have not uploaded anything yet. Open a course to add your first file.'
              : 'Nothing here yet. Enroll in a course to see its materials.'}
          </p>
        ) : (
          <ul className="rows">
            {recent.map((m) => {
              const ext = (m.originalName || '').split('.').pop().slice(0, 4);
              return (
                <li key={m.id}>
                  <span className={extClass(m.originalName)}>{ext}</span>
                  <div className="grow">
                    <Link to={`/courses/${m.courseId}`}><strong>{m.title}</strong></Link>
                    <small>{m.course.code} · {formatSize(m.size)}</small>
                  </div>
                  <small className="muted">{formatDate(m.createdAt)}</small>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </>
  );
}
