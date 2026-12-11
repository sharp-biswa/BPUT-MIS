import { useState } from 'react';
import { exportDataset } from '../../services/exportService';

export default function ExportOptionsModal({
  isOpen,
  onClose,
  data = [],
  fieldDefinitions = [],
  title = 'Biju Patnaik University of Technology (BPUT)',
  subtitle = 'Training & Placement Institutional Roster',
  filenamePrefix = 'BPUT_Export',
  sheetName = 'Registry Data',
  onSuccess,
}) {
  const [format, setFormat] = useState('excel');
  const [exporting, setExporting] = useState(false);

  if (!isOpen) return null;

  const handleExport = async () => {
    setExporting(true);
    try {
      await exportDataset({
        format,
        data,
        fieldDefinitions,
        title,
        subtitle,
        filenamePrefix,
        sheetName,
      });
      if (onSuccess) {
        onSuccess(format, data.length);
      }
      onClose();
    } catch (err) {
      console.error('[ExportOptionsModal] Export error:', err);
      alert('Failed to generate export: ' + err.message);
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="modal-overlay open" onClick={onClose}>
      <div className="modal-box" onClick={e => e.stopPropagation()} style={{ maxWidth: '460px' }}>
        <div className="modal-header">
          <div className="modal-title">Export Dataset</div>
          <button className="modal-close" onClick={onClose} aria-label="Close dialog">
            ×
          </button>
        </div>

        <div style={{ marginBottom: '16px', fontSize: '13px', color: 'var(--text-muted)' }}>
          Choose your desired document format. Layout formatting, headers, and column shapes are preserved across all formats.
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginBottom: '20px' }}>
          {/* Option 1: Excel */}
          <label
            style={{
              display: 'flex',
              alignItems: 'flex-start',
              gap: '12px',
              padding: '12px',
              borderRadius: 'var(--radius-md)',
              border: format === 'excel' ? '2px solid var(--konark-red)' : '1px solid var(--border)',
              background: format === 'excel' ? 'rgba(135, 55, 49, 0.05)' : 'var(--surface-alt)',
              cursor: 'pointer',
            }}
          >
            <input
              type="radio"
              name="exportFormat"
              value="excel"
              checked={format === 'excel'}
              onChange={() => setFormat('excel')}
              style={{ accentColor: 'var(--konark-red)', marginTop: '3px' }}
            />
            <div>
              <div style={{ fontWeight: 700, fontSize: '13.5px', color: 'var(--text)' }}>
                Excel Spreadsheet (.xlsx)
              </div>
              <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '2px' }}>
                Standard multi-cell spreadsheet format for data filtering and calculation.
              </div>
            </div>
          </label>

          {/* Option 2: Word (.docx) */}
          <label
            style={{
              display: 'flex',
              alignItems: 'flex-start',
              gap: '12px',
              padding: '12px',
              borderRadius: 'var(--radius-md)',
              border: format === 'word' ? '2px solid var(--konark-red)' : '1px solid var(--border)',
              background: format === 'word' ? 'rgba(135, 55, 49, 0.05)' : 'var(--surface-alt)',
              cursor: 'pointer',
            }}
          >
            <input
              type="radio"
              name="exportFormat"
              value="word"
              checked={format === 'word'}
              onChange={() => setFormat('word')}
              style={{ accentColor: 'var(--konark-red)', marginTop: '3px' }}
            />
            <div>
              <div style={{ fontWeight: 700, fontSize: '13.5px', color: 'var(--text)' }}>
                Microsoft Word Document (.docx)
              </div>
              <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '2px' }}>
                Official formatted table with institutional letterhead, page margins, and styled headers.
              </div>
            </div>
          </label>

          {/* Option 3: PDF (.pdf) */}
          <label
            style={{
              display: 'flex',
              alignItems: 'flex-start',
              gap: '12px',
              padding: '12px',
              borderRadius: 'var(--radius-md)',
              border: format === 'pdf' ? '2px solid var(--konark-red)' : '1px solid var(--border)',
              background: format === 'pdf' ? 'rgba(135, 55, 49, 0.05)' : 'var(--surface-alt)',
              cursor: 'pointer',
            }}
          >
            <input
              type="radio"
              name="exportFormat"
              value="pdf"
              checked={format === 'pdf'}
              onChange={() => setFormat('pdf')}
              style={{ accentColor: 'var(--konark-red)', marginTop: '3px' }}
            />
            <div>
              <div style={{ fontWeight: 700, fontSize: '13.5px', color: 'var(--text)' }}>
                PDF Document (.pdf)
              </div>
              <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '2px' }}>
                Print-ready tabular report with university masthead banner and automatic page numbers.
              </div>
            </div>
          </label>
        </div>

        <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginBottom: '18px' }}>
          Scope: <strong>{data.length} records</strong> across <strong>{fieldDefinitions.length} columns</strong>
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
          <button type="button" className="btn btn-outline" onClick={onClose} disabled={exporting}>
            Cancel
          </button>
          <button
            type="button"
            className="btn btn-primary"
            onClick={handleExport}
            disabled={exporting || data.length === 0}
          >
            {exporting ? 'Generating...' : `Download ${format.toUpperCase()}`}
          </button>
        </div>
      </div>
    </div>
  );
}
