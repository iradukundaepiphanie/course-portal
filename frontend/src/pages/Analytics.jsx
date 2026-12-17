import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api, { formatDate } from '../api.js';

export default function Analytics() {
  const [courses, setCourses] = useState([]);
  const [materials, setMaterials] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      api.get('/courses', { params: { scope: 'mine' } }).then((r) => r.data).catch(() => []),
      api.get('/materials').then((r) => r.data).catch(() => []),
    ]).then(([c, m]) => {
      setCourses(c);
      setMaterials(m);
    }).finally(() => setLoading(false));
  }, []);

  const totalStudents = courses.reduce((sum, c) => sum + (c.students || 0), 0);
  const totalMaterials = courses.reduce((sum, c) => sum + (c.materials || 0), 0);
  const totalDownloads = materials.reduce((sum, m) => sum + (m.downloads || 0), 0);

  if (loading) return <p className="muted">Loading analytics…</p>;

  return (
    <>
      <header className="page-head">
        <div>
          <h1>Analytics</h1>
          <p className="muted">Overview of your courses, materials and student engagement.</p>
        </div>
      </header>

      {/* Top stats */}
      <div className="stats" style={{ marginBottom: 28 }}>
        <div className="stat">
          <span className="stat-value">{courses.length}</span>
          <span className="stat-label">Active courses</span>
        </div>
        <div className="stat">
          <span className="stat-value">{totalStudents}</span>
          <span className="stat-label">Total enrollments</span>
        </div>
        <div className="stat">
          <span className="stat-value">{totalMaterials}</span>
          <span className="stat-label">Materials published</span>
        </div>
        <div className="stat">
          <span className="stat-value">{totalDownloads}</span>
          <span className="stat-label">Total downloads</span>
        </div>
      </div>

      {courses.length === 0 ? (
        <div className="panel" style={{ textAlign: 'center', padding: '48px 24px' }}>
          <p className="empty" style={{ marginBottom: 16 }}>Create a course to start seeing analytics.</p>
          <Link to="/my-courses" className="btn btn-primary">Create a course</Link>
        </div>
      ) : (
        <>
          {/* Per-course breakdown */}
          <section className="panel" style={{ marginBottom: 24 }}>
            <h2>Course breakdown</h2>
            <div className="panel" style={{ padding: 0, overflow: 'hidden', border: 'none', boxShadow: 'none', margin: 0 }}>
              <table className="students-table">
                <thead>
                  <tr>
                    <th>Course</th>
                    <th style={{ textAlign: 'right' }}>Students</th>
                    <th style={{ textAlign: 'right' }}>Materials</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {courses.map((c) => (
                    <tr key={c.id}>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                          <span className="code" style={{ fontSize: '.72rem' }}>{c.code}</span>
                          <span style={{ fontSize: '.9rem', fontWeight: 600 }}>{c.title}</span>
                        </div>
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        <strong>{c.students}</strong>
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        <strong>{c.materials}</strong>
                      </td>
                      <td>
                        <Link to={`/courses/${c.id}`} className="btn btn-xs btn-outline">Open</Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* Recent uploads with download counts */}
          {materials.length > 0 && (
            <section className="panel">
              <h2>Published materials</h2>
              <table className="students-table">
                <thead>
                  <tr>
                    <th>Title</th>
                    <th>Course</th>
                    <th style={{ textAlign: 'right' }}>Downloads</th>
                    <th>Uploaded</th>
                  </tr>
                </thead>
                <tbody>
                  {materials.map((m) => (
                    <tr key={m.id}>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                          <span className="ext" style={{ width: 32, height: 32, fontSize: '.6rem' }}>
                            {m.originalName.split('.').pop().slice(0, 4)}
                          </span>
                          <span style={{ fontSize: '.88rem', fontWeight: 600 }}>{m.title}</span>
                        </div>
                      </td>
                      <td><span className="code" style={{ fontSize: '.7rem' }}>{m.course?.code}</span></td>
                      <td style={{ textAlign: 'right' }}><strong>{m.downloads ?? 0}</strong></td>
                      <td><small className="muted">{formatDate(m.createdAt)}</small></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
          )}
        </>
      )}
    </>
  );
}
