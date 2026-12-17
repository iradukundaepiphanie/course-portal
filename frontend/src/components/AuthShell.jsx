export default function AuthShell({ title, subtitle, children }) {
  return (
    <div className="auth">
      <section className="auth-pitch">
        <div className="brand"><span className="brand-mark">CM</span><span>Course Materials</span></div>
        <h1>Every lecture note, slide deck and past paper in one shelf.</h1>
        <p>Lecturers publish materials per course. Students enroll and download what they need, when they need it.</p>
        <ul className="pitch-list">
          <li><strong>Lecturers</strong> create courses and upload files.</li>
          <li><strong>Students</strong> enroll and get instant access.</li>
        </ul>
      </section>
      <section className="auth-form">
        <div className="auth-card">
          <h2>{title}</h2>
          <p className="muted">{subtitle}</p>
          {children}
        </div>
      </section>
    </div>
  );
}
