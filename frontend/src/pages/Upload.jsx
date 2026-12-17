import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import api, { errorMessage, formatSize } from '../api.js';

export default function Upload() {
  const fileRef = useRef(null);
  const [courses, setCourses] = useState([]);
  const [form, setForm] = useState({ title: '', description: '', courseId: '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [preview, setPreview] = useState(null); // { name, size }
  const [recentUploads, setRecentUploads] = useState([]);

  useEffect(() => {
    api.get('/courses', { params: { scope: 'mine' } })
      .then((r) => {
        setCourses(r.data);
        if (r.data.length > 0) setForm((f) => ({ ...f, courseId: String(r.data[0].id) }));
      })
      .catch(() => {});
    api.get('/materials')
      .then((r) => setRecentUploads(r.data))
      .catch(() => {});
  }, []);

  const handleFile = (e) => {
    const f = e.target.files?.[0];
    if (f) setPreview({ name: f.name, size: f.size });
    else setPreview(null);
  };

  const submit = async (e) => {
    e.preventDefault();
    const file = fileRef.current?.files?.[0];
    if (!file) return setError('Please choose a file to upload.');
    if (!form.courseId) return setError('Please select a course.');
    setError(''); setNotice('');
    setBusy(true);
    try {
      const data = new FormData();
      data.append('file', file);
      data.append('title', form.title.trim());
      data.append('description', form.description.trim());
      await api.post(`/courses/${form.courseId}/materials`, data);
      setNotice('Material uploaded successfully.');
      setForm((f) => ({ ...f, title: '', description: '' }));
      setPreview(null);
      if (fileRef.current) fileRef.current.value = '';
      // Refresh recent
      api.get('/materials').then((r) => setRecentUploads(r.data)).catch(() => {});
      setTimeout(() => setNotice(''), 4000);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <header className="page-head">
        <div>
          <h1>Upload Material</h1>
          <p className="muted">Share lecture notes, slides, assignments and other resources with your students.</p>
        </div>
      </header>

      {courses.length === 0 ? (
        <div className="panel" style={{ textAlign: 'center', padding: '48px 24px' }}>
          <p className="empty" style={{ marginBottom: 16 }}>You need to create a course before you can upload materials.</p>
          <Link to="/my-courses" className="btn btn-primary">Create a course</Link>
        </div>
      ) : (
        <div className="upload-layout">
          {/* Upload form */}
          <form className="panel form upload-form-panel" onSubmit={submit}>
            <h2>New material</h2>
            {error && <div className="alert">{error}</div>}
            {notice && <div className="success">{notice}</div>}

            <label>
              Course
              <select value={form.courseId} onChange={(e) => setForm({ ...form, courseId: e.target.value })}>
                {courses.map((c) => (
                  <option key={c.id} value={c.id}>{c.code} — {c.title}</option>
                ))}
              </select>
            </label>

            <label>
              Title <span className="muted" style={{ fontWeight: 400 }}>(optional — defaults to file name)</span>
              <input placeholder="e.g. Week 8 — Balanced Trees" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
            </label>

            <label>
              Description <span className="muted" style={{ fontWeight: 400 }}>(optional)</span>
              <input placeholder="Brief note about this file" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
            </label>

            <label>
              File <span className="muted" style={{ fontWeight: 400 }}>(25 MB max)</span>
              <input type="file" ref={fileRef} required onChange={handleFile}
                style={{ padding: '8px 10px', cursor: 'pointer' }} />
            </label>

            {preview && (
              <div className="file-preview">
                <span className="ext">{preview.name.split('.').pop().slice(0, 4)}</span>
                <div>
                  <strong style={{ fontSize: '.9rem' }}>{preview.name}</strong>
                  <small className="muted">{formatSize(preview.size)}</small>
                </div>
              </div>
            )}

            <div>
              <button className="btn btn-primary" disabled={busy} style={{ minWidth: 140 }}>
                {busy ? 'Uploading…' : 'Upload material'}
              </button>
            </div>
          </form>

          {/* Tips panel */}
          <div className="upload-tips panel">
            <h2>Tips</h2>
            <ul className="tips-list">
              <li>Supported formats: PDF, Word, PowerPoint, Excel, images, ZIP and more.</li>
              <li>Maximum file size is <strong>25 MB</strong>.</li>
              <li>Use clear titles so students can find files quickly.</li>
              <li>Add a description to explain what the file covers.</li>
              <li>Students must be enrolled in the course to download.</li>
            </ul>
          </div>
        </div>
      )}

      {/* Recent uploads */}
      {recentUploads.length > 0 && (
        <section className="panel" style={{ marginTop: 24 }}>
          <h2>Recent uploads</h2>
          <ul className="rows">
            {recentUploads.map((m) => (
              <li key={m.id}>
                <span className="ext">{m.originalName.split('.').pop().slice(0, 4)}</span>
                <div className="grow">
                  <Link to={`/courses/${m.courseId}`}><strong>{m.title}</strong></Link>
                  <small className="muted">{m.course.code} — {m.course.title}</small>
                </div>
                <small className="muted">{formatSize(m.size)}</small>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
