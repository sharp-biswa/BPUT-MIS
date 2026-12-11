const { pgTable, serial, varchar, date, doublePrecision, text, timestamp, integer } = require('drizzle-orm/pg-core');

const internshipApplications = pgTable('internship_applications', {
  id: serial('id').primaryKey(),
  driveId: integer('driveId').notNull(),
  studentId: integer('studentId'),
  regNo: varchar('regNo', { length: 50 }).notNull(),
  studentName: varchar('studentName', { length: 255 }).notNull(),
  department: varchar('department', { length: 50 }),
  batch: integer('batch'),
  cgpa: doublePrecision('cgpa'),
  backlogs: integer('backlogs').default(0),
  email: varchar('email', { length: 255 }),
  phone: varchar('phone', { length: 50 }),
  studentRemarks: text('studentRemarks'),
  status: varchar('status', { length: 50 }).default('Pending HoD Approval'), // 'Pending HoD Approval', 'Rejected by HoD', 'Recommended by HoD', 'Approved by Placement Officer', 'Rejected by Placement Officer'
  
  // Sub-Admin (HoD) review block
  hodStatus: varchar('hodStatus', { length: 50 }).default('Pending'), // 'Pending', 'Recommended', 'Rejected'
  hodRemarks: text('hodRemarks'),
  hodActionBy: varchar('hodActionBy', { length: 255 }),
  hodActionAt: timestamp('hodActionAt', { withTimezone: true }),
  
  // Placement Officer Sanction & Signature block
  placementStatus: varchar('placementStatus', { length: 50 }).default('Pending'), // 'Pending', 'Approved', 'Rejected'
  placementRemarks: text('placementRemarks'),
  placementActionBy: varchar('placementActionBy', { length: 255 }),
  placementActionAt: timestamp('placementActionAt', { withTimezone: true }),
  signedByOfficer: varchar('signedByOfficer', { length: 255 }),
  approvalRefNo: varchar('approvalRefNo', { length: 100 }),
  
  // Tracking
  enrolledInTracker: varchar('enrolledInTracker', { length: 10 }).default('No'),
  trackerInternshipId: integer('trackerInternshipId'),

  createdAt: timestamp('createdAt', { withTimezone: true }).defaultNow(),
  updatedAt: timestamp('updatedAt', { withTimezone: true }).defaultNow(),
});

module.exports = { internshipApplications };
