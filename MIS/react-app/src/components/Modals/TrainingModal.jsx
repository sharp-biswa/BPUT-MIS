import { useState, useEffect } from 'react';
import { useApp } from '../../context/AppContext';

export default function TrainingModal({ isOpen, onClose, initialData }) {
  const { addTraining, updateTraining } = useApp();

  const [formData, setFormData] = useState({
    name: '',
    trainer: '',
    start: '',
    end: '',
    enrolled: 50,
    completed: 0,
    branches: 'All Branches',
    mode: 'Hybrid',
  });

  useEffect(() => {
    if (initialData) {
      setFormData({
        name: initialData.name || '',
        trainer: initialData.trainer || '',
        start: initialData.start || '',
        end: initialData.end || '',
        enrolled: initialData.enrolled ?? 50,
        completed: initialData.completed ?? 0,
        branches: initialData.branches || 'All Branches',
        mode: initialData.mode || 'Hybrid',
      });
    } else {
      setFormData({
        name: '',
        trainer: '',
        start: '',
        end: '',
        enrolled: 50,
        completed: 0,
        branches: 'All Branches',
        mode: 'Hybrid',
      });
    }
  }, [initialData, isOpen]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.name.trim()) return;

    if (initialData?.id) {
      await updateTraining(initialData.id, formData);
    } else {
      await addTraining(formData);
    }
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="modal-overlay open" onClick={onClose}>
      <div className="modal-box" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <div className="modal-title">
            {initialData?.id ? 'Edit Training Program' : 'Add Training Program'}
          </div>
          <button className="modal-close" onClick={onClose}>
            ×
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="form-row c2">
            <div className="field-group">
              <label>Program Name *</label>
              <input
                type="text"
                value={formData.name}
                onChange={e => setFormData({ ...formData, name: e.target.value })}
                placeholder="e.g. Advanced Coding & DSA"
                required
              />
            </div>
            <div className="field-group">
              <label>Trainer / Agency</label>
              <input
                type="text"
                value={formData.trainer}
                onChange={e => setFormData({ ...formData, trainer: e.target.value })}
                placeholder="e.g. CareerLauncher / Faculty"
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

          <div className="form-row c2">
            <div className="field-group">
              <label>Enrolled Count</label>
              <input
                type="number"
                value={formData.enrolled}
                onChange={e => setFormData({ ...formData, enrolled: Number(e.target.value) })}
              />
            </div>
            <div className="field-group">
              <label>Completed Count</label>
              <input
                type="number"
                value={formData.completed}
                onChange={e => setFormData({ ...formData, completed: Number(e.target.value) })}
              />
            </div>
          </div>

          <div className="form-row c2">
            <div className="field-group">
              <label>Eligible Branches</label>
              <input
                type="text"
                value={formData.branches}
                onChange={e => setFormData({ ...formData, branches: e.target.value })}
                placeholder="All or CSE, ECE, EE, ME, CE"
              />
            </div>
            <div className="field-group">
              <label>Delivery Mode</label>
              <select
                value={formData.mode}
                onChange={e => setFormData({ ...formData, mode: e.target.value })}
              >
                <option value="Offline">Offline</option>
                <option value="Online">Online</option>
                <option value="Hybrid">Hybrid</option>
              </select>
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '14px' }}>
            <button type="button" className="btn btn-outline" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary">
              Save Program
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
