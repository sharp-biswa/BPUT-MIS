const { pgTable, serial, varchar, text, integer, timestamp } = require('drizzle-orm/pg-core');

const auditLogs = pgTable('audit_logs', {
  id: serial('id').primaryKey(),
  userId: integer('userId'),
  userName: varchar('userName', { length: 255 }),
  role: varchar('role', { length: 50 }),
  action: varchar('action', { length: 100 }).notNull(),
  targetType: varchar('targetType', { length: 50 }).notNull(),
  targetId: varchar('targetId', { length: 100 }),
  description: text('description'),
  createdAt: timestamp('createdAt', { withTimezone: true }).defaultNow(),
});

module.exports = { auditLogs };
