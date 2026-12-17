import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api, { errorMessage } from '../api.js';
import { useAuth } from '../auth.jsx';

export default function Courses() {
  const { user } = useAuth();
  const isLecturer = user.role === 'LECTURER';
  const [courses, setCourses] = useState([]);
  const [q, setQ] = useState('');
  const [scope, setScope] = useState('all');
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ code: '', title: '', description: '' });
  const [error, setError] = useState('');
  const [enrollBusy, setEnrollBusy] = useState(null); // courseId being toggled

  const load = useCallback(() => {
    setLoading(true);
    api.get('/courses', { params: { q, scope } })
      .then((r) => setCourses(r.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [q, scope]);

  useEffect(() => { const t = setTimeout(load, 250); return () => clearTimeout(t); }, [load]);

  const create = async (e) => {
    e.preventDefault(); setError('');
    try {
      await api.post('/courses', form);
      setForm({ code: '', title: '', description: '' });
      setShowForm(false);
      load();
    } catch (err) { setError(errorMessage(err)); }
  };

  const toggleEnroll = async (c) => {
    if (enrollBusy) return;
    setEnrollBusy(c.id);
    try {
      if (c.enrolled) {
        await api.delete(`/courses/${c.id}/enroll`);
      } else {
        await api.post(`/courses/${c.id}/enroll`);
      }
      load();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setEnrollBusy(null);
    }
  };

  return (
    <>
      <header className="page-head">
        <div>
          <h1>Courses</h1>
          <p className="muted">
            {isLecturer
              ? 'Create courses and share materials with students.'
              : 'Find a course and enroll to unlock its materials.'}
          </p>
        </div>
        {isLecturer && (
          <button className="btn btn-primary" onClick={() => { setShowForm(!showForm); setError(''); }}>
            {showForm ? 'Cancel' : 'New course'}
          </button>
        )}
      </header>

      {showForm && (
        <form className="panel form" onSubmit={create}>
          <h2>New course</h2>
          {error && <div className="alert">{error}</div>}
          <div className="grid2">
            <label>
              Course code
              <input required placeholder="e.g. CS101" value={form.code}
                onChange={(e) => setForm({ ...form, code: e.target.value })} />
            </label>
            <label>
              Title
              <input required placeholder="e.g. Introduction to Programming" value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })} />
            </label>
          </div>
          <label>
            Description
            <textarea required rows={3} placeholder="What will students learn in this course?"
              value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          </label>
          <div><button className="btn btn-primary">Create course</button></div>
        </form>
      )}

      {!showForm && error && <div className="alert" style={{ marginBottom: 16 }}>{error}</div>}

      <div className="toolbar">
        <input className="search" placeholder="Search by title, code or topic"
          value={q} onChange={(e) => setQ(e.target.value)} />
        <div className="tabs">
          <button className={scope === 'all' ? 'on' : ''} onClick={() => setScope('all')}>All courses</button>
          <button className={scope === 'mine' ? 'on' : ''} onClick={() => setScope('mine')}>
            {isLecturer ? 'My courses' : 'Enrolled'}
          </button>
        </div>
      </div>

      {loading ? (
        <p className="muted">Loading courses…</p>
      ) : courses.length === 0 ? (
        <p className="empty panel">
          {scope === 'mine'
            ? isLecturer ? 'You have not created any courses yet.' : 'You are not enrolled in any courses yet.'
            : 'No courses match your search.'}
        </p>
      ) : (
        <div className="cards">
          {courses.map((c) => (
            <article className="card" key={c.id}>
              <div className="card-top-row">
                <span className="code">{c.code}</span>
                {!isLecturer && c.enrolled && (
                  <span className="enrolled-badge">✓ Enrolled</span>
                )}
                {isLecturer && c.lecturerId === user.id && (
                  <span className="badge badge-teal">Your course</span>
                )}
              </div>
              <h3><Link to={`/courses/${c.id}`}>{c.title}</Link></h3>
              <p className="clamp">{c.description}</p>
              <small className="muted">{c.lecturer.name}</small>
              <div className="card-foot">
                <small className="card-meta">{c.materials} file{c.materials !== 1 ? 's' : ''} · {c.students} student{c.students !== 1 ? 's' : ''}</small>
                {!isLecturer && (
                  <button
                    className={`btn btn-sm ${c.enrolled ? 'btn-outline' : 'btn-primary'}`}
                    disabled={enrollBusy === c.id}
                    onClick={() => toggleEnroll(c)}
                  >
                    {enrollBusy === c.id ? '…' : c.enrolled ? 'Unenroll' : 'Enroll'}
                  </button>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </>
  );
}
