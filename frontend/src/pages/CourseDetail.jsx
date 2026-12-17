import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import api, { downloadMaterial, errorMessage, formatDate, formatSize } from '../api.js';
import { useAuth } from '../auth.jsx';

// Map file extensions to colour classes
function extClass(name) {
  const ext = (name || '').split('.').pop().toLowerCase();
  if (ext === 'pdf') return 'ext pdf';
  if (ext === 'doc' || ext === 'docx') return 'ext doc';
  if (ext === 'ppt' || ext === 'pptx') return 'ext ppt';
  if (ext === 'zip' || ext === 'rar') return 'ext zip';
  return 'ext';
}

export default function CourseDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const fileRef = useRef(null);

  const [course, setCourse] = useState(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [upload, setUpload] = useState({ title: '', description: '' });
  const [busy, setBusy] = useState(false);
  const [enrollBusy, setEnrollBusy] = useState(false);
  const [downloadBusy, setDownloadBusy] = useState(null);

  const load = useCallback(() => {
    api.get(`/courses/${id}`)
      .then((r) => setCourse(r.data))
      .catch((e) => setError(errorMessage(e)));
  }, [id]);

  useEffect(load, [load]);

  const flash = (msg, isError = false) => {
    setError(''); setNotice('');
    if (isError) setError(msg); else setNotice(msg);
    setTimeout(() => { setError(''); setNotice(''); }, 4000);
  };

  // Generic async action runner
  const run = async (fn, okMsg) => {
    setError(''); setNotice('');
    try {
      await fn();
      if (okMsg) flash(okMsg);
      load();
    } catch (e) {
      const blobMsg = e.response?.data instanceof Blob
        ? JSON.parse(await e.response.data.text()).message
        : null;
      flash(blobMsg || errorMessage(e), true);
    }
  };

  const handleEnroll = async () => {
    if (enrollBusy) return;
    setEnrollBusy(true);
    await run(
      () => course.enrolled
        ? api.delete(`/courses/${id}/enroll`)
        : api.post(`/courses/${id}/enroll`),
      course.enrolled ? 'You left the course.' : 'You are now enrolled. You can download all materials.'
    );
    setEnrollBusy(false);
  };

  const submitUpload = async (e) => {
    e.preventDefault();
    const file = fileRef.current?.files?.[0];
    if (!file) return flash('Choose a file to upload.', true);
    const data = new FormData();
    data.append('file', file);
    data.append('title', upload.title.trim());
    data.append('description', upload.description.trim());
    setBusy(true);
    await run(async () => {
      await api.post(`/courses/${id}/materials`, data);
      setUpload({ title: '', description: '' });
      if (fileRef.current) fileRef.current.value = '';
    }, 'Material uploaded successfully.');
    setBusy(false);
  };

  const handleDownload = async (m) => {
    setDownloadBusy(m.id);
    await run(() => downloadMaterial(m));
    setDownloadBusy(null);
  };

  const handleDelete = async (m) => {
    if (!window.confirm(`Delete "${m.title}"? This cannot be undone.`)) return;
    await run(() => api.delete(`/materials/${m.id}`), 'Material deleted.');
  };

  const handleDeleteCourse = async () => {
    if (!window.confirm('Delete this entire course and all its materials? This cannot be undone.')) return;
    await run(async () => {
      await api.delete(`/courses/${id}`);
      navigate('/courses');
    });
  };

  if (error && !course) {
    return (
      <div>
        <div className="alert" style={{ marginBottom: 16 }}>{error}</div>
        <Link to="/courses" className="btn btn-outline">← Back to courses</Link>
      </div>
    );
  }
  if (!course) return <p className="muted">Loading…</p>;

  const isStudent = user.role === 'STUDENT';
  const isOwner = course.isOwner;

  return (
    <>
      <Link to="/courses" className="back">← Back to courses</Link>

      <header className="page-head">
        <div>
          <div className="course-header-meta">
            <span className="code">{course.code}</span>
            {isStudent && course.enrolled && <span className="enrolled-badge">✓ Enrolled</span>}
          </div>
          <h1>{course.title}</h1>
          <p className="muted">
            Taught by {course.lecturer.name} · {course.students} student{course.students !== 1 ? 's' : ''} enrolled
          </p>
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          {isStudent && (
            <button
              className={`btn ${course.enrolled ? 'btn-outline' : 'btn-primary'}`}
              disabled={enrollBusy}
              onClick={handleEnroll}
            >
              {enrollBusy ? '…' : course.enrolled ? 'Unenroll' : 'Enroll in course'}
            </button>
          )}
          {isOwner && (
            <button className="btn btn-danger" onClick={handleDeleteCourse}>
              Delete course
            </button>
          )}
        </div>
      </header>

      <p className="lead">{course.description}</p>

      {error && <div className="alert" style={{ marginBottom: 16 }}>{error}</div>}
      {notice && <div className="success" style={{ marginBottom: 16 }}>{notice}</div>}

      {/* Upload form — only the course owner sees this */}
      {isOwner && (
        <form className="panel form upload-panel" onSubmit={submitUpload}>
          <h2>Upload material</h2>
          <div className="grid2">
            <label>
              Title
              <input
                placeholder="Defaults to the file name"
                value={upload.title}
                onChange={(e) => setUpload({ ...upload, title: e.target.value })}
              />
            </label>
            <label>
              File <span className="muted" style={{ fontWeight: 400 }}>(25 MB max)</span>
              <input type="file" ref={fileRef} required />
            </label>
          </div>
          <label>
            Description <span className="muted" style={{ fontWeight: 400 }}>(optional)</span>
            <input
              placeholder="Brief note about this file"
              value={upload.description}
              onChange={(e) => setUpload({ ...upload, description: e.target.value })}
            />
          </label>
          <div>
            <button className="btn btn-primary" disabled={busy}>
              {busy ? 'Uploading…' : 'Upload material'}
            </button>
          </div>
        </form>
      )}

      {/* Materials list */}
      <section className="panel">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
          <h2 style={{ margin: 0 }}>
            Materials
            <span className="material-count"> ({course.materialList.length})</span>
          </h2>
        </div>

        {/* Access notice for non-enrolled students */}
        {isStudent && !course.enrolled && (
          <div className="notice" style={{ marginBottom: 16 }}>
            Enroll in this course to download its materials.
          </div>
        )}

        {course.materialList.length === 0 ? (
          <p className="empty">
            {isOwner
              ? 'No materials yet. Upload your first file above.'
              : 'The lecturer has not shared any materials yet.'}
          </p>
        ) : (
          <ul className="rows">
            {course.materialList.map((m) => {
              const ext = (m.originalName || '').split('.').pop().slice(0, 4);
              return (
                <li key={m.id}>
                  <span className={extClass(m.originalName)}>{ext}</span>
                  <div className="grow">
                    <strong>{m.title}</strong>
                    <small>
                      {m.description ? `${m.description} · ` : ''}
                      {formatSize(m.size)} · {formatDate(m.createdAt)} · {m.downloads} download{m.downloads !== 1 ? 's' : ''}
                    </small>
                  </div>
                  <div className="row-actions">
                    {/* Students who are enrolled can download; lecturers can always download */}
                    {(course.canAccess || isOwner) && (
                      <button
                        className="btn btn-sm btn-outline"
                        disabled={downloadBusy === m.id}
                        onClick={() => handleDownload(m)}
                        title="Download file"
                      >
                        {downloadBusy === m.id ? '…' : 'Download'}
                      </button>
                    )}
                    {/* Only the uploader can delete */}
                    {m.uploaderId === user.id && (
                      <button
                        className="btn btn-sm btn-danger-outline"
                        onClick={() => handleDelete(m)}
                        title="Delete material"
                      >
                        Delete
                      </button>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </>
  );
}
