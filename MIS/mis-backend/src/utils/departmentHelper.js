function normalizeDepartmentToBranch(dept) {
  if (!dept) return null;
  const d = String(dept).trim().toUpperCase();

  // Direct 2-3 letter branch codes (CUPGS 5 Constituent Disciplines)
  if (['CSE', 'ECE', 'EE', 'ME', 'CE'].includes(d)) return d;

  if (d.includes('COMPUTER') || d.includes('CSE')) return 'CSE';
  if (d.includes('ELECTRONIC') || d.includes('ECE')) return 'ECE';
  if (d.includes('ELECTRICAL') || d.includes('EE')) return 'EE';
  if (d.includes('MECHANICAL') || d.includes('ME')) return 'ME';
  if (d.includes('CIVIL') || d.includes('CE')) return 'CE';

  return String(dept).trim();
}

function getHODBranch(user) {
  if (!user || user.role === 'Main Admin') return null; // Main Admin has universal access
  return normalizeDepartmentToBranch(user.department);
}

module.exports = {
  normalizeDepartmentToBranch,
  getHODBranch,
};
