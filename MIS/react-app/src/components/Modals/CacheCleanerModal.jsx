import { useState } from 'react';
import { apiRequest } from '../../services/api';

export default function CacheCleanerModal({ isOpen, onClose, onSuccess }) {
  const [confirmationInput, setConfirmationInput] = useState('');
  const [cleaning, setCleaning] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  if (!isOpen) return null;

  const handleClean = async (e) => {
    e.preventDefault();
    if (confirmationInput !== 'CONFIRM_CACHE_CLEAR') {
      setErrorMsg('Please type exactly "CONFIRM_CACHE_CLEAR" to proceed.');
      return;
    }

    setCleaning(true);
    setErrorMsg('');

    try {
      // 1. Call backend to clear server runtime cache
      await apiRequest('/system/clear-cache', {
        method: 'POST',
        body: { confirmation: 'CONFIRM_CACHE_CLEAR' },
      });

      // 2. Safely clear client-side temporary query caches (WITHOUT clearing credentials or active session)
      const preservedKeys = ['bputTheme', 'apexNexusTheme', 'apexNexusToken', 'apexNexusUser'];
      const keysToRemove = [];
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key && !preservedKeys.includes(key) && !key.startsWith('apexNexusUser')) {
          keysToRemove.push(key);
        }
      }
      keysToRemove.forEach(k => localStorage.removeItem(k));

      if (onSuccess) {
        onSuccess('Application runtime cache cleared safely. All databases and records remain intact.');
      }
      onClose();
    } catch (err) {
      setErrorMsg(err.message || 'Failed to clean cache.');
    } finally {
      setCleaning(false);
    }
  };

  return (
    <div className="modal-overlay open" onClick={onClose}>
      <div className="modal-box" onClick={e => e.stopPropagation()} style={{ maxWidth: '480px' }}>
        <div className="modal-header">
          <div className="modal-title">Clear System Application Cache</div>
          <button className="modal-close" onClick={onClose} aria-label="Close dialog">
            ×
          </button>
        </div>

        <div style={{ marginBottom: '16px' }}>
          <div
            style={{
              padding: '12px 14px',
              borderRadius: 'var(--radius-sm)',
              background: 'rgba(135, 55, 49, 0.08)',
              border: '1px solid var(--konark-red)',
              fontSize: '12.5px',
              lineHeight: 1.6,
              color: 'var(--konark-red)',
              marginBottom: '14px',
            }}
          >
            <strong>Safety Notice:</strong> This operation flushes only temporary server-side query buffers and client-side view state. It <strong>never</strong> deletes students, administrators, Sub Admins, company registrations, placement drives, internships, audit logs, or session tokens.
          </div>

          <p style={{ fontSize: '13px', color: 'var(--text-muted)', marginBottom: '14px' }}>
            To confirm this administrative action, please type <strong>CONFIRM_CACHE_CLEAR</strong> in the field below:
          </p>

          {errorMsg && (
            <div
              style={{
                padding: '8px 12px',
                borderRadius: 'var(--radius-sm)',
                background: 'var(--rose-light)',
                color: 'var(--rose-dark)',
                fontSize: '12px',
                marginBottom: '12px',
              }}
            >
              {errorMsg}
            </div>
          )}

          <form onSubmit={handleClean}>
            <input
              type="text"
              required
              placeholder="CONFIRM_CACHE_CLEAR"
              value={confirmationInput}
              onChange={e => setConfirmationInput(e.target.value)}
              style={{
                width: '100%',
                padding: '10px 12px',
                border: '1.5px solid var(--border-strong)',
                borderRadius: 'var(--radius-sm)',
                marginBottom: '16px',
                fontFamily: 'monospace',
                letterSpacing: '0.04em',
              }}
            />

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
              <button type="button" className="btn btn-outline" onClick={onClose} disabled={cleaning}>
                Cancel
              </button>
              <button
                type="submit"
                className="btn btn-primary"
                disabled={cleaning || confirmationInput !== 'CONFIRM_CACHE_CLEAR'}
                style={{ background: 'var(--konark-red)' }}
              >
                {cleaning ? 'Clearing Cache...' : 'Confirm Cache Cleanup'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
