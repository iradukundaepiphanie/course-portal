import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api.js';

export default function Students() {
  const [courses, setCourses] = useState([]);
  const [enrollments, setEnrollments] = useState([]); // flat list { studentName, studentEmail, courseCode, courseTitle, courseId, enrolledAt }
  const [loading, setLoading] = useState(true);
  const [selectedCourse, setSelectedCourse] = useState('all');
  const [q, setQ] = useState('');

  useEffect(() => {
    api.get('/courses', { params: { scope: 'mine' } })
      .then((r) => {
        setCourses(r.data);
        // For each course fetch its detail to get the student list
        return Promise.all(
          r.data.map((c) =>
            api.get(`/courses/${c.id}`).then((cr) =>
              (cr.data.enrollmentList || []).map((e) => ({
                ...e,
                courseId: c.id,
                courseCode: c.code,
                courseTitle: c.title,
              }))
            ).catch(() => [])
          )
        );
      })
      .then((nested) => setEnrollments(nested.flat()))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const filtered = enrollments.filter((e) => {
    const matchCourse = selectedCourse === 'all' || String(e.courseId) === selectedCourse;
    const matchQ = !q || e.studentName?.toLowerCase().includes(q.toLowerCase()) || e.studentEmail?.toLowerCase().includes(q.toLowerCase());
    return matchCourse && matchQ;
  });

  // Group by student email for unique count
  const uniqueStudents = new Set(enrollments.map((e) => e.studentEmail)).size;

  return (
    <>
      <header className="page-head">
        <div>
          <h1>Students</h1>
          <p className="muted">{uniqueStudents} student{uniqueStudents !== 1 ? 's' : ''} enrolled across your courses.</p>
        </div>
      </header>

      {/* Summary cards */}
      <div className="stats" style={{ marginBottom: 24 }}>
        <div className="stat">
          <span className="stat-value">{uniqueStudents}</span>
          <span className="stat-label">Total students</span>
        </div>
        <div className="stat">
          <span className="stat-value">{courses.length}</span>
          <span className="stat-label">Your courses</span>
        </div>
        <div className="stat">
          <span className="stat-value">{enrollments.length}</span>
          <span className="stat-label">Total enrollments</span>
        </div>
      </div>

      {/* Filters */}
      <div className="toolbar" style={{ marginBottom: 20 }}>
        <input className="search" placeholder="Search by name or email…" value={q} onChange={(e) => setQ(e.target.value)} />
        <select style={{ padding: '9px 13px', border: '1.5px solid var(--line)', borderRadius: 8, background: '#fff', font: 'inherit', fontSize: '.9rem' }}
          value={selectedCourse} onChange={(e) => setSelectedCourse(e.target.value)}>
          <option value="all">All courses</option>
          {courses.map((c) => <option key={c.id} value={c.id}>{c.code} — {c.title}</option>)}
        </select>
      </div>

      {loading ? (
        <p className="muted">Loading students…</p>
      ) : filtered.length === 0 ? (
        <div className="panel">
          <p className="empty">
            {enrollments.length === 0
              ? 'No students have enrolled in your courses yet.'
              : 'No students match your search.'}
          </p>
        </div>
      ) : (
        <div className="panel" style={{ padding: 0, overflow: 'hidden' }}>
          <table className="students-table">
            <thead>
              <tr>
                <th>Student</th>
                <th>Course</th>
                <th>Enrolled</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((e, i) => (
                <tr key={i}>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <span className="avatar" style={{ width: 34, height: 34, fontSize: '.72rem', flexShrink: 0 }}>
                        {(e.studentName || '?').split(' ').map((p) => p[0]).slice(0, 2).join('').toUpperCase()}
                      </span>
                      <div>
                        <strong style={{ fontSize: '.9rem' }}>{e.studentName}</strong>
                        <small className="muted" style={{ display: 'block' }}>{e.studentEmail}</small>
                      </div>
                    </div>
                  </td>
                  <td><Link to={`/courses/${e.courseId}`}><span className="code" style={{ fontSize: '.72rem' }}>{e.courseCode}</span></Link></td>
                  <td><small className="muted">{e.enrolledAt ? new Date(e.enrolledAt).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }) : '—'}</small></td>
                  <td><Link to={`/courses/${e.courseId}`} className="btn btn-xs btn-outline">View course</Link></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
