export default function MessagePreviewModal({
  isOpen,
  onClose,
  channel,
  subject,
  message,
  recipientCount,
  cohort = '',
  recipients = [],
}) {
  if (!isOpen) return null;

  return (
    <div className="modal-overlay open" onClick={onClose}>
      <div className="modal-box" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <div className="modal-title">Live Dynamic Message Preview</div>
          <button className="modal-close" onClick={onClose}>
            ×
          </button>
        </div>

        <div style={{ marginBottom: '14px', fontSize: '12.5px', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
          <span>
            Target Audience: <strong>{recipientCount} recipients</strong> via{' '}
            <strong style={{ color: channel === 'email' ? 'var(--primary)' : 'var(--emerald-dark)' }}>
              {channel.toUpperCase()}
            </strong>
          </span>
          {cohort && (
            <span className="tag" style={{ background: 'rgba(200, 150, 62, 0.15)', color: 'var(--primary)', fontWeight: 800, fontSize: '11px' }}>
              Cohort: Batch {cohort}
            </span>
          )}
        </div>

        {channel === 'email' ? (
          <div
            style={{
              background: 'var(--surface-alt)',
              border: '1px solid var(--border-light)',
              borderRadius: 'var(--radius-md)',
              padding: '16px',
            }}
          >
            <div
              style={{
                borderBottom: '1px solid var(--border-light)',
                paddingBottom: '8px',
                marginBottom: '12px',
              }}
            >
              <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>FROM: Apex Nexus T&amp;P Cell</div>
              <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '2px' }}>
                TO: {recipientCount} candidate emails {cohort ? `(Batch ${cohort})` : ''}
              </div>
              <div style={{ fontSize: '13px', fontWeight: 800, marginTop: '4px' }}>
                Subject: {subject || '(No Subject)'}
              </div>
            </div>
            <div
              style={{
                whiteSpace: 'pre-wrap',
                fontFamily: 'var(--font-body)',
                fontSize: '13px',
                lineHeight: 1.6,
              }}
            >
              {message || '(Empty message content)'}
            </div>
          </div>
        ) : (
          <div
            className="wa-preview-bubble-area"
            style={{
              background: '#052e16',
              border: '1px solid #166534',
              borderRadius: 'var(--radius-md)',
              padding: '16px',
            }}
          >
            <div
              style={{
                background: '#14532d',
                color: '#f0fdf4',
                padding: '12px 16px',
                borderRadius: '12px 12px 12px 2px',
                maxWidth: '90%',
                fontSize: '13px',
                whiteSpace: 'pre-wrap',
                lineHeight: 1.6,
                boxShadow: '0 2px 6px rgba(0,0,0,0.3)',
              }}
            >
              {message || '(Empty WhatsApp content)'}
              <div
                style={{
                  textAlign: 'right',
                  fontSize: '10.5px',
                  color: '#86efac',
                  marginTop: '6px',
                }}
              >
                12:45 PM ✓✓
              </div>
            </div>
          </div>
        )}

        <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '20px' }}>
          <button type="button" className="btn btn-outline" onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
