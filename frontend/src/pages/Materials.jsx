import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api, { downloadMaterial, errorMessage, formatDate, formatSize } from '../api.js';

function extClass(name) {
  const ext = (name || '').split('.').pop().toLowerCase();
  if (ext === 'pdf') return 'ext pdf';
  if (ext === 'doc' || ext === 'docx') return 'ext doc';
  if (ext === 'ppt' || ext === 'pptx') return 'ext ppt';
  if (ext === 'zip' || ext === 'rar') return 'ext zip';
  return 'ext';
}

export default function Materials() {
  const [materials, setMaterials] = useState([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [downloadBusy, setDownloadBusy] = useState(null);

  useEffect(() => {
    setLoading(true);
    // Fetch materials from all enrolled courses (backend already filters by enrollment)
    api.get('/materials')
      .then((r) => setMaterials(r.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const filtered = materials.filter((m) => {
    if (!q) return true;
    const ql = q.toLowerCase();
    return (
      m.title?.toLowerCase().includes(ql) ||
      m.originalName?.toLowerCase().includes(ql) ||
      m.course?.code?.toLowerCase().includes(ql) ||
      m.course?.title?.toLowerCase().includes(ql)
    );
  });

  const flash = (msg, isError = false) => {
    setError(''); setNotice('');
    if (isError) setError(msg); else setNotice(msg);
    setTimeout(() => { setError(''); setNotice(''); }, 4000);
  };

  const handleDownload = async (m) => {
    setDownloadBusy(m.id);
    try {
      await downloadMaterial(m);
    } catch (e) {
      const blobMsg = e.response?.data instanceof Blob
        ? JSON.parse(await e.response.data.text()).message
        : null;
      flash(blobMsg || errorMessage(e), true);
    } finally {
      setDownloadBusy(null);
    }
  };

  return (
    <>
      <header className="page-head">
        <div>
          <h1>Materials</h1>
          <p className="muted">All files from your enrolled courses, in one place.</p>
        </div>
      </header>

      {error && <div className="alert" style={{ marginBottom: 16 }}>{error}</div>}
      {notice && <div className="success" style={{ marginBottom: 16 }}>{notice}</div>}

      <div className="toolbar" style={{ marginBottom: 20 }}>
        <input className="search" placeholder="Search by title, course or file type…" value={q} onChange={(e) => setQ(e.target.value)} />
      </div>

      {loading ? (
        <p className="muted">Loading materials…</p>
      ) : materials.length === 0 ? (
        <div className="panel" style={{ textAlign: 'center', padding: '48px 24px' }}>
          <p className="empty" style={{ marginBottom: 16 }}>No materials yet. Enroll in a course to see its files here.</p>
          <Link to="/courses" className="btn btn-primary">Browse courses</Link>
        </div>
      ) : filtered.length === 0 ? (
        <div className="panel"><p className="empty">No materials match your search.</p></div>
      ) : (
        <div className="panel" style={{ padding: 0 }}>
          <ul className="rows" style={{ padding: '0 24px' }}>
            {filtered.map((m) => {
              const ext = (m.originalName || '').split('.').pop().slice(0, 4);
              return (
                <li key={m.id}>
                  <span className={extClass(m.originalName)}>{ext}</span>
                  <div className="grow">
                    <strong>{m.title}</strong>
                    <small className="muted">
                      <Link to={`/courses/${m.courseId}`}>{m.course?.code} — {m.course?.title}</Link>
                      {' · '}{formatSize(m.size)}{' · '}{formatDate(m.createdAt)}
                    </small>
                  </div>
                  <button
                    className="btn btn-sm btn-outline"
                    disabled={downloadBusy === m.id}
                    onClick={() => handleDownload(m)}
                  >
                    {downloadBusy === m.id ? '…' : 'Download'}
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </>
  );
}
