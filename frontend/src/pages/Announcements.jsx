import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api, { formatDate } from '../api.js';

export default function Announcements() {
  const [materials, setMaterials] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // "Announcements" = latest materials added to enrolled courses this week
    api.get('/materials')
      .then((r) => setMaterials(r.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  // Split into "this week" and "earlier"
  const now = Date.now();
  const ONE_WEEK = 7 * 24 * 60 * 60 * 1000;
  const thisWeek = materials.filter((m) => now - new Date(m.createdAt).getTime() < ONE_WEEK);
  const earlier = materials.filter((m) => now - new Date(m.createdAt).getTime() >= ONE_WEEK);

  return (
    <>
      <header className="page-head">
        <div>
          <h1>Announcements</h1>
          <p className="muted">New materials and updates from your enrolled courses.</p>
        </div>
      </header>

      {loading ? (
        <p className="muted">Loading…</p>
      ) : materials.length === 0 ? (
        <div className="panel" style={{ textAlign: 'center', padding: '48px 24px' }}>
          <p className="empty" style={{ marginBottom: 16 }}>Nothing to show yet. Enroll in a course to receive updates.</p>
          <Link to="/courses" className="btn btn-primary">Browse courses</Link>
        </div>
      ) : (
        <>
          {thisWeek.length > 0 && (
            <section style={{ marginBottom: 24 }}>
              <h2 style={{ fontSize: '.82rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.08em', color: 'var(--muted)', marginBottom: 12 }}>
                This week · {thisWeek.length} new
              </h2>
              <div className="announcements-list">
                {thisWeek.map((m) => <AnnouncementCard key={m.id} m={m} isNew />)}
              </div>
            </section>
          )}

          {earlier.length > 0 && (
            <section>
              <h2 style={{ fontSize: '.82rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.08em', color: 'var(--muted)', marginBottom: 12 }}>
                Earlier
              </h2>
              <div className="announcements-list">
                {earlier.map((m) => <AnnouncementCard key={m.id} m={m} />)}
              </div>
            </section>
          )}
        </>
      )}
    </>
  );
}

function AnnouncementCard({ m, isNew }) {
  return (
    <div className="panel ann-card">
      <div className="ann-dot-col">
        <span className={`ann-dot ${isNew ? 'ann-dot-new' : ''}`} />
      </div>
      <div className="ann-body">
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4, flexWrap: 'wrap' }}>
          <span className="code" style={{ fontSize: '.7rem' }}>{m.course?.code}</span>
          {isNew && <span className="badge badge-blue">New</span>}
        </div>
        <strong style={{ fontSize: '.95rem' }}>
          <Link to={`/courses/${m.courseId}`}>{m.title}</Link>
        </strong>
        <p className="muted" style={{ fontSize: '.85rem', marginTop: 4 }}>
          New material added to <Link to={`/courses/${m.courseId}`}>{m.course?.title}</Link>
        </p>
        <small className="muted">{formatDate(m.createdAt)}</small>
      </div>
    </div>
  );
}
