const { users } = require('./user');
const { students } = require('./student');
const { drives } = require('./drive');
const { internships } = require('./internship');
const { trainingPrograms } = require('./trainingProgram');
const { messages } = require('./message');
const { companies } = require('./company');
const { auditLogs } = require('./auditLog');
const { circulars } = require('./circular');
const { cohorts } = require('./cohort');
const { brochures } = require('./brochure');
const { internshipDrives } = require('./internshipDrive');
const { internshipApplications } = require('./internshipApplication');

module.exports = {
  users,
  students,
  drives,
  internships,
  trainingPrograms,
  messages,
  companies,
  auditLogs,
  circulars,
  cohorts,
  brochures,
  internshipDrives,
  internshipApplications,
};
