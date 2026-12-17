import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api, { errorMessage } from '../api.js';
import { useAuth } from '../auth.jsx';

export default function MyCourses() {
  const { user } = useAuth();
  const isLecturer = user.role === 'LECTURER';
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ code: '', title: '', description: '' });
  const [error, setError] = useState('');
  const [enrollBusy, setEnrollBusy] = useState(null);

  const load = useCallback(() => {
    setLoading(true);
    api.get('/courses', { params: { q, scope: 'mine' } })
      .then((r) => setCourses(r.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [q]);

  useEffect(() => {
    const t = setTimeout(load, 250);
    return () => clearTimeout(t);
  }, [load]);

  const create = async (e) => {
    e.preventDefault(); setError('');
    try {
      await api.post('/courses', form);
      setForm({ code: '', title: '', description: '' });
      setShowForm(false);
      load();
    } catch (err) { setError(errorMessage(err)); }
  };

  const unenroll = async (c) => {
    if (enrollBusy) return;
    setEnrollBusy(c.id);
    try {
      await api.delete(`/courses/${c.id}/enroll`);
      load();
    } catch (err) { setError(errorMessage(err)); }
    finally { setEnrollBusy(null); }
  };

  return (
    <>
      <header className="page-head">
        <div>
          <h1>My Courses</h1>
          <p className="muted">
            {isLecturer ? 'Courses you created and manage.' : 'Courses you are currently enrolled in.'}
          </p>
        </div>
        {isLecturer && (
          <button className="btn btn-primary" onClick={() => { setShowForm(!showForm); setError(''); }}>
            {showForm ? 'Cancel' : '+ New course'}
          </button>
        )}
      </header>

      {showForm && (
        <form className="panel form" onSubmit={create} style={{ marginBottom: 24 }}>
          <h2>New course</h2>
          {error && <div className="alert">{error}</div>}
          <div className="grid2">
            <label>Course code<input required placeholder="e.g. CS101" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} /></label>
            <label>Title<input required placeholder="Course title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></label>
          </div>
          <label>Description<textarea required rows={3} placeholder="What will students learn?" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></label>
          <div><button className="btn btn-primary">Create course</button></div>
        </form>
      )}

      {!showForm && error && <div className="alert" style={{ marginBottom: 16 }}>{error}</div>}

      <div className="toolbar" style={{ marginBottom: 20 }}>
        <input className="search" placeholder={isLecturer ? 'Search your courses…' : 'Search enrolled courses…'} value={q} onChange={(e) => setQ(e.target.value)} />
      </div>

      {loading ? (
        <p className="muted">Loading…</p>
      ) : courses.length === 0 ? (
        <div className="panel" style={{ textAlign: 'center', padding: '48px 24px' }}>
          <p className="empty" style={{ marginBottom: 16 }}>
            {isLecturer ? "You haven't created any courses yet." : "You haven't enrolled in any courses yet."}
          </p>
          {isLecturer
            ? <button className="btn btn-primary" onClick={() => setShowForm(true)}>Create your first course</button>
            : <Link to="/courses" className="btn btn-primary">Browse courses</Link>
          }
        </div>
      ) : (
        <div className="my-courses-list">
          {courses.map((c) => (
            <div className="mc-row panel" key={c.id}>
              <div className="mc-left">
                <span className="code">{c.code}</span>
                <div className="mc-info">
                  <Link to={`/courses/${c.id}`} className="mc-title">{c.title}</Link>
                  <p className="muted mc-desc">{c.description}</p>
                </div>
              </div>
              <div className="mc-meta">
                <div className="mc-stat"><strong>{c.materials}</strong><small>Materials</small></div>
                <div className="mc-stat"><strong>{c.students}</strong><small>Students</small></div>
              </div>
              <div className="mc-actions">
                <Link to={`/courses/${c.id}`} className="btn btn-sm btn-outline">Open</Link>
                {!isLecturer && (
                  <button className="btn btn-sm btn-danger-outline" disabled={enrollBusy === c.id} onClick={() => unenroll(c)}>
                    {enrollBusy === c.id ? '…' : 'Unenroll'}
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </>
  );
}
