const { pgTable, serial, varchar, date, doublePrecision, text, timestamp, integer } = require('drizzle-orm/pg-core');

const internshipDrives = pgTable('internship_drives', {
  id: serial('id').primaryKey(),
  companyId: integer('companyId'),
  company: varchar('company', { length: 255 }).notNull(),
  role: varchar('role', { length: 255 }).notNull(),
  department: varchar('department', { length: 255 }),
  eligibleBranches: varchar('eligibleBranches', { length: 255 }),
  description: text('description'),
  eligibility: text('eligibility'),
  qualification: varchar('qualification', { length: 100 }),
  skills: text('skills'),
  duration: varchar('duration', { length: 100 }).default('8 Weeks'),
  stipend: doublePrecision('stipend').default(0),
  stipendText: varchar('stipendText', { length: 100 }),
  location: varchar('location', { length: 255 }).default('Odisha'),
  workMode: varchar('workMode', { length: 50 }).default('On-site'),
  startDate: date('startDate'),
  endDate: date('endDate'),
  applicationDeadline: date('applicationDeadline'),
  contactInfo: text('contactInfo'),
  type: varchar('type', { length: 50 }).default('Paid'), // 'Paid', 'Unpaid', 'Research'
  status: varchar('status', { length: 50 }).default('Active'), // 'Active', 'Upcoming', 'Expired', 'Closed'
  postedBy: integer('postedBy'),
  createdAt: timestamp('createdAt', { withTimezone: true }).defaultNow(),
  updatedAt: timestamp('updatedAt', { withTimezone: true }).defaultNow(),
});

module.exports = { internshipDrives };
