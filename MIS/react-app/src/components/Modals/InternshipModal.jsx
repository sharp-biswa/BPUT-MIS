import { useState, useEffect } from 'react';
import { useApp } from '../../context/AppContext';

export default function InternshipModal({ isOpen, onClose, initialData }) {
  const { addInternship, updateInternship, updateStudent, students } = useApp();

  const [formData, setFormData] = useState({
    name: '',
    regno: '',
    branch: 'CSE',
    company: '',
    start: '',
    end: '',
    type: 'Paid',
    stipend: 0,
    status: 'Active',
    role: '',
    mentor: '',
  });

  const [suggestions, setSuggestions] = useState([]);
  const [activeSuggestionField, setActiveSuggestionField] = useState(null);

  useEffect(() => {
    if (initialData) {
      setFormData({
        name: initialData.name || '',
        regno: initialData.regno || '',
        branch: initialData.branch || 'CSE',
        company: initialData.company || '',
        start: initialData.start || '',
        end: initialData.end || '',
        type: initialData.type || 'Paid',
        stipend: initialData.stipend ?? 0,
        status: initialData.status || 'Active',
        role: initialData.role || '',
        mentor: initialData.mentor || '',
      });
    } else {
      setFormData({
        name: '',
        regno: '',
        branch: 'CSE',
        company: '',
        start: '',
        end: '',
        type: 'Paid',
        stipend: 0,
        status: 'Active',
        role: '',
        mentor: '',
      });
    }
    setSuggestions([]);
  }, [initialData, isOpen]);

  const handleStudentSearch = (val, field) => {
    setActiveSuggestionField(field);
    if (!val || val.length < 1) {
      setSuggestions([]);
      return;
    }
    const q = val.toLowerCase();
    const matches = students.filter(
      s => s.name.toLowerCase().includes(q) || s.regno.toLowerCase().includes(q)
    );
    setSuggestions(matches.slice(0, 5));
  };

  const selectStudent = (student) => {
    setFormData(prev => ({
      ...prev,
      name: student.name,
      regno: student.regno,
      branch: student.branch || prev.branch,
    }));
    setSuggestions([]);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.name.trim() || !formData.company.trim()) return;

    const trimmedComp = formData.company.trim();
    if (initialData?.id) {
      await updateInternship(initialData.id, formData);
    } else {
      await addInternship(formData);
    }

    // Cross-sync to student profile if registered candidate
    const targetStudent = students?.find(
      s => (s.regno && String(s.regno).toLowerCase() === String(formData.regno || '').toLowerCase()) ||
           (s.name && String(s.name).toLowerCase() === String(formData.name).trim().toLowerCase())
    );
    if (targetStudent && updateStudent) {
      const currentOrgs = String(targetStudent.hostOrganisation || '')
        .split(',')
        .map(s => s.trim())
        .filter(Boolean);
      if (!currentOrgs.some(o => o.toLowerCase() === trimmedComp.toLowerCase())) {
        currentOrgs.push(trimmedComp);
        const updatedOrgsStr = currentOrgs.join(', ');
        const newCount = Math.max(Number(targetStudent.internshipsCompleted) || 0, currentOrgs.length);
        await updateStudent(targetStudent.id, {
          hostOrganisation: updatedOrgsStr,
          internshipsCompleted: newCount,
        });
      }
    }

    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="modal-overlay open" onClick={onClose}>
      <div className="modal-box" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <div className="modal-title">
            {initialData?.id ? 'Edit Internship Record' : 'Add Internship Record'}
          </div>
          <button className="modal-close" onClick={onClose}>
            ×
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="form-row c2">
            <div className="field-group" style={{ position: 'relative' }}>
              <label>Student Name *</label>
              <input
                type="text"
                value={formData.name}
                onChange={e => {
                  setFormData({ ...formData, name: e.target.value });
                  handleStudentSearch(e.target.value, 'name');
                }}
                placeholder="Type student name..."
                required
                autoComplete="off"
              />
              {activeSuggestionField === 'name' && suggestions.length > 0 && (
                <div
                  className="autocomplete-dropdown"
                  style={{
                    position: 'absolute',
                    top: '100%',
                    left: 0,
                    right: 0,
                    background: 'var(--surface)',
                    border: '1px solid var(--border-strong)',
                    borderRadius: 'var(--radius-sm)',
                    boxShadow: 'var(--shadow-float)',
                    zIndex: 200,
                    maxHeight: '180px',
                    overflowY: 'auto',
                  }}
                >
                  {suggestions.map(s => (
                    <div
                      key={s.id}
                      onClick={() => selectStudent(s)}
                      style={{
                        padding: '8px 12px',
                        cursor: 'pointer',
                        borderBottom: '1px solid var(--border-light)',
                        fontSize: '12.5px',
                      }}
                    >
                      <strong>{s.name}</strong> ({s.regno}) - {s.branch}
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="field-group" style={{ position: 'relative' }}>
              <label>Registration No. *</label>
              <input
                type="text"
                value={formData.regno}
                onChange={e => {
                  setFormData({ ...formData, regno: e.target.value });
                  handleStudentSearch(e.target.value, 'regno');
                }}
                placeholder="Type reg. number..."
                required
                autoComplete="off"
              />
              {activeSuggestionField === 'regno' && suggestions.length > 0 && (
                <div
                  className="autocomplete-dropdown"
                  style={{
                    position: 'absolute',
                    top: '100%',
                    left: 0,
                    right: 0,
                    background: 'var(--surface)',
                    border: '1px solid var(--border-strong)',
                    borderRadius: 'var(--radius-sm)',
                    boxShadow: 'var(--shadow-float)',
                    zIndex: 200,
                    maxHeight: '180px',
                    overflowY: 'auto',
                  }}
                >
                  {suggestions.map(s => (
                    <div
                      key={s.id}
                      onClick={() => selectStudent(s)}
                      style={{
                        padding: '8px 12px',
                        cursor: 'pointer',
                        borderBottom: '1px solid var(--border-light)',
                        fontSize: '12.5px',
                      }}
                    >
                      <strong>{s.name}</strong> ({s.regno}) - {s.branch}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="form-row c2">
            <div className="field-group">
              <label>Department</label>
              <select
                value={formData.branch}
                onChange={e => setFormData({ ...formData, branch: e.target.value })}
              >
                <option>CSE</option>
                <option>ECE</option>
                <option>EE</option>
                <option>ME</option>
                <option>CE</option>
              </select>
            </div>
            <div className="field-group">
              <label>Host Organization *</label>
              <input
                type="text"
                value={formData.company}
                onChange={e => setFormData({ ...formData, company: e.target.value })}
                placeholder="e.g. Infosys Labs"
                required
              />
            </div>
          </div>

          <div className="form-row c2">
            <div className="field-group">
              <label>Start Date</label>
              <input
                type="date"
                value={formData.start}
                onChange={e => setFormData({ ...formData, start: e.target.value })}
              />
            </div>
            <div className="field-group">
              <label>End Date</label>
              <input
                type="date"
                value={formData.end}
                onChange={e => setFormData({ ...formData, end: e.target.value })}
              />
            </div>
          </div>

          <div className="form-row c3">
            <div className="field-group">
              <label>Type</label>
              <select
                value={formData.type}
                onChange={e => setFormData({ ...formData, type: e.target.value })}
              >
                <option value="Paid">Paid</option>
                <option value="Unpaid">Unpaid</option>
              </select>
            </div>
            <div className="field-group">
              <label>Monthly Stipend (₹)</label>
              <input
                type="number"
                value={formData.stipend}
                onChange={e => setFormData({ ...formData, stipend: Number(e.target.value) })}
                placeholder="8000"
              />
            </div>
            <div className="field-group">
              <label>Status</label>
              <select
                value={formData.status}
                onChange={e => setFormData({ ...formData, status: e.target.value })}
              >
                <option value="Active">Active</option>
                <option value="Completed">Completed</option>
                <option value="Upcoming">Upcoming</option>
              </select>
            </div>
          </div>

          <div className="form-row c2">
            <div className="field-group">
              <label>Domain / Role</label>
              <input
                type="text"
                value={formData.role}
                onChange={e => setFormData({ ...formData, role: e.target.value })}
                placeholder="Web Development Intern"
              />
            </div>
            <div className="field-group">
              <label>Industry Mentor</label>
              <input
                type="text"
                value={formData.mentor}
                onChange={e => setFormData({ ...formData, mentor: e.target.value })}
                placeholder="Assigned Guide Name"
              />
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '16px' }}>
            <button type="button" className="btn btn-outline" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary">
              Save Internship
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
