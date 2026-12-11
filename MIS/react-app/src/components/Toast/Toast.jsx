import { useApp } from '../../context/AppContext';

export default function Toast() {
  const { toast } = useApp();

  return (
    <div
      id="toast"
      className={toast.show ? 'show' : ''}
      style={{
        position: 'fixed',
        bottom: '28px',
        right: '28px',
        display: 'flex',
        alignItems: 'center',
        gap: '12px',
        background: 'var(--surface)',
        border: '1.5px solid var(--border-strong)',
        color: 'var(--text-main)',
        padding: '14px 20px',
        borderRadius: 'var(--radius-lg)',
        boxShadow: 'var(--shadow-float)',
        zIndex: 9999,
        opacity: toast.show ? 1 : 0,
        transform: toast.show ? 'translateY(0) scale(1)' : 'translateY(18px) scale(0.95)',
        pointerEvents: toast.show ? 'auto' : 'none',
        transition: 'all 0.3s cubic-bezier(0.16, 1, 0.3, 1)',
      }}
    >
      <span style={{ fontSize: '18px', lineHeight: 1 }}>{toast.icon || '✓'}</span>
      <span style={{ fontWeight: 600, fontSize: '13.5px' }}>{toast.message}</span>
    </div>
  );
}
