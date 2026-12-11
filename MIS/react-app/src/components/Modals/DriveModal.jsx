import { useState, useEffect } from 'react';
import { useApp } from '../../context/AppContext';

export default function DriveModal({ isOpen, onClose, initialData }) {
  const { addDrive, updateDrive } = useApp();

  const [formData, setFormData] = useState({
    company: '',
    date: '',
    pkg: '',
    mode: 'On-Campus',
    status: 'Upcoming',
    branches: 'CSE, ECE, EE, ME, CE',
    cgpa: '6.5',
    notes: '',
  });

  useEffect(() => {
    if (initialData) {
      setFormData({
        company: initialData.company || '',
        date: initialData.date || '',
        pkg: initialData.pkg ?? '',
        mode: initialData.mode || 'On-Campus',
        status: initialData.status || 'Upcoming',
        branches: initialData.branches || '',
        cgpa: initialData.cgpa ?? '6.5',
        notes: initialData.notes || '',
      });
    } else {
      setFormData({
        company: '',
        date: '',
        pkg: '',
        mode: 'On-Campus',
        status: 'Upcoming',
        branches: 'CSE, ECE, EE, ME, CE',
        cgpa: '6.5',
        notes: '',
      });
    }
  }, [initialData, isOpen]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.company.trim() || !formData.date) return;

    if (initialData?.id) {
      await updateDrive(initialData.id, formData);
    } else {
      await addDrive(formData);
    }
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="modal-overlay open" onClick={onClose}>
      <div className="modal-box" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <div className="modal-title">
            {initialData?.id ? 'Edit Recruitment Drive' : 'Schedule Recruitment Drive'}
          </div>
          <button className="modal-close" onClick={onClose}>
            ×
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="form-row c2">
            <div className="field-group">
              <label>Company Name *</label>
              <input
                type="text"
                value={formData.company}
                onChange={e => setFormData({ ...formData, company: e.target.value })}
                required
                placeholder="e.g. Tata Consultancy Services"
              />
            </div>
            <div className="field-group">
              <label>Drive Date *</label>
              <input
                type="date"
                value={formData.date}
                onChange={e => setFormData({ ...formData, date: e.target.value })}
                required
              />
            </div>
          </div>

          <div className="form-row c3">
            <div className="field-group">
              <label>Offered CTC (LPA)</label>
              <input
                type="number"
                step="0.1"
                value={formData.pkg}
                onChange={e => setFormData({ ...formData, pkg: e.target.value })}
                placeholder="7.5"
              />
            </div>
            <div className="field-group">
              <label>Drive Mode</label>
              <select
                value={formData.mode}
                onChange={e => setFormData({ ...formData, mode: e.target.value })}
              >
                <option value="On-Campus">On-Campus</option>
                <option value="Off-Campus">Off-Campus</option>
                <option value="Virtual">Virtual / Pool</option>
              </select>
            </div>
            <div className="field-group">
              <label>Drive Status</label>
              <select
                value={formData.status}
                onChange={e => setFormData({ ...formData, status: e.target.value })}
              >
                <option value="Upcoming">Upcoming</option>
                <option value="Ongoing">Ongoing</option>
                <option value="Completed">Completed</option>
              </select>
            </div>
          </div>

          <div className="form-row c2">
            <div className="field-group">
              <label>Eligible Disciplines</label>
              <input
                type="text"
                value={formData.branches}
                onChange={e => setFormData({ ...formData, branches: e.target.value })}
                placeholder="CSE, ECE, EE or All"
              />
            </div>
            <div className="field-group">
              <label>Min CGPA Cut-off</label>
              <input
                type="number"
                step="0.1"
                value={formData.cgpa}
                onChange={e => setFormData({ ...formData, cgpa: e.target.value })}
                placeholder="6.5"
              />
            </div>
          </div>

          <div className="field-group" style={{ marginBottom: '14px' }}>
            <label>Job Description &amp; Instructions</label>
            <textarea
              rows="3"
              value={formData.notes}
              onChange={e => setFormData({ ...formData, notes: e.target.value })}
              placeholder="Rounds, assessments, reporting requirements..."
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
            <button type="button" className="btn btn-outline" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary">
              Save Drive
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
