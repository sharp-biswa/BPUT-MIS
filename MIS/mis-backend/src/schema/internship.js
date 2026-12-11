const { pgTable, serial, varchar, date, doublePrecision, text, timestamp, integer } = require('drizzle-orm/pg-core');

const internships = pgTable('internships', {
  id: serial('id').primaryKey(),
  studentName: varchar('studentName', { length: 255 }),
  regNo: varchar('regNo', { length: 50 }),
  companyId: integer('companyId'),
  company: varchar('company', { length: 255 }).notNull(),
  role: varchar('role', { length: 255 }),
  department: varchar('department', { length: 100 }),
  branch: varchar('branch', { length: 50 }),
  description: text('description'),
  eligibility: text('eligibility'),
  qualification: varchar('qualification', { length: 100 }),
  skills: text('skills'),
  duration: varchar('duration', { length: 100 }),
  stipend: doublePrecision('stipend').default(0),
  stipendText: varchar('stipendText', { length: 100 }),
  location: varchar('location', { length: 255 }),
  workMode: varchar('workMode', { length: 50 }).default('On-site'),
  startDate: date('startDate'),
  endDate: date('endDate'),
  applicationDeadline: date('applicationDeadline'),
  contactInfo: text('contactInfo'),
  type: varchar('type', { length: 50 }).default('Paid'),
  status: varchar('status', { length: 50 }).default('Active'), // 'Draft', 'Active', 'Expired', 'Closed', 'Deactivated'
  mentor: varchar('mentor', { length: 255 }),
  createdAt: timestamp('createdAt', { withTimezone: true }).defaultNow(),
  updatedAt: timestamp('updatedAt', { withTimezone: true }).defaultNow(),
});

module.exports = { internships };
