import { useState, useEffect } from 'react';

export default function InternshipDriveModal({ isOpen, onClose, onSave, initialData }) {
  const [formData, setFormData] = useState({
    company: '',
    role: '',
    department: 'CSE, ECE, EE, ME, CE',
    eligibleBranches: 'CSE, ECE, EE, ME, CE',
    duration: '8 Weeks',
    type: 'Paid',
    stipend: 15000,
    stipendText: '₹15,000 / month',
    location: 'Odisha',
    workMode: 'On-site',
    applicationDeadline: '',
    startDate: '',
    eligibility: 'Min 6.5 CGPA, No active backlogs',
    description: '',
    skills: '',
    status: 'Active',
  });

  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (initialData) {
      setFormData({
        company: initialData.company || '',
        role: initialData.role || '',
        department: initialData.department || initialData.eligibleBranches || 'All',
        eligibleBranches: initialData.eligibleBranches || initialData.department || 'CSE, ECE, EE, ME, CE',
        duration: initialData.duration || '8 Weeks',
        type: initialData.type || 'Paid',
        stipend: initialData.stipend ?? 0,
        stipendText: initialData.stipendText || (initialData.stipend ? `₹${Number(initialData.stipend).toLocaleString()} / month` : 'Unpaid'),
        location: initialData.location || 'Odisha',
        workMode: initialData.workMode || 'On-site',
        applicationDeadline: initialData.applicationDeadline ? String(initialData.applicationDeadline).split('T')[0] : '',
        startDate: initialData.startDate ? String(initialData.startDate).split('T')[0] : '',
        eligibility: initialData.eligibility || '',
        description: initialData.description || '',
        skills: initialData.skills || '',
        status: initialData.status || 'Active',
      });
    } else {
      const defaultDeadline = new Date();
      defaultDeadline.setDate(defaultDeadline.getDate() + 30);
      setFormData({
        company: '',
        role: '',
        department: 'CSE, ECE, EE, ME, CE',
        eligibleBranches: 'CSE, ECE, EE, ME, CE',
        duration: '8 Weeks',
        type: 'Paid',
        stipend: 15000,
        stipendText: '₹15,000 / month',
        location: 'Odisha',
        workMode: 'On-site',
        applicationDeadline: defaultDeadline.toISOString().split('T')[0],
        startDate: '',
        eligibility: 'Min 6.5 CGPA, No active backlogs',
        description: '',
        skills: '',
        status: 'Active',
      });
    }
  }, [initialData, isOpen]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.company.trim() || !formData.role.trim()) return;
    setSaving(true);
    try {
      await onSave({
        ...formData,
        stipend: Number(formData.stipend) || 0,
      });
      onClose();
    } catch (err) {
      console.error('Save failed:', err);
    } finally {
      setSaving(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="modal-overlay open" onClick={onClose}>
      <div className="modal-box" style={{ maxWidth: '640px', width: '92%' }} onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <h3 style={{ margin: 0, fontFamily: 'var(--font-heading)', color: 'var(--primary)' }}>
              {initialData ? 'Edit Campus Internship Drive' : 'Host New Campus Internship Drive'}
            </h3>
            <p style={{ margin: '4px 0 0 0', fontSize: '12px', color: 'var(--text-muted)' }}>
              Vetted opportunities will be broadcasted to students on the Welcome Page Directorate Desk.
            </p>
          </div>
          <button className="modal-close" onClick={onClose}>✕</button>
        </div>

        <form onSubmit={handleSubmit} style={{ padding: '16px' }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '14px' }}>
            <div className="input-group">
              <label>Host Enterprise / Organization *</label>
              <input
                type="text"
                required
                placeholder="e.g. Tata Steel / NALCO / Cognizant"
                value={formData.company}
                onChange={e => setFormData({ ...formData, company: e.target.value })}
              />
            </div>

            <div className="input-group">
              <label>Internship Technical Role *</label>
              <input
                type="text"
                required
                placeholder="e.g. Industrial IoT Trainee / Cloud Intern"
                value={formData.role}
                onChange={e => setFormData({ ...formData, role: e.target.value })}
              />
            </div>

            <div className="input-group">
              <label>Eligible Disciplines (Comma-separated)</label>
              <input
                type="text"
                placeholder="e.g. CSE, ECE, EE or All"
                value={formData.eligibleBranches}
                onChange={e => setFormData({ ...formData, eligibleBranches: e.target.value, department: e.target.value })}
              />
            </div>

            <div className="input-group">
              <label>Duration</label>
              <input
                type="text"
                placeholder="e.g. 8 Weeks, 3 Months, 6 Months"
                value={formData.duration}
                onChange={e => setFormData({ ...formData, duration: e.target.value })}
              />
            </div>

            <div className="input-group">
              <label>Compensation Type</label>
              <select
                value={formData.type}
                onChange={e => setFormData({ ...formData, type: e.target.value })}
              >
                <option value="Paid">Paid Stipend</option>
                <option value="Unpaid">Academic / Core (Unpaid)</option>
                <option value="Research">Research Fellowship</option>
              </select>
            </div>

            <div className="input-group">
              <label>Monthly Stipend (₹)</label>
              <input
                type="number"
                min="0"
                step="500"
                placeholder="0"
                value={formData.stipend}
                onChange={e => {
                  const val = Number(e.target.value);
                  setFormData({
                    ...formData,
                    stipend: val,
                    stipendText: val > 0 ? `₹${val.toLocaleString()} / month` : 'Unpaid / Academic',
                  });
                }}
              />
            </div>

            <div className="input-group">
              <label>Location</label>
              <input
                type="text"
                placeholder="e.g. Bhubaneswar, Odisha / Rourkela"
                value={formData.location}
                onChange={e => setFormData({ ...formData, location: e.target.value })}
              />
            </div>

            <div className="input-group">
              <label>Engagement Mode</label>
              <select
                value={formData.workMode}
                onChange={e => setFormData({ ...formData, workMode: e.target.value })}
              >
                <option value="On-site">On-site (Plant / Office)</option>
                <option value="Hybrid">Hybrid</option>
                <option value="Remote">Virtual / Remote</option>
              </select>
            </div>

            <div className="input-group">
              <label>Application Deadline</label>
              <input
                type="date"
                value={formData.applicationDeadline}
                onChange={e => setFormData({ ...formData, applicationDeadline: e.target.value })}
              />
            </div>

            <div className="input-group">
              <label>Publication Status</label>
              <select
                value={formData.status}
                onChange={e => setFormData({ ...formData, status: e.target.value })}
              >
                <option value="Active">Active (Live on Welcome Page)</option>
                <option value="Upcoming">Upcoming Announcement</option>
                <option value="Expired">Expired</option>
                <option value="Closed">Closed</option>
              </select>
            </div>
          </div>

          <div className="input-group" style={{ marginTop: '14px' }}>
            <label>Eligibility Criteria</label>
            <input
              type="text"
              placeholder="e.g. B.Tech pre-final/final year, Min 7.0 CGPA, No active backlogs"
              value={formData.eligibility}
              onChange={e => setFormData({ ...formData, eligibility: e.target.value })}
            />
          </div>

          <div className="input-group" style={{ marginTop: '14px' }}>
            <label>Core Technical Skills / Prerequisites</label>
            <input
              type="text"
              placeholder="e.g. Python, SCADA, Embedded C, Embedded IoT"
              value={formData.skills}
              onChange={e => setFormData({ ...formData, skills: e.target.value })}
            />
          </div>

          <div className="input-group" style={{ marginTop: '14px' }}>
            <label>Program Overview / Description</label>
            <textarea
              rows={3}
              placeholder="Detailed description of the internship engagement, learning objectives, and corporate background..."
              value={formData.description}
              onChange={e => setFormData({ ...formData, description: e.target.value })}
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '20px' }}>
            <button type="button" className="btn btn-outline" onClick={onClose} disabled={saving}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? 'Saving...' : (initialData ? 'Update Drive' : 'Publish to Directorate Desk')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
