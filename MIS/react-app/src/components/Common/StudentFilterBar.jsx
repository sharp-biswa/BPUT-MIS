import { useState, useMemo } from 'react';
import { getAvailableAcademicYears } from '../../utils/studentFilter';

export default function StudentFilterBar({
  filters,
  onChange,
  onFilterChange,
  matchingCount = null,
  totalCount = null,
  showSearch = false,
  search = '',
  onSearchChange = null,
  compact = false,
}) {
  const triggerChange = onChange || onFilterChange || (() => {});

  const {
    course = '',
    academicYear = '',
    researchPaper = 'All',
    minCgpa = '',
    maxCgpa = '',
  } = filters || {};

  const [isCustomCgpa, setIsCustomCgpa] = useState(false);

  // Compute active preset
  const cgpaPreset = useMemo(() => {
    if (!minCgpa && !maxCgpa) return 'All';
    if (minCgpa === '8.5' && !maxCgpa) return '8.5';
    if (minCgpa === '8.0' && !maxCgpa) return '8.0';
    if (minCgpa === '7.5' && !maxCgpa) return '7.5';
    if (minCgpa === '7.0' && !maxCgpa) return '7.0';
    if (minCgpa === '6.5' && !maxCgpa) return '6.5';
    if (minCgpa === '6.0' && !maxCgpa) return '6.0';
    if (!minCgpa && maxCgpa === '5.99') return 'below6';
    return 'custom';
  }, [minCgpa, maxCgpa]);

  const handleCgpaPresetChange = (preset) => {
    if (preset === 'All') {
      setIsCustomCgpa(false);
      triggerChange({ ...filters, minCgpa: '', maxCgpa: '' });
    } else if (preset === '8.5') {
      setIsCustomCgpa(false);
      triggerChange({ ...filters, minCgpa: '8.5', maxCgpa: '' });
    } else if (preset === '8.0') {
      setIsCustomCgpa(false);
      triggerChange({ ...filters, minCgpa: '8.0', maxCgpa: '' });
    } else if (preset === '7.5') {
      setIsCustomCgpa(false);
      triggerChange({ ...filters, minCgpa: '7.5', maxCgpa: '' });
    } else if (preset === '7.0') {
      setIsCustomCgpa(false);
      triggerChange({ ...filters, minCgpa: '7.0', maxCgpa: '' });
    } else if (preset === '6.5') {
      setIsCustomCgpa(false);
      triggerChange({ ...filters, minCgpa: '6.5', maxCgpa: '' });
    } else if (preset === '6.0') {
      setIsCustomCgpa(false);
      triggerChange({ ...filters, minCgpa: '6.0', maxCgpa: '' });
    } else if (preset === 'below6') {
      setIsCustomCgpa(false);
      triggerChange({ ...filters, minCgpa: '', maxCgpa: '5.99' });
    } else if (preset === 'custom') {
      setIsCustomCgpa(true);
    }
  };

  const availableYears = useMemo(() => {
    return getAvailableAcademicYears(course);
  }, [course]);

  // When course changes, reset invalid academic year if necessary
  const handleCourseChange = (newCourse) => {
    let newYear = academicYear;
    if (newCourse === 'M.Tech' && (newYear === '3' || newYear === '4')) {
      newYear = ''; // Reset invalid year
    }
    triggerChange({
      ...filters,
      course: newCourse,
      academicYear: newYear,
    });
  };

  const handleYearChange = (year) => {
    triggerChange({ ...filters, academicYear: year });
  };

  const handleResearchPaperChange = (val) => {
    triggerChange({ ...filters, researchPaper: val });
  };

  const handleMinCgpaChange = (val) => {
    triggerChange({ ...filters, minCgpa: val });
  };

  const handleMaxCgpaChange = (val) => {
    triggerChange({ ...filters, maxCgpa: val });
  };

  const handleReset = () => {
    setIsCustomCgpa(false);
    triggerChange({
      course: '',
      academicYear: '',
      researchPaper: 'All',
      minCgpa: '',
      maxCgpa: '',
    });
    if (onSearchChange) onSearchChange('');
  };

  const isFiltered =
    Boolean(course) ||
    Boolean(academicYear) ||
    researchPaper !== 'All' ||
    minCgpa !== '' ||
    maxCgpa !== '' ||
    Boolean(search);

  return (
    <div
      className="student-filter-bar"
      style={{
        background: 'var(--surface-alt, #f8fafc)',
        border: '1px solid var(--border-light, #e2e8f0)',
        borderRadius: 'var(--radius-md, 8px)',
        padding: compact ? '10px 12px' : '14px 16px',
        marginBottom: '16px',
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '8px',
          marginBottom: '10px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span style={{ fontSize: '13px', fontWeight: 800, color: 'var(--text-main)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
            Academic Cohort &amp; Performance Filters
          </span>
          {matchingCount !== null && (
            <span
              className="tag"
              style={{
                fontSize: '11px',
                background: isFiltered ? 'rgba(200, 150, 62, 0.15)' : 'var(--surface, #fff)',
                color: isFiltered ? 'var(--primary, #c8963e)' : 'var(--text-muted)',
                fontWeight: 700,
                border: '1px solid var(--border-light, #e2e8f0)',
              }}
            >
              {matchingCount} {totalCount !== null ? `of ${totalCount}` : ''} Candidates
            </span>
          )}
        </div>

        {isFiltered && (
          <button
            type="button"
            className="btn btn-outline btn-sm"
            onClick={handleReset}
            style={{ fontSize: '11px', padding: '3px 10px', height: 'auto' }}
          >
            Reset All Filters
          </button>
        )}
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: showSearch ? 'repeat(auto-fit, minmax(130px, 1fr))' : 'repeat(auto-fit, minmax(140px, 1fr))',
          gap: '10px',
          alignItems: 'flex-end',
        }}
      >
        {/* Optional Search */}
        {showSearch && onSearchChange && (
          <div style={{ minWidth: '150px' }}>
            <label style={{ fontSize: '11px', color: 'var(--text-muted)', display: 'block', marginBottom: '4px', fontWeight: 600 }}>
              Search Candidate
            </label>
            <input
              type="text"
              placeholder="Name, Reg No, Email..."
              value={search}
              onChange={e => onSearchChange(e.target.value)}
              style={{ width: '100%', padding: '6px 10px', fontSize: '12.5px' }}
            />
          </div>
        )}

        {/* 1. Course (Degree) */}
        <div>
          <label style={{ fontSize: '11px', color: 'var(--text-muted)', display: 'block', marginBottom: '4px', fontWeight: 600 }}>
            Course
          </label>
          <select
            className="filter-select"
            value={course}
            onChange={e => handleCourseChange(e.target.value)}
            style={{ width: '100%', padding: '7px 10px', fontSize: '12.5px', height: '36px', boxSizing: 'border-box' }}
          >
            <option value="">All Courses</option>
            <option value="B.Tech">B.Tech</option>
            <option value="M.Tech">M.Tech</option>
          </select>
        </div>

        {/* 2. Academic Year */}
        <div>
          <label style={{ fontSize: '11px', color: 'var(--text-muted)', display: 'block', marginBottom: '4px', fontWeight: 600 }}>
            Academic Year
          </label>
          <select
            className="filter-select"
            value={academicYear}
            onChange={e => handleYearChange(e.target.value)}
            style={{ width: '100%', padding: '7px 10px', fontSize: '12.5px', height: '36px', boxSizing: 'border-box' }}
          >
            <option value="">All Years</option>
            {availableYears.map(yr => (
              <option key={yr.value} value={yr.value}>
                {yr.label}
              </option>
            ))}
          </select>
        </div>

        {/* 3. Research Paper Published */}
        <div>
          <label style={{ fontSize: '11px', color: 'var(--text-muted)', display: 'block', marginBottom: '4px', fontWeight: 600 }}>
            Research Paper
          </label>
          <select
            className="filter-select"
            value={researchPaper}
            onChange={e => handleResearchPaperChange(e.target.value)}
            style={{ width: '100%', padding: '7px 10px', fontSize: '12.5px', height: '36px', boxSizing: 'border-box' }}
          >
            <option value="All">All Students</option>
            <option value="Yes">Published (Yes)</option>
            <option value="No">No Paper (No)</option>
          </select>
        </div>

        {/* 4. CGPA Cutoff Filter Box (Consistent with all other filter dropdowns) */}
        <div>
          <label style={{ fontSize: '11px', color: 'var(--text-muted)', display: 'block', marginBottom: '4px', fontWeight: 600 }}>
            CGPA Cutoff
          </label>
          <select
            className="filter-select"
            value={cgpaPreset}
            onChange={e => handleCgpaPresetChange(e.target.value)}
            style={{ width: '100%', padding: '7px 10px', fontSize: '12.5px', height: '36px', boxSizing: 'border-box' }}
          >
            <option value="All">All CGPA</option>
            <option value="8.5">≥ 8.5 CGPA (Distinction Elite)</option>
            <option value="8.0">≥ 8.0 CGPA (First Class Distinction)</option>
            <option value="7.5">≥ 7.5 CGPA</option>
            <option value="7.0">≥ 7.0 CGPA (First Class)</option>
            <option value="6.5">≥ 6.5 CGPA</option>
            <option value="6.0">≥ 6.0 CGPA (Campus Placement Eligible)</option>
            <option value="below6">&lt; 6.0 CGPA</option>
            <option value="custom">Custom Range...</option>
          </select>
        </div>

        {/* 5. Custom Range Inputs (Shown when Custom Range is active) */}
        {(isCustomCgpa || cgpaPreset === 'custom') && (
          <div style={{ display: 'flex', gap: '8px', alignItems: 'flex-end', minWidth: '180px' }}>
            <div style={{ flex: 1 }}>
              <label style={{ fontSize: '11px', color: 'var(--text-muted)', display: 'block', marginBottom: '4px', fontWeight: 600 }}>
                Min CGPA
              </label>
              <input
                type="number"
                step="0.1"
                min="0"
                max="10"
                placeholder="Min (e.g. 7.0)"
                className="filter-input"
                value={minCgpa}
                onChange={e => handleMinCgpaChange(e.target.value)}
                style={{ width: '100%', padding: '7px 10px', fontSize: '12.5px', height: '36px', boxSizing: 'border-box' }}
              />
            </div>
            <div style={{ flex: 1 }}>
              <label style={{ fontSize: '11px', color: 'var(--text-muted)', display: 'block', marginBottom: '4px', fontWeight: 600 }}>
                Max CGPA
              </label>
              <input
                type="number"
                step="0.1"
                min="0"
                max="10"
                placeholder="Max (e.g. 10.0)"
                className="filter-input"
                value={maxCgpa}
                onChange={e => handleMaxCgpaChange(e.target.value)}
                style={{ width: '100%', padding: '7px 10px', fontSize: '12.5px', height: '36px', boxSizing: 'border-box' }}
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
