const { pgTable, serial, varchar, date, doublePrecision, text, timestamp, integer } = require('drizzle-orm/pg-core');

const drives = pgTable('drives', {
  id: serial('id').primaryKey(),
  companyId: integer('companyId'),
  company: varchar('company', { length: 255 }).notNull(),
  jobTitle: varchar('jobTitle', { length: 255 }),
  description: text('description'),
  eligibility: text('eligibility'),
  qualification: varchar('qualification', { length: 100 }),
  branch: varchar('branch', { length: 255 }),
  eligibleBranches: varchar('eligibleBranches', { length: 255 }),
  skills: text('skills'),
  experience: varchar('experience', { length: 100 }),
  ctc: doublePrecision('ctc'),
  salaryPackage: varchar('salaryPackage', { length: 100 }),
  location: varchar('location', { length: 255 }),
  workMode: varchar('workMode', { length: 50 }).default('On-Campus'),
  mode: varchar('mode', { length: 50 }).default('On-Campus'),
  openings: integer('openings'),
  driveDate: date('driveDate'),
  applicationDeadline: date('applicationDeadline'),
  contactInfo: text('contactInfo'),
  minCgpa: doublePrecision('minCgpa'),
  notes: text('notes'),
  status: varchar('status', { length: 50 }).default('Active'), // 'Draft', 'Active', 'Expired', 'Closed', 'Deactivated'
  createdAt: timestamp('createdAt', { withTimezone: true }).defaultNow(),
  updatedAt: timestamp('updatedAt', { withTimezone: true }).defaultNow(),
});

module.exports = { drives };
