const { pgTable, serial, varchar, text, timestamp, integer } = require('drizzle-orm/pg-core');

const companies = pgTable('companies', {
  id: serial('id').primaryKey(),
  companyName: varchar('companyName', { length: 255 }).notNull(),
  companyEmail: varchar('companyEmail', { length: 255 }).notNull(),
  contactPerson: varchar('contactPerson', { length: 255 }).notNull(),
  phone: varchar('phone', { length: 50 }),
  website: varchar('website', { length: 255 }),
  industry: varchar('industry', { length: 100 }),
  address: text('address'),
  requirements: text('requirements'),
  additionalMessage: text('additionalMessage'),
  status: varchar('status', { length: 50 }).default('Pending'), // 'Pending', 'Approved', 'Rejected', 'Deactivated'
  reviewedBy: integer('reviewedBy'),
  reviewedAt: timestamp('reviewedAt', { withTimezone: true }),
  createdAt: timestamp('createdAt', { withTimezone: true }).defaultNow(),
  updatedAt: timestamp('updatedAt', { withTimezone: true }).defaultNow(),
});

module.exports = { companies };
