const { pgTable, serial, varchar, text, integer, timestamp } = require('drizzle-orm/pg-core');

const messages = pgTable('messages', {
  id: serial('id').primaryKey(),
  senderId: integer('senderId'),
  senderName: varchar('senderName', { length: 255 }),
  senderRole: varchar('senderRole', { length: 50 }),
  channel: varchar('channel', { length: 20 }).notNull(), // 'email' or 'whatsapp'
  subject: varchar('subject', { length: 255 }),
  body: text('body').notNull(),
  recipientCount: integer('recipientCount').default(0),
  successCount: integer('successCount').default(0),
  failCount: integer('failCount').default(0),
  status: varchar('status', { length: 50 }).default('Pending'), // 'Pending', 'Approved', 'Rejected', 'Sent', 'Failed', 'Partial'
  recipients: text('recipients'),
  reviewedBy: integer('reviewedBy'),
  reviewedAt: timestamp('reviewedAt', { withTimezone: true }),
  rejectionReason: text('rejectionReason'),
  createdAt: timestamp('createdAt', { withTimezone: true }).defaultNow(),
  updatedAt: timestamp('updatedAt', { withTimezone: true }).defaultNow(),
});

module.exports = { messages };
