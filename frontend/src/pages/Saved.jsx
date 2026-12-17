import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api, { downloadMaterial, errorMessage, formatDate, formatSize } from '../api.js';

const STORAGE_KEY = 'saved_materials';

function getSaved() {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]'); }
  catch { return []; }
}
function setSaved(ids) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(ids));
}

export { getSaved, setSaved };

function extClass(name) {
  const ext = (name || '').split('.').pop().toLowerCase();
  if (ext === 'pdf') return 'ext pdf';
  if (ext === 'doc' || ext === 'docx') return 'ext doc';
  if (ext === 'ppt' || ext === 'pptx') return 'ext ppt';
  if (ext === 'zip' || ext === 'rar') return 'ext zip';
  return 'ext';
}

export default function Saved() {
  const [materials, setMaterials] = useState([]);
  const [loading, setLoading] = useState(true);
  const [downloadBusy, setDownloadBusy] = useState(null);
  const [error, setError] = useState('');

  const loadSaved = () => {
    const ids = getSaved();
    if (ids.length === 0) { setMaterials([]); setLoading(false); return; }
    setLoading(true);
    // Fetch all materials and filter client-side by saved ids
    api.get('/materials')
      .then((r) => {
        setMaterials(r.data.filter((m) => ids.includes(m.id)));
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(loadSaved, []);

  const unsave = (id) => {
    const updated = getSaved().filter((x) => x !== id);
    setSaved(updated);
    setMaterials((prev) => prev.filter((m) => m.id !== id));
  };

  const handleDownload = async (m) => {
    setDownloadBusy(m.id);
    try {
      await downloadMaterial(m);
    } catch (e) {
      const blobMsg = e.response?.data instanceof Blob
        ? JSON.parse(await e.response.data.text()).message
        : null;
      setError(blobMsg || errorMessage(e));
      setTimeout(() => setError(''), 4000);
    } finally {
      setDownloadBusy(null);
    }
  };

  return (
    <>
      <header className="page-head">
        <div>
          <h1>Saved</h1>
          <p className="muted">Materials you bookmarked for quick access.</p>
        </div>
      </header>

      {error && <div className="alert" style={{ marginBottom: 16 }}>{error}</div>}

      {loading ? (
        <p className="muted">Loading…</p>
      ) : materials.length === 0 ? (
        <div className="panel" style={{ textAlign: 'center', padding: '48px 24px' }}>
          <p className="empty" style={{ marginBottom: 16 }}>Nothing saved yet. Bookmark materials from a course page to find them here.</p>
          <Link to="/courses" className="btn btn-primary">Browse courses</Link>
        </div>
      ) : (
        <div className="panel" style={{ padding: 0 }}>
          <ul className="rows" style={{ padding: '0 24px' }}>
            {materials.map((m) => {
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
                  <div style={{ display: 'flex', gap: 8 }}>
                    <button
                      className="btn btn-sm btn-outline"
                      disabled={downloadBusy === m.id}
                      onClick={() => handleDownload(m)}
                    >
                      {downloadBusy === m.id ? '…' : 'Download'}
                    </button>
                    <button
                      className="btn btn-sm btn-ghost"
                      title="Remove from saved"
                      onClick={() => unsave(m.id)}
                    >
                      ✕
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </>
  );
}
