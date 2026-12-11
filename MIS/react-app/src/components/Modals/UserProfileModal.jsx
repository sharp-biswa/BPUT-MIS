import { useApp } from '../../context/AppContext';

export default function UserProfileModal({ isOpen, onClose }) {
  const { currentUser } = useApp();

  if (!isOpen) return null;

  const userInitials = (currentUser?.name || 'Dr. P. Mohanty')
    .split(' ')
    .map(n => n[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="modal-overlay open" onClick={onClose}>
      <div className="modal-box" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <div className="modal-title">Executive Profile Details</div>
          <button className="modal-close" onClick={onClose}>
            ×
          </button>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '14px', marginBottom: '18px' }}>
          <div
            className="user-avatar"
            style={{ width: '52px', height: '52px', fontSize: '18px' }}
          >
            {userInitials}
          </div>
          <div>
            <div style={{ fontFamily: 'var(--font-heading)', fontSize: '17px', fontWeight: 800 }}>
              {currentUser?.name || 'Dr. P. Mohanty'}
            </div>
            <div style={{ fontSize: '12.5px', color: 'var(--text-muted)' }}>
              {currentUser?.email || 'officer@college.edu'}
            </div>
            <span className="user-role-badge">
              {currentUser?.role || 'Placement Officer'}
            </span>
          </div>
        </div>
        <div style={{ fontSize: '13px', color: 'var(--text-muted)', lineHeight: 1.9 }}>
          <div>
            <strong>Institution:</strong> Constituent College • BPUT, Odisha
          </div>
          <div>
            <strong>System Authorization:</strong> Master Administrator &amp; Placement Controller
          </div>
          <div>
            <strong>Session Status:</strong>{' '}
            <span style={{ color: '#34d399', fontWeight: 700 }}>● Active</span>
          </div>
        </div>
        <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '20px' }}>
          <button className="btn btn-outline" onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
