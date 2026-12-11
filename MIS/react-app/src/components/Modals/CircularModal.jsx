import { useState, useEffect } from 'react';
import { useApp } from '../../context/AppContext';

export default function CircularModal({ isOpen, onClose, initialData }) {
  const { addCircular, updateCircular, currentUser } = useApp();

  const [formData, setFormData] = useState({
    title: '',
    description: '',
    date: new Date().toISOString().split('T')[0],
    issuer: currentUser?.role === 'Main Admin' ? 'T&P Head' : 'HOD',
    referenceNo: '',
    link: '',
    status: 'Active',
  });

  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (isOpen) {
      if (initialData) {
        setFormData({
          title: initialData.title || '',
          description: initialData.description || '',
          date: initialData.date ? String(initialData.date).split('T')[0] : new Date().toISOString().split('T')[0],
          issuer: initialData.issuer || (currentUser?.role === 'Main Admin' ? 'T&P Head' : 'HOD'),
          referenceNo: initialData.referenceNo || '',
          link: initialData.link || '',
          status: initialData.status || 'Active',
        });
      } else {
        setFormData({
          title: '',
          description: '',
          date: new Date().toISOString().split('T')[0],
          issuer: currentUser?.role === 'Main Admin' ? 'T&P Head' : 'HOD',
          referenceNo: '',
          link: '',
          status: 'Active',
        });
      }
    }
  }, [isOpen, initialData, currentUser]);

  if (!isOpen) return null;

  const normalizeUrl = (url) => {
    if (!url) return '';
    const trimmed = String(url).trim();
    if (!trimmed) return '';
    if (/^https?:\/\//i.test(trimmed)) {
      return trimmed;
    }
    return `https://${trimmed}`;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.title.trim()) return;
    setSubmitting(true);
    try {
      const normalizedLink = normalizeUrl(formData.link);

      const payload = {
        ...formData,
        date: formData.date ? formData.date : null,
        referenceNo: formData.referenceNo?.trim() || null,
        link: normalizedLink || null,
        description: formData.description?.trim() || null,
      };

      if (initialData?.id) {
        await updateCircular(initialData.id, payload);
      } else {
        await addCircular(payload);
      }
      onClose();
    } catch (err) {
      console.error('[CircularModal] Save error:', err);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="modal-overlay open" onClick={onClose}>
      <div className="modal-box" onClick={e => e.stopPropagation()} style={{ width: '640px' }}>
        <div className="modal-header">
          <div className="modal-title">
            {initialData ? 'Edit Official Notice' : 'Publish Official Notice'}
          </div>
          <button className="modal-close" onClick={onClose} type="button">
            ×
          </button>
        </div>

        <form onSubmit={handleSubmit} style={{ padding: '4px 0 0 0' }}>
          <div className="field-group" style={{ marginBottom: '14px' }}>
            <label>Title <span style={{ color: 'var(--rose-dark, #ef4444)' }}>*</span></label>
            <input
              type="text"
              required
              value={formData.title}
              onChange={e => setFormData({ ...formData, title: e.target.value })}
              placeholder="e.g. Mandatory TCS NQT Briefing Session"
            />
          </div>

          <div className="form-row c2" style={{ marginBottom: '14px' }}>
            <div className="field-group">
              <label>Date</label>
              <input
                type="date"
                value={formData.date}
                onChange={e => setFormData({ ...formData, date: e.target.value })}
              />
            </div>
            <div className="field-group">
              <label>Issuer / Authority</label>
              <input
                type="text"
                value={formData.issuer}
                onChange={e => setFormData({ ...formData, issuer: e.target.value })}
                placeholder="e.g. T&P Head, CUPGS"
              />
            </div>
          </div>

          <div className="form-row c2" style={{ marginBottom: '14px' }}>
            <div className="field-group">
              <label>Reference No.</label>
              <input
                type="text"
                value={formData.referenceNo}
                onChange={e => setFormData({ ...formData, referenceNo: e.target.value })}
                placeholder="e.g. BPUT/TP/2025/01"
              />
            </div>
            <div className="field-group">
              <label>Status</label>
              <select
                value={formData.status}
                onChange={e => setFormData({ ...formData, status: e.target.value })}
              >
                <option value="Active">Active (Visible)</option>
                <option value="Archived">Archived</option>
                <option value="Draft">Draft</option>
              </select>
            </div>
          </div>

          <div className="field-group" style={{ marginBottom: '14px' }}>
            <label>Detailed Description / Content</label>
            <textarea
              rows="4"
              value={formData.description}
              onChange={e => setFormData({ ...formData, description: e.target.value })}
              placeholder="Enter details, instructions, or agenda regarding the notice..."
            />
          </div>

          <div className="field-group" style={{ marginBottom: '20px' }}>
            <label>Attachment Link / URL</label>
            <input
              type="text"
              inputMode="url"
              value={formData.link}
              onChange={e => setFormData({ ...formData, link: e.target.value })}
              onBlur={e => {
                const val = e.target.value.trim();
                if (val && !/^https?:\/\//i.test(val)) {
                  setFormData(prev => ({ ...prev, link: `https://${val}` }));
                }
              }}
              placeholder="e.g. www.bput.ac.in, drive.google.com/... or official notice PDF link"
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
            <button type="button" className="btn btn-outline" onClick={onClose} disabled={submitting}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? 'Saving...' : initialData ? 'Update Notice' : 'Publish Notice'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
