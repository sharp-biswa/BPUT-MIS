export default function ImportPreviewModal({
  isOpen,
  onClose,
  data = [],
  headers = [],
  onConfirm,
  summary,
  validationResults = { validCount: 0, invalidCount: 0, missingColumns: [] },
  ingestionProgress = {
    inProgress: false,
    progressPct: 0,
    currentStage: '',
    processedCount: 0,
    totalCount: 0,
    isComplete: false,
  },
}) {
  if (!isOpen) return null;

  const hasMissingColumns = validationResults.missingColumns && validationResults.missingColumns.length > 0;
  const canIngest = validationResults.validCount > 0 && !hasMissingColumns && !ingestionProgress.inProgress;

  return (
    <div className="modal-overlay open" onClick={ingestionProgress.inProgress ? undefined : onClose}>
      <div className="modal-box modal-xl" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <div className="modal-title" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span>Ingestion Engine v2.0</span>
            {ingestionProgress.inProgress && (
              <span className="nav-pill" style={{ background: 'var(--konark-gold)', color: '#fff', fontSize: '11px' }}>
                Live Ingestion In Progress
              </span>
            )}
            {ingestionProgress.isComplete && (
              <span className="nav-pill" style={{ background: 'var(--emerald)', color: '#fff', fontSize: '11px' }}>
                ✓ Ingestion Successful
              </span>
            )}
          </div>
          {!ingestionProgress.inProgress && (
            <button className="modal-close" onClick={onClose} aria-label="Close dialog">
              ×
            </button>
          )}
        </div>

        {/* Live Ingestion Progress Bar (When in progress or finished) */}
        {(ingestionProgress.inProgress || ingestionProgress.isComplete) && (
          <div
            style={{
              padding: '18px 20px',
              borderRadius: 'var(--radius-md, 12px)',
              background: 'var(--surface-alt, #fbf7ee)',
              border: '1.5px solid var(--konark-gold, #c8963e)',
              marginBottom: '18px',
              boxShadow: '0 4px 16px rgba(200, 150, 62, 0.12)',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
              <div style={{ fontWeight: 800, fontSize: '14px', color: 'var(--konark-red, #873731)', display: 'flex', alignItems: 'center', gap: '8px' }}>
                {ingestionProgress.inProgress ? (
                  <>
                    
                    <span>{ingestionProgress.currentStage || 'Processing dataset...'}</span>
                  </>
                ) : (
                  <>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#047857" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}>
                      <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                      <polyline points="22 4 12 14.01 9 11.01" />
                    </svg>
                    <span>All records successfully committed to database registry!</span>
                  </>
                )}
              </div>
              <div style={{ fontWeight: 800, fontSize: '16px', color: 'var(--konark-red, #873731)' }}>
                {Math.round(ingestionProgress.progressPct)}%
              </div>
            </div>

            {/* Visual Progress Bar Track */}
            <div
              style={{
                width: '100%',
                height: '14px',
                background: '#e5e0d4',
                borderRadius: '8px',
                overflow: 'hidden',
                position: 'relative',
              }}
            >
              <div
                style={{
                  width: `${ingestionProgress.progressPct}%`,
                  height: '100%',
                  background: 'linear-gradient(90deg, #873731 0%, #c8963e 50%, #10b981 100%)',
                  borderRadius: '8px',
                  transition: 'width 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                  boxShadow: '0 0 10px rgba(200, 150, 62, 0.5)',
                }}
              />
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '10px', fontSize: '12px', color: 'var(--text-muted)' }}>
              <span>
                Processed: <strong>{ingestionProgress.processedCount}</strong> of <strong>{ingestionProgress.totalCount}</strong> records
              </span>
              <span>
                Status: {ingestionProgress.isComplete ? 'Complete' : 'Synchronizing Institutional Master'}
              </span>
            </div>
          </div>
        )}

        {/* Validation Summary Ribbon */}
        {!ingestionProgress.inProgress && !ingestionProgress.isComplete && (
          <>
            <div
              style={{
                display: 'flex',
                gap: '12px',
                alignItems: 'center',
                marginBottom: '14px',
                flexWrap: 'wrap',
              }}
            >
              <div
                style={{
                  padding: '6px 14px',
                  borderRadius: 'var(--radius-sm)',
                  background: 'var(--surface-alt)',
                  border: '1px solid var(--border)',
                  fontSize: '12px',
                  fontWeight: 700,
                }}
              >
                Total Rows Detected: {data.length}
              </div>

              <div
                style={{
                  padding: '6px 14px',
                  borderRadius: 'var(--radius-sm)',
                  background: 'rgba(16, 185, 129, 0.12)',
                  border: '1px solid var(--emerald-dark)',
                  color: 'var(--emerald-dark)',
                  fontSize: '12px',
                  fontWeight: 700,
                }}
              >
                Valid For Ingestion: {validationResults.validCount}
              </div>

              {validationResults.invalidCount > 0 && (
                <div
                  style={{
                    padding: '6px 14px',
                    borderRadius: 'var(--radius-sm)',
                    background: 'rgba(239, 68, 68, 0.12)',
                    border: '1px solid #ef4444',
                    color: '#b91c1c',
                    fontSize: '12px',
                    fontWeight: 700,
                  }}
                >
                  Invalid / Flagged Rows: {validationResults.invalidCount}
                </div>
              )}
            </div>

            {hasMissingColumns && (
              <div
                style={{
                  padding: '10px 14px',
                  borderRadius: 'var(--radius-sm)',
                  background: 'var(--rose-light)',
                  color: 'var(--rose-dark)',
                  fontSize: '12.5px',
                  fontWeight: 700,
                  marginBottom: '14px',
                }}
              >
                Column Validation Error: Missing mandatory columns: [{validationResults.missingColumns.join(', ')}]. Please check your spreadsheet headers.
              </div>
            )}

            <div
              style={{
                marginBottom: '12px',
                fontSize: '12.5px',
                lineHeight: 1.6,
                color: 'var(--text-muted)',
              }}
            >
              {summary || 'Rows marked with errors will be safely excluded or normalized to protect registry integrity.'}
            </div>
          </>
        )}

        {/* Data Preview Table */}
        <div
          className="table-wrapper"
          style={{
            maxHeight: ingestionProgress.isComplete ? '200px' : '320px',
            overflowY: 'auto',
            border: '1px solid var(--border-light)',
            borderRadius: 'var(--radius-md)',
          }}
        >
          <table className="data-table" style={{ margin: 0 }}>
            <thead>
              <tr>
                <th style={{ width: '130px' }}>Row Status</th>
                {headers?.slice(0, 10).map((h, idx) => (
                  <th key={idx}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {data?.slice(0, 40).map((row, rIdx) => {
                const isInvalid = row._errors && row._errors.length > 0;
                return (
                  <tr
                    key={rIdx}
                    style={{
                      background: isInvalid ? 'rgba(239, 68, 68, 0.05)' : undefined,
                    }}
                  >
                    <td>
                      {isInvalid ? (
                        <div
                          style={{
                            fontSize: '11px',
                            color: '#b91c1c',
                            fontWeight: 700,
                            lineHeight: 1.3,
                          }}
                        >
                          <span className="tag tag-danger" style={{ marginBottom: '3px' }}>
                            Invalid
                          </span>
                          <div>{row._errors.join(', ')}</div>
                        </div>
                      ) : (
                        <span className="tag tag-success">Valid</span>
                      )}
                    </td>
                    {headers?.slice(0, 10).map((h, cIdx) => (
                      <td key={cIdx} style={{ fontSize: '12px' }}>
                        {String(row[h] ?? '—')}
                      </td>
                    ))}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {data?.length > 40 && (
          <div style={{ fontSize: '11.5px', color: 'var(--text-dim)', marginTop: '8px' }}>
            Showing sample preview (first 40 of {data.length} records).
          </div>
        )}

        {/* Action Buttons */}
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '16px' }}>
          {ingestionProgress.isComplete ? (
            <button
              type="button"
              className="btn btn-primary"
              onClick={onClose}
              style={{ fontWeight: 800 }}
            >
              ✓ Complete &amp; View Roster
            </button>
          ) : (
            <>
              <button
                type="button"
                className="btn btn-outline"
                onClick={onClose}
                disabled={ingestionProgress.inProgress}
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn btn-primary"
                disabled={!canIngest}
                onClick={onConfirm}
                style={{ fontWeight: 800 }}
              >
                {ingestionProgress.inProgress ? (
                  <span>Ingesting... ({Math.round(ingestionProgress.progressPct)}%)</span>
                ) : (
                  <span>Confirm Ingestion ({validationResults.validCount} records) &rarr;</span>
                )}
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
