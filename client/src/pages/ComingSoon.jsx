import { useLocation } from 'react-router-dom';

export default function ComingSoon() {
  const location = useLocation();
  const pageName = location.pathname.split('/').pop().replace(/-/g, ' ').replace(/\b\w/g, l => l.toUpperCase());

  return (
    <div className="empty-state card" style={{ marginTop: 'var(--space-6)' }}>
      <div className="empty-icon">🚀</div>
      <h3>{pageName}</h3>
      <p>This feature is coming soon. Stay tuned!</p>
    </div>
  );
}
