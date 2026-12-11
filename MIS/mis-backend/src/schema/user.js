const { pgTable, serial, varchar, timestamp, integer } = require('drizzle-orm/pg-core');

const users = pgTable('users', {
  id: serial('id').primaryKey(),
  name: varchar('name', { length: 255 }).notNull(),
  email: varchar('email', { length: 255 }).unique().notNull(),
  password: varchar('password', { length: 255 }).notNull(),
  role: varchar('role', { length: 50 }).default('Sub Admin'), // 'Main Admin', 'Sub Admin'
  status: varchar('status', { length: 50 }).default('Pending'), // 'Pending', 'Approved', 'Rejected', 'Deactivated'
  department: varchar('department', { length: 100 }),
  phone: varchar('phone', { length: 50 }),
  reviewedBy: integer('reviewedBy'),
  reviewedAt: timestamp('reviewedAt', { withTimezone: true }),
  createdAt: timestamp('createdAt', { withTimezone: true }).defaultNow(),
  updatedAt: timestamp('updatedAt', { withTimezone: true }).defaultNow(),
});

module.exports = { users };
