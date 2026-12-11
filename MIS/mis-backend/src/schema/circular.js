const { pgTable, serial, varchar, date, text, timestamp } = require('drizzle-orm/pg-core');

const circulars = pgTable('circulars', {
  id: serial('id').primaryKey(),
  title: varchar('title', { length: 255 }).notNull(),
  description: text('description'),
  date: date('date').defaultNow(),
  issuer: varchar('issuer', { length: 255 }), // e.g., 'T&P Head', 'HOD'
  referenceNo: varchar('reference_no', { length: 100 }),
  link: varchar('link', { length: 500 }), // URL to attachment or detailed page
  status: varchar('status', { length: 50 }).default('Active'), // 'Active', 'Archived', 'Draft'
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow(),
});

module.exports = { circulars };
