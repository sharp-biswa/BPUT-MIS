import { useState, useMemo } from 'react';
import { EDUCATIONAL_PATHWAYS } from '../../utils/bputRegexHelper';

export default function BatchEditModal({ isOpen, onClose, selectedStudents, onSave }) {
  const [formData, setFormData] = useState({
    status: '',
    selection: '',
    pkg: '',
    jobrole: '',
    companiesApplied: '',
    hostOrganisation: '',
    internshipsCompleted: '',
    pathway: '',
    academicYear: '',
    researchPaper: '',
    mentor: '',
    remarks: '',
  });

  const [activeTab, setActiveTab] = useState('placement');
  const [excludedIds, setExcludedIds] = useState(new Set());
  const [isSaving, setIsSaving] = useState(false);

  // Compute active target candidates (excluding any dismissed in this session)
  const targetStudents = useMemo(() => {
    return (selectedStudents || []).filter(s => !excludedIds.has(s.id));
  }, [selectedStudents, excludedIds]);

  if (!isOpen || !selectedStudents || selectedStudents.length === 0) return null;

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  // Check which fields have staged modifications
  const modifiedFieldsCount = useMemo(() => {
    let count = 0;
    if (formData.status) count++;
    if (formData.selection.trim()) count++;
    if (formData.pkg.trim()) count++;
    if (formData.jobrole.trim()) count++;
    if (formData.companiesApplied.trim()) count++;
    if (formData.hostOrganisation.trim()) count++;
    if (formData.internshipsCompleted.trim()) count++;
    if (formData.pathway) count++;
    if (formData.academicYear) count++;
    if (formData.researchPaper !== '') count++;
    if (formData.mentor.trim()) count++;
    if (formData.remarks.trim()) count++;
    return count;
  }, [formData]);

  const categoryModCounts = useMemo(() => ({
    placement: (formData.status ? 1 : 0) + (formData.selection.trim() ? 1 : 0) + (formData.pkg.trim() ? 1 : 0) + (formData.jobrole.trim() ? 1 : 0),
    drives: (formData.companiesApplied.trim() ? 1 : 0) + (formData.hostOrganisation.trim() ? 1 : 0) + (formData.internshipsCompleted.trim() ? 1 : 0),
    academics: (formData.pathway ? 1 : 0) + (formData.academicYear ? 1 : 0) + (formData.researchPaper !== '' ? 1 : 0) + (formData.mentor.trim() ? 1 : 0) + (formData.remarks.trim() ? 1 : 0),
  }), [formData]);

  // Quick Preset Handlers
  const handleApplyPreset = (presetName) => {
    if (presetName === 'placed') {
      setFormData(prev => ({
        ...prev,
        status: 'Confirmed Offer (Placed)',
      }));
    } else if (presetName === 'pipeline') {
      setFormData(prev => ({
        ...prev,
        status: 'In Recruitment Pipeline',
      }));
    } else if (presetName === 'eligible') {
      setFormData(prev => ({
        ...prev,
        status: 'Eligible',
      }));
    } else if (presetName === 'clear') {
      setFormData({
        status: '',
        selection: '',
        pkg: '',
        jobrole: '',
        companiesApplied: '',
        hostOrganisation: '',
        internshipsCompleted: '',
        pathway: '',
        academicYear: '',
        researchPaper: '',
        mentor: '',
        remarks: '',
      });
    }
  };

  const handleToggleExclude = (id) => {
    setExcludedIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (targetStudents.length === 0) {
      alert('Please select at least one candidate to apply updates.');
      return;
    }

    // Collect only the fields that were actually specified (not empty)
    const updates = {};
    if (formData.status) updates.status = formData.status;
    if (formData.selection.trim()) updates.selection = formData.selection.trim();
    if (formData.pkg.trim()) updates.pkg = Number(formData.pkg.trim());
    if (formData.jobrole.trim()) updates.jobrole = formData.jobrole.trim();
    if (formData.companiesApplied.trim()) updates.companiesApplied = formData.companiesApplied.trim();
    if (formData.hostOrganisation.trim()) updates.hostOrganisation = formData.hostOrganisation.trim();
    if (formData.internshipsCompleted.trim()) updates.internshipsCompleted = Number(formData.internshipsCompleted.trim());
    if (formData.pathway) updates.pathway = formData.pathway;
    if (formData.academicYear) updates.academicYear = Number(formData.academicYear);
    if (formData.researchPaper !== '') {
      updates.researchPaper = formData.researchPaper === 'Yes';
    }
    if (formData.mentor.trim()) updates.mentor = formData.mentor.trim();
    if (formData.remarks.trim()) updates.remarks = formData.remarks.trim();

    if (Object.keys(updates).length === 0) {
      alert('Please specify at least one field to update across selected candidates.');
      return;
    }

    try {
      setIsSaving(true);
      await onSave(updates);
      onClose();
    } catch (err) {
      console.error('[BatchEditModal] Batch update error:', err);
    } finally {
      setIsSaving(false);
    }
  };

  const getBranchColor = (branch) => {
    switch (String(branch || '').toUpperCase()) {
      case 'CSE': return { bg: 'rgba(59, 130, 246, 0.12)', text: '#1d4ed8', border: '#bfdbfe' };
      case 'ECE': return { bg: 'rgba(168, 85, 247, 0.12)', text: '#7e22ce', border: '#e9d5ff' };
      case 'EE': return { bg: 'rgba(234, 179, 8, 0.15)', text: '#a16207', border: '#fef08a' };
      case 'ME': return { bg: 'rgba(16, 185, 129, 0.12)', text: '#047857', border: '#a7f3d0' };
      case 'CE': return { bg: 'rgba(14, 165, 233, 0.12)', text: '#0369a1', border: '#bae6fd' };
      default: return { bg: 'rgba(100, 116, 139, 0.12)', text: '#475569', border: '#cbd5e1' };
    }
  };

  return (
    <div className="modal-overlay open" onClick={onClose}>
      <div
        className="modal-box modal-lg"
        onClick={e => e.stopPropagation()}
        style={{
          maxHeight: '92vh',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
          borderRadius: '14px',
          border: '1.5px solid rgba(200, 150, 62, 0.3)',
          boxShadow: '0 25px 60px rgba(0, 0, 0, 0.25)',
          padding: 0,
        }}
      >
        {/* Top Institutional Decorative Header Bar */}
        <div
          style={{
            background: 'linear-gradient(90deg, var(--konark-red, #873731) 0%, #a8433b 50%, var(--konark-gold, #c8963e) 100%)',
            height: '4px',
            width: '100%',
          }}
        />

        {/* Modal Header */}
        <div
          style={{
            padding: '18px 24px',
            background: 'var(--surface, #ffffff)',
            borderBottom: '1px solid var(--border-light, #e2dcd2)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '16px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
            <div
              style={{
                width: '42px',
                height: '42px',
                borderRadius: '10px',
                background: 'rgba(135, 55, 49, 0.1)',
                border: '1.5px solid rgba(135, 55, 49, 0.25)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: 'var(--konark-red, #873731)',
                fontWeight: 900,
                fontSize: '18px',
                flexShrink: 0,
              }}
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
                <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
              </svg>
            </div>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                <h3 style={{ margin: 0, fontSize: '18px', fontWeight: 800, color: 'var(--text-main, #1e293b)' }}>
                  Batch Candidate Record Editor
                </h3>
                <span
                  className="tag"
                  style={{
                    background: 'rgba(200, 150, 62, 0.15)',
                    color: '#92400e',
                    border: '1px solid rgba(200, 150, 62, 0.4)',
                    fontWeight: 800,
                    fontSize: '11px',
                    padding: '3px 10px',
                    borderRadius: '20px',
                  }}
                >
                  ✓ {targetStudents.length} of {selectedStudents.length} Selected
                </span>
                {modifiedFieldsCount > 0 && (
                  <span
                    className="tag"
                    style={{
                      background: 'rgba(16, 185, 129, 0.15)',
                      color: '#047857',
                      border: '1px solid #a7f3d0',
                      fontWeight: 800,
                      fontSize: '11px',
                      padding: '3px 10px',
                      borderRadius: '20px',
                    }}
                  >
                    {modifiedFieldsCount} Field{modifiedFieldsCount !== 1 ? 's' : ''} Staged
                  </span>
                )}
              </div>
              <p style={{ margin: '3px 0 0', fontSize: '12px', color: 'var(--text-muted, #64748b)' }}>
                Apply synchronized updates across placement statuses, drives, corporate internships, and academic records.
              </p>
            </div>
          </div>

          <button
            type="button"
            className="modal-close"
            onClick={onClose}
            style={{
              width: '32px',
              height: '32px',
              borderRadius: '8px',
              background: 'var(--surface-alt, #f8fafc)',
              border: '1px solid var(--border-light, #e2e8f0)',
              color: 'var(--text-muted, #64748b)',
              fontSize: '18px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              transition: 'all 0.15s ease',
            }}
          >
            ×
          </button>
        </div>

        {/* Selected Candidates Pill Tray */}
        <div
          style={{
            padding: '10px 24px',
            background: 'var(--surface-alt, #faf8f5)',
            borderBottom: '1px solid var(--border-light, #e2dcd2)',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
            <span style={{ fontSize: '11px', fontWeight: 800, textTransform: 'uppercase', color: 'var(--text-muted, #64748b)', letterSpacing: '0.4px' }}>
              Target Cohort Scholars ({targetStudents.length})
            </span>
            <span style={{ fontSize: '11px', color: 'var(--text-muted, #64748b)' }}>
              Click ✕ to exclude a scholar from this batch update
            </span>
          </div>
          <div
            style={{
              display: 'flex',
              gap: '6px',
              flexWrap: 'wrap',
              maxHeight: '76px',
              overflowY: 'auto',
              padding: '4px 0',
            }}
          >
            {selectedStudents.map(s => {
              const isExcluded = excludedIds.has(s.id);
              const bColor = getBranchColor(s.branch);
              return (
                <span
                  key={s.id}
                  style={{
                    fontSize: '11px',
                    background: isExcluded ? '#f1f5f9' : '#ffffff',
                    border: `1px solid ${isExcluded ? '#cbd5e1' : bColor.border}`,
                    color: isExcluded ? '#94a3b8' : 'var(--text-main, #1e293b)',
                    padding: '2px 8px',
                    borderRadius: '6px',
                    fontWeight: 600,
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    textDecoration: isExcluded ? 'line-through' : 'none',
                    boxShadow: isExcluded ? 'none' : '0 1px 2px rgba(0,0,0,0.04)',
                  }}
                >
                  <span
                    style={{
                      fontSize: '9px',
                      fontWeight: 800,
                      background: bColor.bg,
                      color: bColor.text,
                      padding: '1px 4px',
                      borderRadius: '3px',
                    }}
                  >
                    {s.branch}
                  </span>
                  <span>{s.name}</span>
                  <span style={{ color: 'var(--text-muted, #94a3b8)', fontSize: '10px' }}>({s.regno || s.regNo})</span>
                  <span
                    onClick={() => handleToggleExclude(s.id)}
                    style={{
                      cursor: 'pointer',
                      color: isExcluded ? '#047857' : '#ef4444',
                      fontWeight: 800,
                      fontSize: '11px',
                      marginLeft: '2px',
                    }}
                    title={isExcluded ? 'Include back in batch' : 'Exclude from this update'}
                  >
                    {isExcluded ? '+' : '✕'}
                  </span>
                </span>
              );
            })}
          </div>
        </div>

        {/* Quick Presets Bar */}
        <div
          style={{
            padding: '8px 24px',
            background: '#ffffff',
            borderBottom: '1px solid var(--border-light, #e2dcd2)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '8px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
            <span style={{ fontSize: '11px', fontWeight: 800, color: 'var(--text-muted, #64748b)', textTransform: 'uppercase' }}>
              Quick Presets:
            </span>
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => handleApplyPreset('placed')}
              style={{
                fontSize: '11px',
                padding: '2px 10px',
                height: 'auto',
                background: 'rgba(16, 185, 129, 0.1)',
                color: '#047857',
                border: '1px solid #a7f3d0',
                fontWeight: 700,
                borderRadius: '6px',
              }}
            >
              ✓ Placed (Confirmed)
            </button>
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => handleApplyPreset('pipeline')}
              style={{
                fontSize: '11px',
                padding: '2px 10px',
                height: 'auto',
                background: 'rgba(59, 130, 246, 0.1)',
                color: '#1d4ed8',
                border: '1px solid #bfdbfe',
                fontWeight: 700,
                borderRadius: '6px',
              }}
            >
              In Pipeline
            </button>
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => handleApplyPreset('eligible')}
              style={{
                fontSize: '11px',
                padding: '2px 10px',
                height: 'auto',
                background: 'rgba(234, 179, 8, 0.12)',
                color: '#a16207',
                border: '1px solid #fef08a',
                fontWeight: 700,
                borderRadius: '6px',
              }}
            >
              Eligible (Unplaced)
            </button>
          </div>

          {modifiedFieldsCount > 0 && (
            <button
              type="button"
              onClick={() => handleApplyPreset('clear')}
              style={{
                background: 'transparent',
                border: 'none',
                color: '#ef4444',
                fontSize: '11px',
                fontWeight: 700,
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '4px',
              }}
            >
              ✕ Reset All Inputs
            </button>
          )}
        </div>

        {/* Category Tabs Navigation */}
        <div
          style={{
            padding: '12px 24px',
            background: 'var(--surface-alt, #faf8f5)',
            borderBottom: '1px solid var(--border-light, #e2dcd2)',
            display: 'grid',
            gridTemplateColumns: 'repeat(3, 1fr)',
            gap: '10px',
          }}
        >
          {[
            { id: 'placement', label: 'Placement & Corporate Offers', count: categoryModCounts.placement },
            { id: 'drives', label: 'Drives & Corporate Internships', count: categoryModCounts.drives },
            { id: 'academics', label: 'Academics & Mentorship', count: categoryModCounts.academics },
          ].map(tab => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                style={{
                  width: '100%',
                  height: '38px',
                  padding: '0 10px',
                  fontSize: '12px',
                  fontWeight: 700,
                  borderRadius: 'var(--radius-sm, 6px)',
                  border: isActive ? '1.5px solid var(--konark-red, #873731)' : '1.5px solid var(--border-light, rgba(135, 55, 49, 0.2))',
                  background: isActive ? 'var(--konark-red, #873731)' : 'var(--surface, #ffffff)',
                  color: isActive ? '#ffffff' : 'var(--text-muted, #6b554e)',
                  cursor: 'pointer',
                  whiteSpace: 'nowrap',
                  boxShadow: isActive ? '0 2px 8px rgba(135, 55, 49, 0.28)' : 'none',
                  transition: 'all 0.15s ease',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '6px',
                }}
              >
                <span>{tab.label}</span>
                {tab.count > 0 && (
                  <span
                    style={{
                      background: isActive ? '#ffffff' : 'var(--konark-red, #873731)',
                      color: isActive ? 'var(--konark-red, #873731)' : '#ffffff',
                      fontSize: '10px',
                      fontWeight: 900,
                      padding: '1px 6px',
                      borderRadius: '10px',
                    }}
                  >
                    {tab.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Modal Form Scroll Body */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '20px 24px' }}>
          <form id="batch-edit-form" onSubmit={handleSubmit}>
            {/* Category 1: Placement & Corporate Offers */}
            {activeTab === 'placement' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                <div
                  style={{
                    padding: '12px 16px',
                    background: 'rgba(200, 150, 62, 0.08)',
                    border: '1px solid rgba(200, 150, 62, 0.25)',
                    borderRadius: '8px',
                    fontSize: '12px',
                    color: '#78350f',
                  }}
                >
                  <strong>Notice:</strong> Leave fields blank to keep existing values untouched. Only fields with newly selected or entered data will overwrite the selected candidates.
                </div>

                <div className="form-row c2">
                  <div className="field-group" style={formData.status ? { borderLeft: '3px solid #10b981', paddingLeft: '8px' } : {}}>
                    <label style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span>Placement Status</span>
                      {formData.status && <span style={{ color: '#047857', fontWeight: 800, fontSize: '10px' }}>✓ Ready to apply</span>}
                    </label>
                    <select name="status" value={formData.status} onChange={handleChange}>
                      <option value="">-- Keep Unchanged --</option>
                      <option value="Eligible">Eligible (Unplaced)</option>
                      <option value="Placed">Confirmed Offer (Placed)</option>
                      <option value="Confirmed Offer (Placed)">Confirmed Offer (Placed)</option>
                      <option value="In Recruitment Pipeline">In Recruitment Pipeline</option>
                      <option value="On Hold">On Hold (Pending Clearance)</option>
                      <option value="Result Awaited">Result Awaited</option>
                      <option value="Higher Studies">Higher Studies</option>
                      <option value="Opted Out">Opted Out</option>
                      <option value="Not Eligible">Not Eligible</option>
                    </select>
                  </div>

                  <div className="field-group" style={formData.selection.trim() ? { borderLeft: '3px solid #10b981', paddingLeft: '8px' } : {}}>
                    <label style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span>Selected Recruiter / Corporate Partner</span>
                      {formData.selection.trim() && <span style={{ color: '#047857', fontWeight: 800, fontSize: '10px' }}>✓ Ready to apply</span>}
                    </label>
                    <input
                      type="text"
                      name="selection"
                      value={formData.selection}
                      onChange={handleChange}
                      placeholder="e.g. Tata Consultancy Services, Wipro, Infosys"
                    />
                  </div>
                </div>

                <div className="form-row c2">
                  <div className="field-group" style={formData.pkg.trim() ? { borderLeft: '3px solid #10b981', paddingLeft: '8px' } : {}}>
                    <label style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span>Offered Package / CTC (LPA)</span>
                      {formData.pkg.trim() && <span style={{ color: '#047857', fontWeight: 800, fontSize: '10px' }}>✓ Ready to apply</span>}
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      name="pkg"
                      value={formData.pkg}
                      onChange={handleChange}
                      placeholder="e.g. 7.50 (in Lakhs Per Annum)"
                    />
                  </div>

                  <div className="field-group" style={formData.jobrole.trim() ? { borderLeft: '3px solid #10b981', paddingLeft: '8px' } : {}}>
                    <label style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span>Designated Job Role</span>
                      {formData.jobrole.trim() && <span style={{ color: '#047857', fontWeight: 800, fontSize: '10px' }}>✓ Ready to apply</span>}
                    </label>
                    <input
                      type="text"
                      name="jobrole"
                      value={formData.jobrole}
                      onChange={handleChange}
                      placeholder="e.g. Graduate Engineer Trainee (GET)"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Category 2: Drives & Corporate Internships */}
            {activeTab === 'drives' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                {/* Drives Section */}
                <div
                  style={{
                    background: 'var(--surface-alt, #faf8f5)',
                    border: '1px solid var(--border-light, #e2dcd2)',
                    borderRadius: '8px',
                    padding: '16px',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                    <label style={{ fontWeight: 800, fontSize: '13px', color: 'var(--text-main)', margin: 0 }}>
                      Placement Drives Applied (Comma-Separated Recruiter Names)
                    </label>
                    {formData.companiesApplied.trim() && (
                      <span
                        className="tag"
                        style={{ background: 'rgba(59, 130, 246, 0.12)', color: '#1d4ed8', fontWeight: 800, fontSize: '11px' }}
                      >
                        {formData.companiesApplied.split(',').map(s => s.trim()).filter(Boolean).length} Drives Specified
                      </span>
                    )}
                  </div>
                  <input
                    type="text"
                    name="companiesApplied"
                    value={formData.companiesApplied}
                    onChange={handleChange}
                    placeholder="e.g. Tata Consultancy Services, Infosys, Tech Mahindra, Cognizant"
                    style={{ width: '100%', marginBottom: '8px' }}
                  />
                  {formData.companiesApplied.trim() && (
                    <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                      {formData.companiesApplied.split(',').map(s => s.trim()).filter(Boolean).map((comp, idx) => (
                        <span
                          key={idx}
                          className="tag"
                          style={{ background: '#ffffff', border: '1px solid #bfdbfe', color: '#1e40af', fontSize: '11px', padding: '2px 8px' }}
                        >
                          {comp}
                        </span>
                      ))}
                    </div>
                  )}
                  <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                    * Overwrites the placement drives record across selected candidates with this list.
                  </span>
                </div>

                {/* Internships Section */}
                <div
                  style={{
                    background: 'var(--surface-alt, #faf8f5)',
                    border: '1px solid var(--border-light, #e2dcd2)',
                    borderRadius: '8px',
                    padding: '16px',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                    <label style={{ fontWeight: 800, fontSize: '13px', color: 'var(--text-main)', margin: 0 }}>
                      Corporate Internships Completed (Host Organizations)
                    </label>
                    {formData.hostOrganisation.trim() && (
                      <span
                        className="tag"
                        style={{ background: 'rgba(200, 150, 62, 0.15)', color: '#92400e', fontWeight: 800, fontSize: '11px' }}
                      >
                        {formData.internshipsCompleted || formData.hostOrganisation.split(',').map(s => s.trim()).filter(Boolean).length} Internships
                      </span>
                    )}
                  </div>

                  <div className="form-row c2">
                    <div className="field-group">
                      <label>Host Organizations (Comma-Separated)</label>
                      <input
                        type="text"
                        name="hostOrganisation"
                        value={formData.hostOrganisation}
                        onChange={e => {
                          const val = e.target.value;
                          const count = val.split(',').map(s => s.trim()).filter(Boolean).length;
                          setFormData(prev => ({
                            ...prev,
                            hostOrganisation: val,
                            internshipsCompleted: count > 0 ? String(count) : prev.internshipsCompleted,
                          }));
                        }}
                        placeholder="e.g. DRDO, Tata Steel, NALCO, ISRO"
                      />
                    </div>

                    <div className="field-group">
                      <label>Completed Internships Count</label>
                      <input
                        type="number"
                        min="0"
                        name="internshipsCompleted"
                        value={formData.internshipsCompleted}
                        onChange={handleChange}
                        placeholder="e.g. 1, 2"
                      />
                    </div>
                  </div>

                  {formData.hostOrganisation.trim() && (
                    <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', marginTop: '6px' }}>
                      {formData.hostOrganisation.split(',').map(s => s.trim()).filter(Boolean).map((org, idx) => (
                        <span
                          key={idx}
                          className="tag"
                          style={{ background: '#ffffff', border: '1px solid #fed7aa', color: '#9a3412', fontSize: '11px', padding: '2px 8px' }}
                        >
                          {org}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Category 3: Academics & Mentorship */}
            {activeTab === 'academics' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                <div className="form-row c3">
                  <div className="field-group" style={formData.pathway ? { borderLeft: '3px solid #10b981', paddingLeft: '8px' } : {}}>
                    <label style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span>Educational Pathway</span>
                      {formData.pathway && <span style={{ color: '#047857', fontWeight: 800, fontSize: '10px' }}>✓</span>}
                    </label>
                    <select name="pathway" value={formData.pathway} onChange={handleChange}>
                      <option value="">-- Keep Unchanged --</option>
                      {EDUCATIONAL_PATHWAYS.map(p => (
                        <option key={p.value} value={p.value}>{p.label}</option>
                      ))}
                    </select>
                  </div>

                  <div className="field-group" style={formData.academicYear ? { borderLeft: '3px solid #10b981', paddingLeft: '8px' } : {}}>
                    <label style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span>Current Academic Year</span>
                      {formData.academicYear && <span style={{ color: '#047857', fontWeight: 800, fontSize: '10px' }}>✓</span>}
                    </label>
                    <select name="academicYear" value={formData.academicYear} onChange={handleChange}>
                      <option value="">-- Keep Unchanged --</option>
                      <option value="1">1st Year (Fresher)</option>
                      <option value="2">2nd Year (Sophomore)</option>
                      <option value="3">3rd Year (Pre-Final)</option>
                      <option value="4">4th Year (Final Year Active)</option>
                      <option value="5">5th Year (Dual Degree Postgrad)</option>
                    </select>
                  </div>

                  <div className="field-group" style={formData.researchPaper !== '' ? { borderLeft: '3px solid #10b981', paddingLeft: '8px' } : {}}>
                    <label style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span>Research Paper Published</span>
                      {formData.researchPaper !== '' && <span style={{ color: '#047857', fontWeight: 800, fontSize: '10px' }}>✓</span>}
                    </label>
                    <select name="researchPaper" value={formData.researchPaper} onChange={handleChange}>
                      <option value="">-- Keep Unchanged --</option>
                      <option value="Yes">Yes (SCOPUS / UGC-CARE)</option>
                      <option value="No">No (Not Published)</option>
                    </select>
                  </div>
                </div>

                <div className="form-row c2">
                  <div className="field-group" style={formData.mentor.trim() ? { borderLeft: '3px solid #10b981', paddingLeft: '8px' } : {}}>
                    <label style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span>Assigned Faculty Mentor</span>
                      {formData.mentor.trim() && <span style={{ color: '#047857', fontWeight: 800, fontSize: '10px' }}>✓</span>}
                    </label>
                    <input
                      type="text"
                      name="mentor"
                      value={formData.mentor}
                      onChange={handleChange}
                      placeholder="e.g. Prof. A.K. Nayak, Dr. S. Panda"
                    />
                  </div>

                  <div className="field-group" style={formData.remarks.trim() ? { borderLeft: '3px solid #10b981', paddingLeft: '8px' } : {}}>
                    <label style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span>Placement Cell Remarks</span>
                      {formData.remarks.trim() && <span style={{ color: '#047857', fontWeight: 800, fontSize: '10px' }}>✓</span>}
                    </label>
                    <input
                      type="text"
                      name="remarks"
                      value={formData.remarks}
                      onChange={handleChange}
                      placeholder="Official notes or cohort verification remarks..."
                    />
                  </div>
                </div>
              </div>
            )}
          </form>
        </div>

        {/* Modal Footer Actions Bar */}
        <div
          style={{
            padding: '14px 24px',
            background: 'var(--surface, #ffffff)',
            borderTop: '1px solid var(--border-light, #e2dcd2)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '12px',
          }}
        >
          <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
            {modifiedFieldsCount > 0 ? (
              <span style={{ color: 'var(--emerald-dark)', fontWeight: 700 }}>
                ● {modifiedFieldsCount} field{modifiedFieldsCount !== 1 ? 's' : ''} configured to update across {targetStudents.length} candidate{targetStudents.length !== 1 ? 's' : ''}.
              </span>
            ) : (
              <span>Specify any field above to apply across the selected cohort.</span>
            )}
          </div>

          <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={onClose}
              disabled={isSaving}
              style={{ fontWeight: 700, padding: '7px 16px' }}
            >
              Cancel
            </button>
            <button
              type="submit"
              form="batch-edit-form"
              className="btn btn-primary btn-sm"
              disabled={isSaving || modifiedFieldsCount === 0 || targetStudents.length === 0}
              style={{
                fontWeight: 800,
                padding: '7px 20px',
                background: modifiedFieldsCount > 0 ? 'var(--konark-red, #873731)' : 'var(--border-light)',
                borderColor: modifiedFieldsCount > 0 ? 'var(--konark-red, #873731)' : 'var(--border-light)',
                color: '#ffffff',
                boxShadow: modifiedFieldsCount > 0 ? '0 4px 14px rgba(135, 55, 49, 0.35)' : 'none',
                cursor: modifiedFieldsCount === 0 ? 'not-allowed' : 'pointer',
              }}
            >
              {isSaving ? 'Applying Updates...' : `Apply to ${targetStudents.length} Candidate${targetStudents.length !== 1 ? 's' : ''}`}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
